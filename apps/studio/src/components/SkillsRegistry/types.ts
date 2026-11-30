import type { RoundtableSkillSpec } from "@/services/client";

export type SkillKind = "persona" | "capability" | "tool";
export type SkillCategory =
  | "strategy"
  | "product"
  | "market"
  | "tech"
  | "user"
  | "growth"
  | "finance"
  | "custom";
export type SkillSource = RoundtableSkillSpec["source"];
export type SkillScope = RoundtableSkillSpec["scope"];
export type SkillVisibility = RoundtableSkillSpec["visibility"];
export type SkillTab = "all" | SkillKind;
export type NuwaDialogTab = "distill" | "import";
export type SkillSectionId =
  | "roundtable"
  | "system"
  | "project"
  | "workspace";

export type SkillFormState = {
  id: string;
  name: string;
  kind: SkillKind;
  title: string;
  category: SkillCategory;
  description: string;
  prompt: string;
  style: string;
  enabled: boolean;
  avatar: string;
  runtimeType: "prompt" | "installed";
  runtimeSkillId: string;
  runtimeEntry: string;
  runtimeFilesText: string;
};

export type NuwaPersonaFormState = {
  name: string;
  focus: string;
  useCase: string;
  sourceNotes: string;
};

export type NuwaImportFormState = {
  exampleId: string;
  id: string;
  name: string;
  title: string;
  category: SkillCategory;
  description: string;
  prompt: string;
  style: string;
  avatar: string;
};

export type SkillSection = {
  id: SkillSectionId;
  eyebrow: string;
  title: string;
  description: string;
  skills: RoundtableSkillSpec[];
};
