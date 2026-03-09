import { chromium } from "playwright";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { getDb } from "../../lib/db.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Path to Instagram cookies file (place in backend folder)
const COOKIES_FILE_PATH = path.resolve(__dirname, "../../../instagram-cookies.json");

// Configuration
const MAX_POSTS_TO_FETCH = 25;
const SCROLL_DELAY_MS = 1500;
const MAX_SCROLLS = 8;

// List of mobile user agents (Instagram works better with mobile)
const MOBILE_USER_AGENTS = [
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (Linux; Android 13; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
];

function getRandomUserAgent() {
  return MOBILE_USER_AGENTS[Math.floor(Math.random() * MOBILE_USER_AGENTS.length)];
}

/**
 * Load Instagram cookies from file
 * Converts cookies from browser extension format to Playwright format
 */
function loadInstagramCookies() {
  try {
    if (!fs.existsSync(COOKIES_FILE_PATH)) {
      console.log("[Instagram] No cookies file found at:", COOKIES_FILE_PATH);
      return null;
    }
    
    const cookiesRaw = fs.readFileSync(COOKIES_FILE_PATH, "utf-8");
    const cookies = JSON.parse(cookiesRaw);
    
    // Convert from browser extension format to Playwright format
    const playwrightCookies = cookies.map(cookie => {
      // Handle different cookie export formats
      const pwCookie = {
        name: cookie.name,
        value: cookie.value,
        domain: cookie.domain || ".instagram.com",
        path: cookie.path || "/",
        secure: cookie.secure !== false,
        httpOnly: cookie.httpOnly || false,
      };
      
      // Handle expiration - Playwright uses expires (Unix timestamp in seconds)
      if (cookie.expirationDate) {
        pwCookie.expires = cookie.expirationDate;
      } else if (cookie.expires) {
        // Some formats use expires as timestamp or date string
        if (typeof cookie.expires === "number") {
          pwCookie.expires = cookie.expires;
        }
      }
      
      // Handle sameSite
      if (cookie.sameSite) {
        const sameSiteMap = {
          "no_restriction": "None",
          "unspecified": "Lax",
          "lax": "Lax", 
          "strict": "Strict",
          "None": "None",
          "Lax": "Lax",
          "Strict": "Strict"
        };
        pwCookie.sameSite = sameSiteMap[cookie.sameSite] || "Lax";
      } else {
        pwCookie.sameSite = "Lax";
      }
      
      return pwCookie;
    });
    
    console.log(`[Instagram] Loaded ${playwrightCookies.length} cookies from file`);
    return playwrightCookies;
  } catch (error) {
    console.error("[Instagram] Error loading cookies:", error.message);
    return null;
  }
}

/**
 * Dismiss "Open in app" popup if present
 */
async function dismissAppPopup(page, jobId) {
  try {
    // First try using page.evaluate to click dismiss buttons
    const dismissed = await page.evaluate(() => {
      // Target the specific Instagram close button div with these class patterns
      // The close button is typically in a div with classes like _ab8w _ab94 _ab99 etc.
      const closeButtonSelectors = [
        // SVG with aria-label="Close" - most reliable
        'svg[aria-label="Close"]',
        // Role button containing close SVG (new Instagram UI)
        'div[role="button"] svg[aria-label="Close"]',
        'div.xo2ifbc svg[aria-label="Close"]',
        'div.x1i10hfl[role="button"]',
        // Specific Instagram close button classes (older UI)
        'div._ab8w._ab94._ab99._ab9f._ab9m._ab9p._ab9z._aba9._abch._abck',
        'div[class*="_abck"]',
        'div[class*="_ab8w"][class*="_ab94"]',
        // SVG close icon container
        'div[class*="_ab8w"] svg',
        'div[class*="_abck"] svg',
        // Generic close patterns
        '[aria-label="Close"]',
        '[aria-label="Dismiss"]',
        'button[aria-label="Close"]',
      ];
      
      for (const selector of closeButtonSelectors) {
        try {
          const el = document.querySelector(selector);
          if (el) {
            // If it's an SVG, find the clickable parent (role="button" or closest div)
            let clickTarget = el;
            if (el.tagName === 'svg' || el.tagName === 'SVG') {
              // First try to find a parent with role="button"
              clickTarget = el.closest('[role="button"]') || el.closest('div');
            }
            if (clickTarget) {
              clickTarget.click();
              return `selector: ${selector}`;
            }
          }
        } catch (e) {
          // Continue to next selector
        }
      }
      
      // Specifically look for the Close SVG and click its button parent
      const closeSvg = document.querySelector('svg[aria-label="Close"]');
      if (closeSvg) {
        const buttonParent = closeSvg.closest('[role="button"]');
        if (buttonParent) {
          buttonParent.click();
          return 'close-svg-button-parent';
        }
        // Fallback to any parent div
        const divParent = closeSvg.closest('div');
        if (divParent) {
          divParent.click();
          return 'close-svg-div-parent';
        }
      }
      
      // Look for buttons with dismiss-like text
      const buttons = document.querySelectorAll('button');
      for (const btn of buttons) {
        const text = (btn.textContent || '').toLowerCase().trim();
        if (text === 'not now' || text === 'cancel' || text === 'close' || text === 'x') {
          btn.click();
          return 'button-text';
        }
      }

      // Try to find any clickable element that looks like a close button (X icon)
      const allDivs = document.querySelectorAll('div');
      for (const div of allDivs) {
        const style = window.getComputedStyle(div);
        const rect = div.getBoundingClientRect();
        // Look for small clickable divs in the top-right area that might be close buttons
        if (rect.width > 20 && rect.width < 80 && rect.height > 20 && rect.height < 80) {
          const svg = div.querySelector('svg');
          if (svg) {
            // Check if SVG has a path that looks like an X (close icon)
            const paths = svg.querySelectorAll('path, line');
            if (paths.length > 0) {
              div.click();
              return 'svg-close-div';
            }
          }
        }
      }

      // Try to find dialog and dismiss it
      const dialog = document.querySelector('[role="dialog"], [role="alertdialog"]');
      if (dialog) {
        const dialogButtons = dialog.querySelectorAll('button, div[role="button"]');
        for (const btn of dialogButtons) {
          const text = (btn.textContent || '').toLowerCase().trim();
          if (text.includes('not now') || text.includes('cancel') || text === 'x' || text === '') {
            // Empty text might be an icon-only close button
            const hasSvg = btn.querySelector('svg');
            if (hasSvg || text.includes('not now') || text.includes('cancel')) {
              btn.click();
              return 'dialog-button';
            }
          }
        }
        
        // Try clicking any div with SVG inside the dialog
        const divsWithSvg = dialog.querySelectorAll('div > svg');
        for (const svg of divsWithSvg) {
          svg.parentElement.click();
          return 'dialog-svg-parent';
        }
      }

      return null;
    });

    if (dismissed) {
      console.log(`[${jobId}] Dismissed app popup via ${dismissed}`);
      await page.waitForTimeout(500);
      return true;
    }

    // Also try Playwright's locator-based approach for "Not Now" button
    try {
      const notNowButton = page.getByRole('button', { name: /not now/i });
      if (await notNowButton.isVisible({ timeout: 500 })) {
        await notNowButton.click();
        console.log(`[${jobId}] Dismissed app popup via Playwright locator`);
        await page.waitForTimeout(500);
        return true;
      }
    } catch {
      // Button not found via locator
    }
    
    // Try clicking at the specific coordinates where close button typically appears
    // This is a fallback for when selectors don't work
    try {
      // The close button is often in the top-right of a centered modal
      // Try clicking a few common positions
      const viewport = page.viewportSize();
      if (viewport) {
        // Try clicking near top-right of a centered modal (approximately)
        await page.mouse.click(viewport.width - 50, 50);
        console.log(`[${jobId}] Attempted coordinate click for popup dismiss`);
        await page.waitForTimeout(300);
      }
    } catch {
      // Coordinate click failed
    }

    return false;
  } catch (e) {
    console.log(`[${jobId}] Error in dismissAppPopup:`, e.message);
    return false;
  }
}

/**
 * Update brand_dna table with Instagram data
 */
function updateInstagramData(jobId, data) {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(`
    UPDATE brand_dna 
    SET instagram_username = ?,
        instagram_posts = ?,
        instagram_dna = ?,
        overall_dna = ?,
        instagram_status = ?,
        updated_at = ?
    WHERE job_id = ?
  `).run(
    data.username || null,
    data.posts ? JSON.stringify(data.posts) : null,
    data.instagramDna ? JSON.stringify(data.instagramDna) : null,
    data.overallDna ? JSON.stringify(data.overallDna) : null,
    data.status || 'success',
    now,
    jobId
  );
}

/**
 * Generate Instagram-specific brand insights using LLM
 */
async function generateInstagramInsights(username, posts, profileBio) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.warn("GEMINI_API_KEY not set, skipping Instagram LLM insights");
    return null;
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

    // Build corpus from posts
    const captions = posts
      .filter(p => p.caption)
      .map(p => p.caption)
      .slice(0, 20);

    const hashtags = posts
      .flatMap(p => (p.caption || "").match(/#[\w]+/g) || [])
      .filter((v, i, a) => a.indexOf(v) === i)
      .slice(0, 30);

    const captionsText = captions.join("\n\n---\n\n");
    const hashtagsText = hashtags.join(", ");

    const prompt = `Analyze this Instagram account's content and generate brand insights.

Instagram Username: @${username}
${profileBio ? `Bio: ${profileBio}` : ''}

Recent Post Captions (${captions.length} posts):
${captionsText.substring(0, 3000)}

Frequently Used Hashtags:
${hashtagsText}

Based on this Instagram content, provide:

1. **summary**: A single sentence (max 20 words) describing what this account/brand is about based on their Instagram presence.
2. **tagline**: A catchy slogan (exactly 5-7 words) that captures their Instagram brand essence.
3. **tone**: Exactly 2 adjectives that describe their Instagram communication style/voice.
4. **values**: Exactly 3 keywords representing their core values or focus areas shown on Instagram.
5. **aesthetic**: Exactly 2 adjectives describing their visual/content style on Instagram.
6. **topics**: Top 5 main topics or themes they post about.

Respond ONLY in this exact JSON format, no markdown, no explanation:
{"summary": "...", "tagline": "...", "tone": ["adj1", "adj2"], "values": ["value1", "value2", "value3"], "aesthetic": ["adj1", "adj2"], "topics": ["topic1", "topic2", "topic3", "topic4", "topic5"]}`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text().trim();

    // Parse JSON response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const insights = JSON.parse(jsonMatch[0]);
      console.log("Instagram LLM Insights generated:", insights);
      return insights;
    }

    console.warn("Could not parse Instagram LLM response:", text);
    return null;
  } catch (err) {
    console.error("Instagram LLM insights generation error:", err);
    return null;
  }
}

