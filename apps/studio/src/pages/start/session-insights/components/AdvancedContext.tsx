import type { SessionInsightsAdvancedItem } from "./SessionInsightsModel";
import { SessionSectionHeader } from "./SessionSectionHeader";

type AdvancedContextProps = {
  items: SessionInsightsAdvancedItem[];
};

export function AdvancedContext({ items }: AdvancedContextProps) {
  return (
    <details className="rounded-3xl bg-bg-card/96 p-4 shadow-card ring-1 ring-white/4">
      <summary className="cursor-pointer list-none">
        <div className="flex items-center justify-between gap-3">
          <SessionSectionHeader
            index="10"
            title="高级信息"
            emphasis="secondary"
          />
          <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-text-dim">
            展开查看
          </span>
        </div>
      </summary>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {items.map((item) => (
          <div
            key={`${item.label}-${item.value}`}
            className="rounded-xl bg-bg-panel/76 px-3 py-2 ring-1 ring-white/4"
          >
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-dim">
              {item.label}
            </div>
            <div className="mt-1 break-all text-[11.5px] font-medium text-text-primary">
              {item.value}
            </div>
          </div>
        ))}
      </div>
    </details>
  );
}
