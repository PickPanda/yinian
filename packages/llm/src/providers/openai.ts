import type {
  LLMProviderConfig,
  RunLLMParams,
  RunLLMResult,
} from "../types";

type OpenAIChatResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  error?: {
    message?: string;
  };
};

export async function runOpenAI(
  params: RunLLMParams,
  config: LLMProviderConfig
): Promise<RunLLMResult> {
  const apiKey = config.apiKey ?? process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is required");
  }

  const baseUrl = config.baseUrl ?? "https://api.openai.com/v1";

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    params.timeoutMs ?? 120_000
  );

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages: params.messages,
        temperature: params.temperature ?? 0.7,
        ...(params.responseFormat === "json"
          ? {
              response_format: {
                type: "json_object",
              },
            }
          : {}),
      }),
    });

    const json = (await res.json()) as OpenAIChatResponse;

    if (!res.ok) {
      throw new Error(
        json.error?.message ?? `OpenAI request failed: ${res.status}`
      );
    }

    const content = json.choices?.[0]?.message?.content ?? "";

    return {
      content,
      provider: "openai",
      model: config.model,
      raw: json,
    };
  } finally {
    clearTimeout(timeout);
  }
}