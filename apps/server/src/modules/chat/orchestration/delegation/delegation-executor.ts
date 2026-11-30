/**
 * delegation 执行层：
 * 负责把已计划的 delegation 真正路由到可执行的 agent 入口。
 */
import type { ChatAgentResult, ChatSession } from "@workflow/protocol";
import {
  executeArchitectureAgentDelegation,
  executeEngineeringAgentDelegation,
  executeFeatureAgentDelegation,
  executeProjectAgentDelegation,
  executeProductAgentDelegation,
  executeRoundtableAgentDelegation,
} from "../../agents";
import {
  CHAT_DELEGATION_EXECUTION_STATUSES,
  type ChatDelegationExecution,
} from "./delegation-types";
import { readStringArray, readTrimmedString } from "@/shared/value-readers";

export async function executeDelegation(input: {
  workflowRoot: string;
  chatId: string;
  userInput: string;
  session: ChatSession;
  state: Record<string, unknown>;
  messages: Array<{ role: string; content: string }>;
  execution: ChatDelegationExecution;
}) {
  if (
    input.execution.status !== CHAT_DELEGATION_EXECUTION_STATUSES.PLANNED ||
    !input.execution.active_intent
  ) {
    return {
      execution: input.execution,
      nextState: input.state,
    };
  }

  if (input.execution.node === "product_agent") {
    const result = await executeProductAgentDelegation({
      workflowRoot: input.workflowRoot,
      chatId: input.chatId,
      userInput: input.userInput,
      session: input.session,
      state: input.state,
      messages: input.messages,
      intent: input.execution.active_intent,
    });

    return {
      execution: {
        ...input.execution,
        reason: "product delegation 已执行，并将结构化产品洞察回写到 state",
        execution_result: {
          agent: "product",
          goal: input.execution.active_intent.goal,
          status: "completed",
          summary: result.result.summary,
          outputs: {
            product_direction: result.result,
            llm_source: result.llm_source,
          },
          artifacts: [],
        } satisfies ChatAgentResult,
      },
      nextState: result.state,
    };
  }

  if (input.execution.node === "engineering_agent") {
    const result = await executeEngineeringAgentDelegation({
      workflowRoot: input.workflowRoot,
      chatId: input.chatId,
      userInput: input.userInput,
      session: input.session,
      state: input.state,
      messages: input.messages,
      intent: input.execution.active_intent,
    });

    return {
      execution: {
        ...input.execution,
        reason: "engineering delegation 已执行，并将结构化工程判断回写到 state",
        execution_result: {
          agent: "engineering",
          goal: input.execution.active_intent.goal,
          status: "completed",
          summary: result.result.summary,
          outputs: {
            engineering_direction: result.result,
            llm_source: result.llm_source,
          },
          artifacts: [],
        } satisfies ChatAgentResult,
      },
      nextState: result.state,
    };
  }

  if (input.execution.node === "architecture_agent") {
    const result = await executeArchitectureAgentDelegation({
      workflowRoot: input.workflowRoot,
      chatId: input.chatId,
      userInput: input.userInput,
      session: input.session,
      state: input.state,
      messages: input.messages,
      intent: input.execution.active_intent,
    });

    return {
      execution: {
        ...input.execution,
        reason: "architecture delegation 已执行，并将结构化架构边界回写到 state",
        execution_result: {
          agent: "architecture",
          goal: input.execution.active_intent.goal,
          status: "completed",
          summary: result.result.summary,
          outputs: {
            architecture_direction: result.result,
            llm_source: result.llm_source,
          },
          artifacts: [],
        } satisfies ChatAgentResult,
      },
      nextState: result.state,
    };
  }

  if (input.execution.node === "feature_agent") {
    const result = await executeFeatureAgentDelegation({
      workflowRoot: input.workflowRoot,
      chatId: input.chatId,
      userInput: input.userInput,
      session: input.session,
      state: input.state,
      messages: input.messages,
      intent: input.execution.active_intent,
    });

    return {
      execution: {
        ...input.execution,
        reason: "feature delegation 已执行，并将结构化 feature 拆分结果回写到 state",
        execution_result: {
          agent: "feature",
          goal: input.execution.active_intent.goal,
          status: "completed",
          summary: result.result.summary,
          outputs: {
            feature_direction: result.result,
            feature_snapshot: result.state.feature_snapshot,
            feature_priority_result: result.result.feature_prioritization,
            llm_source: result.llm_source,
          },
          artifacts: [],
        } satisfies ChatAgentResult,
      },
      nextState: result.state,
    };
  }

  if (input.execution.node === "roundtable_agent") {
    const result = await executeRoundtableAgentDelegation({
      workflowRoot: input.workflowRoot,
      chatId: input.chatId,
      userInput: input.userInput,
      session: input.session,
      state: input.state,
      messages: input.messages,
      intent: input.execution.active_intent,
    });

    return {
      execution: {
        ...input.execution,
        reason: "roundtable delegation 已执行，并将多视角结论整合回 state",
        execution_result: {
          agent: "roundtable",
          goal: input.execution.active_intent.goal,
          status: "completed",
          summary: result.result.summary,
          outputs: {
            roundtable_direction: result.result,
            llm_source: result.llm_source,
          },
          artifacts: [],
        } satisfies ChatAgentResult,
      },
      nextState: result.state,
    };
  }

  if (input.execution.node === "project_agent") {
    const result = await executeProjectAgentDelegation({
      workflowRoot: input.workflowRoot,
      chatId: input.chatId,
      userInput: input.userInput,
      session: input.session,
      state: input.state,
      messages: input.messages,
      intent: input.execution.active_intent,
    });

    return {
      execution: {
        ...input.execution,
        reason: "project delegation 已执行，并将 runtime / adoption / governance 判断回写到 state",
        execution_result: {
          agent: "project",
          goal: input.execution.active_intent.goal,
          status: "completed",
          summary: result.result.summary,
          outputs: {
            project_direction: result.result,
            project_governance_result: toProjectGovernanceResult(result.result),
            project_execution_result: toProjectExecutionResult(
              result.result
            ),
            llm_source: result.llm_source,
          },
          artifacts: [],
        } satisfies ChatAgentResult,
      },
      nextState: result.state,
    };
  }

  return {
    execution: input.execution,
    nextState: input.state,
  };
}

