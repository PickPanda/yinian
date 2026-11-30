import path from "node:path";
import type { LoadedFeatureRuntime } from "@workflow/feature";
import { readJsonSafe, readTextSafe } from "@workflow/workspace";

type ProjectScaffoldCommandDetail = {
  command: string;
  args: string[];
  cwd?: string;
  reason?: string;
};

type ProjectScaffoldDetail = {
  skill_id: string;
  llm_source: string;
  strategy: "synthesize" | "bootstrap_then_overlay";
  template: string;
  commands: ProjectScaffoldCommandDetail[];
  generated_at: string;
  generated_files: string[];
  project_id: string;
  project_root: string;
  plan_markdown: string;
};

export async function buildProjectDetail(runtime: LoadedFeatureRuntime) {
  const scaffoldJsonPath = path.join(
    runtime.project.workflowRoot,
    "bootstrap",
    "scaffold.json"
  );
  const scaffoldPlanPath = path.join(
    runtime.project.workflowRoot,
    "bootstrap",
    "scaffold-plan.md"
  );

  const scaffoldJson = await readJsonSafe<ProjectScaffoldDetail | null>(
    scaffoldJsonPath,
    null
  );
  const scaffoldPlanMarkdown = await readTextSafe(scaffoldPlanPath);

  return {
    ...runtime.project,
    scaffold:
      scaffoldJson && scaffoldJson.project_id === runtime.project.id
        ? {
            ...scaffoldJson,
            plan_markdown: scaffoldPlanMarkdown || scaffoldJson.plan_markdown || "",
          }
        : null,
  };
}
