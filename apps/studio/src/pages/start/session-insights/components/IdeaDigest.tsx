import { SessionSectionHeader } from "./SessionSectionHeader";

type IdeaDigestProps = {
  thought: string;
  details: string[];
};

export function IdeaDigest({ thought, details }: IdeaDigestProps) {
  return (
    <section className="rounded-3xl bg-bg-card/96 p-4 shadow-card ring-1 ring-white/4">
      <SessionSectionHeader index="06" title="念头沉淀" />
      <div className="mt-3 text-[13px] font-semibold leading-6 text-text-primary">
        {thought}
      </div>
      <div className="mt-3 space-y-2 text-[11.5px] leading-5 text-text-secondary">
        {details.map((item) => (
          <div
            key={item}
            className="rounded-2xl bg-bg-panel/70 px-3 py-3 ring-1 ring-white/4"
          >
            {item}
          </div>
        ))}
      </div>
    </section>
  );
}