function toProjectGovernanceResult(input: {
  summary: string;
  project_status: string;
  adoption_status: string;
  runtime_signals: string[];
  governance_focus: string[];
  top_blockers: string[];
  recommended_next_step: string;
}) {
  const currentFocus =
    input.governance_focus[0] || input.adoption_status || input.project_status;
  const whyNow =
    input.runtime_signals[0] || input.top_blockers[0] || input.summary;

  return {
    title: input.project_status || "项目治理判断",
    summary: input.summary,
    current_focus: currentFocus,
    why_now: whyNow,
    next_step: input.recommended_next_step,
    risks: input.top_blockers,
  };
}

function toProjectExecutionResult(input: {
  summary: string;
  project_status: string;
  adoption_status: string;
  runtime_signals: string[];
  governance_focus: string[];
  top_blockers: string[];
  recommended_next_step: string;
}) {
  const currentBottleneck = input.top_blockers[0] || input.governance_focus[0] || "";
  const recommendedFocus =
    input.governance_focus[0] || input.recommended_next_step || "";

  return {
    status: resolveProjectExecutionStatus(input),
    progress_summary: input.summary,
    current_bottleneck: currentBottleneck,
    most_important_gap: currentBottleneck,
    recommended_focus: recommendedFocus,
    why_now:
      input.runtime_signals[0] || currentBottleneck || input.summary,
  };
}

function resolveProjectExecutionStatus(input: {
  project_status: string;
  adoption_status: string;
  runtime_signals: string[];
  governance_focus: string[];
  top_blockers: string[];
}) {
  const projectStatus = readTrimmedString(input.project_status).toLowerCase();
  const adoptionStatus = readTrimmedString(input.adoption_status).toLowerCase();
  const blockers = readStringArray(input.top_blockers);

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
    blockers.length > 0 ||
    adoptionStatus === "needs_scan" ||
    input.governance_focus.length > 0 ||
    input.runtime_signals.length > 0
  ) {
    return "forming";
  }

  return "early";
}
