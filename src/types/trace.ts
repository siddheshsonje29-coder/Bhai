export type ToolExecutionStatus = "running" | "success" | "error";

export interface ToolCallTrace {
  toolName: string;
  label: string;
  args: Record<string, unknown>;
  status: ToolExecutionStatus;
  latencyMs: number;
  summary: string;
  result?: unknown;
  cacheHit: boolean;
  error?: string;
}

export interface TokenUsageMetrics {
  inputTokens: number | null;
  outputTokens: number | null;
  totalTokens: number | null;
  availability: "actual" | "unavailable";
}

export interface DeveloperTrace {
  toolsCalled: ToolCallTrace[];
  totalLatencyMs: number;
  tokenUsage: TokenUsageMetrics;
  estimatedCostUsd: number | null;
  costNote: string;
  fallbackTriggered: boolean;
  simulatedFallback: boolean;
  selectedModel: string;
  primaryModel: string;
  fallbackModel: string;
  selectedSpecialist: "NONE" | "UZI" | "KABIR" | "LILIC";
  cacheHit: boolean;
  errorInfo?: string;
  intent: string;
}
