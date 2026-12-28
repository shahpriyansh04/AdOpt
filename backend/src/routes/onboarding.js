import { Router } from "express";
import { getDb } from "../lib/db.js";
import { runScrapeJob } from "../services/scraper/playwrightScrape.js";
import { runInstagramScrape, getExistingWebsiteDna } from "../services/scraper/instagramScrape.js";
import { requireAuth } from "../middleware/auth.js";
import { resolveGeminiKey } from "../lib/gemini.js";
import { assertPublicUrl } from "../lib/net.js";
import { brandNameFrom } from "../services/brand.js";

const router = Router();

// URL validation regex as per spec
const URL_REGEX = /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,24}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/;

/**
 * Normalize URL:
 * - Prepend https:// if no protocol
 * - Remove trailing slash
 * - Lowercase protocol and host
 */
function normalizeUrl(rawUrl) {
  let url = rawUrl.trim();
  
  // Prepend https:// if missing protocol
  if (!/^https?:\/\//i.test(url)) {
    url = "https://" + url;
  }
  
  // Remove trailing slash
  url = url.replace(/\/+$/, "");
  
  return url;
}

/**
 * Generate a unique job ID
 */
function generateJobId() {
  const timestamp = Date.now();
  const rand = Math.random().toString(36).substring(2, 8);
  return `job_${timestamp}_${rand}_scrape`;
}

/**
 * POST /api/v1/onboarding/initiate
 * 
 * Request body:
 * {
 *   "client_timestamp": "2026-01-20T12:00:00Z",
 *   "url": "https://example.com",
 *   "options": {
 *     "device_emulation": "desktop",
 *     "timeout_ms": 30000
 *   }
 * }
 * 
 * Response:
 * {
 *   "status": "queued",
 *   "job_id": "job_8841_scrape",
 *   "queue_position": 1,
 *   "estimated_time_ms": 15000
 * }
 */
