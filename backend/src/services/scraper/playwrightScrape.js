import { chromium } from "playwright";
import sharp from "sharp";
import { getDb } from "../../lib/db.js";
import { AiError, generateJson } from "../../lib/gemini.js";
import { crawlProxyUrl, safeFetch } from "../../lib/net.js";
import { brandNameFrom } from "../brand.js";
import { demoWebsiteDna } from "../demo.js";

// Configuration
const MAX_PAGES_TO_CRAWL = 10; // Limit pages to avoid infinite crawling
const MAX_IMAGES_TOTAL = 50; // Max images to collect
const CRAWL_DELAY_MS = 500; // Delay between page visits

// List of desktop user agents to randomize
const DESKTOP_USER_AGENTS = [
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0",
];

function getRandomUserAgent() {
  return DESKTOP_USER_AGENTS[Math.floor(Math.random() * DESKTOP_USER_AGENTS.length)];
}

/**
 * Update job status in scrape_jobs table
 */
function updateJobStatus(jobId, status, errorJson = null) {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(`
    UPDATE scrape_jobs 
    SET status = ?, error_json = ?, updated_at = ?
    WHERE job_id = ?
  `).run(status, errorJson ? JSON.stringify(errorJson) : null, now, jobId);
}

/**
 * Update brand_dna table with extracted data
 */
function updateBrandDna(jobId, status, data) {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(`
    UPDATE brand_dna 
    SET status = ?, 
        meta_json = ?, 
        visual_candidates_json = ?, 
        computed_styles_json = ?, 
        palette_json = ?,
        summary = ?,
        tagline = ?,
        tone_json = ?,
        values_json = ?,
        aesthetic_json = ?,
        ai_mode = ?,
        all_images_json = ?,
        pages_crawled = ?,
        updated_at = ?
    WHERE job_id = ?
  `).run(
    status,
    data.meta ? JSON.stringify(data.meta) : null,
    data.visualCandidates ? JSON.stringify(data.visualCandidates) : null,
    data.computedStyles ? JSON.stringify(data.computedStyles) : null,
    data.palette ? JSON.stringify(data.palette) : null,
    data.llmInsights?.summary || null,
    data.llmInsights?.tagline || null,
    data.llmInsights?.tone ? JSON.stringify(data.llmInsights.tone) : null,
    data.llmInsights?.values ? JSON.stringify(data.llmInsights.values) : null,
    data.llmInsights?.aesthetic ? JSON.stringify(data.llmInsights.aesthetic) : null,
    data.aiMode || null,
    data.allImages ? JSON.stringify(data.allImages) : null,
    data.pagesCrawled ? JSON.stringify(data.pagesCrawled) : null,
    now,
    jobId
  );
}

/**
 * Extract meta and text content from page
 */
async function extractMetaAndText(page) {
  return await page.evaluate(() => {
    const getMeta = (name) => {
      const el = document.querySelector(`meta[name="${name}"], meta[property="${name}"]`);
      return el ? el.getAttribute("content") : null;
    };

    const getFirst = (selector) => {
      const el = document.querySelector(selector);
      return el ? el.textContent?.trim() : null;
    };

    const getAll = (selector, limit = 5) => {
      const els = document.querySelectorAll(selector);
      return Array.from(els).slice(0, limit).map(el => el.textContent?.trim()).filter(Boolean);
    };

    // Get all text content for LLM analysis
    const getAllText = () => {
      const textElements = document.querySelectorAll('h1, h2, h3, p, li, span, a');
      const texts = Array.from(textElements)
        .map(el => el.textContent?.trim())
        .filter(t => t && t.length > 10 && t.length < 500);
      return [...new Set(texts)].slice(0, 50).join(' ');
    };

    return {
      title: document.title || null,
      description: getMeta("description"),
      ogTitle: getMeta("og:title"),
      ogImage: getMeta("og:image"),
      ogDescription: getMeta("og:description"),
      h1: getFirst("h1"),
      h2s: getAll("h2", 5),
      h3s: getAll("h3", 5),
      firstParagraph: getFirst("p"),
      allParagraphs: getAll("p", 10),
      favicon: document.querySelector("link[rel*='icon']")?.href || null,
      fullText: getAllText()
    };
  });
}

