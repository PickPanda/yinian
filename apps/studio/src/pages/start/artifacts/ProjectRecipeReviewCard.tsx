import type { ProjectRecipe } from "@workflow/protocol";
import { Badge } from "@/uix";

export const PROJECT_RECIPE_SECTION_ID = "project-recipe-draft-review";
export const PROJECT_RECIPE_CONFIRMATION_INPUT_ID =
  "project-recipe-confirmation-input";

type ProjectRecipeReviewCardProps = {
  recipe: ProjectRecipe;
  artifacts: {
    json: string;
    markdown: string;
  };
  emphasis?: "primary" | "secondary";
  latestReply?: string;
};

export function ProjectRecipeReviewCard({
  recipe,
  artifacts,
  emphasis = "primary",
  latestReply,
}: ProjectRecipeReviewCardProps) {
  const decisions = recipe.technical_decisions;
  const uiRules = recipe.ui_rules;
  const repoLayout = recipe.repo_layout;

  return (
    <section
      id={PROJECT_RECIPE_SECTION_ID}
      className="rounded-3xl bg-bg-card/96 p-4 shadow-card ring-1 ring-white/4"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-accent-primary">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-accent-soft text-[10px] font-bold text-accent-primary">
            PR
          </span>
          Project Recipe Draft
        </div>
        <Badge
          variant="outline"
          className="bg-accent-soft text-[10px] font-bold uppercase tracking-[0.16em] text-accent-primary"
        >
          {emphasis === "primary" ? "当前主草稿" : recipe.status}
        </Badge>
      </div>

      <div className="mt-3 rounded-2xl bg-bg-panel/60 p-3 ring-1 ring-white/6">
        <div className="text-[14px] font-semibold text-text-primary">
          {recipe.project.name}
        </div>
        <div className="mt-1 text-[11.5px] leading-5 text-text-secondary">
          {recipe.product_scope.summary || "Recipe 摘要待补充"}
        </div>
      </div>

      <div className="mt-3 grid gap-3">
        <RecipeBlock
          title="技术选型"
          items={[
            `Frontend: ${decisions.frontend}`,
            `Backend: ${decisions.backend}`,
            `Database: ${decisions.database}`,
            `Auth: ${decisions.auth}`,
            `Deployment: ${decisions.deployment}`,
            `Repo: ${decisions.repo_strategy}`,
          ]}
        />
        <RecipeBlock title="架构规则" items={recipe.architecture_rules} />
        <RecipeBlock title="UI 原则" items={uiRules.design_principles} />
      </div>

      <div className="mt-3 grid gap-3">
        <RecipeBlock
          title="UI 约束"
          items={[
            `Token: ${uiRules.token_strategy}`,
            `Component: ${uiRules.component_strategy}`,
            `Layout: ${uiRules.layout_guideline}`,
          ]}
        />
        <RecipeBlock
          title="目录结构"
          items={[
            ...repoLayout.root_structure.map((item) => `Root: ${item}`),
            ...repoLayout.apps.map((item) => `App: ${item}`),
            ...repoLayout.packages.map((item) => `Package: ${item}`),
          ]}
        />
      </div>

      <div className="mt-3 grid gap-3">
        {recipe.open_decisions.length ? (
          <RecipeBlock
            title="仍在讨论"
            items={recipe.open_decisions.slice(0, 3)}
          />
        ) : null}
        <RecipeBlock
          title="默认建议"
          items={recipe.recommended_defaults}
          empty="暂无默认建议"
        />
        <RecipeBlock
          title="假设"
          items={recipe.assumptions}
          empty="暂无显式假设"
        />
      </div>

      <div className="mt-3 rounded-2xl bg-accent-soft px-3 py-3 text-[11px] leading-5 text-text-secondary shadow-[inset_0_0_0_1px_rgba(50,240,140,0.12)]">
        <div className="font-semibold text-accent-primary">产物文件</div>
        <div className="mt-1 break-all">JSON: {artifacts.json}</div>
        <div className="break-all">Markdown: {artifacts.markdown}</div>
      </div>

      <div className="mt-3 rounded-2xl bg-bg-panel/60 p-3 ring-1 ring-white/6">
        <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent-primary">
          主对话同步
        </div>
        <div className="mt-2 text-[11.5px] leading-5 text-text-secondary">
          技术选型与目录结构只通过主对话继续收敛。这里展示的是当前从主对话同步后的
          Recipe 结果，不再提供单独修正输入框。
        </div>
        <div className="mt-3 text-[11px] leading-5 text-text-secondary">
          {latestReply ||
            "继续在主对话里确认技术方案后，这里会自动同步最新结果。"}
        </div>
      </div>
    </section>
  );
}

function RecipeBlock({
  title,
  items,
  empty = "待补充",
}: {
  title: string;
  items: string[];
  empty?: string;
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
