import type { SkillSpec } from "@workflow/protocol";
import type { LLMRuntimeProfile, RunLLMParams } from "@workflow/llm";

export type SkillRuntimeBlock = {
  label: string;
  content: string;
};

export type SkillRuntimeContext = {
  label: string;
  systemPrompt: string;
};

export type SkillTaskOutputMode = "text" | "json";

export type SkillTaskRunResult<T> = {
  result: T;
  llm_source: string;
};

export type RunSkillExecutionInput<T> = {
  logLabel: string;
  skill: SkillSpec;
  intro: string;
  instructions?: string;
  userPrompt: string;
  outputMode: SkillTaskOutputMode;
  temperature: number;
  timeoutMs?: number;
  profile?: LLMRuntimeProfile;
  provider?: RunLLMParams["provider"];
  model?: string;
  buildAttempts?: (input: {
    context: SkillRuntimeContext;
    userPrompt: string;
  }) => RunLLMParams[];
  parse: (content: string) => T;
  buildFallback?: (errors: string[]) => T;
};

export type RunSkillExecutionByIdInput<T> = Omit<
  RunSkillExecutionInput<T>,
  "skill"
> & {
  root: string;
  skillId: string;
};

export type ResolveSkillTaskContextInput = {
  skill: SkillSpec;
  intro: string;
  instructions?: string;
};
