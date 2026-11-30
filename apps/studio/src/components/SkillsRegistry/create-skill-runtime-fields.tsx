import * as React from "react";
import type { InstalledSkillDescriptor } from "@/services/client";
import {
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/uix";
import { Field } from "./field";
import {
  applyInstalledSkillPreset,
  findInstalledSkillValue,
  parseRuntimeFilesText,
  type SkillFormState,
} from "./model";

export function CreateSkillRuntimeFields({
  form,
  setForm,
  setSubmitError,
  installedSkills,
  installedSkillsLoading,
}: {
  form: SkillFormState;
  setForm: React.Dispatch<React.SetStateAction<SkillFormState>>;
  setSubmitError: React.Dispatch<React.SetStateAction<string>>;
  installedSkills: InstalledSkillDescriptor[];
  installedSkillsLoading: boolean;
}) {
  return (
    <div className="rounded-2xl border border-border-soft bg-bg-panel/20 p-4">
      <div className="text-sm font-medium text-text-primary">Runtime</div>
      <div className="mt-1 text-xs leading-5 text-text-secondary">
        选择这个 Skill 的执行方式。`prompt` 走当前 prompt 型运行；`installed`
        会按已安装 Skill 目录读取 `SKILL.md` 与附加 references。
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Field label="运行方式">
          <Select
            value={form.runtimeType}
            onValueChange={(value) =>
              setForm((current) => ({
                ...current,
                runtimeType: value as "prompt" | "installed",
              }))
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="选择 runtime 类型" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="prompt">prompt</SelectItem>
              <SelectItem value="installed">installed</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </div>

      {form.runtimeType === "installed" ? (
        <div className="mt-4 space-y-4">
          <Field label="从本地已安装 Skill 选择">
            <Select
              value={findInstalledSkillValue(installedSkills, form)}
              onValueChange={(value) => {
                if (!value) {
                  return;
                }

                const selected = installedSkills.find(
                  (item) => item.skill_id === value,
                );
                if (!selected) {
                  return;
                }

                setForm((current) =>
                  applyInstalledSkillPreset(current, selected),
                );
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue
                  placeholder={
                    installedSkillsLoading
                      ? "正在扫描 ~/.yinian/skills..."
                      : "选择本地 installed skill"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {installedSkills.map((skill) => (
                  <SelectItem key={skill.skill_id} value={skill.skill_id}>
                    {skill.skill_id}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="text-[11px] leading-5 text-text-secondary">
              选中后会自动回填 `skill_id`、`entry` 和常见 `files` 映射。
            </div>
          </Field>

          <div className="grid gap-4 md:grid-cols-2">
            <Field label="已安装 Skill ID">
              <Input
                value={form.runtimeSkillId}
                placeholder="例如：nuwa-skill"
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    runtimeSkillId: event.target.value,
                  }))
                }
              />
            </Field>

            <Field label="入口文件">
              <Input
                value={form.runtimeEntry}
                placeholder="例如：SKILL.md"
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    runtimeEntry: event.target.value,
                  }))
                }
              />
            </Field>
          </div>

          <Field label="附加文件映射（JSON，可选）">
            <Textarea
              value={form.runtimeFilesText}
              className="min-h-28 font-mono text-xs"
              placeholder={`{\n  "skill 模板": "references/skill-template.md",\n  "提炼方法论补充": "references/extraction-framework.md"\n}`}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  runtimeFilesText: event.target.value,
                }))
              }
              onBlur={() => {
                if (!form.runtimeFilesText.trim()) {
                  return;
                }

                try {
                  parseRuntimeFilesText(form.runtimeFilesText);
                } catch (error) {
                  setSubmitError(
                    error instanceof Error
                      ? error.message
                      : "runtime files 格式不正确。",
                  );
                }
              }}
            />
            <div className="text-[11px] leading-5 text-text-secondary">
              key 会作为 runtime 上下文里的展示标签，value 填相对
              `~/.yinian/skills/&lt;skill_id&gt;/` 的文件路径。
            </div>
          </Field>
        </div>
      ) : null}
    </div>
  );
}
