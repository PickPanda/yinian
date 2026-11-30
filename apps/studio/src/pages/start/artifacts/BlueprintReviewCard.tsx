import { Badge, Button } from "@/uix";

export type BlueprintDraft = {
  id: string;
  project: {
    id: string;
    name: string;
    tagline?: string;
    mission?: string;
  };
  positioning: {
    target_users?: string[];
    core_problem?: string[];
    value_props?: string[];
    differentiation?: string[];
  };
  mvp_scope: {
    include?: string[];
    exclude?: string[];
  };
  features?: Array<{
    id: string;
    title: string;
    description?: string;
    priority?: string;
    stage?: string;
  }>;
  risks?: string[];
  immediate_next_steps?: string[];
};

type BlueprintReviewCardProps = {
  blueprint: BlueprintDraft;
  artifacts: {
    json: string;
    markdown: string;
  };
  emphasis?: "primary" | "secondary";
  hasRecipe: boolean;
  projectReady: boolean;
  technicalConfirmationLoading: boolean;
  projectCreationLoading: boolean;
  onContinueBlueprint: () => void;
  onEnterTechnicalConfirmation: () => void;
  onStartProjectCreation: () => void;
};

export function BlueprintReviewCard({
  blueprint,
  artifacts,
  emphasis = "primary",
  hasRecipe,
  projectReady,
  technicalConfirmationLoading,
  projectCreationLoading,
  onContinueBlueprint,
  onEnterTechnicalConfirmation,
  onStartProjectCreation,
}: BlueprintReviewCardProps) {
  const targetUsers = blueprint.positioning.target_users ?? [];
  const coreProblems = blueprint.positioning.core_problem ?? [];
  const valueProps = blueprint.positioning.value_props ?? [];
  const includeScope = blueprint.mvp_scope.include ?? [];
  const excludeScope = blueprint.mvp_scope.exclude ?? [];
  const features = blueprint.features ?? [];
  const risks = blueprint.risks ?? [];

  return (
    <section className="rounded-3xl bg-bg-card/96 p-4 shadow-card ring-1 ring-white/4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-accent-primary">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-accent-soft text-[10px] font-bold text-accent-primary">
            BP
          </span>
          Blueprint Review
        </div>
        <Badge
          variant="outline"
          className="bg-accent-soft text-[10px] font-bold uppercase tracking-[0.16em] text-accent-primary"
        >
          {emphasis === "primary" ? "当前主草稿" : "参考蓝图"}
        </Badge>
      </div>

      <div className="mt-3 rounded-2xl bg-bg-panel/60 p-3 ring-1 ring-white/6">
        <div className="text-[14px] font-semibold text-text-primary">
          {blueprint.project.name || "Untitled Blueprint"}
        </div>
        {blueprint.project.tagline ? (
          <div className="mt-1 text-[11.5px] leading-5 text-text-secondary">
            {blueprint.project.tagline}
          </div>
        ) : null}
        {blueprint.project.mission ? (
          <div className="mt-3 text-[12px] leading-6 text-text-primary">
            {blueprint.project.mission}
          </div>
        ) : null}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <BlueprintStat
          label="目标用户"
          value={`${targetUsers.length || 0} 项`}
        />
        <BlueprintStat
          label="核心问题"
          value={`${coreProblems.length || 0} 项`}
        />
        <BlueprintStat
          label="MVP 功能"
          value={`${includeScope.length || 0} 项`}
        />
        <BlueprintStat label="Feature" value={`${features.length || 0} 项`} />
      </div>

      <div className="mt-3 space-y-2">
        <BlueprintDetailsSection
          title="定位信息"
          summary={`目标用户 ${targetUsers.length} 项，核心问题 ${coreProblems.length} 项`}
        >
          <div className="grid gap-3">
            <BlueprintBlock
              title="目标用户"
              items={targetUsers}
              empty="目标用户待补充"
            />
            <BlueprintBlock
              title="核心问题"
              items={coreProblems}
              empty="核心问题待补充"
            />
            <BlueprintBlock
              title="价值主张"
              items={valueProps}
              empty="价值主张待补充"
            />
          </div>
        </BlueprintDetailsSection>

        <BlueprintDetailsSection
          title="MVP 范围"
          summary={`包含 ${includeScope.length} 项，排除 ${excludeScope.length} 项`}
        >
          <div className="grid gap-3">
            <BlueprintBlock
              title="MVP 包含"
              items={includeScope}
              empty="MVP 范围待补充"
            />
            <BlueprintBlock
              title="MVP 排除"
              items={excludeScope}
              empty="排除范围暂未定义"
            />
          </div>
        </BlueprintDetailsSection>

        <BlueprintDetailsSection
          title="Feature 列表"
          summary={
            features.length
              ? `当前共有 ${features.length} 个 Feature，点击查看明细`
              : "当前还没有形成明确的 Feature 列表"
          }
        >
          <div className="space-y-2">
            {features.length ? (
              features.map((feature) => (
                <div
                  key={feature.id}
                  className="rounded-xl bg-bg-card/90 px-3 py-2 ring-1 ring-white/6"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-[12px] font-semibold text-text-primary">
                      {feature.title}
                    </div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-dim">
                      {feature.priority ?? "P1"} · {feature.stage ?? "idea"}
                    </div>
                  </div>
                  {feature.description ? (
                    <div className="mt-1 text-[11.5px] leading-5 text-text-secondary">
                      {feature.description}
                    </div>
                  ) : null}
                </div>
              ))
            ) : (
              <div className="text-[11.5px] leading-5 text-text-secondary">
                继续补充对话后，这里会出现更具体的 Feature 列表。
              </div>
            )}
          </div>
        </BlueprintDetailsSection>

        {risks.length ? (
          <BlueprintDetailsSection
            title="风险"
            summary={`当前识别到 ${risks.length} 项风险`}
          >
            <BlueprintBlock title="风险" items={risks} empty="暂无显式风险" />
          </BlueprintDetailsSection>
        ) : null}
      </div>

      <div className="mt-3 rounded-2xl bg-accent-soft px-3 py-3 text-[11px] leading-5 text-text-secondary shadow-[inset_0_0_0_1px_rgba(50,240,140,0.12)]">
        <div className="font-semibold text-accent-primary">产物文件</div>
        <div className="mt-1 break-all">JSON: {artifacts.json}</div>
        <div className="break-all">Markdown: {artifacts.markdown}</div>
      </div>

      <div className="mt-3 rounded-2xl bg-bg-panel/60 p-3 ring-1 ring-white/6">
        <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent-primary">
          后续动作
        </div>
        <div className="mt-2 text-[11.5px] leading-5 text-text-secondary">
          {projectReady
            ? "当前 Blueprint 与 Recipe 已满足创建项目条件，可以直接进入项目创建确认。"
            : hasRecipe
              ? "当前已经进入技术选型确认。继续在主对话里收敛剩余工程决策，Recipe 会持续同步更新。"
              : "蓝图已经成型，接下来进入技术对齐，系统会基于当前 Blueprint 生成并同步 Recipe 草稿。"}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={onContinueBlueprint}
            className="rounded-full bg-bg-card/70 text-text-secondary hover:text-text-primary"
          >
            继续修改 Blueprint
          </Button>
          <Button
            type="button"
            size="xs"
            onClick={
              projectReady
                ? onStartProjectCreation
                : onEnterTechnicalConfirmation
            }
            disabled={
              projectReady
                ? projectCreationLoading
                : technicalConfirmationLoading
            }
            className="rounded-full"
          >
            {projectReady
              ? projectCreationLoading
                ? "创建中..."
                : "开始创建项目"
              : technicalConfirmationLoading
                ? hasRecipe
                  ? "定位中..."
                  : "生成中..."
                : hasRecipe
                  ? "进入技术选型确认"
                  : "生成 Project Recipe"}
          </Button>
        </div>
      </div>
    </section>
  );
}

function BlueprintStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-bg-panel/60 px-3 py-2 ring-1 ring-white/6">
      <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-dim">
        {label}
      </div>
      <div className="mt-1 text-[12px] font-semibold text-text-primary">
        {value}
      </div>
    </div>
  );
}

function BlueprintDetailsSection({
  title,
  summary,
  children,
}: {
  title: string;
  summary: string;
  children: React.ReactNode;
}) {
  return (
    <details className="rounded-2xl bg-bg-panel/60 ring-1 ring-white/6">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent-primary">
            {title}
          </div>
          <div className="mt-1 text-[11px] leading-5 text-text-secondary">
            {summary}
          </div>
        </div>
        <div className="text-[10px] uppercase tracking-[0.14em] text-text-dim">
          查看
        </div>
      </summary>
      <div className="border-t border-white/6 p-3">{children}</div>
    </details>
  );
}

function BlueprintBlock({
  title,
  items,
  empty,
}: {
  title: string;
  items: string[];
  empty: string;
}) {
  return (
    <div className="rounded-2xl bg-bg-panel/60 p-3 ring-1 ring-white/6">
      <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent-primary">
        {title}
      </div>
      <div className="mt-2 space-y-2 text-[11.5px] leading-5 text-text-secondary">
        {items.length ? (
          items.map((item) => (
            <div key={item} className="flex items-start gap-2">
              <span className="mt-0.5 font-bold text-accent-primary">•</span>
              <span>{item}</span>
            </div>
          ))
        ) : (
          <div className="flex items-start gap-2">
            <span className="mt-0.5 font-bold text-text-dim">△</span>
            <span>{empty}</span>
          </div>
        )}
      </div>
    </div>
  );
}
