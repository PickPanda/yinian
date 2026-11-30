import {
  type SkillSpec,
} from "@workflow/protocol";
import {
  buildInstalledSkillRuntime,
} from "@workflow/engine";
import {
  PROJECT_CONVENTION_REFERENCE_RELATIVE_PATH,
  renderProjectConventionMarkdown,
} from "../create-project/rules";
import {
  ensureInstalledSkillFiles,
  hasInstalledSkillEntry,
} from "@workflow/workspace";
import {
  type ManagedSkillDefinition,
} from "./skill-manager";

const CREATE_PROJECT_SKILL_ID = "create-project";

export async function buildCreateProjectSkillDefinition(): Promise<ManagedSkillDefinition> {
  const installed = await ensureCreateProjectInstalledFiles();

  const skill: SkillSpec = {
    id: CREATE_PROJECT_SKILL_ID,
    name: "Create Project",
    kind: "tool",
    source: "builtin",
    scope: "project",
    visibility: "internal",
    title: "项目脚手架生成器",
    category: "tech",
    description:
      "基于 Blueprint、Recipe 与架构规则生成与技术决策一致的项目骨架。",
    style: "structured",
    enabled: true,
    prompt:
      "你负责把已确认的 Blueprint 与 ProjectRecipe 物化成真实项目。必须优先保持架构一致性，遵守通用架构规范，并按 technical_decisions 与 repo_layout 生成匹配的最小真实骨架。",
    runtime: installed
      ? buildInstalledSkillRuntime({
          skillId: CREATE_PROJECT_SKILL_ID,
          files: {
            "项目公约": PROJECT_CONVENTION_REFERENCE_RELATIVE_PATH,
          },
        })
      : { type: "prompt" },
  };

  return { skill };
}

async function ensureCreateProjectInstalledFiles() {
  await ensureInstalledSkillFiles({
    skillId: CREATE_PROJECT_SKILL_ID,
    files: {
      [PROJECT_CONVENTION_REFERENCE_RELATIVE_PATH]:
        renderProjectConventionMarkdown(),
    },
  });

  return await hasInstalledSkillEntry({ skillId: CREATE_PROJECT_SKILL_ID });
}
