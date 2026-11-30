import type { ChatSession, ChatStage } from "@workflow/protocol";
import {
  buildChatStageMeta,
  summarizePromptMessages,
  summarizePromptState,
} from "@workflow/engine";
import { loadSessionBlueprint, loadSessionRecipe } from "../session/session-artifacts";
import { retrievePromptContext, type RetrievedPromptContext } from "./context-retrieval";

export type ChatPromptContext = {
  workflowRoot?: string;
  input: string;
  stage: ChatStage;
  session?: ChatSession;
  currentState: Record<string, unknown>;
  recentMessages: ReturnType<typeof summarizePromptMessages>;
  recalledContext: RetrievedPromptContext;
  summarizedState: ReturnType<typeof summarizePromptState>;
  systemStageFacts: ReturnType<typeof buildChatStageMeta>;
  artifactSummary: {
    blueprint: { exists: boolean; id: string };
    recipe: { exists: boolean; id: string };
    project: { exists: boolean; id: string };
  };
  previousStage: ChatStage | null;
  hasPendingAction: boolean;
  hasFeatureCandidates: boolean;
  uiEnabled: boolean;
  inputProfile: {
    trimmedInput: string;
    charCount: number;
    recentMessageCount: number;
    hasStateSignals: boolean;
    isWeak: boolean;
  };
};

export async function buildChatPromptContext(input: {
  workflowRoot?: string;
  input: string;
  stage: ChatStage;
  session?: ChatSession;
  currentState?: Record<string, unknown>;
  uiEnabled?: boolean;
}): Promise<ChatPromptContext> {
  const currentState = input.currentState ?? {};
  const trimmedInput = input.input.trim();
  const filteredMessages = filterPromptRecentMessages(input.session?.messages);
  const recentMessages = summarizePromptMessages(
    filteredMessages,
    {
      limit: 4,
      maxCharsPerMessage: 240,
    },
  );
  const summarizedState = summarizePromptState(currentState);
  const hasStateSignals = hasMeaningfulPromptStateSignals(summarizedState);
  const [blueprintArtifact, recipeArtifact] = await Promise.all([
    loadPromptBlueprintArtifact(input.workflowRoot, input.session?.related?.blueprint_id),
    loadPromptRecipeArtifact(input.workflowRoot, input.session?.related?.recipe_id),
  ]);
  const recalledContext = await retrievePromptContext({
    query: input.input,
    messages: filteredMessages,
    summarizedState,
    blueprint: blueprintArtifact,
    recipe: recipeArtifact,
  });

  return {
    workflowRoot: input.workflowRoot,
    input: input.input,
    stage: input.stage,
    session: input.session,
    currentState,
    recentMessages,
    recalledContext,
    summarizedState,
    systemStageFacts: buildChatStageMeta({
      stage: input.stage,
      currentState,
    }),
    artifactSummary: {
      blueprint: {
        exists: Boolean(input.session?.related?.blueprint_id),
        id: input.session?.related?.blueprint_id ?? "",
      },
      recipe: {
        exists: Boolean(input.session?.related?.recipe_id),
        id: input.session?.related?.recipe_id ?? "",
      },
      project: {
        exists: summarizedState.project_presence?.exists === true,
        id:
          input.session?.related?.project_id ??
          summarizedState.project_presence?.project_id ??
          "",
      },
    },
    previousStage: input.session?.stage ? input.session.stage : null,
    hasPendingAction: Boolean(summarizedState.pending_action),
    hasFeatureCandidates: summarizedState.feature_candidates.length > 0,
    uiEnabled: input.uiEnabled ?? true,
    inputProfile: {
      trimmedInput,
      charCount: trimmedInput.length,
      recentMessageCount: recentMessages.length,
      hasStateSignals,
      isWeak:
        trimmedInput.length <= 18 &&
        recentMessages.length <= 1 &&
        !hasStateSignals,
    },
  };
}

async function loadPromptBlueprintArtifact(
  workflowRoot: string | undefined,
  blueprintId: string | undefined,
) {
  if (!workflowRoot || !blueprintId) {
    return null;
  }

  const result = await loadSessionBlueprint(workflowRoot, blueprintId).catch(() => null);
  return result?.blueprint ?? null;
}

async function loadPromptRecipeArtifact(
  workflowRoot: string | undefined,
  recipeId: string | undefined,
) {
  if (!workflowRoot || !recipeId) {
    return null;
  }

  const result = await loadSessionRecipe(workflowRoot, recipeId).catch(() => null);
  return result?.recipe ?? null;
}

function filterPromptRecentMessages(messages: ChatSession["messages"] | undefined) {
  if (!Array.isArray(messages)) {
    return [];
  }

  return messages.filter((message) => {
    if (!message || typeof message !== "object") {
      return false;
    }

    if (message.role === "user") {
      return true;
    }

    const llmSource =
      message.meta &&
      typeof message.meta === "object" &&
      !Array.isArray(message.meta) &&
      typeof message.meta.llm_source === "string"
        ? message.meta.llm_source
        : "";

    return !llmSource.includes("local_fallback");
  });
}

function hasMeaningfulPromptStateSignals(
  summarizedState: ReturnType<typeof summarizePromptState>,
) {
  return Boolean(
    summarizedState.summary ||
      summarizedState.inferred_goal ||
      summarizedState.project_name ||
      summarizedState.project_root ||
      summarizedState.product_shape ||
      summarizedState.target_users.length ||
      summarizedState.problems.length ||
      summarizedState.value_props.length ||
      summarizedState.mvp_hypothesis.length ||
      summarizedState.risks.length ||
      summarizedState.open_questions.length ||
      Object.keys(summarizedState.technical_decisions).length ||
      summarizedState.repo_layout?.root_structure?.length ||
      summarizedState.feature_candidates.length,
  );
}
