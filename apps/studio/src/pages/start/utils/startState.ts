export function asStringArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is string =>
      typeof item === "string" && item.trim().length > 0,
  );
}

export function asFeatureTitles(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return null;
      const title = (item as Record<string, unknown>).title;
      return typeof title === "string" && title.trim() ? title.trim() : null;
    })
    .filter((item): item is string => Boolean(item));
}

export function getStateString(state: Record<string, unknown>, key: string) {
  const value = state[key];
  return typeof value === "string" ? value : "";
}

export function hasNonEmptyString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0;
}

export function hasRecord(value: unknown) {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

export function hasNonEmptyRecord(value: unknown) {
  return (
    hasRecord(value) && Object.keys(value as Record<string, unknown>).length > 0
  );
}

export function hasRootStructure(value: unknown) {
  if (!hasRecord(value)) {
    return false;
  }

  const rootStructure = (value as Record<string, unknown>).root_structure;
  return Array.isArray(rootStructure) && rootStructure.length > 0;
}
