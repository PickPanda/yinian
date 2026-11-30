import type {
  LLMProviderConfig,
  RunLLMParams,
  RunLLMResult,
} from "../types";

type OllamaChatResponse = {
  message?: {
    content?: string;
  };
  error?: string;
};

export async function runOllama(
  params: RunLLMParams,
  config: LLMProviderConfig
): Promise<RunLLMResult> {
  const baseUrl = config.baseUrl ?? process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    params.timeoutMs ?? 120_000
  );

  try {
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: config.model,
        messages: params.messages,
        stream: false,
        format: params.responseFormat === "json" ? "json" : undefined,
        options: {
          temperature: params.temperature ?? 0.7,
        },
      }),
    });

    const json = (await res.json()) as OllamaChatResponse;

    if (!res.ok) {
      throw new Error(json.error ?? `Ollama request failed: ${res.status}`);
    }

    return {
      content: json.message?.content ?? "",
      provider: "ollama",
      model: config.model,
      raw: json,
    };
  } finally {
    clearTimeout(timeout);
  }
}