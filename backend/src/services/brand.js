import { getDb } from "../lib/db.js";

const parse = (value) => (value ? JSON.parse(value) : null);
const join = (value, fallback) => (Array.isArray(value) ? value.join(", ") : value) || fallback;

/** "Morrow Clay | Handmade stoneware" -> "Morrow Clay" */
export function brandNameFrom(meta, url) {
  const parts = (meta?.title || meta?.ogTitle || "").split(/\s+[|–—·-]\s+|:\s/).map((p) => p.trim()).filter(Boolean);
  if (!parts.length) {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return "Your Brand";
    }
  }
  // Titles are "Brand | Slogan" or "Page | Brand": prefer the part that is in the domain name.
  const domain = String(url || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  return parts.find((p) => domain.includes(p.toLowerCase().replace(/[^a-z0-9]/g, ""))) || parts[0];
}

/** The user's latest brand DNA in the form the prompts need, or null before onboarding. */
export function getBrand(userId) {
  const row = getDb().prepare(`
    SELECT * FROM brand_dna WHERE user_id = ? AND status = 'success' ORDER BY updated_at DESC LIMIT 1
  `).get(userId);
  if (!row) return null;

  const meta = parse(row.meta_json) || {};
  const dna = parse(row.overall_dna) || {
    summary: row.summary,
    tagline: row.tagline,
    tone: parse(row.tone_json),
    values: parse(row.values_json),
  };

  return {
    name: brandNameFrom(meta, row.normalized_url),
    tone: join(dna.tone, "professional"),
    values: join(dna.values, "quality, trust"),
    summary: dna.summary || meta.description || "A business focused on delivering value to customers",
    url: row.normalized_url,
    meta,
    colors: parse(row.palette_json)?.dominantColors || [],
    images: parse(row.all_images_json) || [],
  };
}
