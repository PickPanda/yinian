import type {
  LLMProviderConfig,
  RunLLMParams,
  RuntimeProfileConfig,
} from "../types";
import { runtimeProfiles } from "./profiles";

export function resolveRuntimeProfile(
  params: RunLLMParams
): RuntimeProfileConfig {
  if (params.provider && params.model) {
    const direct: LLMProviderConfig = {
      provider: params.provider,
      model: params.model,
    };

    return {
      primary: direct,
    };
  }

  const profile = params.profile ?? "default";
  const config = runtimeProfiles[profile];

  if (!config) {
    throw new Error(`Unknown LLM runtime profile: ${profile}`);
  }

  return config;
}