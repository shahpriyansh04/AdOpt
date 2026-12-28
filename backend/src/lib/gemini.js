import { GoogleGenAI } from "@google/genai";

const TEXT_MODEL = process.env.GEMINI_TEXT_MODEL || "gemini-flash-latest";
const IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL || "gemini-3.1-flash-image";

/**
 * A problem with the AI provider that the user should see.
 * Never uses status 401: the frontend treats that as an expired session.
 */
export class AiError extends Error {
  constructor(message, { status = 502, code = "ai_provider_error" } = {}) {
    super(message);
    this.name = "AiError";
    this.status = status;
    this.code = code;
  }
}

/**
 * Key order: the user's own key (sent per request), then the server key.
 * Returns null when there is neither, which means demo mode.
 * The key is only ever passed along as an argument: it is not stored or logged.
 */
export function resolveGeminiKey(req) {
  const header = req.get("x-gemini-key")?.trim();
  return header || process.env.GEMINI_API_KEY || null;
}

function toAiError(err) {
  if (err instanceof AiError) return err;
  const status = err?.status;
  const text = String(err?.message || "");

  if (/API_KEY_INVALID|API key not valid|API key expired/i.test(text) || status === 401) {
    return new AiError("Gemini rejected the API key. Check it in Settings.", { status: 400, code: "ai_key_invalid" });
  }
  if (status === 403) {
    return new AiError("This Gemini API key is not allowed to use the model.", { status: 400, code: "ai_key_forbidden" });
  }
  if (status === 429) {
    return new AiError("The Gemini quota for this key is used up. Try again later or use another key.", { status: 429, code: "ai_quota" });
  }
  if (status === 404) {
    return new AiError("The configured Gemini model is not available.", { code: "ai_model_missing" });
  }
  return new AiError("Gemini could not complete the request. Please try again.");
}

/** Ask Gemini for a JSON object and return it parsed. */
export async function generateJson(apiKey, prompt) {
  let text;
  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({ model: TEXT_MODEL, contents: prompt });
    text = (response.text || "").trim();
  } catch (err) {
    const mapped = toAiError(err);
    console.error("Gemini text request failed:", mapped.code, err?.status ?? "");
    throw mapped;
  }

  const match = text.match(/\{[\s\S]*\}/);
  try {
    return JSON.parse(match[0]);
  } catch {
    throw new AiError("Gemini returned an answer in an unexpected format. Please try again.", { code: "ai_bad_response" });
  }
}

/** Generate one image. Returns { base64, mimeType }. */
export async function generateImage(apiKey, prompt, aspectRatio) {
  let response;
  try {
    const ai = new GoogleGenAI({ apiKey });
    response = await ai.models.generateContent({
      model: IMAGE_MODEL,
      contents: prompt,
      config: { responseModalities: ["TEXT", "IMAGE"], imageConfig: { aspectRatio } },
    });
  } catch (err) {
    const mapped = toAiError(err);
    console.error("Gemini image request failed:", mapped.code, err?.status ?? "");
    throw mapped;
  }

  const part = response.candidates?.[0]?.content?.parts?.find((p) => p.inlineData);
  if (!part) throw new AiError("Gemini did not return an image. Try a different prompt.", { code: "ai_no_image" });
  return { base64: part.inlineData.data, mimeType: part.inlineData.mimeType || "image/png" };
}

/** Cheap check that a key works: lists models, generates nothing. */
export async function verifyKey(apiKey) {
  try {
    const ai = new GoogleGenAI({ apiKey });
    await ai.models.list({ config: { pageSize: 1 } });
  } catch (err) {
    throw toAiError(err);
  }
}

/** Send an error to the client, keeping provider errors readable. */
export function sendError(res, err, label) {
  if (err instanceof AiError) return res.status(err.status).json({ error: err.message, code: err.code });
  console.error(`${label} error:`, err);
  return res.status(500).json({ error: "Something went wrong. Please try again." });
}