/**
 * Generate Overall DNA by combining Website and Instagram insights via LLM
 */
async function generateOverallDna(websiteDna, instagramDna, websiteText, instagramCaptions) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.warn("GEMINI_API_KEY not set, skipping Overall DNA generation");
    return null;
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

    const prompt = `You are combining brand insights from two sources: a Website and an Instagram account for the SAME brand.
Create a unified, consolidated brand DNA that represents the complete brand identity.

=== WEBSITE BRAND DNA ===
Summary: ${websiteDna?.summary || 'Not available'}
Tagline: ${websiteDna?.tagline || 'Not available'}
Tone: ${websiteDna?.tone?.join(', ') || 'Not available'}
Values: ${websiteDna?.values?.join(', ') || 'Not available'}
Aesthetic: ${websiteDna?.aesthetic?.join(', ') || 'Not available'}

Website Content Excerpt:
${(websiteText || '').substring(0, 1500)}

=== INSTAGRAM BRAND DNA ===
Summary: ${instagramDna?.summary || 'Not available'}
Tagline: ${instagramDna?.tagline || 'Not available'}
Tone: ${instagramDna?.tone?.join(', ') || 'Not available'}
Values: ${instagramDna?.values?.join(', ') || 'Not available'}
Aesthetic: ${instagramDna?.aesthetic?.join(', ') || 'Not available'}
Topics: ${instagramDna?.topics?.join(', ') || 'Not available'}

Instagram Captions Excerpt:
${(instagramCaptions || '').substring(0, 1500)}

=== INSTRUCTIONS ===
Combine these into a single unified brand DNA. Where there's overlap, emphasize it. Where there's differences, find the common thread. Prioritize consistency and authenticity.

Provide:
1. **summary**: A single sentence (max 25 words) describing the complete brand identity.
2. **tagline**: A catchy slogan (exactly 5-7 words) that captures their unified brand essence.
3. **tone**: Exactly 2-3 adjectives that best describe their overall communication style.
4. **values**: Exactly 3-4 keywords representing their core values (combine from both sources).
5. **aesthetic**: Exactly 2-3 adjectives describing their overall visual/brand style.

Respond ONLY in this exact JSON format, no markdown, no explanation:
{"summary": "...", "tagline": "...", "tone": ["adj1", "adj2"], "values": ["value1", "value2", "value3"], "aesthetic": ["adj1", "adj2"], "sources": {"website": true, "instagram": true}}`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text().trim();

    // Parse JSON response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const insights = JSON.parse(jsonMatch[0]);
      console.log("Overall DNA generated:", insights);
      return insights;
    }

    console.warn("Could not parse Overall DNA LLM response:", text);
    return null;
  } catch (err) {
    console.error("Overall DNA generation error:", err);
    return null;
  }
}

