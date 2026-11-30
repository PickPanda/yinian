import * as React from "react";
import type { NuwaExampleDescriptor } from "@/services/client";
import {
  Button,
  DialogFooter,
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
  applyNuwaExamplePreset,
  type NuwaImportFormState,
  type SkillCategory,
  SKILL_CATEGORY_OPTIONS,
  slugifySkillId,
  STYLE_OPTIONS,
} from "./model";

export function NuwaImportTab({
  form,
  setForm,
  submitError,
  onSubmit,
  isPending,
  onCancel,
  examples,
  examplesLoading,
}: {
  form: NuwaImportFormState;
  setForm: React.Dispatch<React.SetStateAction<NuwaImportFormState>>;
  submitError: string;
  onSubmit: (event: React.SyntheticEvent<HTMLFormElement>) => void;
  isPending: boolean;
  onCancel: () => void;
  examples: NuwaExampleDescriptor[];
  examplesLoading: boolean;
}) {
  const selectedExample = examples.find(
    (item) => item.example_id === form.exampleId,
  );

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <Field label="选择女娲 examples">
        <Select
          value={form.exampleId}
          onValueChange={(value) => {
            const selected = examples.find((item) => item.example_id === value);
            if (!selected) {
              return;
            }

            setForm((current) => applyNuwaExamplePreset(current, selected));
          }}
        >
          <SelectTrigger className="w-full">
            <SelectValue
              placeholder={
                examplesLoading
                  ? "正在扫描 nuwa-skill/examples..."
                  : "选择一个已有人物 SKILL"
              }
            />
          </SelectTrigger>
          <SelectContent>
            {examples.map((example) => (
              <SelectItem key={example.example_id} value={example.example_id}>
                {example.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="text-[11px] leading-5 text-text-secondary">
          选择后会自动回填默认的人物名、描述、prompt 与导入目标 ID。
        </div>
      </Field>

      {form.exampleId ? (
        <div className="rounded-xl border border-border-soft bg-bg-panel/30 p-3 text-[12px] leading-6 text-text-secondary">
          这次导入会把对应 example 复制到 `~/.yinian/skills/
          {form.id || form.exampleId}
          `，并注册为一个真正的 persona Skill。
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Skill ID">
          <Input
            value={form.id}
            placeholder="例如：paul-graham"
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                id: slugifySkillId(event.target.value),
              }))
            }
          />
        </Field>

        <Field label="名称">
          <Input
            value={form.name}
            placeholder="例如：Paul Graham"
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                name: event.target.value,
              }))
            }
          />
        </Field>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Field label="标题">
          <Input
            value={form.title}
            placeholder="例如：Paul Graham 视角顾问"
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                title: event.target.value,
              }))
            }
          />
        </Field>

        <Field label="风格">
          <Select
            value={form.style}
            onValueChange={(value) =>
              setForm((current) => ({
                ...current,
                style: value,
              }))
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="选择风格" />
            </SelectTrigger>
            <SelectContent>
              {STYLE_OPTIONS.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <Field label="领域分类">
        <Select
          value={form.category}
          onValueChange={(value) =>
            setForm((current) => ({
              ...current,
              category: value as SkillCategory,
            }))
          }
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="选择领域分类" />
          </SelectTrigger>
          <SelectContent>
            {SKILL_CATEGORY_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field label="描述">
        <Textarea
          value={form.description}
          placeholder="简要说明这个人物 Skill 的定位和适用场景。"
          onChange={(event) =>
            setForm((current) => ({
              ...current,
              description: event.target.value,
            }))
          }
        />
      </Field>

      <Field label="Prompt / 使用说明">
        <Textarea
          value={form.prompt}
          className="min-h-28"
          placeholder="写清楚这个人物 Skill 被点名时该如何回答。"
          onChange={(event) =>
            setForm((current) => ({
              ...current,
              prompt: event.target.value,
            }))
          }
        />
      </Field>

      {selectedExample ? (
        <div className="rounded-xl border border-border-soft bg-bg-panel/20 p-3 text-[12px] leading-6 text-text-secondary">
          已选 example：{selectedExample.name}。可用 references：
          {selectedExample.references_count} 个
          {selectedExample.has_fidelity ? "，包含 FIDELITY.md。" : "。"}
        </div>
      ) : null}

      {submitError ? (
        <div className="rounded-xl border border-danger/20 bg-danger/10 px-3 py-2 text-sm text-danger">
          {submitError}
        </div>
      ) : null}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          取消
        </Button>
        <Button
          type="submit"
          disabled={isPending}
          className="bg-accent-primary hover:bg-accent-primary-hover"
        >
          {isPending ? "导入中..." : "导入为真实 Skill"}
        </Button>
      </DialogFooter>
    </form>
  );
}
