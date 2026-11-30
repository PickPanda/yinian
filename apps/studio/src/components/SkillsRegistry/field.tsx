import * as React from "react";

export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <div className="text-sm font-medium text-text-primary">{label}</div>
      {children}
    </label>
  );
}
