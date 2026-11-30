import type {
  NuwaImportFormState,
  NuwaPersonaFormState,
  SkillCategory,
  SkillFormState,
  SkillKind,
} from "./types";

export const SKILL_KIND_OPTIONS: Array<{
  value: SkillKind;
  label: string;
  description: string;
}> = [
  {
    value: "persona",
    label: "人物",
    description: "适合圆桌讨论的角色，例如战略判断者、产品经理。",
  },
  {
    value: "capability",
    label: "技能",
    description: "面向某类任务的方法型能力，例如竞品分析、定价策略。",
  },
  {
    value: "tool",
    label: "第三方工具",
    description: "外部平台、API 或工具使用规则，例如 Stripe、Supabase。",
  },
];

export const SKILL_CATEGORY_OPTIONS: Array<{
  value: SkillCategory;
  label: string;
}> = [
  { value: "strategy", label: "战略" },
  { value: "product", label: "产品" },
  { value: "market", label: "市场" },
  { value: "tech", label: "技术" },
  { value: "user", label: "用户" },
  { value: "growth", label: "增长" },
  { value: "finance", label: "财务" },
  { value: "custom", label: "自定义" },
];

export const STYLE_OPTIONS = [
  "direct",
  "structured",
  "sharp",
  "pragmatic",
  "empathetic",
] as const;

export const EMPTY_FORM: SkillFormState = {
  id: "",
  name: "",
  kind: "persona",
  title: "",
  category: "strategy",
  description: "",
  prompt: "",
  style: "direct",
  enabled: true,
  avatar: "",
  runtimeType: "prompt",
  runtimeSkillId: "",
  runtimeEntry: "SKILL.md",
  runtimeFilesText: "",
};

export const EMPTY_NUWA_FORM: NuwaPersonaFormState = {
  name: "",
  focus: "",
  useCase: "",
  sourceNotes: "",
};

export const EMPTY_NUWA_IMPORT_FORM: NuwaImportFormState = {
  exampleId: "",
  id: "",
  name: "",
  title: "",
  category: "custom",
  description: "",
  prompt: "",
  style: "direct",
  avatar: "",
};
