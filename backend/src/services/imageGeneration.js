import { GoogleGenAI } from "@google/genai";
import { v2 as cloudinary } from "cloudinary";
import fetch from "node-fetch";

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

// Initialize Cloudinary
function initCloudinary() {
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    console.warn("Cloudinary credentials not configured");
    return false;
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });

  return true;
}

/**
 * Generate image using Gemini's native image generation (Nano Banana)
 * Uses the same GEMINI_API_KEY as text generation
 */
async function generateWithGemini(prompt, aspectRatio) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY not configured");
  }

  // Use the new @google/genai SDK
  // The SDK reads GEMINI_API_KEY from environment automatically, or we can pass it
  const ai = new GoogleGenAI({ apiKey });

  console.log(`Generating image with Gemini Nano Banana (aspect ratio: ${aspectRatio})...`);

  // Use gemini-2.5-flash-image for image generation (Nano Banana)
  // Include aspect ratio in the prompt since config might not be supported yet
  const enhancedPrompt = `${prompt}\n\nAspect ratio: ${aspectRatio}`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-image",
    contents: enhancedPrompt,
  });

  // Extract image from response parts
  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) {
      const imageData = part.inlineData.data;
      const mimeType = part.inlineData.mimeType || "image/png";

      console.log(`Image generated successfully (${mimeType})`);

      return {
        base64: imageData,
        mimeType,
      };
    }
  }

  throw new Error("No image was generated in the response");
}

/**
 * Upload base64 image to Cloudinary
 */
async function uploadToCloudinary(base64Data, mimeType, folder = "creatives") {
  if (!initCloudinary()) {
    console.warn("Cloudinary not configured, cannot upload image");
    return null;
  }

  try {
    // Create data URI from base64
    const dataUri = `data:${mimeType};base64,${base64Data}`;

    const result = await cloudinary.uploader.upload(dataUri, {
      folder,
      resource_type: "image",
      format: "jpg",
      quality: "auto:best",
    });

    console.log(`Uploaded to Cloudinary: ${result.secure_url}`);
    return result.secure_url;
  } catch (error) {
    console.error("Cloudinary upload failed:", error);
    return null;
  }
}

/**
 * Generate creative image based on campaign and ad type
 */
export async function generateCreativeImage(options) {
  const {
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

  try {
    // Generate image with Gemini (Nano Banana)
    console.log("Prompt:", prompt);
    const { base64, mimeType } = await generateWithGemini(prompt, dimensions.aspectRatio);

    // Upload to Cloudinary for permanent storage
    const cloudinaryUrl = await uploadToCloudinary(base64, mimeType, `creatives/${adType}`);

    if (cloudinaryUrl) {
      return cloudinaryUrl;
    }

    // If Cloudinary upload fails, return a data URI as fallback
    console.warn("Returning base64 data URI as fallback (Cloudinary not configured or upload failed)");
    return `data:${mimeType};base64,${base64}`;

  } catch (error) {
    console.error("Image generation error:", error);
    throw error;
  }
}

export { AD_DIMENSIONS };
