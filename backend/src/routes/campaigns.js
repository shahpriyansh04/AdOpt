import { Router } from "express";
import { getDb } from "../lib/db.js";
import { AiError, generateJson, resolveGeminiKey, sendError } from "../lib/gemini.js";
import { requireAuth } from "../middleware/auth.js";
import { hasCredits, deductCredits, getUserCredits } from "../services/credits.js";
import { generateCreativeImage } from "../services/imageGeneration.js";
import { getBrand } from "../services/brand.js";
import { demoCampaign, demoCreative, demoSuggestions, domainOf } from "../services/demo.js";
import { deleteLocalImage } from "../services/storage.js";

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

/** Used when there is no brand DNA yet: creatives can still be made from the campaign itself. */
function brandFor(userId, campaign) {
  return getBrand(userId) || {
    name: "Your Brand",
    tone: "professional",
    values: "quality, trust",
    summary: campaign.description || campaign.name,
    url: "",
    meta: {},
    colors: [],
    images: [],
  };
}

/** Lines for the copy prompt from a brief written on the "Create New Ad" page. */
function briefPrompt(brief) {
  if (!brief) return "";
  const lines = [
    ["Product", brief.productName],
    ["About the product", brief.aboutProduct],
    ["Main message", brief.mainMessage],
    ["Target audience", brief.targetAudience],
    ["Tone for this ad", brief.tone],
    ["Optimize for", brief.optimizeFor],
    ["Button text to use", brief.includeCta === false ? null : brief.ctaText],
  ];
  return lines.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}\n`).join("");
}

const BRIEF_FIELDS = ["productName", "aboutProduct", "mainMessage", "targetAudience", "tone", "ctaText", "optimizeFor"];

function cleanBrief(brief) {
  if (!brief || typeof brief !== "object") return null;
  const cleaned = Object.fromEntries(
    BRIEF_FIELDS.filter((f) => typeof brief[f] === "string" && brief[f].trim()).map((f) => [f, brief[f].trim().slice(0, 1000)])
  );
  cleaned.includeCta = brief.includeCta !== false;
  return cleaned;
}

/** Creative row -> API shape */
function toCreative(c, siteUrl) {
  return {
    id: c.id,
    campaignId: c.campaign_id,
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
    brightness: c.brightness ?? 50,
    fontSize: c.font_size,
    displayUrl: domainOf(siteUrl) || null,
    isDemo: c.ai_mode === "demo",
    createdAt: c.created_at,
  };
}

/**
 * Generate campaign suggestions using Gemini LLM
 */
async function generateCampaignSuggestions(brand, apiKey) {
  if (!apiKey) return demoSuggestions(brand);

  const prompt = `You are a Senior Marketing Director for a brand with the following DNA:
Name: ${brand.name}
Tone: ${brand.tone}
Key Values: ${brand.values}
Summary: ${brand.summary}

Task: Generate 3 distinct social media campaign concepts.

1. EDUCATE: Focus on tips, how-tos, industry insights. Goal: Establish authority and build trust.
2. INSPIRE: Focus on brand story, customer stories, behind-the-scenes, mission. Goal: Create emotional connection.
3. PROMOTE: Focus on product benefits, testimonials, offers, CTAs. Goal: Drive sales/signups.

For each campaign, provide a compelling title (5-7 words) and a brief subtitle (10-15 words) that feels authentic to this specific brand.

Respond ONLY in this exact JSON format, no markdown, no explanation:
{"campaigns":[{"id":1,"angle":"educate","title":"...","subtitle":"..."},{"id":2,"angle":"inspire","title":"...","subtitle":"..."},{"id":3,"angle":"promote","title":"...","subtitle":"..."}]}`;

  const parsed = await generateJson(apiKey, prompt);
  if (!parsed.campaigns?.length) {
    throw new AiError("Gemini did not return any campaign ideas. Please try again.");
  }
  return parsed.campaigns;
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
    const apiKey = resolveGeminiKey(req);

    const existing = db.prepare(`
      SELECT suggestions_json, generated_at, ai_mode
      FROM campaign_suggestions
      WHERE user_id = ?
    `).get(userId);

    // Demo ideas are replaced as soon as there is a key for real ones
    if (existing && !(existing.ai_mode === "demo" && apiKey)) {
      return res.json({
        suggestions: JSON.parse(existing.suggestions_json),
        isDemo: existing.ai_mode === "demo",
        generated: false,
        generated_at: existing.generated_at
      });
    }

    const brand = getBrand(userId);
    if (!brand) {
      // User hasn't completed onboarding
      return res.json({
        suggestions: [],
        generated: false,
        error: "no_brand_dna",
        message: "Please complete onboarding to get personalized campaign suggestions"
      });
    }

    const suggestions = await generateCampaignSuggestions(brand, apiKey);

    // REPLACE: two tabs can ask for the first suggestions at the same time
    const now = new Date().toISOString();
    db.prepare(`
      INSERT OR REPLACE INTO campaign_suggestions (user_id, suggestions_json, generated_at, ai_mode)
      VALUES (?, ?, ?, ?)
    `).run(userId, JSON.stringify(suggestions), now, apiKey ? "gemini" : "demo");

    return res.json({ suggestions, isDemo: !apiKey, generated: true, generated_at: now });
  } catch (err) {
    return sendError(res, err, "GET /suggestions");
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
    return sendError(res, err, "DELETE /suggestions");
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
    const { input, brief } = req.body;

    if (typeof input !== "string" || !input.trim()) {
      return res.status(400).json({ error: "Campaign input is required" });
    }

    const brand = getBrand(userId);
    if (!brand) {
      return res.status(400).json({
        error: "no_brand_dna",
        message: "Please complete onboarding to generate campaigns"
      });
    }

    const apiKey = resolveGeminiKey(req);

    const prompt = `You are a Senior Marketing Director for a brand with the following DNA:
