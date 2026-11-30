/**
 * chat actions 测试夹具（test-only，不得被生产代码依赖）。
 * 构造 ChatReasonerOutput / ChatStageMeta / ChatSession / 候选 Feature 等最小可用数据。
 */
import {
  CHAT_ACTION_KINDS,
  CHAT_FEATURE_INTENT_TYPES,
  CHAT_INTERACTION_MODES,
  type ChatActionKind,
  type ChatFeatureIntentType,
  type ChatInteractionMode,
  type ChatSession,
  type ChatStageMeta,
  type ChatRecommendedActionCandidate,
} from "@workflow/protocol";
import type { ChatReasonerOutput } from "../../actions/action-types";
import type { FeatureCandidateRecord } from "@/modules/project-runtime/feature";

export function mkReasoner(overrides: Partial<ChatReasonerOutput> = {}): ChatReasonerOutput {
  return {
    interaction_mode: CHAT_INTERACTION_MODES.DISCUSSION,
    feature_intent_type: CHAT_FEATURE_INTENT_TYPES.NONE,
    reasoning_summary: "test reasoning",
    recommended_actions: [],
    ...overrides,
  };
}

export function mkStageMeta(overrides: Partial<ChatStageMeta> = {}): ChatStageMeta {
  return {
    stage: "explore",
    label: "探索阶段",
    objective: "理解当前方向",
    next_step: "继续对话",
    pending_signals: [],
    readiness: {
      blueprint_ready: false,
      recipe_ready: false,
      project_ready: false,
      blueprint_missing: [],
      recipe_missing: [],
      missing_requirements: [],
    },
    ...overrides,
  };
}

export function mkSession(overrides: Partial<ChatSession> = {}): ChatSession {
  const now = new Date().toISOString();
  return {
    id: `chat-test-${process.pid}-${Date.now()}`,
    purpose: "idea_incubation",
    status: "active",
    related: {},
    stage: "explore",
    messages: [],
    created_at: now,
    updated_at: now,
    ...overrides,
  } as ChatSession;
}

export function mkActionCandidate(
  kind: ChatActionKind,
  overrides: Partial<ChatRecommendedActionCandidate> = {}
): ChatRecommendedActionCandidate {
  return {
    kind,
    title: "test action",
    priority: "p0",
    reason: "test",
    ...overrides,
  };
}

export function mkFeatureCandidate(
  title: string,
  description = ""
): FeatureCandidateRecord {
  return { title, description, flow_id: "development" };
}

/**
 * 构造满足 buildChatReadiness project_ready=true 的最小 state 片段。
 * 用于 CREATE_PROJECT 的 pending/confirm/cancel 状态机测试。
 */
export function mkProjectReadyState(): Record<string, unknown> {
  return {
    project_name: "Demo Project",
    target_users: ["开发者"],
    problems: ["效率低"],
    mvp_hypothesis: ["做一个工具"],
    feature_candidates: [{ title: "Feature A", description: "", flow_id: "development" }],
    technical_decisions: {
      frontend: "React",
      backend: "Node",
      database: "SQLite",
      auth: "JWT",
      deployment: "Docker",
      repo_strategy: "monorepo",
    },
    repo_layout: { root_structure: ["apps", "packages"] },
  };
}

export function mkFeatureCandidatesState(
  candidates: FeatureCandidateRecord[],
  source: "feature_agent" | "explicit_confirmation" = "feature_agent"
): Record<string, unknown> {
  return {
    feature_candidates: candidates,
    feature_candidates_source: source,
  };
}
