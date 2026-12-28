export const API_BASE = (process.env.NEXT_PUBLIC_API_BASE || "http://localhost:4000").replace(/\/$/, "");

const GEMINI_KEY = "geminiApiKey";

/** The user's own Gemini key. Kept only in this browser. */
export const getGeminiKey = () => (typeof window === "undefined" ? "" : localStorage.getItem(GEMINI_KEY) || "");
export const saveGeminiKey = (key) => localStorage.setItem(GEMINI_KEY, key.trim());
export const clearGeminiKey = () => localStorage.removeItem(GEMINI_KEY);

/**
 * Request to our API with the session token and, if saved, the user's own AI key.
 * On an expired session the AuthProvider signs the user out.
 */
export async function apiFetch(path, options = {}) {
  const token = localStorage.getItem("authToken");
  const key = getGeminiKey();
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(key ? { "X-Gemini-Key": key } : {}),
      ...options.headers,
    },
  });
  if (response.status === 401 && token) window.dispatchEvent(new Event("session-expired"));
  return response;
}

/** apiFetch that returns the JSON body and throws the server's message on failure. */
export async function apiJson(path, options) {
  const response = await apiFetch(path, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || data.error || "Something went wrong. Please try again.");
  return data;
}

/** Images stored by the API itself have a path instead of a full URL. */
export const assetUrl = (url) => (url?.startsWith("/") ? `${API_BASE}${url}` : url);

/** Images from other sites go through the API, because many sites block hotlinking. */
export const proxiedImage = (url) => `${API_BASE}/api/proxy-image?url=${encodeURIComponent(url)}`;
