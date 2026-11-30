export function safeParseJson<T = unknown>(content: string): T {
  try {
    return JSON.parse(content) as T;
  } catch {
    const extracted = extractFirstJsonObject(content);

    if (!extracted) {
      throw new Error("Invalid JSON from LLM");
    }

    return JSON.parse(extracted) as T;
  }
}

export function extractFirstJsonObject(content: string): string | null {
  const start = content.indexOf("{");

  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < content.length; i++) {
    const char = content[i];

    if (escaped) {
      escaped = false;
      continue;
    }

    if (char === "\\") {
      escaped = true;
      continue;
    }

    if (char === '"') {
      inString = !inString;
      continue;
    }

    if (inString) continue;

    if (char === "{") depth++;
    if (char === "}") depth--;

    if (depth === 0) {
      return content.slice(start, i + 1);
    }
  }

  return null;
}