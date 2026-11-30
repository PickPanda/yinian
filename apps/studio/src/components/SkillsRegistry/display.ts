import { SKILL_CATEGORY_OPTIONS } from "./constants";
import type {
  SkillKind,
  SkillScope,
  SkillSource,
  SkillVisibility,
} from "./types";

export function slugifySkillId(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

export function kindLabel(kind: SkillKind) {
  switch (kind) {
    case "persona":
      return "人物";
    case "capability":
      return "技能";
    case "tool":
      return "第三方工具";
  }
}

export function categoryLabel(category: string) {
  return (
    SKILL_CATEGORY_OPTIONS.find((option) => option.value === category)?.label ??
    category
  );
}

export function kindBadgeClassName(kind: SkillKind) {
  switch (kind) {
    case "persona":
      return "border-info/20 bg-info/10 text-info";
    case "capability":
      return "border-accent-primary/20 bg-accent-soft text-accent-primary";
    case "tool":
      return "border-warning/20 bg-warning/10 text-warning";
  }
}

export function sourceLabel(source: SkillSource) {
  switch (source) {
    case "builtin":
      return "系统内建";
    case "user":
      return "用户创建";
    case "imported":
      return "外部导入";
    case "generated":
      return "系统生成";
  }
}

export function visibilityLabel(visibility: SkillVisibility) {
  switch (visibility) {
    case "public":
      return "对外可见";
    case "internal":
      return "系统内部";
  }
}

export function sourceBadgeClassName(source: SkillSource) {
  switch (source) {
    case "builtin":
      return "border-accent-primary/20 bg-accent-soft text-accent-primary";
    case "user":
      return "border-border-soft bg-bg-panel/50 text-text-secondary";
    case "imported":
      return "border-warning/20 bg-warning/10 text-warning";
    case "generated":
      return "border-success/20 bg-success/10 text-success";
  }
}

export function scopeLabel(scope: SkillScope) {
  switch (scope) {
    case "roundtable":
      return "人物";
    case "system":
      return "系统";
    case "project":
      return "项目";
    case "workspace":
      return "工作区";
    case "general":
      return "通用";
  }
}

export function scopeBadgeClassName(scope: SkillScope) {
  switch (scope) {
    case "roundtable":
      return "border-info/20 bg-info/10 text-info";
    case "system":
      return "border-accent-primary/20 bg-accent-soft text-accent-primary";
    case "project":
      return "border-success/20 bg-success/10 text-success";
    case "workspace":
      return "border-warning/20 bg-warning/10 text-warning";
    case "general":
      return "border-border-soft bg-bg-panel/50 text-text-secondary";
  }
}
