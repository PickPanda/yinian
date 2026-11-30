import { cn } from "@/lib/utils";
import type { ProjectScaffoldDetail } from "@/services/client";

export function ScaffoldExecutionPlanCard(input: {
  scaffold: ProjectScaffoldDetail | null | undefined;
  compact?: boolean;
  className?: string;
}) {
  const scaffold = input.scaffold;

  if (!scaffold) {
    return (
      <div
        className={cn(
          "rounded-2xl bg-bg-panel/70 px-4 py-4 ring-1 ring-white/6",
          input.className,
        )}
      >
        <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-text-dim">
          脚手架执行计划
        </div>
        <div className="mt-2 text-sm text-text-secondary">
          当前项目还没有可展示的脚手架执行计划。
        </div>
      </div>
    );
  }

  const visibleFiles = input.compact
    ? scaffold.generated_files.slice(0, 4)
    : scaffold.generated_files.slice(0, 8);

  return (
    <div
      className={cn(
        "rounded-2xl bg-bg-panel/70 px-4 py-4 ring-1 ring-white/6",
        input.className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-text-dim">
            脚手架执行计划
          </div>
          <div className="mt-1 text-[13px] font-semibold text-text-primary">
            {scaffold.template || "architecture-aligned"}
          </div>
        </div>
        <div className="rounded-full bg-accent-soft px-2.5 py-1 text-[10px] font-medium text-accent-primary ring-1 ring-accent-primary/15">
          {scaffold.strategy === "bootstrap_then_overlay"
            ? "Bootstrap + Overlay"
            : "Synthesize"}
        </div>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <PlanInfo label="LLM Source" value={scaffold.llm_source} mono />
        <PlanInfo label="Skill" value={scaffold.skill_id} mono />
        <PlanInfo label="Commands" value={String(scaffold.commands.length)} />
        <PlanInfo
          label="Generated Files"
          value={String(scaffold.generated_files.length)}
        />
      </div>

      {scaffold.commands.length ? (
        <div className="mt-4">
          <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-text-dim">
            Bootstrap Commands
          </div>
          <div className="mt-2 space-y-2">
            {scaffold.commands.map((command, index) => (
              <div
                key={`${command.command}-${index}`}
                className="rounded-xl bg-bg-app/80 px-3 py-3 ring-1 ring-white/4"
              >
                <div className="break-all font-mono text-[11px] text-text-primary">
                  {[command.command, ...command.args].join(" ")}
                </div>
                {command.cwd ? (
                  <div className="mt-1 text-[10px] text-text-muted">
                    cwd: {command.cwd}
                  </div>
                ) : null}
                {command.reason ? (
                  <div className="mt-1 text-[11px] leading-5 text-text-secondary">
                    {command.reason}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-4">
        <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-text-dim">
          计划说明
        </div>
        <div className="mt-2 whitespace-pre-wrap wrap-break-word text-[11.5px] leading-6 text-text-secondary">
          {scaffold.plan_markdown || "暂无计划说明。"}
        </div>
      </div>

      <div className="mt-4">
        <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-text-dim">
          关键产物
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {visibleFiles.length ? (
            visibleFiles.map((file) => (
              <span
                key={file}
                className="rounded-full bg-bg-app px-3 py-1 text-[10px] text-text-secondary ring-1 ring-white/6"
              >
                {file}
              </span>
            ))
          ) : (
            <span className="text-[11px] text-text-muted">暂无产物列表</span>
          )}
        </div>
        {scaffold.generated_files.length > visibleFiles.length ? (
          <div className="mt-2 text-[10px] text-text-muted">
            还有 {scaffold.generated_files.length - visibleFiles.length}{" "}
            个文件未展开
          </div>
        ) : null}
      </div>
    </div>
  );
}

function PlanInfo(input: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded-xl bg-bg-app/80 px-3 py-3 ring-1 ring-white/4">
      <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-text-dim">
        {input.label}
      </div>
      <div
        className={cn(
          "mt-1 break-all text-[11.5px] text-text-secondary",
          input.mono && "font-mono",
        )}
      >
        {input.value}
      </div>
    </div>
  );
}
