/**
 * chat 响应读取辅助层：
 * 提供响应恢复与字段提取 helper，供 response builder 复用。
 */
import {
  type ChatAgentResult,
  CHAT_FEATURE_INTENT_TYPES,
  CHAT_INTERACTION_MODES,
  CHAT_LLM_SOURCES,
  type ChatConversationStage,
  type ChatFeatureIntentType,
  type ChatInteractionMode,
  type ChatIterationFacts,
  type ChatProjectFacts,
  type ChatProjectMode,
} from "@workflow/protocol";
import { readRecord } from "../../../shared/value-readers";

export type ChatResponseProject = {
  id: string;
  name: string;
  root: string;
  workflowRoot: string;
};

export function pickString(...values: Array<unknown>): string | undefined {
  for (const value of values) {
    if (typeof value === "string") {
      return value;
    }
  }

  return undefined;
}

export function pickArray(...values: Array<unknown>): unknown[] | undefined {
  for (const value of values) {
    if (Array.isArray(value)) {
      return value;
    }
  }

  return undefined;
}

export function pickRecord(
  ...values: Array<unknown>
): Record<string, unknown> | undefined {
  for (const value of values) {
    const record = readRecord(value);
    if (record) {
      return record;
    }
  }

  return undefined;
}

export function pickFirstDefined<T>(
  ...values: Array<T | undefined>
): T | undefined {
  for (const value of values) {
    if (value !== undefined) {
      return value;
    }
  }

  return undefined;
}

export function pickInteractionMode(
  ...values: Array<unknown>
): ChatInteractionMode {
  for (const value of values) {
    if (
      value === CHAT_INTERACTION_MODES.ADVICE_REQUESTED ||
      value === CHAT_INTERACTION_MODES.ACTION_REQUESTED
    ) {
      return value;
    }
  }

  return CHAT_INTERACTION_MODES.DISCUSSION;
}

export function pickFeatureIntentType(
  ...values: Array<unknown>
): ChatFeatureIntentType {
  for (const value of values) {
    if (
      value === CHAT_FEATURE_INTENT_TYPES.READ ||
      value === CHAT_FEATURE_INTENT_TYPES.GOVERN ||
      value === CHAT_FEATURE_INTENT_TYPES.EXECUTE
    ) {
      return value;
    }
  }

  return CHAT_FEATURE_INTENT_TYPES.NONE;
}

export function readPrimaryProject(meta: unknown): ChatResponseProject | undefined {
  const record = readRecord(meta);
  const id = pickString(record?.project_id);
  const name = pickString(record?.project_name);
  const root = pickString(record?.project_root);

  if (!id || !name || !root) {
    return undefined;
  }

  return {
    id,
    name,
    root,
    workflowRoot: pickString(record?.project_workflow_root) ?? "",
  };
}

export function readResponseStage(
  result: Record<string, unknown> | undefined,
  fallbackStage: string
) {
  return pickString(result?.stage) ?? fallbackStage;
}

export function readResponseClarity(result: Record<string, unknown> | undefined) {
  return typeof result?.clarity === "number" ? result.clarity : 0;
}

export function readResponseMaturity(result: Record<string, unknown> | undefined) {
  return typeof result?.maturity === "number" ? result.maturity : 0;
}

export function readResponseNextAction(result: Record<string, unknown> | undefined) {
  return pickString(result?.next_action);
}

export function readFeatureIntentType(
  primaryMeta: Record<string, unknown> | undefined,
  lastResult: Record<string, unknown> | undefined
) {
  return pickFeatureIntentType(
    primaryMeta?.feature_intent_type,
    lastResult?.feature_intent_type
  );
}

export function readReasoningSummary(
  primaryMeta: Record<string, unknown> | undefined,
  lastResult: Record<string, unknown> | undefined
) {
  return pickString(primaryMeta?.reasoning_summary, lastResult?.reasoning_summary);
}

export function readUiHint(
  primaryMeta: Record<string, unknown> | undefined,
  lastResult: Record<string, unknown> | undefined
) {
  return pickRecord(primaryMeta?.ui_hint, lastResult?.ui_hint);
}

