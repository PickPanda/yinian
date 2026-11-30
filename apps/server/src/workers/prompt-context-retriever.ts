import { runPythonWorker } from "./run-python-worker";
import type {
  PromptRetrievalItem,
  RetrievedPromptContext,
  RetrievedPromptContextEntry,
} from "../modules/chat/prompt/context-retrieval/types";

export async function runPythonPromptRetriever(input: {
  query: string;
  items: PromptRetrievalItem[];
  limit?: number;
}): Promise<RetrievedPromptContext> {
  if (!input.items.length) {
    return { entries: [] };
  }

  const result = await runPythonWorker<{ entries?: unknown }>({
    workerPath: "python/prompt-context-retriever.py",
    payload: {
      query: input.query,
      limit: input.limit ?? 6,
      items: input.items,
    },
  });

  return {
    entries: normalizeEntries(result.entries),
  };
}

function normalizeEntries(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((entry) => normalizeEntry(entry))
    .filter((entry): entry is RetrievedPromptContextEntry => Boolean(entry))
    .slice(0, 6);
}

function normalizeEntry(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const id = typeof record.id === "string" ? record.id : "";
  const kind = record.kind;
  const label = typeof record.label === "string" ? record.label : "";
  const text = typeof record.text === "string" ? record.text : "";
  const score =
    typeof record.score === "number"
      ? Number(record.score.toFixed(4))
      : Number.parseFloat(String(record.score ?? "0")) || 0;

  if (!id || !label || !text) {
    return null;
  }

  if (kind !== "message" && kind !== "state" && kind !== "artifact") {
    return null;
  }

  return {
    id,
    kind,
    label,
    text,
    score,
  } satisfies RetrievedPromptContextEntry;
}
