import {
  CHAT_THINKING_ARTIFACT_ACTIONS,
  CHAT_THINKING_ARTIFACT_KINDS,
  CHAT_THINKING_DISPLAY_KINDS,
  CHAT_THINKING_EVENT_TYPES,
  type ChatSession,
} from "@workflow/protocol";
import { createChatThinkingReporter } from "./events";
import {
  createActionExecutionArtifacts,
  createRuntimeValidationArtifacts,
  createSessionContextArtifacts,
} from "./timeline-artifacts";

export function createChatThinkingController(input: {
  requestId?: string;
  chatId?: string;
}) {
  const reporter = createChatThinkingReporter(input);
  const turnStartedAt = Date.now();
  const agentStartedAtByGroupKey = new Map<string, number>();
  let roundtableStartedAt: number | undefined;

  return {
    enabled: reporter.enabled,
    publishTurnStarted(params: { inputText: string; retry?: boolean }) {
      const summary = summarizeThinkingInput(params.inputText);
      reporter.publish({
        type: CHAT_THINKING_EVENT_TYPES.TURN_STARTED,
        displayKind: CHAT_THINKING_DISPLAY_KINDS.SUMMARY,
        title: "YINIAN 正在思考",
        summary,
        artifacts: createThinkingNoteArtifacts("用户请求", summary),
      });
    },
    publishRoundtableStarted(skillNames: string[]) {
      roundtableStartedAt = Date.now();
      reporter.publish({
        type: CHAT_THINKING_EVENT_TYPES.AGENT_STARTED,
        title: "Founder Council 正在讨论",
        summary: skillNames.join("、"),
        agent: "roundtable",
        agentLabel: "Founder Council",
        groupKey: buildThinkingAgentGroupKey("roundtable"),
        startedAt: toThinkingTimestamp(roundtableStartedAt),
        artifacts: createThinkingNoteArtifacts("参与角色", skillNames.join("、")),
      });
    },
    publishRoundtableCompleted() {
      const completedAt = Date.now();
      reporter.publish({
        type: CHAT_THINKING_EVENT_TYPES.COMPLETED,
        displayKind: CHAT_THINKING_DISPLAY_KINDS.RESULT,
        title: "圆桌结果已准备好",
        agent: "roundtable",
        agentLabel: "Founder Council",
        groupKey: buildThinkingAgentGroupKey("roundtable"),
        startedAt: roundtableStartedAt
          ? toThinkingTimestamp(roundtableStartedAt)
          : undefined,
        completedAt: toThinkingTimestamp(completedAt),
        durationMs: roundtableStartedAt
          ? completedAt - roundtableStartedAt
          : undefined,
      });
    },
    publishContextPrepared(session: Pick<ChatSession, "related">) {
      reporter.publish({
        type: CHAT_THINKING_EVENT_TYPES.CONTEXT_PREPARED,
        displayKind: CHAT_THINKING_DISPLAY_KINDS.ACTION,
        title: "正在整理相关上下文",
        artifacts: createSessionContextArtifacts(session),
      });
    },
    publishMainAgentAnalyzing() {
      reporter.publish({
        type: CHAT_THINKING_EVENT_TYPES.MAIN_AGENT_ANALYZING,
        displayKind: CHAT_THINKING_DISPLAY_KINDS.SUMMARY,
        title: "YINIAN 正在分析你的问题",
      });
    },
    publishRuntimeValidated(state: Record<string, unknown>) {
      const artifacts = createRuntimeValidationArtifacts(state);
      if (artifacts.length === 0) {
        return;
      }

      reporter.publish({
        type: CHAT_THINKING_EVENT_TYPES.CONTEXT_PREPARED,
        displayKind: CHAT_THINKING_DISPLAY_KINDS.ACTION,
        title: "已完成项目上下文核验",
        artifacts,
      });
    },
    publishDelegationPlanned(params: { agent: string; goal: string }) {
      reporter.publish({
        type: CHAT_THINKING_EVENT_TYPES.DELEGATION_PLANNED,
        displayKind: CHAT_THINKING_DISPLAY_KINDS.STEP,
        title: "准备交给对应 Agent 深入分析",
        summary: describeThinkingIntent(params.agent, params.goal),
        agent: params.agent,
        agentLabel: resolveThinkingAgentLabel(params.agent),
        groupKey: buildThinkingAgentGroupKey(params.agent),
        artifacts: createThinkingNoteArtifacts("当前目标", params.goal),
      });
    },
    publishAgentStarted(params: { agent: string; goal: string }) {
      const groupKey = buildThinkingAgentGroupKey(params.agent);
      const startedAt = Date.now();
      agentStartedAtByGroupKey.set(groupKey, startedAt);

      reporter.publish({
        type: CHAT_THINKING_EVENT_TYPES.AGENT_STARTED,
        displayKind: CHAT_THINKING_DISPLAY_KINDS.STEP,
        title: `${resolveThinkingAgentLabel(params.agent)} 正在分析`,
        summary: params.goal,
        agent: params.agent,
        agentLabel: resolveThinkingAgentLabel(params.agent),
        groupKey,
        startedAt: toThinkingTimestamp(startedAt),
        artifacts: createThinkingNoteArtifacts("分析目标", params.goal),
      });
    },
    publishAgentCompleted(params: { agent: string; summary: string }) {
      const groupKey = buildThinkingAgentGroupKey(params.agent);
      const completedAt = Date.now();
      const startedAt = agentStartedAtByGroupKey.get(groupKey);

      reporter.publish({
        type: CHAT_THINKING_EVENT_TYPES.AGENT_COMPLETED,
        displayKind: CHAT_THINKING_DISPLAY_KINDS.RESULT,
        title: `${resolveThinkingAgentLabel(params.agent)} 已返回结果`,
        summary: params.summary,
        agent: params.agent,
        agentLabel: resolveThinkingAgentLabel(params.agent),
        groupKey,
        startedAt:
          typeof startedAt === "number"
            ? toThinkingTimestamp(startedAt)
            : undefined,
        completedAt: toThinkingTimestamp(completedAt),
        durationMs:
          typeof startedAt === "number" ? completedAt - startedAt : undefined,
        artifacts: createThinkingNoteArtifacts("结果摘要", params.summary),
      });
    },
    publishResponseComposing() {
      reporter.publish({
        type: CHAT_THINKING_EVENT_TYPES.RESPONSE_COMPOSING,
        displayKind: CHAT_THINKING_DISPLAY_KINDS.ACTION,
        title: "正在整理回复",
      });
    },
    publishCompleted(params: { title: string; execution?: unknown }) {
      const completedAt = Date.now();
      reporter.publish({
        type: CHAT_THINKING_EVENT_TYPES.COMPLETED,
        displayKind: CHAT_THINKING_DISPLAY_KINDS.RESULT,
        title: params.title,
        startedAt: toThinkingTimestamp(turnStartedAt),
        completedAt: toThinkingTimestamp(completedAt),
        durationMs: completedAt - turnStartedAt,
        artifacts: createActionExecutionArtifacts(params.execution),
      });
    },
    publishFailed(error: unknown) {
      const completedAt = Date.now();
      const message = error instanceof Error ? error.message : String(error);

      reporter.publish({
        type: CHAT_THINKING_EVENT_TYPES.FAILED,
        displayKind: CHAT_THINKING_DISPLAY_KINDS.RESULT,
        title: "分析中断",
        summary: message,
        startedAt: toThinkingTimestamp(turnStartedAt),
        completedAt: toThinkingTimestamp(completedAt),
        durationMs: completedAt - turnStartedAt,
        artifacts: createThinkingNoteArtifacts("错误信息", message),
      });
    },
  };
}

