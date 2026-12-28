"use client";

import { useBrand } from "@/contexts/BrandContext";
import { defaultShade } from "@/lib/adShade";
import { assetUrl } from "@/lib/api";
import { useAdCopy } from "./useAdCopy";
import styles from "./ad.module.css";

// The font size chosen in the editor counts in pixels on an ad of this width
const SHAPES = {
  tall: { base: 360, share: 0.62, maxLines: 4 },
  square: { base: 400, share: 0.8, maxLines: 4 },
  wide: { base: 560, share: 1, maxLines: 3 },
};

/**
 * An ad at its real shape. Everything scales with its width, so the campaign page
 * and the editor show the same ad. The copy sits on a shade measured from the photo.
 */
export default function PictureAd({ creative }) {
  const { colors } = useBrand();
  const [width, height] = (creative.aspectRatio || "1:1").split(":").map(Number);
  const shape = width > height ? "wide" : height > width ? "tall" : "square";
  const { base, share, maxLines } = SHAPES[shape];

  const photoUrl = creative.imageVisible && creative.imageUrl ? assetUrl(creative.imageUrl) : null;
  const brightness = 0.5 + creative.brightness / 100;
  const headline = creative.headerVisible && creative.headline;
  const description = creative.descriptionVisible && creative.description;
  const cta = creative.ctaVisible && creative.ctaText;
  const fontSize = creative.fontSize || 32;

  const { adRef, copyRef, shade: measured, photoMissing } = useAdCopy({
    photoUrl,
    brightness,
    ratio: width / height,
    share,
    maxLines,
    content: [headline, description, cta, fontSize].join("\n"),
  });
  const { ink, shade, alpha } = photoMissing ? { ink: "#ffffff", shade: colors.deep, alpha: 0 } : measured || defaultShade(colors.deep);

  return (
    <div ref={adRef} className={`${styles.ad} ${styles[shape]}`} style={{ aspectRatio: `${width} / ${height}`, background: colors.deep }}>
      {photoUrl && (
        <div className={styles.photo} style={{ backgroundImage: `url("${photoUrl}")`, filter: `brightness(${brightness})` }} />
      )}
      {(headline || description || cta) && (
        <div ref={copyRef} className={styles.copy} style={{ color: ink }}>
          <div className={styles.shade} style={{ backgroundColor: shade, opacity: alpha }} />
          {headline && (
            <h3 data-headline className={styles.headline} style={{ "--size": `${(fontSize / base) * 100}cqw` }}>
              {headline}
            </h3>
          )}
          {description && <p className={styles.description}>{description}</p>}
          {cta && (
            <span className={styles.cta} style={ink === "#ffffff" ? undefined : { background: ink, color: "#ffffff" }}>
              {cta}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