/**
 * Extract all internal links from a page
 */
async function extractInternalLinks(page, baseUrl) {
  return await page.evaluate((base) => {
    const links = document.querySelectorAll('a[href]');
    const baseHost = new URL(base).hostname;
    const internalLinks = new Set();

    for (const link of links) {
      try {
        const href = link.href;
        if (!href) continue;

        const url = new URL(href);

        // Only internal links
        if (url.hostname !== baseHost) continue;

        // Skip anchors, javascript, mailto, etc.
        if (url.protocol !== 'http:' && url.protocol !== 'https:') continue;

        // Skip file downloads
        const path = url.pathname.toLowerCase();
        if (path.match(/\.(pdf|doc|docx|xls|xlsx|zip|rar|exe|dmg|mp3|mp4|avi|mov)$/)) continue;

        // Remove hash and normalize
        url.hash = '';
        const normalized = url.href.replace(/\/$/, '');

        internalLinks.add(normalized);
      } catch (e) {
        // Invalid URL, skip
      }
    }

    return Array.from(internalLinks);
  }, baseUrl);
}

/**
 * Extract all images from a page
 */
async function extractAllImages(page, pageUrl) {
  return await page.evaluate((currentUrl) => {
    const images = [];
    const seenUrls = new Set();

    // Helper to check if URL is valid image
    const isValidImageUrl = (url) => {
      if (!url) return false;
      if (url.startsWith("data:") && url.length < 500) return false;
      if (url.includes("pixel") || url.includes("tracking") || url.includes("spacer")) return false;
      if (url.includes("1x1") || url.includes("blank")) return false;
      return true;
    };

    // Helper to get absolute URL
    const getAbsoluteUrl = (url) => {
      if (!url) return null;
      try {
        return new URL(url, currentUrl).href;
      } catch {
        return url;
      }
    };

    // Extract from img tags
    const imgElements = document.querySelectorAll('img');
    for (const img of imgElements) {
      let src = img.src || img.getAttribute('data-src') || img.getAttribute('data-lazy-src') || '';
      src = getAbsoluteUrl(src);

      if (!isValidImageUrl(src) || seenUrls.has(src)) continue;
      seenUrls.add(src);

      const rect = img.getBoundingClientRect();
      const naturalWidth = img.naturalWidth || rect.width;
      const naturalHeight = img.naturalHeight || rect.height;

      // Skip tiny images
      if (naturalWidth < 30 || naturalHeight < 30) continue;

      const alt = img.alt || '';
      const className = (img.className || '').toLowerCase();
      const id = (img.id || '').toLowerCase();

      // Determine image type
      let type = 'content';
      if (className.includes('logo') || id.includes('logo') || alt.toLowerCase().includes('logo') || src.toLowerCase().includes('logo')) {
        type = 'logo';
      } else if (className.includes('hero') || className.includes('banner') || rect.width > 800) {
        type = 'hero';
      } else if (className.includes('icon') || naturalWidth < 50) {
        type = 'icon';
      }

      images.push({
        src,
        alt,
        type,
        width: naturalWidth,
        height: naturalHeight,
        page: currentUrl
      });
    }

    // Extract from srcset
    const srcsetElements = document.querySelectorAll('[srcset]');
    for (const el of srcsetElements) {
      const srcset = el.getAttribute('srcset') || '';
      const sources = srcset.split(',').map(s => s.trim().split(' ')[0]);
      for (const src of sources) {
        const absoluteSrc = getAbsoluteUrl(src);
        if (isValidImageUrl(absoluteSrc) && !seenUrls.has(absoluteSrc)) {
          seenUrls.add(absoluteSrc);
          images.push({ src: absoluteSrc, type: 'content', page: currentUrl });
        }
      }
    }

    // Extract from picture sources
    const pictureElements = document.querySelectorAll('picture source');
    for (const source of pictureElements) {
      const srcset = source.getAttribute('srcset') || source.getAttribute('src') || '';
      const src = srcset.split(',')[0]?.trim().split(' ')[0];
      const absoluteSrc = getAbsoluteUrl(src);
      if (isValidImageUrl(absoluteSrc) && !seenUrls.has(absoluteSrc)) {
        seenUrls.add(absoluteSrc);
        images.push({ src: absoluteSrc, type: 'content', page: currentUrl });
      }
    }

    // Extract background images from CSS
    const elementsWithBg = document.querySelectorAll('*');
    for (const el of elementsWithBg) {
      const style = window.getComputedStyle(el);
      const bgImage = style.backgroundImage;
      if (bgImage && bgImage !== 'none') {
        const urlMatch = bgImage.match(/url\(["']?([^"')]+)["']?\)/);
        if (urlMatch && urlMatch[1]) {
          const bgUrl = getAbsoluteUrl(urlMatch[1]);
          if (isValidImageUrl(bgUrl) && !seenUrls.has(bgUrl)) {
            seenUrls.add(bgUrl);
            images.push({ src: bgUrl, type: 'background', page: currentUrl });
          }
        }
      }
    }

    return images;
  }, pageUrl);
}

