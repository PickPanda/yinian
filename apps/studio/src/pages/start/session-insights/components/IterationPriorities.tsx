import type { SessionInsightsPriorityItem } from "./SessionInsightsModel";
import { SessionSectionHeader } from "./SessionSectionHeader";

type IterationPrioritiesProps = {
  items: SessionInsightsPriorityItem[];
};

export function IterationPriorities({ items }: IterationPrioritiesProps) {
  return (
    <section className="rounded-3xl bg-bg-card/96 p-4 shadow-card ring-1 ring-white/4">
      <SessionSectionHeader index="08" title="迭代统筹" />
      <div className="mt-3 text-[11px] leading-5 text-text-dim">
        进入项目推进后，这里按 LLM 当前判断展示先做什么、后做什么。
      </div>
      <div className="mt-3 space-y-3">
        {(items.length
          ? items
          : [
              {
                title: "继续对话后，这里会出现 LLM 的推进排序建议",
                reason: "当前还没有形成可排序的 Feature 队列。",
                missingForStart: [],
              },
            ]
        ).map((item, index) => (
          <div
            key={`${item.title}-${index}`}
            className="rounded-2xl bg-bg-panel/76 px-3 py-3 ring-1 ring-white/4"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="text-[12px] font-semibold text-text-primary">
                {index === 0 && items.length ? "现在最该推进" : item.title}
              </div>
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-accent-primary">
                {item.priority ? <span>{item.priority}</span> : null}
                {item.readiness ? <span>{item.readiness}</span> : null}
              </div>
            </div>
            {index === 0 && items.length ? (
              <div className="mt-1 text-[11px] font-medium text-text-primary">
                {item.title}
              </div>
            ) : null}
            <div className="mt-2 text-[11.5px] leading-5 text-text-secondary">
              {item.reason}
            </div>
            {item.missingForStart.length ? (
              <div className="mt-2 text-[11px] leading-5 text-text-dim">
                启动前还差：{item.missingForStart.join("、")}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}
