import type { ChatStatePatch } from "@workflow/protocol";

export function mergeChatStatePatch<T extends Record<string, any>>(
  current: T,
  statePatch: ChatStatePatch
): T {
  if (!statePatch.changed) return current;

  const patch = statePatch.patch;

  const next: Record<string, any> = {
    ...current,
  };

  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;

    if (Array.isArray(value)) {
      const existing = Array.isArray(next[key]) ? next[key] : [];
      next[key] = mergeArrayUnique(existing, value);
      continue;
    }

    if (isPlainObject(value)) {
      next[key] = {
        ...(isPlainObject(next[key]) ? next[key] : {}),
        ...value,
      };
      continue;
    }

    next[key] = value;
  }

  return next as T;
}

function mergeArrayUnique<T>(a: T[], b: T[]) {
  return Array.from(
    new Map([...a, ...b].map((item) => [JSON.stringify(item), item])).values()
  );
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(
    value &&
      typeof value === "object" &&
      !Array.isArray(value)
  );
}