import type { RoundtableSkillSpec } from "@/services/client";
import type { SkillSection, SkillSectionId } from "./types";

export function resolveSkillSectionId(skill: RoundtableSkillSpec): SkillSectionId {
  if (skill.scope === "roundtable" || skill.kind === "persona") {
    return "roundtable";
  }

  if (skill.scope === "system") {
    return "system";
  }

  if (skill.scope === "project") {
    return "project";
  }

  return "workspace";
}

export function buildSkillSections(skills: RoundtableSkillSpec[]) {
  const sections = new Map<SkillSectionId, SkillSection>();

  for (const skill of skills
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, "zh-CN"))) {
    const id = resolveSkillSectionId(skill);
    const current = sections.get(id) ?? {
      ...getSkillSectionMeta(id),
      skills: [],
    };
    current.skills.push(skill);
    sections.set(id, current);
  }

  return (["roundtable", "system", "project", "workspace"] as const)
    .map((id) => sections.get(id))
    .filter((section): section is SkillSection => Boolean(section));
}

export function getSkillCounts(skills: RoundtableSkillSpec[]) {
  return {
    all: skills.length,
    persona: skills.filter((skill) => skill.kind === "persona").length,
    capability: skills.filter((skill) => skill.kind === "capability").length,
    tool: skills.filter((skill) => skill.kind === "tool").length,
  };
}

export function getSkillScopeCounts(skills: RoundtableSkillSpec[]) {
  return {
    roundtable: skills.filter(
      (skill) => resolveSkillSectionId(skill) === "roundtable",
    ).length,
    system: skills.filter((skill) => resolveSkillSectionId(skill) === "system")
      .length,
    project: skills.filter((skill) => resolveSkillSectionId(skill) === "project")
      .length,
    workspace: skills.filter(
      (skill) => resolveSkillSectionId(skill) === "workspace",
    ).length,
  };
}

function getSkillSectionMeta(id: SkillSectionId) {
  switch (id) {
    case "roundtable":
      return {
        id,
        eyebrow: "Founder Council",
        title: "人物 Skill",
        description: "参与圆桌讨论和角色化发言的人物 Skill。",
      };
    case "system":
      return {
        id,
        eyebrow: "YINIAN Core",
        title: "系统 Skill",
        description:
          "由一念系统内建或维护的底层能力，用于蒸馏、推理或系统操作。",
      };
    case "project":
      return {
        id,
        eyebrow: "Project Delivery",
        title: "项目 Skill",
        description: "用于项目创建、物化和项目级执行链路的系统能力。",
      };
    case "workspace":
      return {
        id,
        eyebrow: "Workspace",
        title: "工作区 Skill",
        description: "用户创建、导入或沉淀在工作区中的通用能力与工具规则。",
      };
  }
}
