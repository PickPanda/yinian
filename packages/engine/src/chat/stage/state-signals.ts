export function hasRecord(value: unknown): value is Record<string, any> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

export function hasNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function hasVerifiedProject(state: Record<string, unknown> | undefined) {
  const presence = state?.project_presence;
  return hasRecord(presence) && presence.exists === true;
}

export function hasReadableProjectName(state: Record<string, unknown>) {
  if (hasNonEmptyString(state.project_name)) {
    return true;
  }

  return hasRecord(state.smart_defaults) && hasNonEmptyString(state.smart_defaults.project_name);
}

export function hasRepoLayout(value: unknown) {
  return (
    hasRecord(value) &&
    Array.isArray(value.root_structure) &&
    value.root_structure.some((item) => typeof item === "string" && item.trim().length > 0)
  );
}

export function getStringArrayLength(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        .length
    : 0;
}

export function getFeatureArrayLength(value: unknown) {
  return Array.isArray(value)
    ? value.filter(
        (item) => hasRecord(item) && hasNonEmptyString(item.title),
      ).length
    : 0;
}
