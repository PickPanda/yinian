import * as React from "react";

export function SummaryCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border-soft bg-bg-panel/30 p-4">
      <div className="flex items-center justify-between text-text-muted">
        <span className="text-[11px] font-bold uppercase tracking-[0.16em]">
          {label}
        </span>
        {icon}
      </div>
      <div className="mt-3 text-2xl font-bold text-text-primary">{value}</div>
    </div>
  );
}
