import type {
  ChatProjectAssessment,
  ChatProjectExecutionAssessment,
  ChatStage,
  ChatStageMeta,
  ProjectRecipe,
  ChatUiSummaryVariant,
} from "@workflow/protocol";
import { Badge, Button } from "@/uix";
import {
  BlueprintReviewCard,
  type BlueprintDraft,
} from "./BlueprintReviewCard";
import { ProjectRecipeReviewCard } from "./ProjectRecipeReviewCard";

type StageOverviewCardProps = {
  stage: ChatStage;
  stageMeta: ChatStageMeta;
  projectAssessment?: ChatProjectAssessment;
  projectExecutionAssessment?: ChatProjectExecutionAssessment;
  currentThought: string;
  ideaDigestDetails: string[];
  productShape: string;
  summaryText: string;
  mvpHypothesis: string[];
  summaryVariant?: ChatUiSummaryVariant;
  blueprintInfo?: {
    id: string;
    markdown: string;
    json: string;
    blueprint: BlueprintDraft;
  } | null;
  recipeInfo?: {
    recipe: ProjectRecipe;
    json: string;
    markdown: string;
  } | null;
  recipeConfirmationReply: string;
  maturity: number;
  clarity: number;
  recipeLoading: boolean;
  loading: boolean;
  restoring: boolean;
  onStartProjectCreation?: () => void;
  onContinueBlueprint: () => void;
  onEnterTechnicalConfirmation: () => void;
};

