/**
 * 测试专用 workspace 构造器（test-only，不得被生产代码依赖）。
 * 在 os.tmpdir() 下创建真实的临时项目工作区与 incubation workspace，
 * 用于 Feature Runtime / chat 编排的 integration 测试。
 */
import os from "node:os";
import path from "node:path";
import { writeJson, writeYaml, ensureDir } from "@workflow/workspace";
import type { BlueprintSpec, ProjectRecipe, Feature } from "@workflow/protocol";

export type TempWorkspace = {
  /** incubation workspace 根（chat 调用链里的 workflowRoot） */
  workflowRoot: string;
  /** 真实项目根目录 */
  projectRoot: string;
  /** 项目工作区根 = <projectRoot>/.yinian */
  projectWorkflowRoot: string;
  /** 含 project_presence 的最小 state */
  baseState: Record<string, unknown>;
};

let counter = 0;

export async function createTempWorkspace(
  options: { withProject?: boolean } = {}
): Promise<TempWorkspace> {
  const id = `ws-${process.pid}-${Date.now()}-${counter++}`;
  const base = path.join(os.tmpdir(), `yinian-it-${id}`);
  const workflowRoot = base;
  const projectRoot = path.join(base, "projects", "demo-project");
  const projectWorkflowRoot = path.join(projectRoot, ".yinian");

  await ensureDir(projectWorkflowRoot);
  await ensureDir(path.join(projectWorkflowRoot, "features"));

  const withProject = options.withProject ?? true;
  const baseState: Record<string, unknown> = {
    project_id: withProject ? "demo-project" : undefined,
    project_name: withProject ? "Demo Project" : undefined,
    project_root: withProject ? projectRoot : undefined,
    project_workflow_root: withProject ? projectWorkflowRoot : undefined,
    project_presence: {
      checked: true,
      exists: withProject,
      source: "session_entry",
      checked_at: new Date().toISOString(),
      project_id: withProject ? "demo-project" : undefined,
      project_name: withProject ? "Demo Project" : undefined,
      project_root: withProject ? projectRoot : undefined,
      project_workflow_root: withProject ? projectWorkflowRoot : undefined,
    },
  };

  return { workflowRoot, projectRoot, projectWorkflowRoot, baseState };
}

/** 在项目工作区写入一个真实 feature.yaml。 */
export async function seedFeature(
  projectWorkflowRoot: string,
  feature: Partial<Feature> & { id: string; name: string }
): Promise<Feature> {
  const full: Feature = {
    flow_mode: "lite",
    flow_id: "development",
    status: "draft",
    current_stage_id: "intake",
    current_stage: "intake",
    change_policy: "changelog_first",
    debug_policy: "on_test_failure_only",
    repo: { root: projectWorkflowRoot },
    stages: {},
    priority: "P1",
    source: { kind: "yinian", created_by: "yinian", last_updated_by: "yinian" },
    ...feature,
  } as Feature;

  const dir = path.join(projectWorkflowRoot, "features", full.id);
  await ensureDir(dir);
  await writeYaml(path.join(dir, "feature.yaml"), full);
  return full;
}

/** 在 incubation workspace 的 .yinian/artifacts 下写入 blueprint 产物。 */
export async function seedBlueprint(
  workflowRoot: string,
  blueprintId = "bp-test"
): Promise<BlueprintSpec> {
  const blueprint: BlueprintSpec = {
    id: blueprintId,
    idea_id: `idea-${blueprintId}`,
    version: 1,
    status: "confirmed",
    project: { id: "demo-project", name: "Demo Project", tagline: "", mission: "" },
    positioning: { target_users: [], core_problem: [], value_props: [], differentiation: [] },
    mvp_scope: { include: [], exclude: [] },
    stack: { notes: [] },
    milestones: [],
    features: [],
    risks: [],
    immediate_next_steps: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  } as BlueprintSpec;

  const dir = path.join(workflowRoot, ".yinian", "artifacts", "blueprints", blueprintId);
  await ensureDir(dir);
  await writeJson(path.join(dir, "blueprint.json"), blueprint);
  return blueprint;
}

/** 在 incubation workspace 的 .yinian/artifacts 下写入 project-recipe 产物。 */
export async function seedRecipe(
  workflowRoot: string,
  recipeId = "recipe-test",
  blueprintId = "bp-test"
): Promise<ProjectRecipe> {
  const recipe: ProjectRecipe = {
    id: recipeId,
    blueprint_id: blueprintId,
    status: "confirmed",
    project: { id: "demo-project", name: "Demo Project", tagline: "", mission: "" },
    source: { blueprint_id: blueprintId },
    product_scope: { summary: "", target_users: [], mvp_goal: "", feature_titles: [] },
    technical_decisions: {
      frontend: "", backend: "", database: "", auth: "", deployment: "", repo_strategy: "",
    },
    architecture_rules: [],
    ui_rules: { design_principles: [], token_strategy: "", component_strategy: "", layout_guideline: "" },
    repo_layout: { root_structure: [], apps: [], packages: [], notes: [] },
    open_decisions: [],
    assumptions: [],
    recommended_defaults: [],
    decision_log: [],
    feature_bootstrap_policy: { source: "blueprint_features", initial_stage: "idea", notes: [] },
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  } as ProjectRecipe;

  const dir = path.join(workflowRoot, ".yinian", "artifacts", "project-recipes", recipeId);
  await ensureDir(dir);
  await writeJson(path.join(dir, "project-recipe.json"), recipe);
  return recipe;
}
