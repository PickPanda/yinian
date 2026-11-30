import type { SkillRuntime } from "@workflow/protocol";
import type {
  InstalledSkillDescriptor,
  NuwaExampleDescriptor,
} from "@/services/client";
import type { NuwaImportFormState, SkillCategory, SkillFormState } from "./types";
import { slugifySkillId } from "./display";

export function buildSkillRuntimePayload(form: SkillFormState): SkillRuntime {
  if (form.runtimeType === "prompt") {
    return { type: "prompt" };
  }

  const files = parseRuntimeFilesText(form.runtimeFilesText);
  return {
    type: "installed",
    skill_id: form.runtimeSkillId.trim(),
    entry: form.runtimeEntry.trim() || "SKILL.md",
    files: Object.keys(files).length ? files : undefined,
  };
}

export function parseRuntimeFilesText(value: string): Record<string, string> {
  if (!value.trim()) {
    return {};
  }

  const parsed = JSON.parse(value);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("附加文件映射必须是 JSON 对象。");
  }

  const entries = Object.entries(parsed);
  for (const [label, relativePath] of entries) {
    if (
      !label.trim() ||
      typeof relativePath !== "string" ||
      !relativePath.trim()
    ) {
      throw new Error("附加文件映射里的 key 和 value 都必须是非空字符串。");
    }
  }

  return Object.fromEntries(
    entries.map(([label, relativePath]) => [
      label.trim(),
      (relativePath as string).trim(),
    ]),
  ) as Record<string, string>;
}

export function runtimeLabel(runtime?: SkillRuntime) {
  return runtime?.type ?? "prompt";
}

export function runtimeSkillIdLabel(runtime?: SkillRuntime) {
  if (!runtime || runtime.type === "prompt") {
    return "-";
  }

  return runtime.skill_id;
}

export function findInstalledSkillValue(
  installedSkills: InstalledSkillDescriptor[],
  form: SkillFormState,
) {
  if (form.runtimeType !== "installed" || !form.runtimeSkillId.trim()) {
    return "";
  }

  return installedSkills.some(
    (item) => item.skill_id === form.runtimeSkillId.trim(),
  )
    ? form.runtimeSkillId.trim()
    : "";
}

export function applyInstalledSkillPreset(
  form: SkillFormState,
  installedSkill: InstalledSkillDescriptor,
): SkillFormState {
  return {
    ...form,
    runtimeType: "installed",
    runtimeSkillId: installedSkill.skill_id,
    runtimeEntry: installedSkill.entry || "SKILL.md",
    runtimeFilesText: Object.keys(installedSkill.files).length
      ? JSON.stringify(installedSkill.files, null, 2)
      : "",
  };
}

export function applyNuwaExamplePreset(
  form: NuwaImportFormState,
  example: NuwaExampleDescriptor,
): NuwaImportFormState {
  return {
    ...form,
    exampleId: example.example_id,
    id: slugifySkillId(example.example_id),
    name: example.name,
    title: example.title,
    category: (example.category as SkillCategory) || "custom",
    description: example.description,
    prompt: example.prompt,
    style: example.style || "direct",
  };
}
