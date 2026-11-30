import { SessionSectionHeader } from "./SessionSectionHeader";

type ProductDirectionProps = {
  productShape: string;
  summary: string;
  mvpHypothesis: string[];
};

export function ProductDirection({
  productShape,
  summary,
  mvpHypothesis,
}: ProductDirectionProps) {
  return (
    <section className="rounded-3xl bg-bg-card/96 p-4 shadow-card ring-1 ring-white/4">
      <SessionSectionHeader index="07" title="产品方向" />
      <div className="mt-3 text-[12.5px] leading-6 text-text-secondary">
        <div className="font-semibold text-text-primary">
          {productShape || "产品形态待进一步收敛"}
        </div>
        <div className="mt-2">
          <span className="font-semibold text-text-primary">当前摘要：</span>{" "}
          {summary || "发送一条消息后，这里会沉淀当前方向。"}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {(mvpHypothesis.length ? mvpHypothesis : ["MVP 假设待形成"]).map(
            (item) => (
              <span
                key={item}
                className="inline-flex items-center rounded-full bg-bg-panel/80 px-2.5 py-1 text-[11px] font-medium text-text-secondary ring-1 ring-white/4"
              >
                {item}
              </span>
            ),
          )}
        </div>
      </div>
    </section>
  );
}
