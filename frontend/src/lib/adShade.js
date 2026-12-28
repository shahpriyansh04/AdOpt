import { fromOklch, luminance, parseHex, ratio, toOklch } from "./color.js";

// A little above AA (4.5), because the photo is measured at a reduced size
const TARGET = 4.8;
// Light copy on a deep shade, or dark copy on a pale one
const SCHEMES = [
  { ink: "#ffffff", L: 0.24 },
  { ink: "#1e241f", L: 0.95 },
];

/** The weakest shade that keeps `ink` readable on every one of the pixels. */
function weakestAlpha(pixels, ink, tint) {
  const text = luminance(parseHex(ink));
  const readable = (alpha) =>
    pixels.every((pixel) => ratio(text, luminance(pixel.map((v, i) => alpha * tint[i] + (1 - alpha) * v))) >= TARGET);
  let alpha = 0;
  while (alpha < 1 && !readable(alpha)) alpha += 0.02;
  return Math.min(alpha, 1);
}

/**
 * Text colour and shade for copy on a photo, from the pixels ([r, g, b] in 0..1) behind it.
 * The shade takes its hue from those pixels and is only as strong as WCAG AA needs.
 */
export function adShade(pixels) {
  const average = [0, 1, 2].map((i) => pixels.reduce((sum, p) => sum + p[i], 0) / pixels.length);
  const { C, h } = toOklch(average);
  const options = SCHEMES.map(({ ink, L }) => {
    const shade = fromOklch({ L, C: Math.min(C, L > 0.5 ? 0.03 : 0.05), h });
    return { ink, shade, alpha: weakestAlpha(pixels, ink, parseHex(shade)) };
  });
  // Light copy is the default. Dark copy has to save a visible amount of shade.
  return options.reduce((best, option) => (option.alpha < best.alpha - 0.08 ? option : best));
}

/** Safe on any photo: used until the photo is measured, or when it cannot be. */
export const defaultShade = (deep) => ({ ink: SCHEMES[0].ink, shade: deep, alpha: 0.72 });
