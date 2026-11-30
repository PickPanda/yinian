import type { LoadedFeatureRuntime } from "../runtime";
import { appendInstruction } from "../resources";
import { makeId, now } from "@workflow/workspace";

export async function createInstruction(
  runtime: LoadedFeatureRuntime,
  input: {
    featureId: string;
    stage?: string;
    intent: string;
    mode: "quick-action" | "form" | "chat";
    payload: Record<string, unknown>;
  }
) {
  const instruction = {
    id: makeId("inst"),
    ...input,
    createdAt: now(),
  };

  await appendInstruction(runtime, instruction);

  return instruction;
}