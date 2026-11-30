import {
  buildMessages,
  runLLM,
  type RunLLMParams,
} from "@workflow/llm";
import {
  loadSkillForExecution,
} from "./loaders";
import {
  resolveSkillTaskContext,
} from "./installed-runtime";
import type {
  RunSkillExecutionByIdInput,
  RunSkillExecutionInput,
  SkillRuntimeContext,
  SkillTaskRunResult,
} from "./types";

export function buildSkillTaskAttempt(input: {
  context: SkillRuntimeContext;
  userPrompt: string;
  outputMode: RunSkillExecutionInput<unknown>["outputMode"];
  temperature: number;
  timeoutMs?: number;
  profile?: RunSkillExecutionInput<unknown>["profile"];
  provider?: RunLLMParams["provider"];
  model?: string;
}): RunLLMParams {
  return {
    ...(input.provider && input.model
      ? {
          provider: input.provider,
          model: input.model,
        }
      : {
          profile: input.profile ?? "strong_reasoning",
        }),
    responseFormat: input.outputMode,
    temperature: input.temperature,
    timeoutMs: input.timeoutMs,
    messages: buildMessages({
      system: input.context.systemPrompt,
      user: input.userPrompt,
    }),
  };
}

export async function runSkillTask<T>(input: {
  logLabel: string;
  attempts: RunLLMParams[];
  parse: (content: string) => T;
  buildFallback?: (errors: string[]) => T;
}): Promise<SkillTaskRunResult<T>> {
  const errors: string[] = [];

  for (const request of input.attempts) {
    try {
      const response = await runLLM(request);
      return {
        result: input.parse(response.content),
        llm_source: response.provider,
      };
    } catch (error) {
      errors.push((error as Error).message);
    }
  }

  if (input.buildFallback) {
    console.warn(
      `[${input.logLabel}] LLM execution failed, using local fallback.\n` +
        errors.map((item, index) => `${index + 1}. ${item}`).join("\n")
    );

    return {
      result: input.buildFallback(errors),
      llm_source: "local_fallback",
    };
  }

  throw new Error(
    `[${input.logLabel}] LLM execution failed without fallback.\n` +
      errors.map((item, index) => `${index + 1}. ${item}`).join("\n")
  );
}

export async function runSkillExecution<T>(
  input: RunSkillExecutionInput<T>
): Promise<SkillTaskRunResult<T>> {
  const context = await resolveSkillTaskContext({
    skill: input.skill,
    intro: input.intro,
    instructions: input.instructions,
  });
  const attempts = input.buildAttempts
    ? input.buildAttempts({
        context,
        userPrompt: input.userPrompt,
      })
    : [
        buildSkillTaskAttempt({
          context,
          userPrompt: input.userPrompt,
          outputMode: input.outputMode,
          temperature: input.temperature,
          timeoutMs: input.timeoutMs,
          profile: input.profile,
          provider: input.provider,
          model: input.model,
        }),
      ];

  return runSkillTask({
    logLabel: input.logLabel,
    attempts,
    parse: input.parse,
    buildFallback: input.buildFallback,
  });
}

export async function runSkillExecutionById<T>(
  input: RunSkillExecutionByIdInput<T>
): Promise<SkillTaskRunResult<T>> {
  const skill = await loadSkillForExecution(input.root, input.skillId);
  return await runSkillExecution({
    ...input,
    skill,
  });
}