router.post("/initiate", requireAuth, async (req, res) => {
  try {
    const { url: rawUrl, options = {} } = req.body || {};
    const userId = req.user.id;
    
    if (!rawUrl) {
      return res.status(400).json({ error: "url is required" });
    }
    
    // Normalize URL
    const normalizedUrl = normalizeUrl(rawUrl);
    
    // Validate URL format
    if (!URL_REGEX.test(normalizedUrl)) {
      return res.status(400).json({ 
        error: "Invalid URL format",
        normalized_url: normalizedUrl
      });
    }
    
    try {
      await assertPublicUrl(normalizedUrl);
    } catch (err) {
      return res.status(400).json({
        error: err.code === "EBLOCKED"
          ? "Please enter the address of a public website."
          : "We could not find this website. Check the address and try again."
      });
    }

    const db = getDb();
    const jobId = generateJobId();
    const now = new Date().toISOString();
    
    // Insert into scrape_jobs with user_id
    db.prepare(`
      INSERT INTO scrape_jobs (job_id, url, normalized_url, status, queue_position, estimated_time_ms, user_id, created_at, updated_at)
      VALUES (?, ?, ?, 'queued', 1, 15000, ?, ?, ?)
    `).run(jobId, rawUrl, normalizedUrl, userId, now, now);
    
    // Insert into brand_dna with user_id
    db.prepare(`
      INSERT INTO brand_dna (job_id, url, normalized_url, status, user_id, created_at, updated_at)
      VALUES (?, ?, ?, 'queued', ?, ?, ?)
    `).run(jobId, rawUrl, normalizedUrl, userId, now, now);
    
    // Respond immediately
    res.status(202).json({
      status: "queued",
      job_id: jobId,
      queue_position: 1,
      estimated_time_ms: 15000
    });
    
    // Start async scrape (fire-and-forget, no await)
    const scrapeOptions = {
      deviceEmulation: options.device_emulation || "desktop",
      timeoutMs: Math.min(Number(options.timeout_ms) || 30000, 60000),
      apiKey: resolveGeminiKey(req)
    };
    
    runScrapeJob(jobId, normalizedUrl, scrapeOptions).catch(err => {
      console.error(`Scrape job ${jobId} failed:`, err.message);
    });
    
  } catch (err) {
    console.error("POST /initiate error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * GET /api/v1/onboarding/status/:job_id
 * 
 * Response:
 * {
 *   "job_id": "job_8841_scrape",
 *   "status": "success" | "running" | "queued" | "failed",
 *   "url": "https://example.com",
 *   "error": null | { ... },
 *   "brand_dna": { ... } // only if status === "success"
 * }
 */
router.get("/status/:job_id", requireAuth, async (req, res) => {
  try {
    const { job_id } = req.params;
    const userId = req.user.id;
    
    if (!job_id) {
      return res.status(400).json({ error: "job_id is required" });
    }
    
    const db = getDb();
    
    // Get job status and verify ownership
    const job = db.prepare(`
      SELECT job_id, url, normalized_url, status, error_json, user_id, created_at, updated_at
      FROM scrape_jobs
      WHERE job_id = ? AND user_id = ?
    `).get(job_id, userId);
    
    if (!job) {
      return res.status(404).json({ error: "Job not found" });
    }
    
    const response = {
      job_id: job.job_id,
      status: job.status,
      url: job.url,
      normalized_url: job.normalized_url,
      created_at: job.created_at,
      updated_at: job.updated_at,
      error: job.error_json ? JSON.parse(job.error_json) : null
    };
    
    // If successful, include brand_dna
    if (job.status === "success") {
      const brandDna = db.prepare(`
        SELECT meta_json, visual_candidates_json, computed_styles_json, palette_json,
               summary, tagline, tone_json, values_json, aesthetic_json, all_images_json, pages_crawled,
               instagram_username, instagram_posts, instagram_dna, overall_dna, instagram_status, ai_mode
        FROM brand_dna
        WHERE job_id = ?
      `).get(job_id);
      
      if (brandDna) {
        response.brand_dna = {
          ai_mode: brandDna.ai_mode || "gemini",
          meta: brandDna.meta_json ? JSON.parse(brandDna.meta_json) : null,
          visual_candidates: brandDna.visual_candidates_json ? JSON.parse(brandDna.visual_candidates_json) : null,
          computed_styles: brandDna.computed_styles_json ? JSON.parse(brandDna.computed_styles_json) : null,
          palette: brandDna.palette_json ? JSON.parse(brandDna.palette_json) : null,
          summary: brandDna.summary || null,
          tagline: brandDna.tagline || null,
          tone: brandDna.tone_json ? JSON.parse(brandDna.tone_json) : null,
          values: brandDna.values_json ? JSON.parse(brandDna.values_json) : null,
          aesthetic: brandDna.aesthetic_json ? JSON.parse(brandDna.aesthetic_json) : null,
          all_images: brandDna.all_images_json ? JSON.parse(brandDna.all_images_json) : null,
          pages_crawled: brandDna.pages_crawled ? JSON.parse(brandDna.pages_crawled) : null,
          // Instagram fields
          instagram_username: brandDna.instagram_username || null,
          instagram_posts: brandDna.instagram_posts ? JSON.parse(brandDna.instagram_posts) : null,
          instagram_dna: brandDna.instagram_dna ? JSON.parse(brandDna.instagram_dna) : null,
          instagram_status: brandDna.instagram_status || null,
          // Overall DNA (combined)
          overall_dna: brandDna.overall_dna ? JSON.parse(brandDna.overall_dna) : null
        };
      }
    }
    
    return res.json(response);
    
  } catch (err) {
    console.error("GET /status/:job_id error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * GET /api/v1/onboarding/brand-dna/:job_id
 * 
 * Returns full brand DNA data for a completed job
 */
router.get("/brand-dna/:job_id", requireAuth, async (req, res) => {
  try {
    const { job_id } = req.params;
    const userId = req.user.id;
    
    if (!job_id) {
      return res.status(400).json({ error: "job_id is required" });
    }
    
    const db = getDb();
    
    // Verify ownership
    const brandDna = db.prepare(`
      SELECT * FROM brand_dna WHERE job_id = ? AND user_id = ?
    `).get(job_id, userId);
    
    if (!brandDna) {
      return res.status(404).json({ error: "Brand DNA not found" });
    }
    
    const meta = brandDna.meta_json ? JSON.parse(brandDna.meta_json) : null;

    return res.json({
      ai_mode: brandDna.ai_mode || "gemini",
      job_id: brandDna.job_id,
      brand_name: brandNameFrom(meta, brandDna.normalized_url),
      url: brandDna.url,
      normalized_url: brandDna.normalized_url,
      status: brandDna.status,
      meta,
      visual_candidates: brandDna.visual_candidates_json ? JSON.parse(brandDna.visual_candidates_json) : null,
      computed_styles: brandDna.computed_styles_json ? JSON.parse(brandDna.computed_styles_json) : null,
      palette: brandDna.palette_json ? JSON.parse(brandDna.palette_json) : null,
      summary: brandDna.summary || null,
      tagline: brandDna.tagline || null,
      tone: brandDna.tone_json ? JSON.parse(brandDna.tone_json) : null,
      values: brandDna.values_json ? JSON.parse(brandDna.values_json) : null,
      aesthetic: brandDna.aesthetic_json ? JSON.parse(brandDna.aesthetic_json) : null,
      all_images: brandDna.all_images_json ? JSON.parse(brandDna.all_images_json) : null,
      pages_crawled: brandDna.pages_crawled ? JSON.parse(brandDna.pages_crawled) : null,
      // Instagram fields
      instagram_username: brandDna.instagram_username || null,
      instagram_posts: brandDna.instagram_posts ? JSON.parse(brandDna.instagram_posts) : null,
      instagram_dna: brandDna.instagram_dna ? JSON.parse(brandDna.instagram_dna) : null,
      instagram_status: brandDna.instagram_status || null,
      // Overall DNA (combined)
      overall_dna: brandDna.overall_dna ? JSON.parse(brandDna.overall_dna) : null,
      created_at: brandDna.created_at,
      updated_at: brandDna.updated_at
    });
    
  } catch (err) {
    console.error("GET /brand-dna/:job_id error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * GET /api/v1/onboarding/user-status
 * 
 * Check if the authenticated user has existing brand_dna data
 * 
 * Response:
 * {
 *   "has_data": boolean,
 *   "job_id": string | null,
 *   "url": string | null,
 *   "status": string | null
 * }
 */
router.get("/user-status", requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const db = getDb();
    
    // Find the user's most recent successful brand_dna job
    const brandDna = db.prepare(`
      SELECT job_id, url, normalized_url, status
      FROM brand_dna
      WHERE user_id = ? AND status = 'success'
      ORDER BY updated_at DESC
      LIMIT 1
    `).get(userId);
    
    if (brandDna) {
      return res.json({
        has_data: true,
        job_id: brandDna.job_id,
        url: brandDna.url,
        normalized_url: brandDna.normalized_url,
        status: brandDna.status
      });
    }
    
    // Check if there's a job in progress
    const pendingJob = db.prepare(`
      SELECT job_id, url, normalized_url, status
      FROM brand_dna
      WHERE user_id = ? AND status IN ('queued', 'running')
      ORDER BY created_at DESC
      LIMIT 1
    `).get(userId);
    
    if (pendingJob) {
      return res.json({
        has_data: false,
        pending_job: {
          job_id: pendingJob.job_id,
          url: pendingJob.url,
          status: pendingJob.status
        }
      });
    }
    
    return res.json({
      has_data: false,
      job_id: null,
      url: null,
      status: null
    });
    
  } catch (err) {
    console.error("GET /user-status error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Instagram username validation regex
const INSTAGRAM_USERNAME_REGEX = /^[A-Za-z0-9._]{1,30}$/;

/**
 * POST /api/v1/onboarding/instagram
 * 
 * Trigger Instagram scraping for an existing brand DNA job
 * 
 * Request body:
 * {
 *   "job_id": "job_xxx_scrape",
 *   "instagram_username": "username"
 * }
 * 
 * Response:
 * {
 *   "status": "running",
 *   "job_id": "job_xxx_scrape",
 *   "instagram_username": "username"
 * }
 */
router.post("/instagram", requireAuth, async (req, res) => {
  try {
    const { job_id, instagram_username } = req.body || {};
    const userId = req.user.id;
    
    if (!job_id) {
      return res.status(400).json({ error: "job_id is required" });
    }
    
    if (!instagram_username) {
      return res.status(400).json({ error: "instagram_username is required" });
    }
    
    // Clean and validate username
    const cleanUsername = instagram_username.replace(/^@/, '').trim().toLowerCase();
    
    if (!INSTAGRAM_USERNAME_REGEX.test(cleanUsername)) {
      return res.status(400).json({ 
        error: "Invalid Instagram username format",
        details: "Username must be 1-30 characters and contain only letters, numbers, periods, and underscores"
      });
    }
    
    const db = getDb();
    
    // Verify job exists and belongs to user
    const brandDna = db.prepare(`
      SELECT job_id, status, instagram_status
      FROM brand_dna
      WHERE job_id = ? AND user_id = ?
    `).get(job_id, userId);
    
    if (!brandDna) {
      return res.status(404).json({ error: "Job not found" });
    }
    
    // Check if website scrape is complete
    if (brandDna.status !== 'success') {
      return res.status(400).json({ 
        error: "Website scrape must be completed first",
        website_status: brandDna.status
      });
    }
    
    // Check if Instagram scrape is already running
    if (brandDna.instagram_status === 'running') {
      return res.status(409).json({ 
        error: "Instagram scrape already in progress",
        instagram_status: brandDna.instagram_status
      });
    }
    
    // Respond immediately
    res.status(202).json({
      status: "running",
      job_id: job_id,
      instagram_username: cleanUsername
    });
    
    // Get existing website DNA for overall DNA generation
    const existingWebsiteDna = getExistingWebsiteDna(job_id);
    
    // Start async Instagram scrape (fire-and-forget)
    runInstagramScrape(job_id, cleanUsername, existingWebsiteDna, resolveGeminiKey(req)).catch(err => {
      console.error(`Instagram scrape for ${job_id} failed:`, err.message);
    });
    
  } catch (err) {
    console.error("POST /instagram error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
