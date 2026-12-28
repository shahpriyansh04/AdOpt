// Turns the colours read from a brand's website into the one calm band the app shows.
// The hue is the brand's own. Saturation and lightness are limited, so a neon, black
// or white brand still sits quietly on the page.

/** Used while a brand is loading, or when it has no usable colour. */
const FALLBACK = "#aeb3ab";
const LIGHTNESS = [0.7, 0.8];
const MAX_CHROMA = 0.045;
const DARK_TEXT = "#1e241f";
const LIGHT_TEXT = "#ffffff";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** "#abc", "aabbcc" or "#aabbccdd" to [r, g, b] in 0..1, or null. */
function parseHex(value) {
  const hex = typeof value === "string" ? value.trim().replace(/^#/, "") : "";
  if (!/^([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(hex)) return null;
  const full = hex.length < 6 ? [...hex].map((c) => c + c).join("") : hex;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
}

const toHex = (rgb) => `#${rgb.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")}`;
const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const fromLinear = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

// OKLCH, because its lightness and chroma match what the eye sees for every hue.
function toOklch(rgb) {
  const [r, g, b] = rgb.map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    C: Math.hypot(a, bb),
    h: Math.atan2(bb, a),
  };
}

function fromOklch({ L, C, h }) {
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return toHex(
    [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ].map((v) => clamp(fromLinear(clamp(v, 0, 1)), 0, 1))
  );
}

/** WCAG contrast ratio between two hex colours. */
export function contrast(first, second) {
  const [a, b] = [first, second].map((hex) => {
    const [r, g, bl] = parseHex(hex).map(toLinear);
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  });
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/**
 * The colour that says most about the brand: the most colourful one, with a small
 * preference for colours that cover more of the website (the palette is in that order).
 * Null when nothing in the palette is a valid colour.
 */
export function pickBrandColor(palette) {
  const colors = (Array.isArray(palette) ? palette : [])
    .map((hex, index) => ({ hex, rgb: parseHex(hex), index }))
    .filter((c) => c.rgb)
    .map((c) => {
      const { L, C } = toOklch(c.rgb);
      const extreme = L < 0.2 || L > 0.94;
      return { hex: c.hex, score: (extreme ? 0 : C) * (1 - 0.08 * Math.min(c.index, 8)) };
    });
  if (!colors.length) return null;
  return colors.reduce((best, c) => (c.score > best.score ? c : best)).hex;
}

/**
 * Colours for the band and the selected nav item.
 * `ink` reaches WCAG AA on both, whatever the input.
 */
export function bandColors(palette) {
  const picked = pickBrandColor(palette);
  const { L, C, h } = toOklch(parseHex(picked) || parseHex(FALLBACK));
  const chroma = Math.min(C, MAX_CHROMA);
  const band = fromOklch({ L: clamp(L, ...LIGHTNESS), C: chroma, h });
  const tint = fromOklch({ L: 0.845, C: chroma * 0.55, h });
  const worst = (text) => Math.min(contrast(text, band), contrast(text, tint));
  return { band, tint, ink: worst(DARK_TEXT) >= worst(LIGHT_TEXT) ? DARK_TEXT : LIGHT_TEXT };
}

/** CSS variables behind the `band`, `band-tint` and `band-ink` colour utilities. */
export const bandStyle = ({ band, tint, ink }) => ({ "--band": band, "--band-tint": tint, "--band-ink": ink });
