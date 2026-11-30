import * as React from "react";
import type { InstalledSkillDescriptor } from "@/services/client";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/uix";
import { CreateSkillRuntimeFields } from "./create-skill-runtime-fields";
import { Field } from "./field";
import {
  type SkillCategory,
  type SkillFormState,
  type SkillKind,
  SKILL_CATEGORY_OPTIONS,
  SKILL_KIND_OPTIONS,
  slugifySkillId,
  STYLE_OPTIONS,
} from "./model";

export function CreateSkillDialog({
  open,
  onOpenChange,
  form,
  setForm,
  setIdTouched,
  submitError,
  setSubmitError,
  onSubmit,
  isPending,
  installedSkills,
  installedSkillsLoading,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: SkillFormState;
  setForm: React.Dispatch<React.SetStateAction<SkillFormState>>;
  setIdTouched: React.Dispatch<React.SetStateAction<boolean>>;
  submitError: string;
  setSubmitError: React.Dispatch<React.SetStateAction<string>>;
  onSubmit: (event: React.SyntheticEvent<HTMLFormElement>) => void;
  isPending: boolean;
  installedSkills: InstalledSkillDescriptor[];
  installedSkillsLoading: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>新建 Skill</DialogTitle>
          <DialogDescription>
            可以新增人物、技能或第三方工具。人物会进入圆桌成员列表；其它类型用于管理通用能力和外部工具规则。
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="类型">
              <Select
                value={form.kind}
                onValueChange={(value) =>
                  setForm((current) => ({
                    ...current,
                    kind: value as SkillKind,
                  }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="选择 Skill 类型" />
                </SelectTrigger>
                <SelectContent>
                  {SKILL_KIND_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="mt-1 text-[11px] text-text-secondary">
                {
                  SKILL_KIND_OPTIONS.find(
                    (option) => option.value === form.kind,
                  )?.description
                }
              </div>
            </Field>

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
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Field label="名称">
              <Input
                value={form.name}
                placeholder="例如：马斯克挑战者"
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
              />
            </Field>

            <Field label="ID">
              <Input
                value={form.id}
                placeholder="例如：musk-challenger"
                onChange={(event) => {
                  setIdTouched(true);
                  setForm((current) => ({
                    ...current,
                    id: slugifySkillId(event.target.value),
                  }));
                }}
              />
            </Field>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Field label="标题">
              <Input
                value={form.title}
                placeholder="例如：第一性原理挑战者"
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

          <Field label="描述">
            <Textarea
              value={form.description}
              placeholder="简要说明这个 Skill 是做什么的，适合什么场景。"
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
              className="min-h-36"
              placeholder="写清楚它的职责、判断标准、输出方式和边界。"
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  prompt: event.target.value,
                }))
              }
            />
          </Field>

          <CreateSkillRuntimeFields
            form={form}
            setForm={setForm}
            setSubmitError={setSubmitError}
            installedSkills={installedSkills}
            installedSkillsLoading={installedSkillsLoading}
          />

          <Field label="头像 URL（可选）">
            <Input
              value={form.avatar}
              placeholder="例如：/avatars/musk.png"
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  avatar: event.target.value,
                }))
              }
            />
          </Field>

          {submitError ? (
            <div className="rounded-xl border border-danger/20 bg-danger/10 px-3 py-2 text-sm text-danger">
              {submitError}
            </div>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              取消
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="bg-accent-primary hover:bg-accent-primary-hover"
            >
              {isPending ? "创建中..." : "创建 Skill"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
