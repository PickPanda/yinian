/**
 * project mode 路由解析：
 * 负责判断当前对话主场属于孵化、迭代还是接管。
 */
import type {
  ChatProjectFacts,
  ChatProjectMode,
  ChatSession,
} from "@workflow/protocol";

type SessionInput = Pick<ChatSession, "purpose">;

export function resolveProjectMode(input: {
  session?: SessionInput;
  state?: Record<string, unknown>;
  projectFacts: ChatProjectFacts;
  requestedProjectMode?: unknown;
}): ChatProjectMode {
  const requestedProjectMode = readProjectMode(input.requestedProjectMode);
  if (requestedProjectMode) {
    return requestedProjectMode;
  }

  if (input.projectFacts.project_source === "imported") {
    return "adoption";
  }

  if (input.projectFacts.project_exists || hasIterationSignal(input.state)) {
    return "iteration";
  }

  if (input.session?.purpose === "feature_refinement") {
    return "iteration";
  }

  return "incubation";
}

function hasIterationSignal(state?: Record<string, unknown>) {
  if (!state) {
    return false;
  }

  return Boolean(
    readRecord(state.active_feature) ||
      readRecord(state.project_feature_alignment)?.active_feature ||
      readRecord(state.feature_snapshot)
  );
}

function readProjectMode(value: unknown): ChatProjectMode | undefined {
  return value === "incubation" || value === "iteration" || value === "adoption"
    ? value
    : undefined;
}

function readRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}