export function readProjectGovernanceResult(
  primaryMeta: Record<string, unknown> | undefined,
  lastResult: Record<string, unknown> | undefined,
  detailState?: Record<string, unknown>
) {
  return pickRecord(
    readAgentOutputRecord(
      "project_governance_result",
      primaryMeta?.agent_results,
      lastResult?.agent_results,
      detailState?.agent_results
    ),
    buildProjectGovernanceResultFromDirection(detailState?.project_direction)
  );
}

export function readProjectExecutionResult(
  primaryMeta: Record<string, unknown> | undefined,
  lastResult: Record<string, unknown> | undefined,
  detailState?: Record<string, unknown>
) {
  return pickRecord(
    readAgentOutputRecord(
      "project_execution_result",
      primaryMeta?.agent_results,
      lastResult?.agent_results,
      detailState?.agent_results
    ),
    buildProjectExecutionResultFromDirection(detailState?.project_direction)
  );
}

export function readFeatureSnapshot(
  primaryMeta: Record<string, unknown> | undefined,
  lastResult: Record<string, unknown> | undefined,
  detailState: Record<string, unknown> | undefined
) {
  return pickRecord(
    readAgentOutputRecord(
      "feature_snapshot",
      primaryMeta?.agent_results,
      lastResult?.agent_results,
      detailState?.agent_results
    ),
    detailState?.feature_snapshot
  );
}

export function readFeaturePriorityResult(
  primaryMeta: Record<string, unknown> | undefined,
  lastResult: Record<string, unknown> | undefined,
  detailState?: Record<string, unknown>
) {
  return pickRecord(
    readAgentOutputRecord(
      "feature_priority_result",
      primaryMeta?.agent_results,
      lastResult?.agent_results,
      detailState?.agent_results
    ),
    detailState?.feature_prioritization
  );
}

export function readStageMeta(
  primaryMeta: Record<string, unknown> | undefined,
  lastResult: Record<string, unknown> | undefined,
  fallbackStageMeta: Record<string, unknown>
) {
  return pickRecord(primaryMeta?.stage_meta, lastResult?.stage_meta) ?? fallbackStageMeta;
}

export function readProjectMode(
  primaryMeta: Record<string, unknown> | undefined,
  lastResult: Record<string, unknown> | undefined
): ChatProjectMode | undefined {
  return pickProjectMode(primaryMeta?.project_mode, lastResult?.project_mode);
}

export function readConversationStage(
  primaryMeta: Record<string, unknown> | undefined,
  lastResult: Record<string, unknown> | undefined
): ChatConversationStage | undefined {
  return pickConversationStage(
    primaryMeta?.conversation_stage,
    lastResult?.conversation_stage
  );
}

export function readProjectFacts(
  primaryMeta: Record<string, unknown> | undefined,
  lastResult: Record<string, unknown> | undefined,
  detailState: Record<string, unknown> | undefined
): ChatProjectFacts | undefined {
  return (
    pickProjectFacts(
      primaryMeta?.project_facts,
      lastResult?.project_facts,
      detailState?.project_facts
    ) ?? undefined
  );
}

export function readIterationFacts(
  primaryMeta: Record<string, unknown> | undefined,
  lastResult: Record<string, unknown> | undefined,
  detailState: Record<string, unknown> | undefined
): ChatIterationFacts | undefined {
  return (
    pickIterationFacts(
      primaryMeta?.iteration_facts,
      lastResult?.iteration_facts,
      detailState?.iteration_facts
    ) ?? undefined
  );
}

export function readDelegationIntents(
  primaryMeta: Record<string, unknown> | undefined,
  lastResult: Record<string, unknown> | undefined
) {
  return (
    pickArray(primaryMeta?.delegation_intents, lastResult?.delegation_intents) ?? []
  );
}