/**
 * Extract posts from Instagram profile page
 */
async function extractPostsFromPage(page) {
  return await page.evaluate(() => {
    const posts = [];
    const seenShortcodes = new Set();
    
    // Helper to add a post if not already seen
    const addPost = (href, imgSrc) => {
      const shortcodeMatch = href.match(/\/(?:p|reel)\/([A-Za-z0-9_-]+)/);
      if (!shortcodeMatch) return;
      
      const shortcode = shortcodeMatch[1];
      if (seenShortcodes.has(shortcode)) return;
      seenShortcodes.add(shortcode);
      
      posts.push({
        shortcode,
        url: `https://www.instagram.com${href}`,
        thumbnail: imgSrc || null,
        caption: null,
        taken_at: null,
        media_urls: imgSrc ? [imgSrc] : []
      });
    };

    // Strategy 1: Find all links to posts/reels anywhere on the page
    const allPostLinks = document.querySelectorAll('a[href*="/p/"], a[href*="/reel/"]');
    console.log('[IG Scraper] Found', allPostLinks.length, 'post links on page');
    
    for (const link of allPostLinks) {
      const href = link.getAttribute('href');
      if (!href) continue;
      
      // Skip non-post URLs (like /p/profile or similar)
      if (!href.match(/\/(?:p|reel)\/[A-Za-z0-9_-]+\/?$/)) continue;
      
      const img = link.querySelector('img');
      const imgSrc = img?.src || img?.getAttribute('srcset')?.split(',')[0]?.trim()?.split(' ')[0];
      addPost(href, imgSrc);
    }

    // Strategy 2: Look inside the new Instagram grid structure (div._ac7v)
    if (posts.length === 0) {
      const gridContainer = document.querySelector('div._ac7v, article div._ac7v');
      if (gridContainer) {
        const gridLinks = gridContainer.querySelectorAll('a[href*="/p/"], a[href*="/reel/"]');
        console.log('[IG Scraper] Found', gridLinks.length, 'links in grid container');
        
        for (const link of gridLinks) {
          const href = link.getAttribute('href');
          if (!href) continue;
          
          const img = link.querySelector('img');
          const imgSrc = img?.src;
          addPost(href, imgSrc);
        }
      }
    }

    // Strategy 3: Look for post containers with specific classes
    if (posts.length === 0) {
      const postContainers = document.querySelectorAll('div.x1lliihq.x1n2onr6');
      console.log('[IG Scraper] Found', postContainers.length, 'post containers');
      
      for (const container of postContainers) {
        const link = container.querySelector('a[href*="/p/"], a[href*="/reel/"]');
        if (!link) continue;
        
        const href = link.getAttribute('href');
        if (!href) continue;
        
        const img = container.querySelector('img');
        const imgSrc = img?.src;
        addPost(href, imgSrc);
      }
    }

    // Strategy 4: Try article elements (older structure)
    if (posts.length === 0) {
      const articleLinks = document.querySelectorAll('article a[href*="/p/"], article a[href*="/reel/"]');
      console.log('[IG Scraper] Found', articleLinks.length, 'article links');
      
      for (const link of articleLinks) {
        const href = link.getAttribute('href');
        if (!href) continue;
        
        const img = link.querySelector('img');
        const imgSrc = img?.src;
        addPost(href, imgSrc);
      }
    }

    // Strategy 5: Find all images that might be post thumbnails
    if (posts.length === 0) {
      const allImages = document.querySelectorAll('main img');
      console.log('[IG Scraper] Found', allImages.length, 'images in main');
      
      for (const img of allImages) {
        // Walk up to find parent link
        let parent = img.parentElement;
        while (parent && parent.tagName !== 'A' && parent.tagName !== 'BODY') {
          parent = parent.parentElement;
        }
        
        if (parent && parent.tagName === 'A') {
          const href = parent.getAttribute('href');
          if (href && (href.includes('/p/') || href.includes('/reel/'))) {
            addPost(href, img.src);
          }
        }
      }
    }

    console.log('[IG Scraper] Total posts extracted:', posts.length);
    return posts;
  });
}

