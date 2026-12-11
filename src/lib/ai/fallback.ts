import { streamText, stepCountIs, type ToolSet } from "ai";
import {
  FALLBACK_MODEL_TIMEOUT_MS,
  getGeminiConfig,
  getGoogleProvider,
  MissingGeminiKeyError,
  PRIMARY_MODEL_TIMEOUT_MS,
  SimulatedFallbackError,
} from "./gemini";
import { estimateCostUsd, normalizeTokenUsage } from "./telemetry";
import type { TokenUsageMetrics } from "@/types/trace";

export interface ModelStreamExecutionParams {
  system: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  tools?: ToolSet;
  simulateFallback?: boolean;
  onTextDelta: (delta: string) => void;
  onAdditionalToolCall?: (toolName: string, args: Record<string, unknown>) => void;
  primaryTimeoutMs?: number;
  fallbackTimeoutMs?: number;
  streamRunner?: typeof invokeModelStream;
}

export interface ModelStreamExecutionResult {
  text: string;
  selectedModel: string;
  primaryModel: string;
  fallbackModel: string;
  fallbackTriggered: boolean;
  simulatedFallback: boolean;
  tokenUsage: TokenUsageMetrics;
  estimatedCostUsd: number | null;
  costNote: string;
  errorInfo?: string;
}

async function invokeModelStream(params: {
  modelId: string;
  system: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  tools?: ToolSet;
  timeoutMs: number;
  onTextDelta: (delta: string) => void;
  onAdditionalToolCall?: (toolName: string, args: Record<string, unknown>) => void;
}): Promise<{ text: string; usage: TokenUsageMetrics }> {
  const google = getGoogleProvider();
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new Error(`Model "${params.modelId}" timed out after ${params.timeoutMs}ms.`));
  }, params.timeoutMs);

  try {
    let streamError: unknown = null;
    const result = streamText({
      model: google(params.modelId),
      system: params.system,
      messages: params.messages,
      tools: params.tools,
      stopWhen: stepCountIs(3),
      abortSignal: controller.signal,
      onError: ({ error }) => {
        streamError = error;
      },
      onStepFinish: (step) => {
        if (params.onAdditionalToolCall && step.toolCalls?.length) {
          for (const tc of step.toolCalls) {
            params.onAdditionalToolCall(
              tc.toolName,
              (tc.input as Record<string, unknown>) ?? {},
            );
          }
        }
      },
    });

    let fullText = "";
    for await (const chunk of result.textStream) {
      if (chunk) {
        fullText += chunk;
        params.onTextDelta(chunk);
      }
    }

    if (streamError) {
      throw streamError instanceof Error ? streamError : new Error(String(streamError));
    }

    const rawUsage = await result.totalUsage;
    const usage = normalizeTokenUsage({
      inputTokens: rawUsage?.inputTokens,
      outputTokens: rawUsage?.outputTokens,
      totalTokens: rawUsage?.totalTokens,
    });

    return { text: fullText, usage };
  } finally {
    clearTimeout(timer);
  }
}

export async function executeGeminiWithFallback(
  params: ModelStreamExecutionParams,
): Promise<ModelStreamExecutionResult> {
  const config = getGeminiConfig();
  const primaryTimeoutMs = params.primaryTimeoutMs ?? PRIMARY_MODEL_TIMEOUT_MS;
  const fallbackTimeoutMs = params.fallbackTimeoutMs ?? FALLBACK_MODEL_TIMEOUT_MS;
  const runStream = params.streamRunner ?? invokeModelStream;

  if (!config.isConfigured && !params.streamRunner) {
    throw new MissingGeminiKeyError(
      "GEMINI_API_KEY is missing or unset. Add GEMINI_API_KEY to your .env file to enable live Gemini streaming.",
    );
  }

  let primaryErrorMsg: string | undefined;
  let fallbackTriggered = false;
  let simulatedFallback = false;

  try {
    if (params.simulateFallback) {
      simulatedFallback = true;
      throw new SimulatedFallbackError(
        `Simulated primary model outage/timeout on ${config.primaryModel} (developer fallback demo).`,
      );
    }

    const primaryOut = await runStream({
      modelId: config.primaryModel,
      system: params.system,
      messages: params.messages,
      tools: params.tools,
      timeoutMs: primaryTimeoutMs,
      onTextDelta: params.onTextDelta,
      onAdditionalToolCall: params.onAdditionalToolCall,
    });

    const cost = estimateCostUsd(config.primaryModel, primaryOut.usage);
    return {
      text: primaryOut.text,
      selectedModel: config.primaryModel,
      primaryModel: config.primaryModel,
      fallbackModel: config.fallbackModel,
      fallbackTriggered: false,
      simulatedFallback: false,
      tokenUsage: primaryOut.usage,
      estimatedCostUsd: cost.estimatedCostUsd,
      costNote: cost.costNote,
    };
  } catch (err) {
    primaryErrorMsg = err instanceof Error ? err.message : String(err);
    fallbackTriggered = true;
  }

  // Fallback attempt
  try {
    const fallbackOut = await runStream({
      modelId: config.fallbackModel,
      system: params.system,
      messages: params.messages,
      tools: params.tools,
      timeoutMs: fallbackTimeoutMs,
      onTextDelta: params.onTextDelta,
      onAdditionalToolCall: params.onAdditionalToolCall,
    });

    const cost = estimateCostUsd(config.fallbackModel, fallbackOut.usage);
    return {
      text: fallbackOut.text,
      selectedModel: config.fallbackModel,
      primaryModel: config.primaryModel,
      fallbackModel: config.fallbackModel,
      fallbackTriggered,
      simulatedFallback,
      tokenUsage: fallbackOut.usage,
      estimatedCostUsd: cost.estimatedCostUsd,
      costNote: cost.costNote,
      errorInfo: primaryErrorMsg,
    };
  } catch (fallbackErr) {
    const fallbackMsg = fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr);
    throw new Error(
      `Primary (${config.primaryModel}) failed: ${primaryErrorMsg}. Fallback (${config.fallbackModel}) also failed: ${fallbackMsg}`,
    );
  }
}
