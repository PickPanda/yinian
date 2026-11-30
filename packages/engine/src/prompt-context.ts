export type PromptContextMessage = {
  role: string;
  content: string;
};

type SummarizeMessagesOptions = {
  limit?: number;
  maxCharsPerMessage?: number;
};

export function summarizePromptMessages(
  messages: PromptContextMessage[] | undefined,
  options: SummarizeMessagesOptions = {},
) {
  const limit = options.limit ?? 4;
  const maxCharsPerMessage = options.maxCharsPerMessage ?? 240;
  const source = Array.isArray(messages) ? messages : [];
  const selected = source.slice(-limit);

  return selected.map((message) => ({
    role: message.role,
    content: truncateText(message.content, maxCharsPerMessage),
  }));
}

export function summarizePromptState(state: Record<string, unknown> | undefined) {
  const source = state ?? {};
  const pendingAction = readPendingAction(source);

  return {
    stage: readString(source, "stage"),
    summary: readString(source, "summary"),
    inferred_goal: readString(source, "inferred_goal"),
    project_name: readString(source, "project_name"),
    project_root: readString(source, "project_root"),
    product_shape: readString(source, "product_shape"),
    target_users: readStringArray(source, "target_users").slice(0, 3),
    problems: readStringArray(source, "problems").slice(0, 3),
    value_props: readStringArray(source, "value_props").slice(0, 3),
    mvp_hypothesis: readStringArray(source, "mvp_hypothesis").slice(0, 3),
    risks: readStringArray(source, "risks").slice(0, 3),
    open_questions: readStringArray(source, "open_questions").slice(0, 3),
    technical_decisions: readStringRecord(source, "technical_decisions"),
    repo_layout: readRepoLayout(source),
    active_persona_skill_names: readStringArray(
      source,
      "active_persona_skill_names",
    ).slice(0, 3),
    feature_candidates: readFeatureCandidates(source).slice(0, 3),
    project_presence: readProjectPresence(source),
    pending_action: pendingAction,
  };
}

function truncateText(value: string, maxChars: number) {
  const normalized = value.trim();
  if (normalized.length <= maxChars) {
    return normalized;
  }

  return `${normalized.slice(0, Math.max(0, maxChars - 1)).trimEnd()}...`;
}

function readString(state: Record<string, unknown>, key: string) {
  const value = state[key];
  return typeof value === "string" && value.trim() ? truncateText(value, 240) : "";
}

function readStringArray(state: Record<string, unknown>, key: string) {
  const value = state[key];
  if (!Array.isArray(value)) return [];

  return value
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .map((item) => truncateText(item, 120));
}

function readFeatureCandidates(state: Record<string, unknown>) {
  const value = state.feature_candidates;
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      if (typeof item === "string" && item.trim()) {
        return truncateText(item, 120);
      }

      if (!item || typeof item !== "object" || Array.isArray(item)) {
        return null;
      }

      const title = (item as Record<string, unknown>).title;
      return typeof title === "string" && title.trim()
        ? truncateText(title, 120)
        : null;
    })
    .filter((item): item is string => Boolean(item));
}

function readStringRecord(state: Record<string, unknown>, key: string) {
  const value = state[key];
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value)
      .filter(([, item]) => typeof item === "string" && item.trim().length > 0)
      .slice(0, 8)
      .map(([entryKey, entryValue]) => [entryKey, truncateText(entryValue as string, 120)]),
  );
}

function readRepoLayout(state: Record<string, unknown>) {
  const value = state.repo_layout;
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }

  const rootStructure = Array.isArray((value as Record<string, unknown>).root_structure)
    ? ((value as Record<string, unknown>).root_structure as unknown[])
        .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        .slice(0, 8)
        .map((item) => truncateText(item, 120))
    : [];

  return rootStructure.length ? { root_structure: rootStructure } : undefined;
}

function readPendingAction(state: Record<string, unknown>) {
  const value = state.pending_action;
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }

  const record = value as Record<string, unknown>;
  const payload =
    record.payload && typeof record.payload === "object" && !Array.isArray(record.payload)
      ? (record.payload as Record<string, unknown>)
      : {};

  return {
    kind: typeof record.kind === "string" ? record.kind : "",
    title: typeof record.title === "string" ? truncateText(record.title, 120) : "",
    payload: {
      project_name:
        typeof payload.project_name === "string"
          ? truncateText(payload.project_name, 120)
          : "",
      project_root:
        typeof payload.project_root === "string"
          ? truncateText(payload.project_root, 160)
          : "",
      blueprint_id:
        typeof payload.blueprint_id === "string" ? payload.blueprint_id : "",
      recipe_id:
        typeof payload.recipe_id === "string" ? payload.recipe_id : "",
    },
  };
}

function readProjectPresence(state: Record<string, unknown>) {
  const value = state.project_presence;
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }

  const record = value as Record<string, unknown>;
  return {
    checked: record.checked === true,
    exists: record.exists === true,
    project_id:
      typeof record.project_id === "string" ? truncateText(record.project_id, 80) : "",
    project_name:
      typeof record.project_name === "string"
        ? truncateText(record.project_name, 120)
        : "",
    project_root:
      typeof record.project_root === "string"
        ? truncateText(record.project_root, 160)
        : "",
  };
}
