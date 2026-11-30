import type { ChatMessageResponse } from "@/services/client";
import { SessionSectionHeader } from "./SessionSectionHeader";
import { getRecommendedActionPayloadLines } from "./SessionInsightsModel";

type NextStepAdviceProps = {
  recommendedActions: ChatMessageResponse["recommended_actions"];
  reasoningSummary: string;
  primaryRecommendedActionId?: string;
};

export function NextStepAdvice({
  recommendedActions,
  reasoningSummary,
  primaryRecommendedActionId,
}: NextStepAdviceProps) {
  const primaryAction =
    recommendedActions.find(
      (action) => action.id === primaryRecommendedActionId,
    ) ?? recommendedActions[0];

  if (!primaryAction && !reasoningSummary) {
    return null;
  }

  const payloadLines = primaryAction
    ? getRecommendedActionPayloadLines(primaryAction.payload)
    : [];

  return (
    <section className="rounded-3xl bg-bg-card/96 p-4 shadow-card ring-1 ring-white/4">
      <SessionSectionHeader index="02" title="当前建议" />
      {reasoningSummary ? (
        <div className="mt-3 rounded-xl bg-bg-panel/70 px-3 py-2 text-[11.5px] leading-5 text-text-secondary ring-1 ring-white/4">
          {reasoningSummary}
        </div>
      ) : null}
      {primaryAction ? (
        <div className="mt-3 rounded-2xl bg-accent-soft/50 px-3 py-3 ring-1 ring-accent-primary/20">
          <div className="flex items-center justify-between gap-3">
            <div className="text-[12px] font-semibold text-text-primary">
              {primaryAction.title}
            </div>
            <div className="flex items-center gap-2">
              <div className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-accent-primary">
                当前建议
              </div>
              <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-accent-primary">
                {primaryAction.priority}
              </div>
            </div>
          </div>
          <div className="mt-2 text-[11.5px] leading-5 text-text-secondary">
            {primaryAction.reason}
          </div>
          {primaryAction.description ? (
            <div className="mt-1 text-[11px] leading-5 text-text-dim">
              {primaryAction.description}
            </div>
          ) : null}
          {payloadLines.length ? (
            <div className="mt-2 space-y-1 text-[11px] leading-5 text-text-dim">
              {payloadLines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          ) : null}
          {!primaryAction.enabled && primaryAction.blockedBy.length ? (
            <div className="mt-2 text-[11px] leading-5 text-amber-300">
              当前受限：{primaryAction.blockedBy.join(" / ")}
            </div>
          ) : null}
          {recommendedActions.length > 1 ? (
            <div className="mt-3 text-[11px] leading-5 text-text-dim">
              其余 {recommendedActions.length - 1}{" "}
              条建议暂不展开，避免干扰当前推进。
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
