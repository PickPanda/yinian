import type { BlueprintSpec, ChatSession, ProjectRecipe } from "@workflow/protocol";
import { buildPromptRetrievalItems } from "./build-items";
import { runPythonPromptRetriever } from "../../../../workers/prompt-context-retriever";
import type { RetrievedPromptContext } from "./types";

type PromptStateSummary = Parameters<typeof buildPromptRetrievalItems>[0]["summarizedState"];

export async function retrievePromptContext(input: {
  query: string;
  messages: ChatSession["messages"] | undefined;
  summarizedState: PromptStateSummary;
  blueprint?: BlueprintSpec | null;
  recipe?: ProjectRecipe | null;
  limit?: number;
}) {
  const items = buildPromptRetrievalItems({
    messages: input.messages,
    summarizedState: input.summarizedState,
    blueprint: input.blueprint,
    recipe: input.recipe,
  });

  try {
    return await runPythonPromptRetriever({
      query: input.query,
      items,
      limit: input.limit,
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[yinian-debug] chat:prompt_context_retrieval fallback", {
        error: error instanceof Error ? error.message : "unknown retriever error",
      });
    }

    return {
      entries: buildLocalFallbackEntries(items, input.limit ?? 6),
    } satisfies RetrievedPromptContext;
  }
}

function buildLocalFallbackEntries(
  items: ReturnType<typeof buildPromptRetrievalItems>,
  limit: number,
) {
  return items
    .slice(0, limit)
    .map((item, index) => ({
      id: item.id,
      kind: item.kind,
      label: item.label,
      text: item.text,
      score: Number((1 - index * 0.01).toFixed(4)),
    }));
}

export type * from "./types";
