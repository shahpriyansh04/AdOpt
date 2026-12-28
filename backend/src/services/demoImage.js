import sharp from "sharp";
import { safeFetch } from "../lib/net.js";
import { keywordsOf } from "./demo.js";

const MAX_BYTES = 12 * 1024 * 1024;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const luma = (hex) => rgb(hex).reduce((sum, v, i) => sum + v * [0.299, 0.587, 0.114][i], 0);
const chroma = (hex) => Math.max(...rgb(hex)) - Math.min(...rgb(hex));

async function download(url) {
  try {
    const res = await safeFetch(url, { size: MAX_BYTES });
    if (!res.ok || !res.headers.get("content-type")?.startsWith("image/")) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch {
    return null;
  }
}

/**
 * Crawled photos, best match for the prompt first. Later creatives in a campaign
 * move on to the next matching photo, and mirror it once all have been used.
 */
function rankPhotos(images, wanted, offset) {
  const photos = images
    .filter((i) => i.type !== "logo" && i.type !== "icon" && !/\.svg(\?|$)/i.test(i.src) && (i.width || 600) >= 500)
    .map((i) => ({ ...i, about: `${i.alt || ""} ${i.src.split("/").pop()}`.toLowerCase() }));
  if (!photos.length) return [];

  // Words that describe most of the photos say nothing about which one fits
  const terms = keywordsOf(wanted, 12)
    .map((w) => w.replace(/s$/, ""))
    .filter((w) => photos.filter((p) => p.about.includes(w)).length <= photos.length / 2);
  for (const photo of photos) photo.score = terms.filter((t) => photo.about.includes(t)).length;

  const best = Math.max(...photos.map((p) => p.score));
  const matching = photos.filter((p) => p.score === best);
  const start = offset % matching.length;
  const mirrored = Math.floor(offset / matching.length) % 2 === 1;
  return [...matching.slice(start), ...matching.slice(0, start), ...photos.filter((p) => p.score < best)]
    .map((photo) => ({ ...photo, mirrored }));
}

const svg = (width, height, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${body}</svg>`);

/** Rounds the corners of a photo so it can sit on a coloured background. */
async function framed(photo, width, height, radius) {
  const mask = svg(width, height, `<rect width="${width}" height="${height}" rx="${radius}" fill="#fff"/>`);
  return sharp(photo)
    .resize(width, height, { fit: "cover", position: "attention" })
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();
}

/**
 * Demo ad image: a composition of the brand's own crawled photo, palette and logo.
 * Like the real prompt asks, it contains no written words: the app places the copy on top.
 */
export async function demoCreativeImage({ width, height, brand, campaignName, headline, imagePrompt, imageVibe, offset = 0 }) {
  const colors = brand.colors.length ? brand.colors : ["#2b2f3a", "#c98b63", "#efe6da"];
  const dark = [...colors].sort((a, b) => luma(a) - luma(b))[0];
  const light = [...colors].sort((a, b) => luma(b) - luma(a))[0];
  const accent = [...colors].filter((c) => c !== light).sort((a, b) => chroma(b) - chroma(a))[0] || dark;

  let photo = null;
  for (const image of rankPhotos(brand.images, imagePrompt || `${headline} ${campaignName}`, offset).slice(0, 4)) {
    photo = await download(image.src);
    if (photo) {
      if (image.mirrored) photo = await sharp(photo).flop().toBuffer();
      break;
    }
  }

  const portrait = height > width;
  const layers = [];
  let base;

  if (!photo) {
    // Nothing usable was crawled: an abstract composition in the brand palette.
    const r = Math.min(width, height);
    base = sharp(svg(width, height, `<rect width="100%" height="100%" fill="${light}"/>
      <circle cx="${width * 0.72}" cy="${height * 0.3}" r="${r * 0.34}" fill="${accent}"/>
      <circle cx="${width * 0.36}" cy="${height * 0.46}" r="${r * 0.26}" fill="${dark}" opacity="0.92"/>
      <rect x="${width * 0.1}" y="${height * 0.12}" width="${r * 0.3}" height="${r * 0.3}" rx="${r * 0.15}" fill="${accent}" opacity="0.45"/>`));
  } else if (imageVibe === "playful" || imageVibe === "bold") {
    const background = imageVibe === "bold" ? accent : light;
    const shape = imageVibe === "bold" ? dark : accent;
    const w = Math.round(portrait ? width * 0.82 : height * 0.74);
    const h = Math.round(portrait ? height * 0.52 : height * 0.74);
    const left = Math.round(portrait ? width * 0.09 : (width - w) * (width > height ? 0.84 : 0.5));
    const top = Math.round(height * (portrait ? 0.12 : 0.08));
    base = sharp(svg(width, height, `<rect width="100%" height="100%" fill="${background}"/>
      <circle cx="${left + w * 0.1}" cy="${top + h * 0.85}" r="${w * 0.42}" fill="${shape}"/>
      <circle cx="${left + w * 0.98}" cy="${top + h * 0.12}" r="${w * 0.2}" fill="${shape}" opacity="0.6"/>`));
    layers.push({ input: await framed(photo, w, h, Math.round(imageVibe === "bold" ? w * 0.04 : w * 0.5)), left, top });
  } else if (imageVibe === "minimal") {
    const margin = Math.round(Math.min(width, height) * 0.07);
    const h = Math.round(height * (portrait ? 0.62 : 0.7));
    base = sharp(svg(width, height, `<rect width="100%" height="100%" fill="${light}"/>`));
    layers.push({ input: await framed(photo, width - margin * 2, h, 12), left: margin, top: margin });
  } else if (portrait) {
    // Photos are rarely 9:16, so the picture fills the top and melts into a blurred copy of itself.
    const h = Math.round(height * 0.74);
    base = sharp(await sharp(photo).resize(width, height, { fit: "cover" }).flop().blur(60).toBuffer());
    const fade = svg(width, h, `<defs><linearGradient id="g" x2="0" y2="1"><stop offset="0.72" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/>`);
    layers.push({
      input: await sharp(photo).resize(width, h, { fit: "cover", position: "attention" }).composite([{ input: fade, blend: "dest-in" }]).png().toBuffer(),
      left: 0,
      top: 0,
    });
  } else {
    base = sharp(await sharp(photo).resize(width, height, { fit: "cover", position: "attention" }).toBuffer());
  }

  const logo = brand.images.find((i) => i.type === "logo");
  const logoFile = logo && (await download(logo.src));
  if (logoFile) {
    try {
      const size = Math.round(Math.min(width, height) * 0.1);
      const input = await sharp(logoFile).resize(size * 2, size, { fit: "inside" }).png().toBuffer({ resolveWithObject: true });
      const gap = Math.round(size * 0.5);
      layers.push({ input: input.data, left: width - input.info.width - gap, top: gap });
    } catch {
      // A logo in a format sharp cannot read is left out.
    }
  }

  return base.composite(layers).jpeg({ quality: 88 }).toBuffer();
}