export function StageOverviewCard({
  stage,
  stageMeta,
  projectAssessment,
  projectExecutionAssessment,
  currentThought,
  ideaDigestDetails,
  productShape,
  summaryText,
  mvpHypothesis,
  summaryVariant,
  blueprintInfo,
  recipeInfo,
  recipeConfirmationReply,
  maturity,
  clarity,
  recipeLoading,
  loading,
  restoring,
  onStartProjectCreation,
  onContinueBlueprint,
  onEnterTechnicalConfirmation,
}: StageOverviewCardProps) {
  const title = projectAssessment?.title ?? stageMeta.label;
  const summary = projectAssessment?.summary ?? stageMeta.objective;
  const focusReason = projectAssessment?.why_now ?? stageMeta.next_step;
  const nextStep = projectAssessment?.next_step ?? stageMeta.next_step;
  const risks = projectAssessment?.risks ?? [];
  const executionStatus = projectExecutionAssessment?.status ?? "forming";
  const hasBlueprintContext =
    Boolean(blueprintInfo) ||
    stageMeta.readiness.blueprint_ready ||
    stage === "tech_alignment" ||
    stage === "project_ready" ||
    stage === "project_created";
  const effectiveSummaryVariant =
    summaryVariant ??
    (hasBlueprintContext ? "stage_summary" : "thought_digest");
  const isStageSummary = effectiveSummaryVariant === "stage_summary";
  const summaryTitle = summaryText || summary || currentThought;
  const thoughtDigest = dedupeItems(
    ideaDigestDetails.length
      ? ideaDigestDetails
      : [summaryText, currentThought].filter(Boolean),
  ).slice(0, 3);
  const directionItems = dedupeItems([
    productShape ? `产品方向：${productShape}` : "",
    summaryText && summaryText !== summaryTitle
      ? `当前摘要：${summaryText}`
      : "",
    ...mvpHypothesis.slice(0, 2).map((item) => `MVP 假设：${item}`),
  ]);

  return (
    <section className="rounded-3xl bg-bg-card/96 p-4 shadow-card ring-1 ring-white/4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-bold text-text-primary">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-accent-soft text-[11px] font-bold text-accent-primary">
            ST
          </span>
          当前态势
        </div>
        <Badge
          variant="outline"
          className="bg-accent-soft text-[10px] font-bold uppercase tracking-[0.16em] text-accent-primary"
        >
          {getStageBadgeLabel(stage)}
        </Badge>
      </div>

      <div className="mt-4 rounded-2xl bg-bg-panel/76 px-4 py-3 ring-1 ring-white/6">
        <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-dim">
          {isStageSummary ? "阶段判断" : "LLM 总结"}
        </div>
        <div className="mt-2 text-[17px] font-semibold text-text-primary">
          {isStageSummary ? title : summaryTitle}
        </div>
        <div className="mt-2 text-[11.5px] leading-5 text-text-secondary">
          {isStageSummary ? summary : stageMeta.objective}
        </div>
      </div>

      {isStageSummary ? (
        <div className="mt-3 grid gap-2">
          <StageInfoBlock
            label={projectAssessment ? "为什么现在" : "阶段焦点"}
            value={focusReason}
          />
          <StageInfoBlock label="推进动作" value={nextStep} />
          <StageInfoBlock
            label={
              projectAssessment && risks.length ? "风险提醒" : "待补齐信号"
            }
            value={
              projectAssessment && risks.length
                ? risks.join("、")
                : stageMeta.pending_signals.length
                  ? stageMeta.pending_signals.join("、")
                  : "当前没有明显缺口，可以继续推进。"
            }
          />
        </div>
      ) : (
        <div className="mt-3 grid gap-2">
          <StageListBlock
            label="念头汇总"
            items={thoughtDigest}
            empty="继续交流后，这里会逐步沉淀用户当前最想做的事。"
          />
          <StageListBlock
            label="目标分析"
            items={directionItems}
            empty="目标用户、问题与产品方向还在收敛中。"
          />
        </div>
      )}

      {hasBlueprintContext && projectExecutionAssessment ? (
        <div className="mt-3 rounded-2xl bg-bg-panel/60 px-3 py-3 ring-1 ring-white/6">
          <div className="flex items-center justify-between gap-3">
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-dim">
              当前推进
            </div>
            <Badge
              variant="outline"
              className="bg-bg-card/70 text-[10px] font-bold uppercase tracking-[0.14em] text-text-primary"
            >
              {getExecutionStatusLabel(executionStatus)}
            </Badge>
          </div>
          <div className="mt-3 text-[13px] font-semibold leading-6 text-text-primary">
            {projectExecutionAssessment.progress_summary}
          </div>
          <div className="mt-3 grid gap-2">
            <StageInfoBlock
              label="当前卡点"
              value={projectExecutionAssessment.current_bottleneck}
            />
            <StageInfoBlock
              label="最重要缺口"
              value={projectExecutionAssessment.most_important_gap}
            />
            <StageInfoBlock
              label="现在最该推进"
              value={projectExecutionAssessment.recommended_focus}
            />
          </div>
        </div>
      ) : null}

      <div className="mt-3 rounded-2xl bg-bg-panel/60 px-3 py-3 ring-1 ring-white/6">
        <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-dim">
          {stage === "project_created" ? "项目状态" : "准备状态"}
        </div>
        <div className="mt-3 grid gap-2">
          <ArtifactReadinessItem
            title="Blueprint"
            ready={stageMeta.readiness.blueprint_ready}
            summary={
              blueprintInfo
                ? "当前 Blueprint 已形成，可展开查看产物详情。"
                : "当前仍在收敛，产物会在生成后出现在这里。"
            }
            artifactAvailable={Boolean(blueprintInfo)}
          >
            {blueprintInfo ? (
              <BlueprintReviewCard
                blueprint={blueprintInfo.blueprint}
                artifacts={{
                  json: blueprintInfo.json,
                  markdown: blueprintInfo.markdown,
                }}
                emphasis="secondary"
                hasRecipe={Boolean(recipeInfo)}
                projectReady={stageMeta.readiness.project_ready}
                technicalConfirmationLoading={recipeLoading}
                projectCreationLoading={loading}
                onContinueBlueprint={onContinueBlueprint}
                onEnterTechnicalConfirmation={onEnterTechnicalConfirmation}
                onStartProjectCreation={
                  onStartProjectCreation ?? onEnterTechnicalConfirmation
                }
              />
            ) : (
              <ArtifactEmptyState message="当前还没有可查看的 Blueprint 产物。" />
            )}
          </ArtifactReadinessItem>
          <ArtifactReadinessItem
            title="Recipe"
            ready={stageMeta.readiness.recipe_ready}
            summary={
              recipeInfo
                ? "当前 Recipe 已形成，可展开查看产物详情。"
                : "当前仍在收敛，产物会在生成后出现在这里。"
            }
            artifactAvailable={Boolean(recipeInfo)}
          >
            {recipeInfo ? (
              <ProjectRecipeReviewCard
                recipe={recipeInfo.recipe}
                artifacts={{
                  json: recipeInfo.json,
                  markdown: recipeInfo.markdown,
                }}
                emphasis="secondary"
                latestReply={recipeConfirmationReply}
              />
            ) : (
              <ArtifactEmptyState message="当前还没有可查看的 Recipe 产物。" />
            )}
          </ArtifactReadinessItem>
          <ArtifactReadinessItem
            title="项目创建"
            ready={stageMeta.readiness.project_ready}
            summary={
              stageMeta.readiness.project_ready
                ? "当前已经满足创建条件，可继续进入创建确认。"
                : "当前仍在收敛，待 Blueprint 与 Recipe 齐备后即可创建。"
            }
          >
            <div className="rounded-2xl bg-bg-panel/60 px-3 py-3 ring-1 ring-white/6">
              <div className="text-[13px] font-semibold text-text-primary">
                {stageMeta.readiness.project_ready
                  ? "当前已经满足创建条件"
                  : "当前还未满足创建条件"}
              </div>
              <div className="mt-2 text-[11.5px] leading-5 text-text-secondary">
                {stageMeta.readiness.project_ready
                  ? "Blueprint 与 Recipe 已经形成，可以直接进入创建确认。"
                  : "继续在主对话里推进蓝图和技术对齐，系统会在满足条件后自动更新这里。"}
              </div>
              {stageMeta.readiness.project_ready && onStartProjectCreation ? (
                <Button
                  type="button"
                  onClick={onStartProjectCreation}
                  disabled={loading || restoring}
                  className="mt-3 rounded-full bg-accent-primary text-black hover:opacity-90"
                >
                  {loading ? "处理中..." : "进入创建确认"}
                </Button>
              ) : null}
            </div>
          </ArtifactReadinessItem>
        </div>
        <div className="mt-3 text-[11.5px] leading-5 text-text-secondary">
          {stage === "project_created"
            ? "项目已创建完成，当前可以继续围绕 Bootstrap、Feature 与后续演化推进。"
            : stageMeta.readiness.missing_requirements.length
              ? `当前还差：${stageMeta.readiness.missing_requirements.join("、")}`
              : "当前已满足创建项目的最小条件。"}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <MetricCard
          label="Maturity"
          description="方案成熟度"
          value={`${maturity}%`}
        />
        <MetricCard
          label="Clarity"
          description="问题清晰度"
          value={`${clarity}%`}
        />
      </div>
    </section>
  );
}