function summarizeThinkingInput(input: string) {
  const normalized = input.trim().replace(/\s+/g, " ");
  if (normalized.length <= 48) {
    return normalized;
  }

  return `${normalized.slice(0, 48)}...`;
}

function describeThinkingIntent(agent: string, goal: string) {
  const label = resolveThinkingAgentLabel(agent);
  const normalizedGoal = goal.trim();
  if (!normalizedGoal) {
    return `${label}将继续分析`;
  }

  return `${label}：${normalizedGoal}`;
}

function buildThinkingAgentGroupKey(agent: string) {
  return `agent:${agent}`;
}

function createThinkingNoteArtifacts(label: string, value?: string) {
  if (!value) {
    return [];
  }

  return [
    {
      kind: CHAT_THINKING_ARTIFACT_KINDS.NOTE,
      action: CHAT_THINKING_ARTIFACT_ACTIONS.NOTE,
      label,
      value,
    },
  ];
}

function toThinkingTimestamp(value: number) {
  return new Date(value).toISOString();
}

function resolveThinkingAgentLabel(agent: string) {
  if (agent === "product") return "产品 Agent";
  if (agent === "architecture") return "架构 Agent";
  if (agent === "engineering") return "工程 Agent";
  if (agent === "feature") return "Feature Agent";
  if (agent === "project") return "项目 Agent";
  if (agent === "roundtable") return "Founder Council";
  return "YINIAN";
}
