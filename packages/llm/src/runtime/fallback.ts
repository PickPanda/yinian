import type {
  LLMProviderConfig,
  RunLLMParams,
  RunLLMResult,
} from "../types";
import { runOpenAI } from "../providers/openai";
import { runOllama } from "../providers/ollama";
import { runCodexCli } from "../providers/codex-cli";

export async function runWithProvider(
  params: RunLLMParams,
  config: LLMProviderConfig
): Promise<RunLLMResult> {
  switch (config.provider) {
    case "openai":
      return runOpenAI(params, config);

    case "ollama":
      return runOllama(params, config);

    case "codex-cli":
      return runCodexCli(params, config);

    default:
      throw new Error(`Unsupported provider: ${(config as any).provider}`);
  }
}

export async function runWithFallback(
  params: RunLLMParams,
  primary: LLMProviderConfig,
  fallback?: LLMProviderConfig
): Promise<RunLLMResult> {
  try {
    return await runWithProvider(params, primary);
  } catch (primaryError) {
    if (!fallback) {
      throw primaryError;
    }

    try {
      return await runWithProvider(params, fallback);
    } catch (fallbackError) {
      throw new Error(
        [
          "LLM primary and fallback both failed.",
          `Primary: ${(primaryError as Error).message}`,
          `Fallback: ${(fallbackError as Error).message}`,
        ].join("\n")
      );
    }
  }
}