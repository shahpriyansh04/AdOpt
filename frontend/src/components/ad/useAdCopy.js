import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { adShade } from "@/lib/adShade";

const SAMPLE_WIDTH = 40;
const loaded = new Map();

const loadImage = (url, crossOrigin) =>
  new Promise((resolve) => {
    const image = new Image();
    if (crossOrigin) image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url;
  });

/** { image } when its pixels can be read, { exists } when it can only be shown. */
function loadPhoto(url) {
  if (!loaded.has(url)) {
    loaded.set(
      url,
      loadImage(url, true).then(async (image) => (image ? { image, exists: true } : { exists: Boolean(await loadImage(url)) }))
    );
  }
  return loaded.get(url);
}

/** The pixels of the photo, cropped like background-size: cover, inside `area` (fractions of the ad). */
function pixelsBehind(image, ratio, area, brightness) {
  const width = SAMPLE_WIDTH;
  const height = Math.round(width / ratio);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.imageSmoothingQuality = "high";
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const [w, h] = [image.naturalWidth * scale, image.naturalHeight * scale];
  context.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);

  const top = Math.min(height - 1, Math.max(0, Math.floor(area.top * height)));
  const { data } = context.getImageData(0, top, Math.max(1, Math.ceil(area.right * width)), height - top);
  const pixels = [];
  for (let i = 0; i < data.length; i += 4) {
    pixels.push([data[i], data[i + 1], data[i + 2]].map((v) => Math.min(1, (v / 255) * brightness)));
  }
  return pixels;
}

/** Shrinks the headline, then shortens the description, until the copy fits its part of the ad. */
function fitCopy(copy, room, maxLines) {
  const headline = copy.querySelector("[data-headline]");
  const set = (scale, lines, wrap = "normal") => {
    copy.style.setProperty("--fit", scale);
    copy.style.setProperty("--lines", lines);
    if (headline) headline.style.overflowWrap = wrap;
    return copy.offsetHeight <= room && (!headline || headline.scrollWidth <= headline.clientWidth + 1);
  };
  for (let lines = maxLines; lines > 0; lines--) {
    const smallest = lines > 1 ? 0.8 : 0.5;
    for (let scale = 1; scale >= smallest; scale -= 0.04) if (set(scale, lines)) return;
  }
  for (let scale = 0.7; scale > 0.3; scale -= 0.04) if (set(scale, 1, "anywhere")) return;
}

/**
 * Keeps the copy of an ad whole and readable: it fits the text to the space it has and
 * measures the photo behind it. Returns null for `shade` until, or unless, that is possible.
 */
export function useAdCopy({ photoUrl, brightness, ratio, share, maxLines, content }) {
  const adRef = useRef(null);
  const copyRef = useRef(null);
  const [area, setArea] = useState(null);
  const [measured, setMeasured] = useState(null);

  useLayoutEffect(() => {
    const ad = adRef.current;
    const update = () => {
      const copy = copyRef.current;
      if (!copy) return;
      fitCopy(copy, ad.clientHeight * share, maxLines);
      const top = 1 - copy.offsetHeight / ad.clientHeight;
      const right = copy.offsetWidth / ad.clientWidth;
      setArea((old) => (old && Math.abs(old.top - top) + Math.abs(old.right - right) < 0.005 ? old : { top, right }));
    };
    update();
    let ignore = false;
    document.fonts.ready.then(() => !ignore && update());
    const observer = new ResizeObserver(update);
    observer.observe(ad);
    return () => {
      ignore = true;
      observer.disconnect();
    };
  }, [share, maxLines, content]);

  useEffect(() => {
    if (!photoUrl || !area) return;
    let ignore = false;
    loadPhoto(photoUrl).then(({ image, exists }) => {
      if (ignore) return;
      const shade = image ? adShade(pixelsBehind(image, ratio, area, brightness)) : null;
      setMeasured({ photoUrl, shade, exists });
    });
    return () => {
      ignore = true;
    };
  }, [photoUrl, area, ratio, brightness]);

  const current = measured?.photoUrl === photoUrl ? measured : null;
  return { adRef, copyRef, shade: current?.shade ?? null, photoMissing: !photoUrl || current?.exists === false };
}
