export function InspectorInfoPanel({
  title,
  summary,
  items,
}: {
  title: string;
  summary: string;
  items: Array<[label: string, value: string]>;
}) {
  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar p-5">
      <section className="space-y-6">
        <div>
          <h4 className="text-[10px] font-bold uppercase tracking-widest text-text-disabled">
            {title}
          </h4>
          <p className="mt-3 text-xs leading-6 text-text-secondary">
            {summary}
          </p>
        </div>

        <div className="space-y-4">
          {items.map(([label, value]) => (
            <div key={label}>
              <div className="mb-1 text-[10px] font-medium uppercase text-text-disabled">
                {label}
              </div>
              <div className="wrap-break-word text-xs font-bold text-text-primary">
                {value}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