/**
 * Extract profile info from page
 */
async function extractProfileInfo(page) {
  return await page.evaluate(() => {
    // Try multiple selectors for bio
    const bioSelectors = [
      'header section > div:last-child',
      '[data-testid="user-bio"]',
      'header span',
      'main header div > span'
    ];

    let bio = null;
    for (const sel of bioSelectors) {
      const el = document.querySelector(sel);
      if (el && el.textContent && el.textContent.length > 10 && el.textContent.length < 500) {
        bio = el.textContent.trim();
        break;
      }
    }

    // Try to get follower count
    const statsText = document.body.innerText;
    const followersMatch = statsText.match(/([\d,.]+[KMB]?)\s*(?:followers|Followers)/i);
    const postsMatch = statsText.match(/([\d,.]+)\s*(?:posts|Posts)/i);

    // Get profile name
    const nameEl = document.querySelector('header h2, header h1, [data-testid="user-name"]');
    const name = nameEl?.textContent?.trim() || null;

    return {
      bio,
      name,
      followersCount: followersMatch ? followersMatch[1] : null,
      postsCount: postsMatch ? postsMatch[1] : null
    };
  });
}

/**
 * Extract caption from individual post page
 */
async function extractPostCaption(page) {
  return await page.evaluate(() => {
    // Multiple selectors for caption
    const captionSelectors = [
      'article div > span',
      '[data-testid="post-comment-root"] span',
      'article ul li span',
      'main article span'
    ];

    for (const sel of captionSelectors) {
      const elements = document.querySelectorAll(sel);
      for (const el of elements) {
        const text = el.textContent?.trim();
        // Caption is usually longer and contains the post content
        if (text && text.length > 20 && text.length < 2200) {
          // Skip if it looks like a username or timestamp
          if (text.match(/^\d+[hdwmy]\s*$/i)) continue;
          if (text.match(/^@[\w.]+$/)) continue;
          return text;
        }
      }
    }
    return null;
  });
}

