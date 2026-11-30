import type { RoundtableSkillSpec } from "@/services/client";
import { Badge } from "@/uix";
import { cn } from "@/lib/utils";
import {
  categoryLabel,
  kindBadgeClassName,
  kindLabel,
  runtimeLabel,
  runtimeSkillIdLabel,
  scopeBadgeClassName,
  scopeLabel,
  sourceBadgeClassName,
  sourceLabel,
  visibilityLabel,
} from "./model";

export function SkillRegistryCard({ skill }: { skill: RoundtableSkillSpec }) {
  return (
    <div className="rounded-2xl border border-border-soft bg-bg-card p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="truncate text-lg font-semibold text-text-primary">
              {skill.name}
            </div>
            <Badge variant="outline" className={kindBadgeClassName(skill.kind)}>
              {kindLabel(skill.kind)}
            </Badge>
            <Badge
              variant="outline"
              className="border-border-soft bg-bg-panel/50"
            >
              {categoryLabel(skill.category)}
            </Badge>
            <Badge
              variant="outline"
              className={scopeBadgeClassName(skill.scope)}
            >
              {scopeLabel(skill.scope)}
            </Badge>
            <Badge
              variant="outline"
              className={sourceBadgeClassName(skill.source)}
            >
              {sourceLabel(skill.source)}
            </Badge>
          </div>
          <div className="mt-1 text-sm font-medium text-text-secondary">
            {skill.title}
          </div>
        </div>

        <Badge
          variant="outline"
          className={cn(
            "border-border-soft bg-bg-panel/40",
            skill.enabled
              ? "text-success border-success/20 bg-success/10"
              : "text-text-muted",
          )}
        >
          {skill.enabled ? "已启用" : "已禁用"}
        </Badge>
      </div>

      <div className="mt-3 text-sm leading-6 text-text-secondary">
        {skill.description || "暂无描述"}
      </div>

      <div className="mt-4 grid gap-3 rounded-xl bg-bg-panel/30 p-3 text-[11px] leading-5 text-text-secondary md:grid-cols-2">
        <MetaRow label="ID" value={skill.id} mono />
        <MetaRow label="风格" value={skill.style || "direct"} />
        <MetaRow label="类型" value={kindLabel(skill.kind)} />
        <MetaRow label="分类" value={categoryLabel(skill.category)} />
        <MetaRow label="来源" value={sourceLabel(skill.source)} />
        <MetaRow label="作用域" value={scopeLabel(skill.scope)} />
        <MetaRow label="可见性" value={visibilityLabel(skill.visibility)} />
        <MetaRow label="Runtime" value={runtimeLabel(skill.runtime)} />
        <MetaRow
          label="Runtime Skill"
          value={runtimeSkillIdLabel(skill.runtime)}
          mono
        />
      </div>

      {skill.runtime?.type === "installed" ? (
        <div className="mt-4 rounded-xl border border-border-soft bg-bg-panel/20 p-3">
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-text-dim">
            Installed Runtime
          </div>
          <div className="mt-3 grid gap-3 text-[11px] leading-5 text-text-secondary md:grid-cols-2">
            <MetaRow
              label="入口文件"
              value={skill.runtime.entry || "SKILL.md"}
              mono
            />
            <MetaRow
              label="附加文件数"
              value={String(Object.keys(skill.runtime.files ?? {}).length)}
            />
          </div>
          {Object.keys(skill.runtime.files ?? {}).length ? (
            <div className="mt-3 rounded-lg bg-bg-panel/40 p-3 font-mono text-[11px] leading-5 text-text-secondary">
              {JSON.stringify(skill.runtime.files, null, 2)}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="mt-4 rounded-xl border border-border-soft bg-bg-panel/20 p-3">
        <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-text-dim">
          Prompt / 使用说明
        </div>
        <div className="mt-2 whitespace-pre-wrap text-sm leading-6 text-text-secondary">
          {skill.prompt}
        </div>
      </div>
    </div>
  );
}

function MetaRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-dim">
        {label}
      </div>
      <div className={cn("mt-1 text-text-primary", mono && "font-mono")}>
        {value}
      </div>
    </div>
  );
}
