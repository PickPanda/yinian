import * as React from "react";
import { Button, DialogFooter, Input, Textarea } from "@/uix";
import { Field } from "./field";
import type { NuwaPersonaFormState } from "./model";

export function NuwaDistillTab({
  form,
  setForm,
  submitError,
  onSubmit,
  isPending,
  onCancel,
}: {
  form: NuwaPersonaFormState;
  setForm: React.Dispatch<React.SetStateAction<NuwaPersonaFormState>>;
  submitError: string;
  onSubmit: (event: React.SyntheticEvent<HTMLFormElement>) => void;
  isPending: boolean;
  onCancel: () => void;
}) {
  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="人物名">
          <Input
            value={form.name}
            placeholder="例如：Paul Graham、段永平、张小龙"
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                name: event.target.value,
              }))
            }
          />
        </Field>

        <Field label="聚焦方向（可选）">
          <Input
            value={form.focus}
            placeholder="例如：产品判断、创业、写作、长期主义"
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                focus: event.target.value,
              }))
            }
          />
        </Field>
      </div>

      <Field label="使用场景（可选）">
        <Textarea
          value={form.useCase}
          placeholder="例如：希望他作为产品与战略顾问，在讨论里给出取舍、风险和下一步判断。"
          onChange={(event) =>
            setForm((current) => ({
              ...current,
              useCase: event.target.value,
            }))
          }
        />
      </Field>

      <Field label="补充素材（可选）">
        <Textarea
          value={form.sourceNotes}
          className="min-h-28"
          placeholder="如果你手上有书、访谈、播客摘要、文章链接或你特别看重的材料，可以直接贴在这里。"
          onChange={(event) =>
            setForm((current) => ({
              ...current,
              sourceNotes: event.target.value,
            }))
          }
        />
      </Field>

      <div className="rounded-xl border border-border-soft bg-bg-panel/30 p-3 text-[12px] leading-6 text-text-secondary">
        首次使用会自动把 `nuwa-skill` 安装到 `~/.yinian/skills/nuwa-skill`。创建后会生成一个新的人物
        SKILL，并同步出现在圆桌成员与人物选择器里。
      </div>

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
          {isPending ? "蒸馏中..." : "创建人物 Skill"}
        </Button>
      </DialogFooter>
    </form>
  );
}