/**
 * Main Instagram scrape function
 */
export async function runInstagramScrape(jobId, username, existingWebsiteDna = null) {
  let browser = null;

  // Clean username
  username = username.replace(/^@/, '').trim().toLowerCase();

  console.log(`[${jobId}] Starting Instagram scrape for @${username}`);

  // Update status to running
  updateInstagramData(jobId, { username, status: 'running' });

  try {
    // Launch browser with mobile viewport
    browser = await chromium.launch({
      headless: false,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-blink-features=AutomationControlled",
        "--disable-web-security",
        "--disable-dev-shm-usage",
      ]
    });

    const context = await browser.newContext({
      userAgent: getRandomUserAgent(),
      viewport: { width: 430, height: 932 }, // iPhone 14 Pro Max
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
      locale: "en-US",
    });

    // Load Instagram cookies if available
    const cookies = loadInstagramCookies();
    if (cookies && cookies.length > 0) {
      try {
        await context.addCookies(cookies);
        console.log(`[${jobId}] Added ${cookies.length} Instagram cookies to browser context`);
      } catch (cookieError) {
        console.error(`[${jobId}] Error adding cookies:`, cookieError.message);
      }
    } else {
      console.log(`[${jobId}] No Instagram cookies available - scraping as logged-out user`);
    }

    const page = await context.newPage();

    // Add evasion
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
    });

    // Navigate to profile
    const profileUrl = `https://www.instagram.com/${username}/`;
    console.log(`[${jobId}] Navigating to ${profileUrl}`);

    const response = await page.goto(profileUrl, {
      waitUntil: "domcontentloaded",
      timeout: 30000
    });

    // Wait for content to load
    await page.waitForTimeout(2000);

    // Dismiss "Open in app" popup if present
    console.log(`[${jobId}] Checking for app open popup...`);
    
    // Try multiple times to dismiss the popup
    for (let attempt = 0; attempt < 3; attempt++) {
      const dismissed = await dismissAppPopup(page, jobId);
      if (dismissed) {
        console.log(`[${jobId}] Popup dismissed on attempt ${attempt + 1}`);
        break;
      }
      await page.waitForTimeout(500);
    }
    
    // Wait a bit more after potential popup dismissal
    await page.waitForTimeout(1000);

    // Check for errors
    const pageContent = await page.content();
    const pageText = await page.evaluate(() => document.body.innerText);

    // Check for private account
    if (pageText.includes("This account is private") || pageText.includes("This Account is Private")) {
      console.log(`[${jobId}] Account @${username} is private`);
      updateInstagramData(jobId, {
        username,
        status: 'failed',
        instagramDna: { error: 'Account is private' }
      });
      throw new Error("Instagram account is private");
    }

    // Check for non-existent account
    if (pageText.includes("Sorry, this page isn't available") ||
      pageText.includes("Page Not Found") ||
      response?.status() === 404) {
      console.log(`[${jobId}] Account @${username} not found`);
      updateInstagramData(jobId, {
        username,
        status: 'failed',
        instagramDna: { error: 'Account not found' }
      });
      throw new Error("Instagram account not found");
    }

    // Check for login wall
    if (pageContent.includes("Log in") && pageContent.includes("Sign up") &&
      !pageContent.includes('article') && !pageContent.includes('posts')) {
      console.log(`[${jobId}] Instagram login wall detected`);
      updateInstagramData(jobId, {
        username,
        status: 'failed',
        instagramDna: { error: 'Instagram requires login to view this profile' }
      });
      throw new Error("Instagram login wall - cannot scrape without authentication");
    }

    // Extract profile info
    const profileInfo = await extractProfileInfo(page);
    console.log(`[${jobId}] Profile info:`, profileInfo);

    // Wait for posts grid to load
    console.log(`[${jobId}] Waiting for posts to load...`);
    try {
      // Wait for any of these selectors that indicate posts are loaded
      await Promise.race([
        page.waitForSelector('a[href*="/p/"]', { timeout: 10000 }),
        page.waitForSelector('a[href*="/reel/"]', { timeout: 10000 }),
        page.waitForSelector('article', { timeout: 10000 }),
        page.waitForSelector('div._ac7v', { timeout: 10000 }),
      ]);
      console.log(`[${jobId}] Posts grid selector found`);
    } catch (e) {
      console.log(`[${jobId}] Could not find posts grid selector, proceeding anyway...`);
    }
    
    // Additional wait for images to load
    await page.waitForTimeout(2000);
    
    // Debug: Log what elements we can find
    const debugInfo = await page.evaluate(() => {
      return {
        allLinks: document.querySelectorAll('a').length,
        postLinks: document.querySelectorAll('a[href*="/p/"], a[href*="/reel/"]').length,
        articles: document.querySelectorAll('article').length,
        gridDivs: document.querySelectorAll('div._ac7v').length,
        mainElement: !!document.querySelector('main'),
        images: document.querySelectorAll('img').length,
        // Get a sample of hrefs
        sampleHrefs: Array.from(document.querySelectorAll('a')).slice(0, 20).map(a => a.href).filter(h => h.includes('/p/') || h.includes('/reel/'))
      };
    });
    console.log(`[${jobId}] Page debug info:`, JSON.stringify(debugInfo));

    // Scroll to load more posts
    let allPosts = [];
    let scrollCount = 0;

    while (allPosts.length < MAX_POSTS_TO_FETCH && scrollCount < MAX_SCROLLS) {
      // Extract current posts
      const currentPosts = await extractPostsFromPage(page);

      // Add new posts
      for (const post of currentPosts) {
        if (!allPosts.find(p => p.shortcode === post.shortcode)) {
          allPosts.push(post);
        }
      }

      console.log(`[${jobId}] Found ${allPosts.length} posts so far (scroll ${scrollCount + 1})`);

      if (allPosts.length >= MAX_POSTS_TO_FETCH) break;

      // Scroll down
      await page.evaluate(() => {
        window.scrollBy(0, window.innerHeight * 2);
      });
      await page.waitForTimeout(SCROLL_DELAY_MS);
      scrollCount++;
    }

    // Limit to max posts
    allPosts = allPosts.slice(0, MAX_POSTS_TO_FETCH);
    console.log(`[${jobId}] Total posts collected: ${allPosts.length}`);

    // Fetch captions from individual posts (limited to avoid rate limiting)
    const postsToFetchCaptions = allPosts.slice(0, 10); // Only fetch first 10 captions

    for (let i = 0; i < postsToFetchCaptions.length; i++) {
      const post = postsToFetchCaptions[i];
      try {
        console.log(`[${jobId}] Fetching caption ${i + 1}/${postsToFetchCaptions.length}: ${post.shortcode}`);
        await page.goto(post.url, { waitUntil: "domcontentloaded", timeout: 15000 });
        await page.waitForTimeout(1000);
        
        // Dismiss popup if it appears on post page
        await dismissAppPopup(page, jobId);

        const caption = await extractPostCaption(page);
        if (caption) {
          post.caption = caption;
        }

        // Small delay between requests
        await page.waitForTimeout(500);
      } catch (err) {
        console.warn(`[${jobId}] Failed to fetch caption for ${post.shortcode}:`, err.message);
      }
    }

    // Close browser before LLM calls
    await browser.close();
    browser = null;

    // Generate Instagram DNA via LLM
    console.log(`[${jobId}] Generating Instagram DNA via LLM...`);
    const instagramDna = await generateInstagramInsights(username, allPosts, profileInfo.bio);

    // Generate Overall DNA if we have website DNA
    let overallDna = null;
    if (existingWebsiteDna && instagramDna) {
      console.log(`[${jobId}] Generating Overall DNA via LLM...`);

      // Get website text from existing data
      const websiteText = existingWebsiteDna.meta?.fullText ||
        [existingWebsiteDna.summary, existingWebsiteDna.meta?.description].filter(Boolean).join(' ');

      // Get Instagram captions
      const instagramCaptions = allPosts
        .filter(p => p.caption)
        .map(p => p.caption)
        .join('\n\n');

      overallDna = await generateOverallDna(
        {
          summary: existingWebsiteDna.summary,
          tagline: existingWebsiteDna.tagline,
          tone: existingWebsiteDna.tone,
          values: existingWebsiteDna.values,
          aesthetic: existingWebsiteDna.aesthetic
        },
        instagramDna,
        websiteText,
        instagramCaptions
      );
    }

    // Save results
    const result = {
      username,
      posts: allPosts,
      instagramDna: instagramDna ? {
        ...instagramDna,
        profile: profileInfo
      } : null,
      overallDna,
      status: 'success'
    };

    updateInstagramData(jobId, result);

    console.log(`[${jobId}] Instagram scrape completed successfully`);
    return result;

  } catch (err) {
    console.error(`[${jobId}] Instagram scrape failed:`, err);

    updateInstagramData(jobId, {
      username,
      status: 'failed',
      instagramDna: { error: err.message }
    });

    throw err;

  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

/**
 * Get existing website DNA for a job
 */
export function getExistingWebsiteDna(jobId) {
  const db = getDb();
  const row = db.prepare(`
    SELECT meta_json, summary, tagline, tone_json, values_json, aesthetic_json
    FROM brand_dna 
    WHERE job_id = ?
  `).get(jobId);

  if (!row) return null;

  return {
    meta: row.meta_json ? JSON.parse(row.meta_json) : null,
    summary: row.summary,
    tagline: row.tagline,
    tone: row.tone_json ? JSON.parse(row.tone_json) : null,
    values: row.values_json ? JSON.parse(row.values_json) : null,
    aesthetic: row.aesthetic_json ? JSON.parse(row.aesthetic_json) : null
  };
}
