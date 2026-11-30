import type {
  LLMRuntimeProfile,
  RuntimeProfileConfig,
} from "../types";

export const runtimeProfiles: Record<LLMRuntimeProfile, RuntimeProfileConfig> = {
  default: {
    primary: {
      provider: "openai",
      model: process.env.OPENAI_MODEL ?? "gpt-5.3",
    },
  },

  strong_reasoning: {
    primary: {
      provider: "codex-cli",
      model:
        process.env.CODEX_MODEL ??
        process.env.OPENAI_STRONG_MODEL ??
        "gpt-5.6-sol",
    },
    fallback: {
      provider: "ollama",
      model: process.env.OLLAMA_FALLBACK_MODEL ?? "qwen2.5-coder:7b",
    },
  },

  coding_fast: {
    primary: {
      provider: "codex-cli",
      model:
        process.env.CODEX_FAST_MODEL ??
        process.env.OPENAI_FAST_MODEL ??
        process.env.CODEX_MODEL ??
        "gpt-5.4-mini",
    },
    fallback: {
      provider: "ollama",
      model: process.env.OLLAMA_FALLBACK_MODEL ?? "qwen2.5-coder:7b",
    },
  },

  local: {
    primary: {
      provider: "ollama",
      model: process.env.OLLAMA_MODEL ?? "qwen2.5-coder:7b",
    },
  },
};
