import { Button } from "@/uix";
import type { SessionInsightsPendingConfirmation } from "./SessionInsightsModel";
import { SessionSectionHeader } from "./SessionSectionHeader";

type PendingDecisionsProps = {
  pendingQuestions: string[];
  pendingConfirmation: SessionInsightsPendingConfirmation | null;
  loading: boolean;
  restoring: boolean;
  onConfirmProjectCreation: () => void;
  onCancelProjectCreation: () => void;
};

export function PendingDecisions({
  pendingQuestions,
  pendingConfirmation,
  loading,
  restoring,
  onConfirmProjectCreation,
  onCancelProjectCreation,
}: PendingDecisionsProps) {
  const actionableMissingItems = pendingConfirmation?.missingItems ?? [];
  const hasPendingQuestions = pendingQuestions.length > 0;
  const hasRealBlockers =
    actionableMissingItems.length > 0 || hasPendingQuestions;

  if (!pendingConfirmation && !hasRealBlockers) {
    return null;
  }

  return (
    <section className="rounded-3xl bg-bg-card/96 p-4 shadow-card ring-1 ring-white/4">
      <SessionSectionHeader index="03" title="当前阻塞" />
      {pendingConfirmation && !actionableMissingItems.length ? (
        <div className="mt-3 rounded-2xl bg-accent-soft/60 px-3 py-3 ring-1 ring-accent-primary/20">
          <div className="text-[13px] font-semibold text-text-primary">
            已进入创建确认
          </div>
          <div className="mt-2 text-[11.5px] leading-5 text-text-secondary">
            当前没有额外阻塞项，直接确认即可开始执行项目创建。
          </div>
          <div className="mt-3 flex gap-2">
            <Button
              type="button"
              size="xs"
              onClick={onConfirmProjectCreation}
              disabled={loading || restoring}
              className="rounded-full bg-accent-primary text-black hover:opacity-90"
            >
              确认创建项目
            </Button>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={onCancelProjectCreation}
              disabled={loading || restoring}
              className="rounded-full"
            >
              取消
            </Button>
          </div>
        </div>
      ) : null}
      {pendingConfirmation && actionableMissingItems.length ? (
        <div className="mt-3 rounded-2xl bg-bg-panel/70 px-3 py-3 ring-1 ring-white/4">
          <div className="text-[12px] font-semibold text-text-primary">
            创建前还差这些信息
          </div>
          <div className="mt-2 space-y-2 text-[11.5px] leading-5 text-text-secondary">
            {actionableMissingItems.map((item) => (
              <div key={item} className="flex items-start gap-2">
                <span className="mt-0.5 font-bold text-warning">△</span>
                <span>{item}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 text-[11px] leading-5 text-text-dim">
            建议下一句：{pendingConfirmation.suggestedReply}
          </div>
        </div>
      ) : null}
      <div
        className={pendingConfirmation ? "mt-4 space-y-2" : "mt-3 space-y-2"}
      >
        {hasPendingQuestions
          ? pendingQuestions.map((item) => (
              <div
                key={item}
                className="flex items-start gap-2 rounded-2xl bg-bg-panel/70 px-3 py-3 text-[11.5px] leading-5 text-text-secondary ring-1 ring-white/4"
              >
                <span className="mt-0.5 font-bold text-warning">△</span>
                <span>{item}</span>
              </div>
            ))
          : null}
      </div>
    </section>
  );
}