export function readAgentResults(
  primaryMeta: Record<string, unknown> | undefined,
  lastResult: Record<string, unknown> | undefined,
  detailState: Record<string, unknown> | undefined
): ChatAgentResult[] {
  return (
    pickAgentResults(
      primaryMeta?.agent_results,
      lastResult?.agent_results,
      detailState?.agent_results
    ) ?? []
  );
}

function readAgentOutputRecord(
  key: string,
  ...values: Array<unknown>
): Record<string, unknown> | undefined {
  const agentResults = pickAgentResults(...values);
  if (!agentResults) {
    return undefined;
  }

  for (const result of agentResults) {
    const outputs = readRecord(result.outputs);
    const record = readRecord(outputs?.[key]);
    if (record) {
      return record;
    }
  }

  return undefined;
}

function buildProjectGovernanceResultFromDirection(value: unknown) {
  const direction = readRecord(value);
  if (!direction) {
    return undefined;
  }

  const summary = pickString(direction.summary);
  const nextStep =
    pickString(direction.recommended_next_step, direction.next_iteration_focus) ?? "";
  if (!summary || !nextStep) {
    return undefined;
  }

  return {
    title: pickString(direction.project_status, direction.adoption_status) ?? "项目治理判断",
    summary,
    current_focus:
      pickFirstStringFromArray(direction.governance_focus) ??
      pickString(direction.next_iteration_focus, direction.adoption_status) ??
      "",
    why_now:
      pickFirstStringFromArray(direction.runtime_signals) ??
      pickFirstStringFromArray(direction.top_blockers) ??
      summary,
    next_step: nextStep,
    risks: pickStringArray(direction.top_blockers),
  };
}

function buildProjectExecutionResultFromDirection(value: unknown) {
  const direction = readRecord(value);
  if (!direction) {
    return undefined;
  }

  const summary = pickString(direction.summary);
  if (!summary) {
    return undefined;
  }

  const blocker =
    pickFirstStringFromArray(direction.top_blockers) ??
    pickFirstStringFromArray(direction.governance_focus) ??
    "";
  const focus =
    pickString(direction.next_iteration_focus, direction.recommended_next_step) ??
    pickFirstStringFromArray(direction.governance_focus) ??
    "";

  return {
    status: resolveProjectExecutionStatusFromDirection(direction),
    progress_summary: summary,
    current_bottleneck: blocker,
    most_important_gap: blocker,
    recommended_focus: focus,
    why_now:
      pickFirstStringFromArray(direction.runtime_signals) ?? blocker ?? summary,
  };
}

function resolveProjectExecutionStatusFromDirection(
  direction: Record<string, unknown>
) {
  const projectStatus = (pickString(direction.project_status) ?? "").toLowerCase();
  const adoptionStatus = (pickString(direction.adoption_status) ?? "").toLowerCase();

  if (projectStatus.includes("blocked")) {
    return "blocked";
  }

  if (
    projectStatus.includes("execut") ||
    projectStatus.includes("delivery") ||
    projectStatus.includes("active")
  ) {
    return "executing";
  }

  if (adoptionStatus === "scanned" || projectStatus.includes("ready")) {
    return "ready";
  }

  if (
    pickStringArray(direction.top_blockers).length > 0 ||
    adoptionStatus === "needs_scan" ||
    pickStringArray(direction.governance_focus).length > 0 ||
    pickStringArray(direction.runtime_signals).length > 0
  ) {
    return "forming";
  }

  return "early";
}

function pickFirstStringFromArray(value: unknown) {
  return pickStringArray(value)[0];
}

function pickStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.length > 0)
    : [];
}

export function readInteractionMode(
  primaryMeta: Record<string, unknown> | undefined,
  lastResult: Record<string, unknown> | undefined
) {
  return pickInteractionMode(primaryMeta?.interaction_mode, lastResult?.interaction_mode);
}

export function readRecommendedActions(
  primaryMeta: Record<string, unknown> | undefined,
  lastResult: Record<string, unknown> | undefined
) {
  return pickArray(primaryMeta?.recommended_actions, lastResult?.recommended_actions) ?? [];
}