function ArtifactReadinessItem({
  title,
  ready,
  summary,
  artifactAvailable = false,
  children,
}: {
  title: string;
  ready: boolean;
  summary: string;
  artifactAvailable?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details className="rounded-xl bg-bg-card/40 ring-1 ring-white/6">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div className="text-[11px] font-medium text-text-primary">
              {title}
            </div>
            {artifactAvailable ? (
              <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-medium text-accent-primary">
                查看产物
              </span>
            ) : null}
          </div>
          <div className="mt-0.5 text-[10px] text-text-dim">{summary}</div>
        </div>
        <div className="shrink-0 text-right">
          <div
            className={
              ready
                ? "text-[11px] font-semibold text-success"
                : "text-[11px] font-semibold text-warning"
            }
          >
            {ready ? "Ready" : "Pending"}
          </div>
        </div>
      </summary>
      <div className="border-t border-white/6 p-3">{children}</div>
    </details>
  );
}

function ArtifactEmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-2xl bg-bg-panel/60 px-3 py-3 text-[11.5px] leading-5 text-text-secondary ring-1 ring-white/6">
      {message}
    </div>
  );
}

function StageInfoBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-bg-panel/60 px-3 py-3 ring-1 ring-white/6">
      <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-dim">
        {label}
      </div>
      <div className="mt-2 text-[11.5px] leading-5 text-text-secondary">
        {value}
      </div>
    </div>
  );
}

function StageListBlock({
  label,
  items,
  empty,
}: {
  label: string;
  items: string[];
  empty: string;
}) {
  return (
    <div className="rounded-2xl bg-bg-panel/60 px-3 py-3 ring-1 ring-white/6">
      <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-dim">
        {label}
      </div>
      <div className="mt-2 space-y-2 text-[11.5px] leading-5 text-text-secondary">
        {(items.length ? items : [empty]).map((item) => (
          <div
            key={item}
            className="rounded-xl bg-bg-card/70 px-3 py-2 ring-1 ring-white/6"
          >
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}

function MetricCard({
  label,
  description,
  value,
}: {
  label: string;
  description: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl bg-bg-panel/76 px-3 py-3 ring-1 ring-white/4">
      <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-dim">
        {label}
      </div>
      <div className="mt-1 text-[11px] text-text-secondary">{description}</div>
      <div className="mt-2 text-xl font-semibold text-text-primary">
        {value}
      </div>
    </div>
  );
}

function getStageBadgeLabel(stage: ChatStage) {
  if (stage === "blueprint") return "蓝图阶段";
  if (stage === "tech_alignment") return "技术选型";
  if (stage === "project_ready") return "可创建";
  if (stage === "project_created") return "已创建";
  return "探索中";
}

function getExecutionStatusLabel(
  status: "early" | "forming" | "ready" | "executing" | "blocked",
) {
  if (status === "early") return "初始阶段";
  if (status === "ready") return "准备就绪";
  if (status === "executing") return "推进中";
  if (status === "blocked") return "存在阻塞";
  return "收敛中";
}

function dedupeItems(items: string[]) {
  return items.filter(
    (item, index, array) => item && array.indexOf(item) === index,
  );
}
