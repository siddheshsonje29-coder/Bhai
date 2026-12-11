import { createGoogleGenerativeAI } from "@ai-sdk/google";

export const DEFAULT_PRIMARY_MODEL = "gemini-3.5-flash";
export const DEFAULT_FALLBACK_MODEL = "gemini-3.5-flash-lite";
export const PRIMARY_MODEL_TIMEOUT_MS = 15_000;
export const FALLBACK_MODEL_TIMEOUT_MS = 15_000;

export function getGeminiConfig() {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || "";
  const primaryModel = process.env.GEMINI_PRIMARY_MODEL?.trim() || DEFAULT_PRIMARY_MODEL;
  const fallbackModel = process.env.GEMINI_FALLBACK_MODEL?.trim() || DEFAULT_FALLBACK_MODEL;

  return {
    apiKey,
    isConfigured: apiKey.length > 0 && apiKey !== "your_gemini_api_key_here",
    primaryModel,
    fallbackModel,
  };
}

export function getGoogleProvider() {
  const { apiKey, isConfigured } = getGeminiConfig();
  if (!isConfigured) {
    throw new MissingGeminiKeyError(
      "GEMINI_API_KEY is not configured. Add a valid key to .env (see .env.example) and restart the server.",
    );
  }
  return createGoogleGenerativeAI({ apiKey });
}

export class MissingGeminiKeyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MissingGeminiKeyError";
  }
}

export class SimulatedFallbackError extends Error {
  constructor(message = "Simulated primary Gemini model timeout/failure (Developer Mode).") {
    super(message);
    this.name = "SimulatedFallbackError";
  }
}