Name: ${brand.name}
Tone: ${brand.tone}
Key Values: ${brand.values}
Summary: ${brand.summary}

Task: Create a social media campaign based on this user input: "${input.trim()}"
${briefPrompt(cleanBrief(brief))}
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

    const generated = apiKey ? await generateJson(apiKey, prompt) : demoCampaign(input.trim(), brand);

    // Validate angle
    const validAngles = ["educate", "inspire", "promote"];
    const angle = validAngles.includes(generated.angle) ? generated.angle : "promote";

    return res.json({
      campaign: {
        name: generated.title || input.trim(),
        description: generated.subtitle || null,
        angle: angle,
        isDemo: !apiKey,
      }
    });

  } catch (err) {
    return sendError(res, err, "POST /campaigns/generate");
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
    const { name, description, angle, isDemo, brief } = req.body;

    if (!name) {
      return res.status(400).json({ error: "Campaign name is required" });
    }

    const validAngles = ["educate", "inspire", "promote"];
    const campaignAngle = validAngles.includes(angle) ? angle : null;

    const now = new Date().toISOString();
    const result = db.prepare(`
      INSERT INTO campaigns (user_id, name, description, angle, status, ai_mode, brief_json, created_at, updated_at)
      VALUES (?, ?, ?, ?, 'draft', ?, ?, ?, ?)
    `).run(userId, name, description || null, campaignAngle, isDemo ? "demo" : null, brief ? JSON.stringify(cleanBrief(brief)) : null, now, now);

    const campaign = db.prepare(`
      SELECT c.id, c.name, c.description, c.angle, c.status, c.ai_mode, c.created_at, c.updated_at,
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
        isDemo: campaign.ai_mode === "demo",
        createdAt: campaign.created_at,
        updatedAt: campaign.updated_at,
      }
    });
  } catch (err) {
    return sendError(res, err, "POST /campaigns");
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
      SELECT c.id, c.name, c.description, c.angle, c.status, c.ai_mode, c.created_at, c.updated_at,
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
        isDemo: c.ai_mode === "demo",
        createdAt: c.created_at,
        updatedAt: c.updated_at,
      }))
    });
  } catch (err) {
    return sendError(res, err, "GET /campaigns");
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
      SELECT * FROM creatives
      WHERE id = ? AND campaign_id = ? AND user_id = ?
    `).get(creativeId, campaignId, userId);

    if (!creative) {
      return res.status(404).json({ error: "Creative not found" });
    }

    return res.json({
      creative: toCreative(creative, getBrand(userId)?.url),
    });
  } catch (err) {
    return sendError(res, err, "GET /campaigns/:campaignId/creatives/:creativeId");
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
 *   "ctaVisible": true,
 *   "brightness": 50,
 *   "fontSize": 32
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
      brightness,
      fontSize,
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

    if (Number.isFinite(brightness)) {
      fields.push("brightness = ?");
      values.push(Math.min(100, Math.max(0, Math.round(brightness))));
    }

    if (Number.isFinite(fontSize)) {
      fields.push("font_size = ?");
      values.push(Math.min(48, Math.max(16, Math.round(fontSize))));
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
      SELECT * FROM creatives
      WHERE id = ? AND campaign_id = ? AND user_id = ?
    `).get(creativeId, campaignId, userId);

    return res.json({
      creative: toCreative(updatedCreative, getBrand(userId)?.url),
    });
  } catch (err) {
    return sendError(res, err, "PATCH /campaigns/:campaignId/creatives/:creativeId");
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

    const brandInfo = brandFor(userId, campaign);
    const apiKey = resolveGeminiKey(req);
    const adType = creative.ad_type;

    // Generate new image using custom prompt if provided
    const usedImages = db.prepare(
      "SELECT COUNT(*) AS n FROM credit_transactions WHERE user_id = ? AND reference_id = ?"
    ).get(userId, `creative_image_${creativeId}`).n + 1;
    const newImageUrl = await generateCreativeImage({
      apiKey,
      brand: brandInfo,
      demoOffset: Number(creativeId) + usedImages,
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

    // Update creative record
    const remainingCredits = db.transaction(() => {
      db.prepare(`
        UPDATE creatives
        SET image_url = ?, show_image = 1, ai_mode = ?
        WHERE id = ? AND campaign_id = ? AND user_id = ?
      `).run(newImageUrl, apiKey ? "gemini" : "demo", creativeId, campaignId, userId);

      return deductCredits(
        userId,
        CREDITS_PER_CREATIVE,
        `creative_image_${creativeId}`,
        `Creative image regeneration`
      );
    })();
    deleteLocalImage(creative.image_url);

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
        isDemo: !apiKey,
        createdAt: creative.created_at,
      },
      creditsRemaining: remainingCredits,
    });
  } catch (err) {
    return sendError(res, err, "POST /campaigns/:campaignId/creatives/:creativeId/image");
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
      SELECT id, name, description, angle, status, ai_mode, created_at, updated_at
      FROM campaigns
      WHERE id = ? AND user_id = ?
    `).get(campaignId, userId);

    if (!campaign) {
      return res.status(404).json({ error: "Campaign not found" });
    }

    // Get creatives for this campaign
    const creatives = db.prepare(`
      SELECT * FROM creatives
      WHERE campaign_id = ? AND user_id = ?
      ORDER BY id DESC
    `).all(campaignId, userId);
    const siteUrl = getBrand(userId)?.url;

    return res.json({
      campaign: {
        id: campaign.id,
        name: campaign.name,
        description: campaign.description,
        angle: campaign.angle,
        status: campaign.status,
        isDemo: campaign.ai_mode === "demo",
        createdAt: campaign.created_at,
        updatedAt: campaign.updated_at,
      },
      creatives: creatives.map((c) => toCreative(c, siteUrl))
    });
  } catch (err) {
    return sendError(res, err, "GET /campaigns/:id");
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
      SELECT id, name, description, angle, brief_json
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

    const brandInfo = brandFor(userId, campaign);
    const brief = campaign.brief_json ? JSON.parse(campaign.brief_json) : null;
    const earlier = db.prepare("SELECT headline, description FROM creatives WHERE campaign_id = ? ORDER BY id DESC").all(campaignId);

    const adSpec = AD_TYPE_SPECS[adType];
    const isGoogleSearch = adType === "google_search";

    // Generate creative content using Gemini
    const apiKey = resolveGeminiKey(req);

    const platformName = adSpec.platform === "instagram" ? "Instagram" : "Google Ads";
    const formatName = adType.replaceAll("_", " ").replace(/\b\w/g, c => c.toUpperCase());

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
Campaign Description: ${campaign.description || brandInfo.summary}
About the brand: ${brandInfo.summary}
${briefPrompt(brief)}
Create compelling ad copy for a ${formatName} ad.
${promptExtra}

IMPORTANT: Respond ONLY with valid JSON, no markdown, no explanation. All required fields must be present.`;

    const generatedContent = apiKey
      ? await generateJson(apiKey, prompt)
      : demoCreative({ campaign, brief, brand: brandInfo, spec: adSpec, isSearch: isGoogleSearch, used: earlier });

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

    // Generate image for non-search ads. If it fails, nothing is saved or charged.
    let imageUrl = null;
    if (!isGoogleSearch) {
      imageUrl = await generateCreativeImage({
        apiKey,
        brand: brandInfo,
        demoOffset: earlier.length,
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
    }

    // Insert creative into database
    const { creativeId, remainingCredits } = db.transaction(() => {
      const insertResult = db.prepare(`
        INSERT INTO creatives (
          campaign_id, user_id, ad_type, platform, aspect_ratio,
          headline, description, cta_text, image_url, extra_headlines_json, extra_descriptions_json,
          show_image, show_headline, show_description, show_cta, ai_mode
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
        ctaText && brief?.includeCta !== false ? 1 : 0,
        apiKey ? "gemini" : "demo"
      );

      const creativeId = insertResult.lastInsertRowid;

      // Deduct credit after successful generation
      const remainingCredits = deductCredits(
        userId,
        CREDITS_PER_CREATIVE,
        `creative_${creativeId}`,
        `Creative generation: ${formatName}`
      );
      return { creativeId, remainingCredits };
    })();

    // Update campaign's updated_at timestamp
    db.prepare(`UPDATE campaigns SET updated_at = ? WHERE id = ?`)
      .run(new Date().toISOString(), campaignId);

    return res.status(201).json({
      creative: toCreative(db.prepare("SELECT * FROM creatives WHERE id = ?").get(creativeId), brandInfo.url),
      creditsRemaining: remainingCredits,
    });

  } catch (err) {
    return sendError(res, err, "POST /campaigns/:id/creatives");
  }
});

export default router;
