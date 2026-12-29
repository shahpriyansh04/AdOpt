import assert from "node:assert/strict";
import { test } from "node:test";
import { bandColors, pickBrandColor } from "./brandColor.js";
import { contrast } from "./color.js";

const saturation = (hex) => {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return Math.max(...rgb) - Math.min(...rgb);
};

function assertReadable(palette) {
  const { band, tint, deep, ink } = bandColors(palette);
  assert.ok(contrast("#ffffff", deep) >= 7);
  for (const background of [band, tint]) {
    assert.match(background, /^#[0-9a-f]{6}$/);
    const ratio = contrast(ink, background);
    assert.ok(ratio >= 4.5, `${JSON.stringify(palette)}: ${ink} on ${background} is ${ratio.toFixed(2)}`);
  }
}

test("text is readable on the band for every colour", () => {
  for (let r = 0; r <= 255; r += 15)
    for (let g = 0; g <= 255; g += 15)
      for (let b = 0; b <= 255; b += 15)
        assertReadable([`#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`]);
});

test("missing and broken palettes still give a readable band", () => {
  for (const palette of [undefined, null, [], "red", [null, 4, "rgb(1,2,3)", "#zzzzzz", ""], ["#fff"], ["#000"], ["#12345678"]])
    assertReadable(palette);
});

test("the band is softened", () => {
  for (const neon of ["#ff00ff", "#00ff00", "#ffff00", "#ff0000", "#0000ff", "#00ffff"])
    assert.ok(saturation(bandColors([neon]).band) < 90, `${neon} became ${bandColors([neon]).band}`);
});

test("near-white and black brands get a visible, neutral band", () => {
  for (const hex of ["#ffffff", "#fdfdfb", "#000000"]) {
    const { band } = bandColors([hex]);
    assert.ok(contrast(band, "#f5f6f4") > 1.5, `${band} disappears on the page`);
    assert.ok(saturation(band) < 20);
  }
});

test("different brands get different bands", () => {
  const bands = ["#2f4238", "#1d4e89", "#b1734c", "#7a3b69"].map((hex) => bandColors([hex]).band);
  assert.equal(new Set(bands).size, bands.length);
});

test("picks a characteristic colour over neutrals, black and white", () => {
  assert.equal(pickBrandColor(["#ffffff", "#0a0a0a", "#888888", "#1d4e89"]), "#1d4e89");
  assert.equal(pickBrandColor(["nope", "#777777"]), "#777777");
  assert.equal(pickBrandColor([]), null);
});
