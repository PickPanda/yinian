import fs from "node:fs";
import path from "node:path";
import type { ProjectInfo } from "@workflow/protocol";
import { ensureDir, writeJson } from "../system";
import { resolveExistingProjectRuntimeRoot } from "./runtime-root";


export async function initializeWorkflow(root: string) {
  const workflowRoot = resolveExistingProjectRuntimeRoot(root);
  if (fs.existsSync(workflowRoot)) return;

  await ensureDir(workflowRoot);
  await ensureDir(path.join(workflowRoot, "features"));
  await ensureDir(path.join(workflowRoot, "skills"));
  await ensureDir(path.join(workflowRoot, "runs"));
  await ensureDir(path.join(workflowRoot, "instructions"));

  const projectInfo: ProjectInfo = {
    name: path.basename(root),
    workflowVersion: "1",
    root,
    workflowRoot,
    status: "draft",
    source: {},
    current_stage: "spec",
    updated_at: new Date().toISOString(),
    id: path.basename(root),
    priority: "P0",
    progress: 0,
    summary: "",
    goals: [],
    feature_count: { active: 0, total: 0, done: 0, waiting: 0 },
    next_move: "",
    created_at: new Date().toISOString(),
  };

  await writeJson(path.join(workflowRoot, "project.json"), projectInfo);

  return projectInfo;
}
