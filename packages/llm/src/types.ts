export type LLMProvider = "openai" | "ollama" | "codex-cli";

export type LLMMessageRole = "system" | "user" | "assistant";

export type LLMMessage = {
  role: LLMMessageRole;
  content: string;
};

export type LLMResponseFormat = "text" | "json";

export type LLMRuntimeProfile =
  | "default"
  | "strong_reasoning"
  | "coding_fast"
  | "local";

export type LLMProviderConfig = {
  provider: LLMProvider;
  model: string;
  baseUrl?: string;
  apiKey?: string;
};

export type RunLLMParams = {
  messages: LLMMessage[];

  /**
   * 直接指定 provider/model 时优先级最高
   */
  provider?: LLMProvider;
  model?: string;

  /**
   * 推荐业务层传 profile，而不是直接传模型
   */
  profile?: LLMRuntimeProfile;

  temperature?: number;

  responseFormat?: LLMResponseFormat;

  timeoutMs?: number;

  /**
   * 额外透传参数
   */
  metadata?: Record<string, unknown>;
};

export type RunLLMResult = {
  content: string;
  provider: LLMProvider;
  model: string;
  raw?: unknown;
};

export type LLMProviderRunner = (
  params: RunLLMParams,
  config: LLMProviderConfig
) => Promise<RunLLMResult>;

export type RuntimeProfileConfig = {
  primary: LLMProviderConfig;
  fallback?: LLMProviderConfig;
};