/**
 * Extract computed styles (fonts, colors)
 */
async function extractComputedStyles(page) {
  return await page.evaluate(() => {
    const getComputedFont = (el) => {
      if (!el) return null;
      const style = window.getComputedStyle(el);
      return style.fontFamily;
    };

    const getComputedColor = (el, prop) => {
      if (!el) return null;
      const style = window.getComputedStyle(el);
      return style[prop];
    };

    const body = document.body;
    const h1 = document.querySelector("h1");
    const h2 = document.querySelector("h2");

    return {
      fontBody: getComputedFont(body),
      fontHeaders: getComputedFont(h1) || getComputedFont(h2),
      backgroundColor: getComputedColor(body, "backgroundColor"),
      textColor: getComputedColor(body, "color")
    };
  });
}

/**
 * Extract dominant colors from screenshot using sharp
 */
async function extractPalette(screenshotBuffer) {
  try {
    const { data, info } = await sharp(screenshotBuffer)
      .resize(100, 100, { fit: "cover" })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    // Count pixels in coarse buckets, keeping the real average colour of each.
    const buckets = new Map();
    for (let i = 0; i < data.length; i += info.channels) {
      const key = [data[i], data[i + 1], data[i + 2]].map((v) => v >> 5).join();
      const bucket = buckets.get(key) || { count: 0, r: 0, g: 0, b: 0 };
      bucket.count++;
      bucket.r += data[i];
      bucket.g += data[i + 1];
      bucket.b += data[i + 2];
      buckets.set(key, bucket);
    }
    const ranked = [...buckets.values()]
      .sort((a, b) => b.count - a.count)
      .map(({ count, r, g, b }) => [r, g, b].map((v) => Math.round(v / count)));

    // Take the most common colours, skipping near-duplicates of ones already taken.
    const picked = [];
    for (const color of ranked) {
      if (picked.length === 5) break;
      if (picked.every((p) => Math.hypot(...p.map((v, i) => v - color[i])) > 45)) picked.push(color);
    }
    const sortedColors = picked.map((c) => `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`);

    return {
      dominantColors: sortedColors,
      extractedAt: new Date().toISOString()
    };
  } catch (err) {
    console.error("Palette extraction error:", err);
    return { dominantColors: [], error: err.message };
  }
}

/**
 * Generate brand insights using Gemini LLM (or the demo answer when there is no key)
 */
