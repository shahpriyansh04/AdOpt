import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import fetch from "node-fetch";
import { getDb } from "../lib/db.js";
import { requireAuth } from "../middleware/auth.js";
import { hasCredits, deductCredits, getUserCredits } from "../services/credits.js";
import { generateCreativeImage } from "../services/imageGeneration.js";

const router = Router();

// Cost per creative generation
const CREDITS_PER_CREATIVE = 1;

// Ad type specifications
const AD_TYPE_SPECS = {
  instagram_feed: {
    platform: "instagram",
    aspectRatio: "1:1",
    charLimits: { headline: 40, description: 125, cta: 30 },
  },
  instagram_story: {
    platform: "instagram",
    aspectRatio: "9:16",
    charLimits: { headline: 40, description: 125, cta: 30 },
  },
  instagram_reels: {
    platform: "instagram",
    aspectRatio: "9:16",
    charLimits: { headline: 40, description: 125, cta: 30 },
  },
  google_display: {
    platform: "google",
    aspectRatio: "1.91:1",
    charLimits: { headline: 30, description: 90 },
  },
  google_search: {
    platform: "google",
    aspectRatio: null,
    charLimits: { headline: 30, description: 90, extraHeadlines: 3, extraDescriptions: 2 },
  },
  google_discovery: {
    platform: "google",
    aspectRatio: "1.91:1",
    charLimits: { headline: 40, description: 90 },
  },
};

/**
 * Generate campaign suggestions using Gemini LLM
 */
async function generateCampaignSuggestions(brandDna) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.warn("GEMINI_API_KEY not set, cannot generate campaign suggestions");
    return null;
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

    // Extract brand info from overall_dna or fallback to website DNA
    const dna = brandDna.overall_dna || {
      summary: brandDna.summary,
      tagline: brandDna.tagline,
      tone: brandDna.tone,
      values: brandDna.values,
    };

    const brandName = brandDna.meta?.title || brandDna.url || "the brand";
    const tone = Array.isArray(dna.tone) ? dna.tone.join(", ") : dna.tone || "professional";
    const values = Array.isArray(dna.values) ? dna.values.join(", ") : dna.values || "quality, trust";
    const summary = dna.summary || "A business focused on delivering value to customers";

    const prompt = `You are a Senior Marketing Director for a brand with the following DNA:
Name: ${brandName}
Tone: ${tone}
Key Values: ${values}
Summary: ${summary}

Task: Generate 3 distinct social media campaign concepts.

1. EDUCATE: Focus on tips, how-tos, industry insights. Goal: Establish authority and build trust.
2. INSPIRE: Focus on brand story, customer stories, behind-the-scenes, mission. Goal: Create emotional connection.
3. PROMOTE: Focus on product benefits, testimonials, offers, CTAs. Goal: Drive sales/signups.

For each campaign, provide a compelling title (5-7 words) and a brief subtitle (10-15 words) that feels authentic to this specific brand.

Respond ONLY in this exact JSON format, no markdown, no explanation:
{"campaigns":[{"id":1,"angle":"educate","title":"...","subtitle":"..."},{"id":2,"angle":"inspire","title":"...","subtitle":"..."},{"id":3,"angle":"promote","title":"...","subtitle":"..."}]}`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text().trim();

    // Parse JSON response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      console.log("Campaign suggestions generated:", parsed);
      return parsed.campaigns;
    }

    console.warn("Could not parse campaign suggestions response:", text);
    return null;
  } catch (err) {
    console.error("Campaign suggestions generation error:", err);
    return null;
  }
}

/**
 * GET /api/v1/campaigns/suggestions
 * 
 * Returns campaign suggestions for the authenticated user.
 * Generates them on first request and caches in database.
 * 
 * Response:
 * {
 *   "suggestions": [
 *     { "id": 1, "angle": "educate", "title": "...", "subtitle": "..." },
 *     { "id": 2, "angle": "inspire", "title": "...", "subtitle": "..." },
 *     { "id": 3, "angle": "promote", "title": "...", "subtitle": "..." }
 *   ],
 *   "generated": false // true if just generated, false if from cache
 * }
 */
