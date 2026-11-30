type SessionSectionHeaderProps = {
  index: string;
  title: string;
  emphasis?: "primary" | "secondary";
};

export function SessionSectionHeader({
  index,
  title,
  emphasis = "primary",
}: SessionSectionHeaderProps) {
  return (
    <div
      className={[
        "flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em]",
        emphasis === "secondary"
          ? "text-text-secondary"
          : "text-accent-primary",
      ].join(" ")}
    >
      <span
        className={[
          "inline-flex h-6 w-6 items-center justify-center rounded-md text-[10px] font-bold",
          emphasis === "secondary"
            ? "bg-bg-panel/70 text-text-secondary ring-1 ring-white/6"
            : "bg-accent-soft text-accent-primary",
        ].join(" ")}
      >
        {index}
      </span>
      {title}
    </div>
  );
}