async function generateLLMInsights(meta, allText, url, apiKey) {
  if (!apiKey) return demoWebsiteDna({ ...meta, siteText: allText }, brandNameFrom(meta, url));

  const prompt = `Analyze this website content and generate brand insights.

Website URL: ${url}
Title: ${meta.title || 'Unknown'}
Description: ${meta.description || meta.ogDescription || 'No description'}
Main Heading: ${meta.h1 || 'None'}
Sub Headings: ${meta.h2s?.join(', ') || 'None'}
First Paragraph: ${meta.firstParagraph || 'None'}

Additional content from the website:
${allText?.substring(0, 2000) || 'No additional content'}

Based on this information, provide:

1. **summary**: A single sentence (max 20 words) describing what this business/organization does. This is the Business Overview.
2. **tagline**: A catchy slogan (exactly 5-7 words) that captures their essence.
3. **tone**: Exactly 2 adjectives that describe their communication style/voice (e.g., "Professional, Friendly" or "Bold, Innovative"). This is the Brand Tone of Voice.
4. **values**: Exactly 3 keywords representing their core values or focus areas (e.g., "Innovation, Quality, Trust"). These are the Brand Values.
5. **aesthetic**: Exactly 2 adjectives describing the visual/design style (e.g., "Modern, Minimalist" or "Bold, Vibrant" or "Elegant, Classic"). This is the Brand Aesthetic.

Respond ONLY in this exact JSON format, no markdown, no explanation:
{"summary": "...", "tagline": "...", "tone": ["adj1", "adj2"], "values": ["value1", "value2", "value3"], "aesthetic": ["adj1", "adj2"]}`;

  return generateJson(apiKey, prompt);
}

/**
 * Multi-page crawler
 */
async function crawlMultiplePages(page, context, baseUrl, jobId) {
  const visitedUrls = new Set();
  const allImages = [];
  const allText = [];
  const headings = new Set();
  const sentences = new Set();
  const urlsToVisit = [baseUrl];
  const pagesCrawled = [];

  console.log(`[${jobId}] Starting multi-page crawl from ${baseUrl}`);

  while (urlsToVisit.length > 0 && visitedUrls.size < MAX_PAGES_TO_CRAWL) {
    const currentUrl = urlsToVisit.shift();

    if (visitedUrls.has(currentUrl)) continue;
    visitedUrls.add(currentUrl);

    console.log(`[${jobId}] Crawling page ${visitedUrls.size}/${MAX_PAGES_TO_CRAWL}: ${currentUrl}`);

    try {
      await page.goto(currentUrl, {
        waitUntil: "networkidle",
        timeout: 15000
      });

      // Extract images from this page
      const pageImages = await extractAllImages(page, currentUrl);
      allImages.push(...pageImages);

      // Extract text for LLM
      const pageText = await page.evaluate(() => {
        const textElements = document.querySelectorAll('h1, h2, h3, p');
        return Array.from(textElements)
          .map(el => el.textContent?.trim())
          .filter(t => t && t.length > 10)
          .slice(0, 20)
          .join(' ');
      });
      allText.push(pageText);

      // Product names and full sentences, kept apart so demo copy can quote the brand
      const parts = await page.evaluate(() => {
        const texts = (selector) => [...document.querySelectorAll(selector)].map((el) => el.textContent.replace(/\s+/g, " ").trim());
        return { headings: texts("h3"), sentences: texts("main p, article p, section p, h1 + p").flatMap((t) => t.split(/(?<=[.!?])\s+/)) };
      });
      parts.headings.filter((h) => h && h.length <= 40).forEach((h) => headings.add(h));
      parts.sentences.filter((t) => t.length >= 25 && t.length <= 160).forEach((t) => sentences.add(t));

      // Extract internal links for further crawling
      const internalLinks = await extractInternalLinks(page, baseUrl);

      // Add new links to queue
      for (const link of internalLinks) {
        if (!visitedUrls.has(link) && !urlsToVisit.includes(link)) {
          urlsToVisit.push(link);
        }
      }

      pagesCrawled.push({
        url: currentUrl,
        imagesFound: pageImages.length,
        timestamp: new Date().toISOString()
      });

      // Small delay between pages
      if (urlsToVisit.length > 0) {
        await new Promise(resolve => setTimeout(resolve, CRAWL_DELAY_MS));
      }

    } catch (err) {
      console.warn(`[${jobId}] Error crawling ${currentUrl}:`, err.message);
    }

    // Stop if we have enough images
    if (allImages.length >= MAX_IMAGES_TOTAL) {
      console.log(`[${jobId}] Reached image limit (${MAX_IMAGES_TOTAL})`);
      break;
    }
  }

  console.log(`[${jobId}] Crawl complete: ${visitedUrls.size} pages, ${allImages.length} images`);

  // Deduplicate images by URL
  const uniqueImages = [];
  const seenSrcs = new Set();
  for (const img of allImages) {
    if (!seenSrcs.has(img.src)) {
      seenSrcs.add(img.src);
      uniqueImages.push(img);
    }
  }

  return {
    images: uniqueImages.slice(0, MAX_IMAGES_TOTAL),
    text: allText.join(' ').substring(0, 5000),
    headings: [...headings].slice(0, 20),
    sentences: [...sentences].slice(0, 40),
    pagesCrawled
  };
}

