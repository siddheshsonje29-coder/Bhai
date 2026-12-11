import type { TokenUsageMetrics } from "@/types/trace";

// Public reference pricing approximations per 1M tokens (USD) for Gemini Flash tiers
const MODEL_PRICING_PER_1M: Record<string, { input: number; output: number }> = {
  "gemini-3.5-flash-lite": { input: 0.075, output: 0.3 },
  "gemini-3.5-flash": { input: 0.15, output: 0.6 },
  "gemini-2.5-flash": { input: 0.15, output: 0.6 },
  "gemini-2.5-flash-lite": { input: 0.075, output: 0.3 },
  "gemini-2.0-flash": { input: 0.1, output: 0.4 },
  "gemini-1.5-flash": { input: 0.075, output: 0.3 },
  "gemini-2.5-pro": { input: 1.25, output: 5.0 },
};

export function normalizeTokenUsage(usage?: {
  inputTokens?: number | null;
  outputTokens?: number | null;
  totalTokens?: number | null;
}): TokenUsageMetrics {
  const input = typeof usage?.inputTokens === "number" ? usage.inputTokens : null;
  const output = typeof usage?.outputTokens === "number" ? usage.outputTokens : null;
  const total =
    typeof usage?.totalTokens === "number"
      ? usage.totalTokens
      : input !== null && output !== null
        ? input + output
        : null;

  if (input === null && output === null && total === null) {
    return {
      inputTokens: null,
      outputTokens: null,
      totalTokens: null,
      availability: "unavailable",
    };
  }

  return {
    inputTokens: input,
    outputTokens: output,
    totalTokens: total,
    availability: "actual",
  };
}

export function estimateCostUsd(
  modelId: string,
  usage: TokenUsageMetrics,
): { estimatedCostUsd: number | null; costNote: string } {
  if (usage.availability === "unavailable" || usage.inputTokens === null || usage.outputTokens === null) {
    return {
      estimatedCostUsd: null,
      costNote: "Token usage unavailable from provider; cost not estimated.",
    };
  }

  const normalized = modelId.toLowerCase();
  const matchedKey = Object.keys(MODEL_PRICING_PER_1M).find((key) => normalized.includes(key));
  const rate = matchedKey ? MODEL_PRICING_PER_1M[matchedKey] : MODEL_PRICING_PER_1M["gemini-2.5-flash"];

  const cost =
    (usage.inputTokens / 1_000_000) * rate.input +
    (usage.outputTokens / 1_000_000) * rate.output;

  return {
    estimatedCostUsd: Number(cost.toFixed(6)),
    costNote: matchedKey
      ? `Estimated from provider token counts using ${matchedKey} reference rates.`
      : "Estimated from provider token counts using default Flash reference rates.",
  };
}