router.get("/suggestions", requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const db = getDb();

    // Check if suggestions already exist for this user
    const existing = db.prepare(`
      SELECT suggestions_json, generated_at
      FROM campaign_suggestions
      WHERE user_id = ?
    `).get(userId);

    if (existing) {
      return res.json({
        suggestions: JSON.parse(existing.suggestions_json),
        generated: false,
        generated_at: existing.generated_at
      });
    }

    // No suggestions exist - need to generate them
    // First, get the user's brand DNA
    const brandDna = db.prepare(`
      SELECT job_id, url, meta_json, summary, tagline, tone_json, values_json, 
             aesthetic_json, overall_dna
      FROM brand_dna
      WHERE user_id = ? AND status = 'success'
      ORDER BY updated_at DESC
      LIMIT 1
    `).get(userId);

    if (!brandDna) {
      // User hasn't completed onboarding
      return res.json({
        suggestions: [],
        generated: false,
        error: "no_brand_dna",
        message: "Please complete onboarding to get personalized campaign suggestions"
      });
    }

    // Parse JSON fields
    const parsedBrandDna = {
      ...brandDna,
      meta: brandDna.meta_json ? JSON.parse(brandDna.meta_json) : null,
      tone: brandDna.tone_json ? JSON.parse(brandDna.tone_json) : null,
      values: brandDna.values_json ? JSON.parse(brandDna.values_json) : null,
      aesthetic: brandDna.aesthetic_json ? JSON.parse(brandDna.aesthetic_json) : null,
      overall_dna: brandDna.overall_dna ? JSON.parse(brandDna.overall_dna) : null,
    };

    // Generate suggestions using Gemini
    const suggestions = await generateCampaignSuggestions(parsedBrandDna);

    if (!suggestions || suggestions.length === 0) {
      return res.status(500).json({
        suggestions: [],
        generated: false,
        error: "generation_failed",
        message: "Failed to generate campaign suggestions. Please try again."
      });
    }

    // Store in database
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO campaign_suggestions (user_id, suggestions_json, generated_at)
      VALUES (?, ?, ?)
    `).run(userId, JSON.stringify(suggestions), now);

    return res.json({
      suggestions,
      generated: true,
      generated_at: now
    });

  } catch (err) {
    console.error("GET /suggestions error:", err);
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
});

/**
 * DELETE /api/v1/campaigns/suggestions
 * 
 * Regenerate campaign suggestions (deletes existing and generates new)
 */
router.delete("/suggestions", requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const db = getDb();

    // Delete existing suggestions
    db.prepare(`DELETE FROM campaign_suggestions WHERE user_id = ?`).run(userId);

    return res.json({ success: true, message: "Suggestions cleared. Fetch /suggestions to regenerate." });
  } catch (err) {
    console.error("DELETE /suggestions error:", err);
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
});

/**
 * POST /api/v1/campaigns/generate
 * 
 * Generate a campaign from user input text
 * Returns a structured campaign with name, description, and angle
 * 
 * Body:
 * {
 *   "input": "User's campaign idea or name"
 * }
 */
router.post("/generate", requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const db = getDb();
    const { input } = req.body;

    if (!input || !input.trim()) {
      return res.status(400).json({ error: "Campaign input is required" });
    }

    // Get the user's brand DNA
    const brandDna = db.prepare(`
      SELECT job_id, url, meta_json, summary, tagline, tone_json, values_json, 
             aesthetic_json, overall_dna
      FROM brand_dna
      WHERE user_id = ? AND status = 'success'
      ORDER BY updated_at DESC
      LIMIT 1
    `).get(userId);

    if (!brandDna) {
      return res.status(400).json({
        error: "no_brand_dna",
        message: "Please complete onboarding to generate campaigns"
      });
    }

    // Parse brand DNA
    const parsedBrandDna = {
      ...brandDna,
      meta: brandDna.meta_json ? JSON.parse(brandDna.meta_json) : null,
      tone: brandDna.tone_json ? JSON.parse(brandDna.tone_json) : null,
      values: brandDna.values_json ? JSON.parse(brandDna.values_json) : null,
      aesthetic: brandDna.aesthetic_json ? JSON.parse(brandDna.aesthetic_json) : null,
      overall_dna: brandDna.overall_dna ? JSON.parse(brandDna.overall_dna) : null,
    };

    const dna = parsedBrandDna.overall_dna || {
      summary: parsedBrandDna.summary,
      tagline: parsedBrandDna.tagline,
      tone: parsedBrandDna.tone,
      values: parsedBrandDna.values,
    };

    const brandName = parsedBrandDna.meta?.title || parsedBrandDna.url || "the brand";
    const tone = Array.isArray(dna.tone) ? dna.tone.join(", ") : dna.tone || "professional";
    const values = Array.isArray(dna.values) ? dna.values.join(", ") : dna.values || "quality, trust";
    const summary = dna.summary || "A business focused on delivering value to customers";

    // Generate campaign using Gemini
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "GEMINI_API_KEY not configured" });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

    const prompt = `You are a Senior Marketing Director for a brand with the following DNA:
Name: ${brandName}
Tone: ${tone}
Key Values: ${values}
Summary: ${summary}

Task: Create a social media campaign based on this user input: "${input.trim()}"

Determine the best campaign angle:
- EDUCATE: Focus on tips, how-tos, industry insights. Goal: Establish authority and build trust.
- INSPIRE: Focus on brand story, customer stories, behind-the-scenes, mission. Goal: Create emotional connection.
- PROMOTE: Focus on product benefits, testimonials, offers, CTAs. Goal: Drive sales/signups.

Include the main keyword from the user input in either the campaign title or description.

Generate:
1. A compelling campaign title (5-7 words) - refine the user's input if needed
2. A brief subtitle/description (10-15 words) that explains the campaign goal
3. The appropriate angle (educate, inspire, or promote)

Respond ONLY in this exact JSON format, no markdown, no explanation:
{"title":"...","subtitle":"...","angle":"educate|inspire|promote"}`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text().trim();

    // Parse JSON response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error("Failed to parse campaign generation response:", text);
      return res.status(500).json({ error: "Failed to generate campaign details" });
    }

    const generated = JSON.parse(jsonMatch[0]);

    // Validate angle
    const validAngles = ["educate", "inspire", "promote"];
    const angle = validAngles.includes(generated.angle) ? generated.angle : "promote";

    return res.json({
      campaign: {
        name: generated.title || input.trim(),
        description: generated.subtitle || null,
        angle: angle,
      }
    });

  } catch (err) {
    console.error("POST /campaigns/generate error:", err);
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
});

/**
 * POST /api/v1/campaigns
 * 
 * Create a new campaign from a suggestion or custom input
 * 
 * Body:
 * {
 *   "name": "Campaign Name",
 *   "description": "Campaign description",
 *   "angle": "educate" | "inspire" | "promote"
 * }
 */
router.post("/", requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const db = getDb();
    const { name, description, angle } = req.body;

    if (!name) {
      return res.status(400).json({ error: "Campaign name is required" });
    }

    const validAngles = ["educate", "inspire", "promote"];
    const campaignAngle = validAngles.includes(angle) ? angle : null;

    const now = new Date().toISOString();
    const result = db.prepare(`
      INSERT INTO campaigns (user_id, name, description, angle, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, 'draft', ?, ?)
    `).run(userId, name, description || null, campaignAngle, now, now);

    const campaign = db.prepare(`
      SELECT c.id, c.name, c.description, c.angle, c.status, c.created_at, c.updated_at,
             (SELECT COUNT(*) FROM creatives WHERE campaign_id = c.id) as creative_count
      FROM campaigns c
      WHERE c.id = ?
    `).get(result.lastInsertRowid);

    return res.status(201).json({
      campaign: {
        id: campaign.id,
        name: campaign.name,
        description: campaign.description,
        angle: campaign.angle,
        status: campaign.status,
        creativeCount: campaign.creative_count || 0,
        createdAt: campaign.created_at,
        updatedAt: campaign.updated_at,
      }
    });
  } catch (err) {
    console.error("POST /campaigns error:", err);
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
});

/**
 * GET /api/v1/campaigns
 * 
 * List all campaigns for the authenticated user
 */
router.get("/", requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const db = getDb();

    const campaigns = db.prepare(`
      SELECT c.id, c.name, c.description, c.angle, c.status, c.created_at, c.updated_at,
             (SELECT COUNT(*) FROM creatives WHERE campaign_id = c.id) as creative_count
      FROM campaigns c
      WHERE c.user_id = ?
      ORDER BY c.updated_at DESC
    `).all(userId);

    return res.json({
      campaigns: campaigns.map(c => ({
        id: c.id,
        name: c.name,
        description: c.description,
        angle: c.angle,
        status: c.status,
        creativeCount: c.creative_count,
        createdAt: c.created_at,
        updatedAt: c.updated_at,
      }))
    });
  } catch (err) {
    console.error("GET /campaigns error:", err);
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
});

/**
 * GET /api/v1/campaigns/:campaignId/creatives/:creativeId
 *
 * Get a specific creative by ID
 * NOTE: This route must come before /:id to avoid route conflicts
 */
router.get("/:campaignId/creatives/:creativeId", requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const campaignId = req.params.campaignId;
    const creativeId = req.params.creativeId;
    const db = getDb();

    // Verify campaign belongs to user
    const campaign = db.prepare(`
      SELECT id FROM campaigns WHERE id = ? AND user_id = ?
    `).get(campaignId, userId);

    if (!campaign) {
      return res.status(404).json({ error: "Campaign not found" });
    }

    // Get creative
    const creative = db.prepare(`
      SELECT id, campaign_id, ad_type, platform, aspect_ratio, headline, description, cta_text, 
             image_url, extra_headlines_json, extra_descriptions_json,
             show_image, show_headline, show_description, show_cta,
             created_at
      FROM creatives
      WHERE id = ? AND campaign_id = ? AND user_id = ?
    `).get(creativeId, campaignId, userId);

    if (!creative) {
      return res.status(404).json({ error: "Creative not found" });
    }

    return res.json({
      creative: {
        id: creative.id,
        campaignId: creative.campaign_id,
        adType: creative.ad_type,
        platform: creative.platform,
        aspectRatio: creative.aspect_ratio,
        headline: creative.headline,
        description: creative.description,
        ctaText: creative.cta_text,
        imageUrl: creative.image_url,
        extraHeadlines: creative.extra_headlines_json ? JSON.parse(creative.extra_headlines_json) : null,
        extraDescriptions: creative.extra_descriptions_json ? JSON.parse(creative.extra_descriptions_json) : null,
        imageVisible: creative.show_image !== 0,
        headerVisible: creative.show_headline !== 0,
        descriptionVisible: creative.show_description !== 0,
        ctaVisible: creative.show_cta !== 0,
        createdAt: creative.created_at,
      }
    });
  } catch (err) {
    console.error("GET /campaigns/:campaignId/creatives/:creativeId error:", err);
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
});

/**
 * PATCH /api/v1/campaigns/:campaignId/creatives/:creativeId
 *
 * Update editable fields on an existing creative (copy only, no credits).
 *
 * Body (all optional, only provided fields are updated):
 * {
 *   "headline": "New headline",
 *   "description": "New description",
 *   "ctaText": "New CTA text",
 *   "imageVisible": true,
 *   "headerVisible": true,
 *   "descriptionVisible": true,
 *   "ctaVisible": true
 * }
 */
router.patch("/:campaignId/creatives/:creativeId", requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const campaignId = req.params.campaignId;
    const creativeId = req.params.creativeId;
    const {
      headline,
      description,
      ctaText,
      imageVisible,
      headerVisible,
      descriptionVisible,
      ctaVisible,
    } = req.body;
    const db = getDb();

    // Verify campaign belongs to user
    const campaign = db.prepare(`
      SELECT id FROM campaigns WHERE id = ? AND user_id = ?
    `).get(campaignId, userId);

    if (!campaign) {
      return res.status(404).json({ error: "Campaign not found" });
    }

    // Build dynamic update set based on provided fields
    const fields = [];
    const values = [];

    if (typeof headline === "string") {
      fields.push("headline = ?");
      values.push(headline);
    }

    if (typeof description === "string") {
      fields.push("description = ?");
      values.push(description);
    }

    if (typeof ctaText === "string" || ctaText === null) {
      fields.push("cta_text = ?");
      values.push(ctaText);
    }

    if (typeof imageVisible === "boolean") {
      fields.push("show_image = ?");
      values.push(imageVisible ? 1 : 0);
    }

    if (typeof headerVisible === "boolean") {
      fields.push("show_headline = ?");
      values.push(headerVisible ? 1 : 0);
    }

    if (typeof descriptionVisible === "boolean") {
      fields.push("show_description = ?");
      values.push(descriptionVisible ? 1 : 0);
    }

    if (typeof ctaVisible === "boolean") {
      fields.push("show_cta = ?");
      values.push(ctaVisible ? 1 : 0);
    }

    if (fields.length === 0) {
      return res.status(400).json({ error: "No updatable fields provided" });
    }

    // Execute update
    const stmt = db.prepare(`
      UPDATE creatives
      SET ${fields.join(", ")}
      WHERE id = ? AND campaign_id = ? AND user_id = ?
    `);

    const result = stmt.run(...values, creativeId, campaignId, userId);

    if (result.changes === 0) {
      return res.status(404).json({ error: "Creative not found" });
    }

    // Return the updated creative
    const updatedCreative = db.prepare(`
      SELECT id, campaign_id, ad_type, platform, aspect_ratio, headline, description, cta_text, 
             image_url, extra_headlines_json, extra_descriptions_json,
             show_image, show_headline, show_description, show_cta,
             created_at
      FROM creatives
      WHERE id = ? AND campaign_id = ? AND user_id = ?
    `).get(creativeId, campaignId, userId);

    return res.json({
      creative: {
        id: updatedCreative.id,
        campaignId: updatedCreative.campaign_id,
        adType: updatedCreative.ad_type,
        platform: updatedCreative.platform,
        aspectRatio: updatedCreative.aspect_ratio,
        headline: updatedCreative.headline,
        description: updatedCreative.description,
        ctaText: updatedCreative.cta_text,
        imageUrl: updatedCreative.image_url,
        extraHeadlines: updatedCreative.extra_headlines_json ? JSON.parse(updatedCreative.extra_headlines_json) : null,
        extraDescriptions: updatedCreative.extra_descriptions_json ? JSON.parse(updatedCreative.extra_descriptions_json) : null,
        imageVisible: updatedCreative.show_image !== 0,
        headerVisible: updatedCreative.show_headline !== 0,
        descriptionVisible: updatedCreative.show_description !== 0,
        ctaVisible: updatedCreative.show_cta !== 0,
        createdAt: updatedCreative.created_at,
      }
    });
  } catch (err) {
    console.error("PATCH /campaigns/:campaignId/creatives/:creativeId error:", err);
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
});

/**
 * POST /api/v1/campaigns/:campaignId/creatives/:creativeId/image
 *
 * Regenerate only the image for an existing creative.
 * Costs 1 credit per image regeneration.
 *
 * Body:
 * {
 *   "prompt": "New image prompt text" // optional
 * }
 */
router.post("/:campaignId/creatives/:creativeId/image", requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const campaignId = req.params.campaignId;
    const creativeId = req.params.creativeId;
    const { prompt } = req.body;
    const db = getDb();

    // Verify campaign belongs to user
    const campaign = db.prepare(`
      SELECT id, name, description, angle
      FROM campaigns
      WHERE id = ? AND user_id = ?
    `).get(campaignId, userId);

    if (!campaign) {
      return res.status(404).json({ error: "Campaign not found" });
    }

    // Get creative
    const creative = db.prepare(`
      SELECT id, ad_type, platform, aspect_ratio, headline, description, cta_text, image_url, created_at
      FROM creatives
      WHERE id = ? AND campaign_id = ? AND user_id = ?
    `).get(creativeId, campaignId, userId);

    if (!creative) {
      return res.status(404).json({ error: "Creative not found" });
    }

    // No image for search ads
    if (creative.ad_type === "google_search") {
      return res.status(400).json({ error: "Search ads do not support images" });
    }

    // Check credits
    if (!hasCredits(userId, CREDITS_PER_CREATIVE)) {
      const currentCredits = getUserCredits(userId);
      return res.status(402).json({
        error: "Insufficient credits",
        creditsRequired: CREDITS_PER_CREATIVE,
        creditsAvailable: currentCredits,
      });
    }

    // Get latest brand DNA
    const brandDna = db.prepare(`
      SELECT meta_json, summary, tagline, tone_json, values_json, overall_dna
      FROM brand_dna
      WHERE user_id = ? AND status = 'success'
      ORDER BY updated_at DESC
      LIMIT 1
    `).get(userId);

    let brandInfo = {
      name: "Your Brand",
      tone: "professional",
      values: "quality, trust",
      summary: campaign.description || campaign.name,
    };

    if (brandDna) {
      const meta = brandDna.meta_json ? JSON.parse(brandDna.meta_json) : null;
      const overall = brandDna.overall_dna ? JSON.parse(brandDna.overall_dna) : null;
      const dna = overall || {
        summary: brandDna.summary,
        tagline: brandDna.tagline,
        tone: brandDna.tone_json ? JSON.parse(brandDna.tone_json) : null,
        values: brandDna.values_json ? JSON.parse(brandDna.values_json) : null,
      };

      brandInfo = {
        name: meta?.title || "Your Brand",
        tone: Array.isArray(dna.tone) ? dna.tone.join(", ") : dna.tone || "professional",
        values: Array.isArray(dna.values) ? dna.values.join(", ") : dna.values || "quality, trust",
        summary: dna.summary || campaign.description || campaign.name,
      };
    }

    const adType = creative.ad_type;

    // Generate new image using custom prompt if provided
    let newImageUrl = null;
    try {
      newImageUrl = await generateCreativeImage({
        adType,
        campaignName: campaign.name,
        campaignDescription: campaign.description || brandInfo.summary,
        campaignAngle: campaign.angle,
        brandName: brandInfo.name,
        brandTone: brandInfo.tone,
        brandValues: brandInfo.values,
        headline: creative.headline,
        ctaText: creative.cta_text,
        imageMode: prompt ? "custom" : "auto",
        imagePrompt: prompt || null,
        imageVibe: null,
      });
    } catch (imageError) {
      console.error("Image regeneration failed:", imageError);
      return res.status(500).json({ error: "Failed to regenerate image" });
    }

    if (!newImageUrl) {
      return res.status(500).json({ error: "Failed to regenerate image" });
    }

    // Update creative record
    db.prepare(`
      UPDATE creatives
      SET image_url = ?
      WHERE id = ? AND campaign_id = ? AND user_id = ?
    `).run(newImageUrl, creativeId, campaignId, userId);

    // Deduct credit
    const remainingCredits = deductCredits(
      userId,
      CREDITS_PER_CREATIVE,
      `creative_image_${creativeId}`,
      `Creative image regeneration`
    );

    return res.json({
      creative: {
        id: creative.id,
        campaignId: campaignId,
        adType: creative.ad_type,
        platform: creative.platform,
        aspectRatio: creative.aspect_ratio,
        headline: creative.headline,
        description: creative.description,
        ctaText: creative.cta_text,
        imageUrl: newImageUrl,
        createdAt: creative.created_at,
      },
      creditsRemaining: remainingCredits,
    });
  } catch (err) {
    console.error("POST /campaigns/:campaignId/creatives/:creativeId/image error:", err);
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
});

/**
 * GET /api/v1/campaigns/:id
 * 
 * Get a specific campaign with its creatives
 */
router.get("/:id", requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const campaignId = req.params.id;
    const db = getDb();

    // Get campaign
    const campaign = db.prepare(`
      SELECT id, name, description, angle, status, created_at, updated_at
      FROM campaigns
      WHERE id = ? AND user_id = ?
    `).get(campaignId, userId);

    if (!campaign) {
      return res.status(404).json({ error: "Campaign not found" });
    }

    // Get creatives for this campaign
    const creatives = db.prepare(`
      SELECT id, ad_type, platform, aspect_ratio, headline, description, cta_text, 
             image_url, extra_headlines_json, extra_descriptions_json,
             show_image, show_headline, show_description, show_cta,
             created_at
      FROM creatives
      WHERE campaign_id = ? AND user_id = ?
      ORDER BY created_at DESC
    `).all(campaignId, userId);

    return res.json({
      campaign: {
        id: campaign.id,
        name: campaign.name,
        description: campaign.description,
        angle: campaign.angle,
        status: campaign.status,
        createdAt: campaign.created_at,
        updatedAt: campaign.updated_at,
      },
      creatives: creatives.map(c => ({
        id: c.id,
        adType: c.ad_type,
        platform: c.platform,
        aspectRatio: c.aspect_ratio,
        headline: c.headline,
        description: c.description,
        ctaText: c.cta_text,
        imageUrl: c.image_url,
        extraHeadlines: c.extra_headlines_json ? JSON.parse(c.extra_headlines_json) : null,
        extraDescriptions: c.extra_descriptions_json ? JSON.parse(c.extra_descriptions_json) : null,
        imageVisible: c.show_image !== 0,
        headerVisible: c.show_headline !== 0,
        descriptionVisible: c.show_description !== 0,
        ctaVisible: c.show_cta !== 0,
        createdAt: c.created_at,
      }))
    });
  } catch (err) {
    console.error("GET /campaigns/:id error:", err);
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
});

/**
 * POST /api/v1/campaigns/:id/creatives
 * 
 * Generate a new creative for a campaign
 * Costs 1 credit per creative generated
 * 
 * Body:
 * {
 *   "adType": "instagram_feed" | "instagram_story" | "instagram_reels" | 
 *             "google_display" | "google_search" | "google_discovery"
 * }
 */
router.post("/:id/creatives", requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const campaignId = req.params.id;
    const { adType, imageMode, imagePrompt, imageVibe } = req.body;
    const db = getDb();

    // Validate ad type
    if (!adType || !AD_TYPE_SPECS[adType]) {
      return res.status(400).json({
        error: "Invalid ad type",
        validTypes: Object.keys(AD_TYPE_SPECS)
      });
    }

    // Check if campaign exists and belongs to user
    const campaign = db.prepare(`
      SELECT id, name, description, angle
      FROM campaigns
      WHERE id = ? AND user_id = ?
    `).get(campaignId, userId);

    if (!campaign) {
      return res.status(404).json({ error: "Campaign not found" });
    }

    // Check if user has enough credits
    if (!hasCredits(userId, CREDITS_PER_CREATIVE)) {
      const currentCredits = getUserCredits(userId);
      return res.status(402).json({
        error: "Insufficient credits",
        creditsRequired: CREDITS_PER_CREATIVE,
        creditsAvailable: currentCredits,
      });
    }

    // Get brand DNA for the user
    const brandDna = db.prepare(`
      SELECT meta_json, summary, tagline, tone_json, values_json, overall_dna
      FROM brand_dna
      WHERE user_id = ? AND status = 'success'
      ORDER BY updated_at DESC
      LIMIT 1
    `).get(userId);

    // Parse brand DNA
    let brandInfo = {
      name: "Your Brand",
      tone: "professional",
      values: "quality, trust",
      summary: campaign.description || campaign.name,
    };

    if (brandDna) {
      const meta = brandDna.meta_json ? JSON.parse(brandDna.meta_json) : null;
      const overall = brandDna.overall_dna ? JSON.parse(brandDna.overall_dna) : null;
      const dna = overall || {
        summary: brandDna.summary,
        tagline: brandDna.tagline,
        tone: brandDna.tone_json ? JSON.parse(brandDna.tone_json) : null,
        values: brandDna.values_json ? JSON.parse(brandDna.values_json) : null,
      };

      brandInfo = {
        name: meta?.title || "Your Brand",
        tone: Array.isArray(dna.tone) ? dna.tone.join(", ") : dna.tone || "professional",
        values: Array.isArray(dna.values) ? dna.values.join(", ") : dna.values || "quality, trust",
        summary: dna.summary || campaign.description || campaign.name,
      };
    }

    const adSpec = AD_TYPE_SPECS[adType];
    const isGoogleSearch = adType === "google_search";

    // Generate creative content using Gemini
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "GEMINI_API_KEY not configured" });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

    const platformName = adSpec.platform === "instagram" ? "Instagram" : "Google Ads";
    const formatName = adType.replace("_", " ").replace(/\b\w/g, c => c.toUpperCase());

    let promptExtra = "";
    if (isGoogleSearch) {
      promptExtra = `
Generate 3 headlines (max ${adSpec.charLimits.headline} chars each) and 2 descriptions (max ${adSpec.charLimits.description} chars each).
Format: {"headlines": ["...", "...", "..."], "descriptions": ["...", "..."]}`;
    } else {
      promptExtra = `
Generate:
- headline (max ${adSpec.charLimits.headline} chars) - REQUIRED
- description (max ${adSpec.charLimits.description} chars) - REQUIRED
- cta (call-to-action button text, max ${adSpec.charLimits.cta || 30} chars) - REQUIRED - must be action-oriented like "Shop Now", "Learn More", "Get Started", "Sign Up", etc.
Format: {"headline": "...", "description": "...", "cta": "..."}

CRITICAL: The "cta" field is REQUIRED and must be included in your response.`;
    }

    const prompt = `You are an expert ${platformName} ad copywriter.

Brand: ${brandInfo.name}
Brand Tone: ${brandInfo.tone}
Brand Values: ${brandInfo.values}
Campaign: ${campaign.name}
Campaign Goal: ${campaign.angle === "educate" ? "Build authority and trust" : campaign.angle === "inspire" ? "Create emotional connection" : "Drive sales and signups"}
Campaign Description: ${brandInfo.summary}

Create compelling ad copy for a ${formatName} ad.
${promptExtra}

IMPORTANT: Respond ONLY with valid JSON, no markdown, no explanation. All required fields must be present.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text().trim();

    // Parse JSON response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error("Failed to parse creative response:", text);
      return res.status(500).json({ error: "Failed to generate creative content" });
    }

    const generatedContent = JSON.parse(jsonMatch[0]);

    // Prepare data for database
    let headline = null;
    let description = null;
    let ctaText = null;
    let extraHeadlines = null;
    let extraDescriptions = null;

    if (isGoogleSearch) {
      headline = generatedContent.headlines?.[0] || null;
      extraHeadlines = generatedContent.headlines?.slice(1) || [];
      description = generatedContent.descriptions?.[0] || null;
      extraDescriptions = generatedContent.descriptions?.slice(1) || [];
    } else {
      headline = generatedContent.headline || null;
      description = generatedContent.description || null;
      // CTA is required for non-search ads - use fallback if not generated
      ctaText = generatedContent.cta || generatedContent.ctaText || null;

      // Fallback CTA based on campaign angle if still missing
      if (!ctaText) {
        if (campaign.angle === "educate") {
          ctaText = "Learn More";
        } else if (campaign.angle === "inspire") {
          ctaText = "Explore";
        } else {
          ctaText = "Get Started";
        }
      }
    }

    // Generate image for non-search ads using NanoBanana + Cloudinary
    let imageUrl = null;
    if (!isGoogleSearch) {
      try {
        console.log(`Generating image for ${formatName} creative...`);
        imageUrl = await generateCreativeImage({
          adType,
          campaignName: campaign.name,
          campaignDescription: campaign.description || brandInfo.summary,
          campaignAngle: campaign.angle,
          brandName: brandInfo.name,
          brandTone: brandInfo.tone,
          brandValues: brandInfo.values,
          headline,
          ctaText,
          imageMode,
          imagePrompt,
          imageVibe,
        });
        console.log(`Image generated: ${imageUrl}`);
      } catch (imageError) {
        console.error("Image generation failed:", imageError);
        // Continue without image - creative will still be created
      }
    }

    // Insert creative into database
    const insertResult = db.prepare(`
      INSERT INTO creatives (
        campaign_id, user_id, ad_type, platform, aspect_ratio,
        headline, description, cta_text, image_url, extra_headlines_json, extra_descriptions_json,
        show_image, show_headline, show_description, show_cta
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      campaignId,
      userId,
      adType,
      adSpec.platform,
      adSpec.aspectRatio,
      headline,
      description,
      ctaText,
      imageUrl,
      extraHeadlines ? JSON.stringify(extraHeadlines) : null,
      extraDescriptions ? JSON.stringify(extraDescriptions) : null,
      // Default visibility flags: show everything that has content
      imageUrl && !isGoogleSearch ? 1 : 0,
      headline ? 1 : 0,
      description ? 1 : 0,
      ctaText ? 1 : 0
    );

    const creativeId = insertResult.lastInsertRowid;

    // Deduct credit after successful generation
    const remainingCredits = deductCredits(
      userId,
      CREDITS_PER_CREATIVE,
      `creative_${creativeId}`,
      `Creative generation: ${formatName}`
    );

    // Update campaign's updated_at timestamp
    db.prepare(`UPDATE campaigns SET updated_at = ? WHERE id = ?`)
      .run(new Date().toISOString(), campaignId);

    return res.status(201).json({
      creative: {
        id: creativeId,
        adType,
        platform: adSpec.platform,
        aspectRatio: adSpec.aspectRatio,
        headline,
        description,
        ctaText,
        imageUrl,
        extraHeadlines,
        extraDescriptions,
        createdAt: new Date().toISOString(),
      },
      creditsRemaining: remainingCredits,
    });

  } catch (err) {
    console.error("POST /campaigns/:id/creatives error:", err);
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
});

export default router;
