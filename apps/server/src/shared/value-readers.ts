export function readTrimmedString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : "";
}

export function readOptionalTrimmedString(value: unknown) {
  const normalized = readTrimmedString(value);
  return normalized || undefined;
}

export function readRecordString(
  record: Record<string, unknown> | null | undefined,
  key: string
) {
  return readTrimmedString(record?.[key]);
}

export function readOptionalRecordString(
  record: Record<string, unknown> | null | undefined,
  key: string
) {
  return readOptionalTrimmedString(record?.[key]);
}

export function readRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

export function readStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}
