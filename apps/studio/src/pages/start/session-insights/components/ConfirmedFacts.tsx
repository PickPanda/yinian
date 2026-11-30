import { SessionSectionHeader } from "./SessionSectionHeader";

type ConfirmedFactsProps = {
  facts: string[];
};

export function ConfirmedFacts({ facts }: ConfirmedFactsProps) {
  if (!facts.length) {
    return null;
  }

  return (
    <section className="rounded-3xl bg-bg-card/96 p-4 shadow-card ring-1 ring-white/4">
      <SessionSectionHeader index="04" title="当前共识" />
      <div className="mt-3 text-[11px] leading-5 text-text-dim">
        这里只保留当前已经比较稳定的结论，不把所有讨论痕迹都堆进来。
      </div>
      <div className="mt-3 grid gap-2">
        {facts.map((item) => (
          <div
            key={item}
            className="flex items-center gap-2 rounded-xl bg-success/10 px-3 py-2 text-[11.5px] font-medium text-success"
          >
            <span className="text-[11px] font-bold">✓</span>
            <span>{item}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
