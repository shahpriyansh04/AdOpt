import sharp from "sharp";
import { generateImage } from "../lib/gemini.js";
import { demoCreativeImage } from "./demoImage.js";
import { saveImage } from "./storage.js";

// Ad type dimensions (real-world specifications)
const AD_DIMENSIONS = {
  instagram_feed: {
    width: 1080,
    height: 1080,
    aspectRatio: "1:1",
    description: "Instagram Feed Post (Square)",
  },
  instagram_story: {
    width: 1080,
    height: 1920,
    aspectRatio: "9:16",
    description: "Instagram Story (Vertical)",
  },
  instagram_reels: {
    width: 1080,
    height: 1920,
    aspectRatio: "9:16",
    description: "Instagram Reels (Vertical)",
  },
  google_display: {
    width: 1200,
    height: 628,
    aspectRatio: "16:9", // Closest supported ratio to 1.91:1
    description: "Google Display Ad (Landscape)",
  },
  google_search: null, // No image for search ads
  google_discovery: {
    width: 1200,
    height: 628,
    aspectRatio: "16:9",
    description: "Google Discovery Ad (Landscape)",
  },
};

/**
 * Generate creative image based on campaign and ad type.
 * Without an API key this makes a demo image from the brand's own photos.
 */
export async function generateCreativeImage(options) {
  const {
    apiKey,
    brand,
    demoOffset,
    adType,
    campaignName,
    campaignDescription,
    campaignAngle,
    brandName,
    brandTone,
    brandValues,
    headline,
    ctaText,
    imageMode,
    imagePrompt,
    imageVibe,
  } = options;

  const dimensions = AD_DIMENSIONS[adType];

  // No image for Google Search ads
  if (!dimensions) {
    return null;
  }

  if (!apiKey) {
    const image = await demoCreativeImage({
      width: dimensions.width,
      height: dimensions.height,
      brand,
      campaignName,
      headline,
      imagePrompt,
      imageVibe,
      offset: demoOffset,
    });
    return saveImage(image, "image/jpeg", `creatives/demo/${adType}`);
  }

  // Build a detailed prompt incorporating campaign context
  const angleDescriptions = {
    educate: "educational, informative, and authoritative",
    inspire: "inspiring, emotional, and story-driven",
    promote: "promotional, action-oriented, and compelling",
  };

  const platformStyle = adType.startsWith("instagram_")
    ? "cinematic Meta Ads campaign"
    : "professional Google Ads campaign";

  const angleStyle = angleDescriptions[campaignAngle] || "professional";
  const mode = imageMode === "custom" ? "custom" : "auto";

  // Optional custom vibe and prompt text
  const vibeText = imageVibe
    ? `Desired overall visual vibe: ${imageVibe}.`
    : "";

  const customPromptText =
    mode === "custom" && imagePrompt
      ? `\n\nUser-provided visual direction (follow closely while staying on-brand):\n${imagePrompt}`
      : "";

  // Build prompt in the style of the original workflow
  const prompt = `A high-quality, ultra-realistic commercial advertisement image for ${brandName || "Premium Brand"}${campaignDescription ? ` and its campaign "${campaignName}"` : ""}.

Campaign goal: ${campaignDescription}, ${campaignName}.
Tone: ${brandTone || "Professional and trustworthy"}.
Brand values: ${brandValues || "Quality, innovation, trust"}.
Campaign style: ${angleStyle}.
${vibeText}

Make sure to include the brand name or logo in the image.

Visually express this ad concept:
${headline ? `${headline}` : campaignName}${ctaText ? ` — ${ctaText}` : ""}
${customPromptText}

Make sure the image is realistic and not a cartoon or a drawing.

The image should have proper contrast and colors.


Render it as a real-world advertisement suitable for ${adType.startsWith("instagram_") ? "social media marketing" : "digital advertising"}, ultra-high-quality, vivid lighting, and professional realism.

Do NOT include any text, typography, or written words in the image - all text will be overlaid separately. Focus purely on compelling visuals, product imagery, lifestyle scenes, and cinematic composition.`;

  const { base64 } = await generateImage(apiKey, prompt, dimensions.aspectRatio);
  // Gemini only offers fixed ratios (16:9, not 1.91:1), so crop to the exact ad size.
  const image = await sharp(Buffer.from(base64, "base64"))
    .resize(dimensions.width, dimensions.height, { fit: "cover" })
    .jpeg({ quality: 90 })
    .toBuffer();
  return saveImage(image, "image/jpeg", `creatives/${adType}`);
}

export { AD_DIMENSIONS };
