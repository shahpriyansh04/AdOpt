// Turns the colours read from a brand's website into the one calm band the app shows.
// The hue is the brand's own. Saturation and lightness are limited, so a neon, black
// or white brand still sits quietly on the page.

import { clamp, contrast, fromOklch, parseHex, toOklch } from "./color.js";

/** Used while a brand is loading, or when it has no usable colour. */
const FALLBACK = "#aeb3ab";
const LIGHTNESS = [0.7, 0.8];
const MAX_CHROMA = 0.045;
const DARK_TEXT = "#1e241f";
const LIGHT_TEXT = "#ffffff";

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
 * Colours for the band and the selected nav item, and a deep one for ads without a picture.
 * `ink` reaches WCAG AA on both, whatever the input.
 */
export function bandColors(palette) {
  const picked = pickBrandColor(palette);
  const { L, C, h } = toOklch(parseHex(picked) || parseHex(FALLBACK));
  const chroma = Math.min(C, MAX_CHROMA);
  const band = fromOklch({ L: clamp(L, ...LIGHTNESS), C: chroma, h });
  const tint = fromOklch({ L: 0.845, C: chroma * 0.55, h });
  const worst = (text) => Math.min(contrast(text, band), contrast(text, tint));
  const deep = fromOklch({ L: 0.34, C: chroma, h });
  return { band, tint, deep, ink: worst(DARK_TEXT) >= worst(LIGHT_TEXT) ? DARK_TEXT : LIGHT_TEXT };
}

/** CSS variables behind the `band`, `band-tint` and `band-ink` colour utilities. */
export const bandStyle = ({ band, tint, ink }) => ({
  "--band": band,
  "--band-tint": tint,
  "--band-ink": ink,
});
