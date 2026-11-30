import path from "node:path";
import { type ProjectInfo } from "@workflow/protocol";
import { readJsonSafe } from "../system";
import type { LoadedWorkspace } from "./types";
import { resolveExistingProjectRuntimeRoot } from "./runtime-root";

export async function loadWorkspace(root: string): Promise<LoadedWorkspace> {
  const workflowRoot = resolveExistingProjectRuntimeRoot(root);
  const projectJsonPath = path.join(workflowRoot, "project.json");
  const project = await readJsonSafe<ProjectInfo>(projectJsonPath, {
    name: path.basename(root),
    workflowVersion: "1",
    root,
    workflowRoot,
    id: "",
    status: "draft",
    source: {},
    current_stage: "idea",
    priority: "P0",
    progress: 0,
    summary: "",
    goals: [],
    feature_count: {
      active: 0,
      total: 0,
      done: 0,
      waiting: 0,
    },
    next_move: "",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });

  return {
    root,
    workflowRoot,
    project,
  };
}
