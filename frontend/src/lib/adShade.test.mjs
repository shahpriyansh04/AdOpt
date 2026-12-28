import assert from "node:assert/strict";
import { test } from "node:test";
import { adShade, defaultShade } from "./adShade.js";
import { bandColors } from "./brandColor.js";
import { luminance, parseHex, ratio } from "./color.js";

const contrastOn = (pixel, { ink, shade, alpha }) =>
  ratio(luminance(parseHex(ink)), luminance(pixel.map((v, i) => alpha * parseHex(shade)[i] + (1 - alpha) * v)));

// Repeatable pseudo-random photo areas, from flat to very busy
const areas = Array.from({ length: 300 }, (_, n) => {
  let x = n + 1;
  const random = () => (x = (x * 16807) % 2147483647) / 2147483647;
  const base = [random(), random(), random()];
  const spread = random();
  return Array.from({ length: 40 }, () => base.map((v) => Math.min(1, Math.max(0, v + (random() - 0.5) * spread))));
});

test("copy passes AA on every pixel behind it", () => {
  for (const pixels of areas) {
    const result = adShade(pixels);
    for (const pixel of pixels) assert.ok(contrastOn(pixel, result) >= 4.5);
  }
});

test("no shade where the photo is already calm and dark, or calm and pale", () => {
  assert.equal(adShade([[0.1, 0.12, 0.1]]).alpha, 0);
  const pale = adShade([[0.93, 0.9, 0.85]]);
  assert.equal(pale.alpha, 0);
  assert.equal(pale.ink, "#1e241f");
});

test("the shade used before measuring is safe on any photo", () => {
  for (const color of [null, "#ffff00", "#1d4e89", "#ffffff", "#000000"]) {
    const shade = defaultShade(bandColors([color]).deep);
    for (const pixel of [[1, 1, 1], [0, 0, 0], [1, 1, 0], [0.5, 0.5, 0.5]]) assert.ok(contrastOn(pixel, shade) >= 4.5);
  }
});
