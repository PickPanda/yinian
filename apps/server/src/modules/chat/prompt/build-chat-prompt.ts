import { CHAT_BASE_PROMPT } from "@workflow/engine";
import type { ChatStage } from "@workflow/protocol";
import { buildChatPromptContext, type ChatPromptContext } from "./build-chat-prompt-context";
import {
  buildCapabilityPrompt,
  resolvePromptCapabilities,
  type PromptCapabilityDecision,
} from "./prompt-capabilities";
import { buildStagePrompt } from "./prompt-stage";

export type ChatPromptDebugInfo = {
  stage: ChatStage;
  prompt_stage: ChatStage;
  raw_llm_stage?: string;
  final_stage?: ChatStage;
  prompt_stage_resolution?: Record<string, unknown>;
  final_stage_resolution?: Record<string, unknown>;
  input_profile: ChatPromptContext["inputProfile"];
  selected_capabilities: PromptCapabilityDecision[];
  suppressed_capabilities: PromptCapabilityDecision[];
};

export async function buildChatPrompt(input: {
  workflowRoot?: string;
  input: string;
  stage: ChatStage;
  session?: ChatPromptContext["session"];
  currentState?: Record<string, unknown>;
  uiEnabled?: boolean;
}): Promise<{
  system: string;
  user: string;
  debug: ChatPromptDebugInfo;
}> {
  const context = await buildChatPromptContext(input);
  const capabilityResolution = resolvePromptCapabilities({
    stage: context.stage,
    hasPendingAction: context.hasPendingAction,
    hasFeatureCandidates: context.hasFeatureCandidates,
    featureCandidateCount: context.summarizedState.feature_candidates.length,
    hasBlueprint: context.artifactSummary.blueprint.exists,
    hasRecipe: context.artifactSummary.recipe.exists,
    hasProject: context.artifactSummary.project.exists,
    uiEnabled: context.uiEnabled,
    inputIsWeak: context.inputProfile.isWeak,
    hasStateSignals: context.inputProfile.hasStateSignals,
    recentMessageCount: context.inputProfile.recentMessageCount,
  });

  return {
    system: [
      CHAT_BASE_PROMPT,
      buildStagePrompt(),
      ...capabilityResolution.capabilities.map(buildCapabilityPrompt),
    ]
      .filter(Boolean)
      .join("\n\n"),
    user: buildContextPrompt(context),
    debug: {
      stage: context.stage,
      prompt_stage: context.stage,
      input_profile: context.inputProfile,
      selected_capabilities: capabilityResolution.selected,
      suppressed_capabilities: capabilityResolution.suppressed,
    } satisfies ChatPromptDebugInfo,
  };
}

function buildContextPrompt(context: ChatPromptContext) {
  return `
用户当前输入：

${context.input}

检索补充上下文（按当前输入相关性排序，仅补充最相关历史与产物事实）：

${JSON.stringify(context.recalledContext.entries, null, 2)}

最近对话摘要：

${JSON.stringify(context.recentMessages, null, 2)}

当前结构化状态摘要：

${JSON.stringify(context.summarizedState, null, 2)}

当前产物事实（这些是真实存在情况，不是推测）：

${JSON.stringify(
    {
      blueprint: context.artifactSummary.blueprint,
      recipe: context.artifactSummary.recipe,
      project: context.artifactSummary.project,
    },
    null,
    2,
  )}

系统状态摘要（仅供参考，不代表本轮最终 stage）：

${JSON.stringify(context.systemStageFacts, null, 2)}

  上一轮阶段连续性参考：

  ${JSON.stringify(
    {
      previous_stage: context.previousStage,
    },
    null,
    2,
  )}

请结合以上上下文输出 ChatTurnResult JSON。
`;
}
