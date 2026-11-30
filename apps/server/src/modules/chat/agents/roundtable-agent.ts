/**
 * roundtable 综合适配层：
 * 直接复用 Founder Council runtime，把用户点名的人物 Skills 执行并整合成 delegation 结果。
 */
import { runRoundtable } from "@workflow/engine";
import type { ChatDelegationIntent, ChatSession } from "@workflow/protocol";
import { readStringArray, readTrimmedString } from "../../../shared/value-readers";
import { ensureRoundtableSkills } from "../../skills/roundtable-skills";
import { getActivePersonaSkillIds } from "../persona/persona-state";
import {
  applyRoundtableSynthesisPlan,
  type RoundtableSynthesisOperationPlan,
} from "./roundtable-agent-plan";

export async function executeRoundtableAgentDelegation(input: {
  workflowRoot: string;
  chatId: string;
  userInput: string;
  session: ChatSession;
  state: Record<string, unknown>;
  messages: Array<{ role: string; content: string }>;
  intent: ChatDelegationIntent;
}) {
  const availableSkills = await ensureRoundtableSkills(input.workflowRoot);
  const selectedSkillIds = resolveSelectedSkillIds(input.state, input.intent.payload);
  const selectedSkills = (
    selectedSkillIds.length > 0
      ? availableSkills.filter((skill) => selectedSkillIds.includes(skill.id))
      : availableSkills
  ).filter((skill) => skill.enabled);

  if (selectedSkills.length === 0) {
    throw new Error("当前没有可用的人物圆桌角色，无法执行本轮圆桌综合。");
  }

  const roundtable = await runRoundtable({
    idea_id: input.chatId,
    input_context: buildRoundtableContext(input),
    skills: selectedSkills,
    messages: input.messages,
    current_state: input.state,
  });

  const operationPlan: RoundtableSynthesisOperationPlan = {
    kind:
      roundtable.run.synthesis.conflicts.length > 0
        ? "resolve_roundtable_focus"
        : "apply_roundtable_direction",
    summary: "已基于用户点名的人物 Skills 完成本轮圆桌综合判断。",
    participants: selectedSkills.map((skill) => skill.name),
    consensus: roundtable.run.synthesis.consensus,
    conflicts: roundtable.run.synthesis.conflicts,
  };

  return {
    llm_source: roundtable.llm_sources.join("+"),
    state: applyRoundtableSynthesisPlan({
      state: input.state,
      summary: roundtable.run.synthesis.summary,
      recommended_next_step: roundtable.run.synthesis.recommended_next_step,
      operation_plan: operationPlan,
    }),
    result: {
      participants: operationPlan.participants,
      summary: roundtable.run.synthesis.summary,
      consensus: operationPlan.consensus,
      conflicts: operationPlan.conflicts,
      operation_plan: operationPlan,
      recommended_next_step: roundtable.run.synthesis.recommended_next_step,
    },
  };
}

function resolveSelectedSkillIds(
  state: Record<string, unknown>,
  payload: Record<string, unknown>
) {
  const payloadSkillIds = readStringArray(payload.skill_ids);
  if (payloadSkillIds.length > 0) {
    return payloadSkillIds;
  }

  return getActivePersonaSkillIds(state);
}

function buildRoundtableContext(input: {
  userInput: string;
  state: Record<string, unknown>;
  intent: ChatDelegationIntent;
}) {
  const summary = readTrimmedString(input.state.summary);
  const inferredGoal = readTrimmedString(input.state.inferred_goal);

  return [
    input.intent.goal,
    input.intent.reason,
    input.userInput,
    summary,
    inferredGoal,
  ]
    .filter((item) => item.trim().length > 0)
    .join("\n\n");
}
