import type { ChatStage } from "@workflow/protocol";

type ChatPromptCapability =
  | "pending_action_decision";

export type ChatPromptCapabilityContext = {
  stage: ChatStage;
  hasPendingAction: boolean;
  hasFeatureCandidates: boolean;
  featureCandidateCount: number;
  hasBlueprint: boolean;
  hasRecipe: boolean;
  hasProject: boolean;
  uiEnabled: boolean;
  inputIsWeak: boolean;
  hasStateSignals: boolean;
  recentMessageCount: number;
};

export type PromptCapabilityDecision = {
  capability: ChatPromptCapability;
  reason: string;
};

export type PromptCapabilityResolution = {
  capabilities: ChatPromptCapability[];
  selected: PromptCapabilityDecision[];
  suppressed: PromptCapabilityDecision[];
};

export function resolvePromptCapabilities(
  input: ChatPromptCapabilityContext,
): PromptCapabilityResolution {
  const selected: PromptCapabilityDecision[] = [];
  const suppressed: PromptCapabilityDecision[] = [];
  decideCapability(
    "pending_action_decision",
    shouldIncludePendingActionDecision(input),
    selected,
    suppressed,
  );

  return {
    capabilities: selected.map((item) => item.capability),
    selected,
    suppressed,
  };
}

export function buildCapabilityPrompt(_capability: ChatPromptCapability) {
  return `能力：pending_action_decision

用途：当结构化状态里存在 pending_action 时，系统正在等待用户决定是否继续执行该动作。此时优先理解用户这一轮输入相对于 pending_action 的真实意图（确认、取消、修改或尚不明确），并输出 pending_action_decision。

decision 语义：
- none：无需处理 pending_action
- confirm：用户确认继续执行
- cancel：用户取消
- revise：用户在修改 pending_action 的参数
- unclear：无法确定用户意图

revise 时，把本轮确认过的变更放进 payload_patch。`;
}

function decideCapability(
  capability: ChatPromptCapability,
  decision: { include: boolean; reason: string },
  selected: PromptCapabilityDecision[],
  suppressed: PromptCapabilityDecision[],
) {
  const target = decision.include ? selected : suppressed;
  target.push({
    capability,
    reason: decision.reason,
  });
}

function shouldIncludePendingActionDecision(input: ChatPromptCapabilityContext) {
  if (input.hasPendingAction) {
    return include("存在 pending_action，需要优先判断用户确认意图");
  }

  return suppress("当前没有 pending_action");
}

function include(reason: string) {
  return {
    include: true,
    reason,
  };
}

function suppress(reason: string) {
  return {
    include: false,
    reason,
  };
}
