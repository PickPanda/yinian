import path from "node:path";
import {
  readJsonSafe,
  writeJson,
} from "@workflow/workspace";
import type { LoadedFeatureRuntime } from "../runtime";

export type Instruction = {
  id: string;
  featureId: string;
  stage?: string;
  intent: string;
  mode: "quick-action" | "form" | "chat";
  payload: Record<string, unknown>;
  createdAt: string;
};

function instructionsPath(runtime: LoadedFeatureRuntime) {
  return path.join(
    runtime.workflowRoot,
    "instructions",
    "instructions.json"
  );
}

export async function listInstructionResources(
  runtime: LoadedFeatureRuntime
) {
  return readJsonSafe<Instruction[]>(instructionsPath(runtime), []);
}

export async function appendInstruction(
  runtime: LoadedFeatureRuntime,
  instruction: Instruction
) {
  const instructions = await listInstructionResources(runtime);

  await writeJson(instructionsPath(runtime), [
    instruction,
    ...instructions,
  ]);

  return instruction;
}