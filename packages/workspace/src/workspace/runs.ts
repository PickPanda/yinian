import path from "node:path";
import { RunSchema, type Run } from "@workflow/protocol";
import { readJsonSafe, writeJson } from "../system";
import type { LoadedWorkspace } from "./types";

export async function listWorkspaceRuns(workspace: LoadedWorkspace): Promise<Run[]> {
  const file = path.join(workspace.workflowRoot, "runs", "runs.json");
  return RunSchema.array().parse(await readJsonSafe(file, []));
}

export async function writeRuns(workspace: LoadedWorkspace, runs: Run[]) {
  const file = path.join(workspace.workflowRoot, "runs", "runs.json");
  await writeJson(file, runs);
}
