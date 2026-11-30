import path from "node:path";
import { writeJson } from "../system";
import type { LoadedWorkspace } from "./types";

export async function writeInstruction(workspace: LoadedWorkspace, name: string, payload: unknown) {
  const file = path.join(workspace.workflowRoot, "instructions", `${name}.json`);
  await writeJson(file, payload);
  return file;
}
