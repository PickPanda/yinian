import { SkillSchema, type Skill, type SkillSpec } from "@workflow/protocol";
import { runSkillExecution } from "../skill-runtime";
import {
  buildPersonaUserPrompt,
  buildSkillUserPrompt,
  buildSynthesis,
  parseSkillOpinion,
  sanitizePersonaReply,
} from "./helpers";

type RoundtableInputMessage = {
  role: string;
  content: string;
};

export type RunRoundtableInput = {
  idea_id: string;
  input_context: string;
  skills: SkillSpec[];
  messages?: RoundtableInputMessage[];
  current_state?: Record<string, unknown>;
};

export type RunRoundtableResult = {
  run: Skill;
  llm_sources: string[];
};

export type RunPersonaReplyInput = {
  skill: SkillSpec;
  input: string;
  messages?: RoundtableInputMessage[];
  current_state?: Record<string, unknown>;
};

export type RunPersonaReplyResult = {
  content: string;
  llm_source: string;
};

export async function runRoundtable(input: RunRoundtableInput): Promise<RunRoundtableResult> {
  const activeSkills = input.skills.filter((skill) => skill.enabled);

  const opinionResults = await Promise.all(
    activeSkills.map((skill) =>
      runSkillOpinion({
        skill,
        input_context: input.input_context,
        messages: input.messages,
        current_state: input.current_state,
      })
    )
  );

  return {
    run: SkillSchema.parse({
      id: `skillrun_${Date.now()}`,
      idea_id: input.idea_id,
      mode: "roundtable",
      skill_ids: activeSkills.map((skill) => skill.id),
      input_context: input.input_context,
      opinions: opinionResults.map((item) => item.opinion),
      synthesis: buildSynthesis(opinionResults.map((item) => item.opinion)),
      created_at: new Date().toISOString(),
    }),
    llm_sources: Array.from(new Set(opinionResults.map((item) => item.llm_source))),
  };
}

export async function runPersonaReply(
  input: RunPersonaReplyInput
): Promise<RunPersonaReplyResult> {
  const runtimeResult = await runSkillExecution({
    logLabel: `skill-reply:${input.skill.id}`,
    skill: input.skill,
    intro: "你是 YINIAN 中一个被用户点名发言的人物 Skill。",
    instructions: `
回答要求：
- 直接进入观点正文，不要先做自我介绍
- 不要重复“我以 xxx 视角”“我是 xxx”“作为 xxx”这类开场白
- 除非当前内容涉及身份边界、事实归因或可能引发误解，否则不要主动加免责声明
- 如果确实需要免责声明，只保留一句简短说明，并立刻进入观点
- 输出自然语言，不要输出 JSON
- 不要说“作为一个 AI”
- 不要总结所有角色观点
- 只表达你自己的判断、担忧、建议和取舍
- 可以保持鲜明立场，但要对当前上下文负责
`,
    userPrompt: buildPersonaUserPrompt(input),
    outputMode: "text",
    temperature: 0.7,
    parse: (content) => {
      const sanitized = sanitizePersonaReply(content);
      if (!sanitized) {
        throw new Error("persona reply is empty");
      }
      return sanitized;
    },
  });

  return {
    content: runtimeResult.result,
    llm_source: runtimeResult.llm_source,
  };
}

async function runSkillOpinion(input: {
  skill: SkillSpec;
  input_context: string;
  messages?: RoundtableInputMessage[];
  current_state?: Record<string, unknown>;
}) {
  const runtimeResult = await runSkillExecution({
    logLabel: `skill-opinion:${input.skill.id}`,
    skill: input.skill,
    intro: "你正在参加 YINIAN 的 Founder Council 圆桌会议。",
    instructions: `
输出要求：
- 不要输出 markdown 包裹
- 结构必须符合 SkillOpinionSchema
- observations / risks / suggestions 必须是字符串数组
- summary 必须是一段清晰结论
- decision_impact 说明这个意见会如何影响当前方向判断
`,
    userPrompt: buildSkillUserPrompt(input),
    outputMode: "json",
    temperature: 0.4,
    parse: (content) => {
      const opinion = parseSkillOpinion(content, input.skill);
      if (!opinion) {
        throw new Error("SkillOpinion parse failed");
      }
      return opinion;
    },
  });

  return {
    opinion: runtimeResult.result,
    llm_source: runtimeResult.llm_source,
  };
}
