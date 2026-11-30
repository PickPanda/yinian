import path from "node:path";
import { SkillSchema, type Skill } from "@workflow/protocol";
import { readJsonSafe } from "../system";
import type { LoadedWorkspace } from "./types";


export async function listWorkspaceSkills(workspace: LoadedWorkspace): Promise<Skill[]> {
  const file = path.join(workspace.workflowRoot, "skills", "skills.json");
  return SkillSchema.array().parse(await readJsonSafe(file, []));
}
