import { TriangleAlert } from "lucide-react";
import { SessionSectionHeader } from "./SessionSectionHeader";

type RiskSignalsProps = {
  risks: string[];
};

export function RiskSignals({ risks }: RiskSignalsProps) {
  return (
    <section className="rounded-3xl bg-bg-card/96 p-4 shadow-card ring-1 ring-white/4">
      <SessionSectionHeader index="09" title="风险" />
      <div className="mt-3 space-y-2 text-[11.5px] leading-5 text-text-secondary">
        {(risks.length ? risks : ["继续对话后，这里会沉淀风险"]).map((item) => (
          <div key={item} className="flex items-start gap-2">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
            <span>{item}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