/**
 * Light fetch fallback for when headless browser fails
 * Enhanced to extract more data from static HTML
 */
async function lightFetch(url) {
  try {
    const response = await safeFetch(url, {
      headers: {
        "User-Agent": getRandomUserAgent(),
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Cache-Control": "no-cache"
      },
      size: 5 * 1024 * 1024
    });
    if (!response.ok) throw new Error(`The website answered with status ${response.status}`);

    const html = await response.text();
    const baseUrl = new URL(url);

    const resolveUrl = (src) => {
      if (!src) return null;
      if (src.startsWith('data:')) return null; // Skip data URIs
      try {
        return new URL(src, baseUrl).href;
      } catch {
        return src;
      }
    };

    // Extract meta tags - multiple formats
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*name=["']description["']/i);

    // OG images - try multiple patterns
    const ogImageMatch = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*property=["']og:image["']/i);
    const ogTitleMatch = html.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*property=["']og:title["']/i);

    // Twitter image
    const twitterImageMatch = html.match(/<meta[^>]*name=["']twitter:image["'][^>]*content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*name=["']twitter:image["']/i);

    // Apple touch icon (often a good logo)
    const appleTouchIconMatch = html.match(/<link[^>]*rel=["']apple-touch-icon["'][^>]*href=["']([^"']+)["']/i) ||
      html.match(/<link[^>]*href=["']([^"']+)["'][^>]*rel=["']apple-touch-icon["']/i);

    // Favicon
    const faviconMatch = html.match(/<link[^>]*rel=["'](?:icon|shortcut icon)["'][^>]*href=["']([^"']+)["']/i) ||
      html.match(/<link[^>]*href=["']([^"']+)["'][^>]*rel=["'](?:icon|shortcut icon)["']/i);

    const allImages = [];
    const seenUrls = new Set();

    // Add OG image first (usually best quality)
    const ogImage = ogImageMatch ? resolveUrl(ogImageMatch[1]) : null;
    if (ogImage && !seenUrls.has(ogImage)) {
      seenUrls.add(ogImage);
      allImages.push({ src: ogImage, type: 'hero', page: url });
    }

    // Add Twitter image
    const twitterImage = twitterImageMatch ? resolveUrl(twitterImageMatch[1]) : null;
    if (twitterImage && !seenUrls.has(twitterImage)) {
      seenUrls.add(twitterImage);
      allImages.push({ src: twitterImage, type: 'hero', page: url });
    }

    // Add Apple touch icon as potential logo
    const appleTouchIcon = appleTouchIconMatch ? resolveUrl(appleTouchIconMatch[1]) : null;
    if (appleTouchIcon && !seenUrls.has(appleTouchIcon)) {
      seenUrls.add(appleTouchIcon);
      allImages.push({ src: appleTouchIcon, type: 'logo', page: url });
    }

    // Extract all img src from HTML
    const imgMatches = html.matchAll(/<img[^>]+src=["']([^"']+)["'][^>]*>/gi);
    for (const match of imgMatches) {
      const src = resolveUrl(match[1]);
      if (src && !seenUrls.has(src) && !src.includes("pixel") && !src.includes("tracking") && !src.includes("spacer")) {
        seenUrls.add(src);
        allImages.push({ src, type: 'content', page: url });
      }
    }

    // Extract data-src for lazy-loaded images
    const dataSrcMatches = html.matchAll(/data-src=["']([^"']+)["']/gi);
    for (const match of dataSrcMatches) {
      const src = resolveUrl(match[1]);
      if (src && !seenUrls.has(src)) {
        seenUrls.add(src);
        allImages.push({ src, type: 'content', page: url });
      }
    }

    // Extract srcset images
    const srcsetMatches = html.matchAll(/srcset=["']([^"']+)["']/gi);
    for (const match of srcsetMatches) {
      const srcset = match[1];
      const sources = srcset.split(',').map(s => s.trim().split(' ')[0]);
      for (const src of sources) {
        const resolvedSrc = resolveUrl(src);
        if (resolvedSrc && !seenUrls.has(resolvedSrc)) {
          seenUrls.add(resolvedSrc);
          allImages.push({ src: resolvedSrc, type: 'content', page: url });
        }
      }
    }

    // Extract background images from inline styles
    const bgImageMatches = html.matchAll(/background(?:-image)?:\s*url\(['"]?([^'")\s]+)['"]?\)/gi);
    for (const match of bgImageMatches) {
      const src = resolveUrl(match[1]);
      if (src && !seenUrls.has(src)) {
        seenUrls.add(src);
        allImages.push({ src, type: 'background', page: url });
      }
    }

    // Look for logo images specifically
    const logoMatches = html.matchAll(/<img[^>]*(?:class|id|alt|src)=["'][^"']*logo[^"']*["'][^>]*src=["']([^"']+)["']|<img[^>]*src=["']([^"']+logo[^"']+)["']/gi);
    for (const match of logoMatches) {
      const src = resolveUrl(match[1] || match[2]);
      if (src && !seenUrls.has(src)) {
        seenUrls.add(src);
        allImages.unshift({ src, type: 'logo', page: url });
      }
    }

    // Extract text content - more comprehensive
    const textMatches = html.matchAll(/<(?:h1|h2|h3|h4|p|span|div)[^>]*>([^<]{10,500})</gi);
    const texts = [];
    for (const match of textMatches) {
      const text = match[1].trim().replace(/\s+/g, ' ');
      if (text.length > 10 && !texts.includes(text) && !/^\s*[\{\[\<]/.test(text)) {
        texts.push(text);
      }
    }

    // Try to extract font-family from inline styles or style tags
    let detectedFont = null;
    const fontMatch = html.match(/font-family:\s*['"]?([^;'"}\)]+)/i);
    if (fontMatch) {
      detectedFont = fontMatch[1].split(',')[0].trim().replace(/["']/g, '');
    }

    // Also try to find font from CSS links or Google Fonts
    const googleFontMatch = html.match(/fonts\.googleapis\.com\/css[^"']*family=([^&"']+)/i);
    if (googleFontMatch && !detectedFont) {
      detectedFont = decodeURIComponent(googleFontMatch[1]).split(':')[0].replace(/\+/g, ' ');
    }

    const logos = allImages.filter(i => i.type === 'logo');
    const heroes = allImages.filter(i => i.type === 'hero');

    console.log(`[lightFetch] Extracted ${allImages.length} images, ${texts.length} text blocks from ${url}`);

    return {
      meta: {
        title: titleMatch ? titleMatch[1].trim() : null,
        description: descMatch ? descMatch[1].trim() : null,
        ogTitle: ogTitleMatch ? ogTitleMatch[1].trim() : null,
        ogImage: ogImage,
        favicon: faviconMatch ? resolveUrl(faviconMatch[1]) : null,
        fullText: texts.join(' ').substring(0, 3000),
        source: "light_fetch"
      },
      visualCandidates: {
        logos: logos.length > 0 ? logos.slice(0, 5) : (appleTouchIcon ? [{ src: appleTouchIcon, type: 'logo' }] : []),
        heroImages: heroes.map(h => h.src).slice(0, 5),
        allImages: allImages.map(i => i.src).slice(0, 30)
      },
      allImages: allImages.slice(0, 30),
      computedStyles: detectedFont ? {
        fontHeaders: detectedFont,
        fontBody: detectedFont,
        backgroundColor: null,
        textColor: null
      } : null,
      palette: null,
      pagesCrawled: [{ url, imagesFound: allImages.length, timestamp: new Date().toISOString(), method: 'light_fetch' }]
    };
  } catch (err) {
    console.error("Light fetch failed:", err);
    throw err;
  }
}

// A browser needs a few hundred MB, so crawls wait for each other by default.
const MAX_CRAWLS = Number(process.env.MAX_CONCURRENT_CRAWLS) || 1;
let running = 0;
const waiting = [];

/** Runs a browser task when a slot is free. */
export async function withCrawlSlot(task) {
  if (running >= MAX_CRAWLS) await new Promise((resolve) => waiting.push(resolve));
  else running++;
  try {
    return await task();
  } finally {
    const next = waiting.shift();
    if (next) next();
    else running--;
  }
}

export function runScrapeJob(jobId, url, options = {}) {
  return withCrawlSlot(() => scrape(jobId, url, options));
}

/**
 * Main scrape function
 */
async function scrape(jobId, url, options) {
  const { timeoutMs = 45000, apiKey = null } = options;

  let browser = null;

  try {
    updateJobStatus(jobId, "running");

    console.log(`[${jobId}] Starting scrape for ${url}`);

    // Launch with stealth-like settings
    browser = await chromium.launch({
      headless: true,
      proxy: { server: await crawlProxyUrl() },
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-blink-features=AutomationControlled",
        "--disable-features=IsolateOrigins,site-per-process",
        "--disable-dev-shm-usage",
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-infobars",
        "--window-size=1920,1080",
        "--start-maximized"
      ]
    });

    const context = await browser.newContext({
      userAgent: getRandomUserAgent(),
      ignoreHTTPSErrors: true,
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
      hasTouch: false,
      javaScriptEnabled: true,
      locale: "en-US",
      timezoneId: "America/New_York",
      permissions: [],
      extraHTTPHeaders: {
        "Accept-Language": "en-US,en;q=0.9",
        "Accept-Encoding": "gzip, deflate, br",
        "sec-ch-ua": '"Chromium";v="120", "Google Chrome";v="120"',
        "sec-ch-ua-mobile": "?0",
        "sec-ch-ua-platform": '"macOS"'
      }
    });

    const page = await context.newPage();

    // Add evasion for navigator.webdriver
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
      Object.defineProperty(navigator, 'plugins', { get: () => [1, 2, 3] });
      Object.defineProperty(navigator, 'languages', { get: () => ['en-US', 'en'] });
    });

    // Navigate to homepage first
    let navigationSuccessful = false;
    let response = null;
    try {
      response = await page.goto(url, {
        waitUntil: "domcontentloaded",
        timeout: timeoutMs
      });
      navigationSuccessful = response && (response.ok() || response.status() === 304);

      // Wait for network idle after DOM loads
      try {
        await page.waitForLoadState("networkidle", { timeout: 10000 });
      } catch {
        // It's okay if network idle times out
      }

      // Additional wait for JS-heavy sites
      await page.waitForTimeout(2000);

    } catch (navError) {
      console.warn(`[${jobId}] Navigation error:`, navError.message);
    }

    // Check for auth/challenge pages
    const pageContent = await page.content();
    const pageTitle = await page.title();

    const isBlankOrChallenge = pageContent.length < 500 ||
      pageContent.includes("Checking your browser") ||
      pageContent.includes("cf-browser-verification") ||
      pageContent.includes("Access Denied") ||
      pageContent.includes("Please verify you are a human") ||
      pageContent.includes("Just a moment") ||
      pageTitle.toLowerCase().includes("access denied") ||
      pageTitle.toLowerCase().includes("attention required");

    let extractedData;

    if (!navigationSuccessful || isBlankOrChallenge) {
      console.log(`[${jobId}] Full scrape failed, attempting light fetch fallback`);
      await browser.close();
      browser = null;

      extractedData = await lightFetch(url);

      // Try to generate LLM insights even with light fetch data
      if (extractedData.meta) {
        extractedData.llmInsights = await generateLLMInsights(
          extractedData.meta,
          extractedData.meta.fullText,
          url,
          apiKey
        );
      }
    } else {
      // Extract from homepage first
      const [meta, computedStyles] = await Promise.all([
        extractMetaAndText(page),
        extractComputedStyles(page)
      ]);

      // Take screenshot for palette
      const screenshotBuffer = await page.screenshot({
        type: "png",
        clip: { x: 0, y: 0, width: 1920, height: 1080 }
      });

      const palette = await extractPalette(screenshotBuffer);

      // Multi-page crawl for images
      const crawlResult = await crawlMultiplePages(page, context, url, jobId);

      // Separate images by type
      const logos = crawlResult.images.filter(i => i.type === 'logo');
      const heroes = crawlResult.images.filter(i => i.type === 'hero');
      const contentImages = crawlResult.images.filter(i => i.type === 'content' || i.type === 'background');

      // Generate LLM insights
      const combinedText = [meta.fullText, crawlResult.text].filter(Boolean).join(' ');
      const llmInsights = await generateLLMInsights(meta, combinedText, url, apiKey);

      extractedData = {
        meta: { ...meta, siteText: crawlResult.text, headings: crawlResult.headings, sentences: crawlResult.sentences },
        visualCandidates: {
          logos: logos.slice(0, 5).map(l => ({ src: l.src, alt: l.alt || '', type: l.type, score: 0.9 })),
          heroImages: heroes.map(h => h.src).slice(0, 5),
          allImages: contentImages.map(i => i.src).slice(0, 20)
        },
        allImages: crawlResult.images,
        computedStyles,
        palette,
        llmInsights,
        pagesCrawled: crawlResult.pagesCrawled
      };

      console.log(`[${jobId}] Extraction complete: ${crawlResult.images.length} images from ${crawlResult.pagesCrawled.length} pages`);
    }

    // Save to database
    extractedData.aiMode = apiKey ? "gemini" : "demo";
    updateBrandDna(jobId, "success", extractedData);
    updateJobStatus(jobId, "success");

    console.log(`[${jobId}] Job completed successfully`);

    return extractedData;

  } catch (err) {
    console.error(`[${jobId}] Scrape failed:`, err.message);

    // The site was read but the AI call failed: fetching the site again would not help
    if (err instanceof AiError) {
      updateJobStatus(jobId, "failed", { message: err.message, code: err.code });
      updateBrandDna(jobId, "failed", {});
      return null;
    }

    // Try light fetch as final fallback
    try {
      console.log(`[${jobId}] Attempting final light fetch fallback`);
      const fallbackData = await lightFetch(url);
      fallbackData.llmInsights = await generateLLMInsights(fallbackData.meta, fallbackData.meta?.fullText, url, apiKey);
      fallbackData.aiMode = apiKey ? "gemini" : "demo";
      updateBrandDna(jobId, "success", fallbackData);
      updateJobStatus(jobId, "success");
      return fallbackData;
    } catch (fallbackErr) {
      const errorData = {
        message: fallbackErr instanceof AiError
          ? fallbackErr.message
          : "We could not open this website. Check the address and try again."
      };
      updateJobStatus(jobId, "failed", errorData);
      updateBrandDna(jobId, "failed", {});
      console.error(`[${jobId}] Fallback failed:`, fallbackErr.message);
      return null;
    }

  } finally {
    if (browser) {
      await browser.close();
    }
  }
}
