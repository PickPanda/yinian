/**
 * chat 动作内部类型定义：
 * 统一承载推理结果、推荐动作与执行链使用的数据结构。
 */
import type {
  ChatActionKind,
  ChatActionPriority,
  ChatFeatureIntentType,
  ChatInteractionMode,
  ChatRecommendedActionCandidate,
  ChatRecommendedActionSource,
} from "@workflow/protocol";

export type ChatReasonerOutput = {
  interaction_mode: ChatInteractionMode;
  feature_intent_type: ChatFeatureIntentType;
  reasoning_summary?: string;
  recommended_actions: ChatRecommendedActionCandidate[];
};

export type ChatRecommendedAction = {
  id: string;
  kind: ChatActionKind;
  title: string;
  description?: string;
  priority: ChatActionPriority;
  reason: string;
  confirmRequired: boolean;
  enabled: boolean;
  blockedBy: string[];
  payload?: Record<string, unknown>;
  source: ChatRecommendedActionSource;
};