export function readActionButtons(
  primaryMeta: Record<string, unknown> | undefined,
  lastResult: Record<string, unknown> | undefined
) {
  return pickArray(primaryMeta?.action_buttons, lastResult?.action_buttons) ?? [];
}

export function readQuestions(
  primaryMeta: Record<string, unknown> | undefined,
  lastResult: Record<string, unknown> | undefined
) {
  return (
    pickFirstDefined(primaryMeta?.questions, lastResult?.questions) ?? {
      critical: [],
      optional: [],
    }
  );
}

export function readLlmSource(
  primaryMeta: Record<string, unknown> | undefined,
  lastResult: Record<string, unknown> | undefined
) {
  return pickString(primaryMeta?.llm_source, lastResult?.llm_source) ?? CHAT_LLM_SOURCES.UNKNOWN;
}

function pickProjectMode(...values: Array<unknown>): ChatProjectMode | undefined {
  for (const value of values) {
    if (value === "incubation" || value === "iteration" || value === "adoption") {
      return value;
    }
  }

  return undefined;
}

function pickConversationStage(
  ...values: Array<unknown>
): ChatConversationStage | undefined {
  for (const value of values) {
    if (
      value === "direction_exploration" ||
      value === "roundtable_discussion" ||
      value === "blueprint_design" ||
      value === "project_design" ||
      value === "project_ready" ||
      value === "import_assessment" ||
      value === "project_scan" ||
      value === "feature_structuring" ||
      value === "feature_iteration" ||
      value === "release_preparation"
    ) {
      return value;
    }
  }

  return undefined;
}

function pickProjectFacts(
  ...values: Array<unknown>
): ChatProjectFacts | undefined {
  for (const value of values) {
    const record = readRecord(value);
    if (!record) {
      continue;
    }

    return {
      project_exists: record.project_exists === true,
      project_source:
        record.project_source === "new" || record.project_source === "imported"
          ? record.project_source
          : undefined,
      project_id: pickString(record.project_id),
      project_root: pickString(record.project_root),
      blueprint_id: pickString(record.blueprint_id),
      recipe_id: pickString(record.recipe_id),
    };
  }

  return undefined;
}

function pickIterationFacts(
  ...values: Array<unknown>
): ChatIterationFacts | undefined {
  for (const value of values) {
    const record = readRecord(value);
    if (!record) {
      continue;
    }

    return {
      active_feature_id: pickString(record.active_feature_id),
      active_feature_title: pickString(record.active_feature_title),
      active_feature_stage: pickString(record.active_feature_stage),
      top_blockers:
        pickArray(record.top_blockers)?.filter(
          (item): item is string => typeof item === "string"
        ) ?? [],
      next_iteration_focus: pickString(record.next_iteration_focus),
      release_readiness: pickString(record.release_readiness),
    };
  }

  return undefined;
}

function pickAgentResults(...values: Array<unknown>): ChatAgentResult[] | undefined {
  for (const value of values) {
    if (!Array.isArray(value)) {
      continue;
    }

    const results = value
      .map((item) => {
        const record = readRecord(item);
        if (!record) {
          return null;
        }

        const agent = pickString(record.agent);
        const goal = pickString(record.goal);
        const status = pickString(record.status);
        const summary = pickString(record.summary);

        if (
          !agent ||
          !goal ||
          !summary ||
          (status !== "completed" && status !== "blocked" && status !== "skipped")
        ) {
          return null;
        }

        return {
          agent,
          goal,
          status,
          summary,
          outputs: pickRecord(record.outputs) ?? {},
          state_patch: pickRecord(record.state_patch),
          artifacts:
            pickArray(record.artifacts)?.filter(
              (artifact): artifact is { kind: string; id: string } =>
                Boolean(artifact) &&
                typeof artifact === "object" &&
                !Array.isArray(artifact) &&
                typeof (artifact as Record<string, unknown>).kind === "string" &&
                typeof (artifact as Record<string, unknown>).id === "string"
            ) ?? [],
        } as ChatAgentResult;
      })
      .filter((item): item is ChatAgentResult => Boolean(item));

    return results;
  }

  return undefined;
}
