import { Bot, Brain, Plus, Wrench } from "lucide-react";
import { Badge, Button } from "@/uix";
import { SummaryCard } from "./summary-card";

export function SkillsHeader({
  currentProjectName,
  root,
  scopeCounts,
  onOpenNuwaDialog,
  onOpenCreateDialog,
}: {
  currentProjectName?: string;
  root?: string;
  scopeCounts: {
    roundtable: number;
    system: number;
    project: number;
    workspace: number;
  };
  onOpenNuwaDialog: () => void;
  onOpenCreateDialog: () => void;
}) {
  return (
    <section className="rounded-3xl bg-bg-card">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-primary">
            Skills Registry
          </div>
          <h1 className="mt-2 text-2xl font-bold text-text-primary">
            管理人物 Skill、技能与第三方工具
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-text-secondary">
            这里维护的是工作区级别的 Skill registry。人物会出现在 Founder
            Council 圆桌里；技能和第三方工具用于沉淀可复用的能力和外部工具使用规则。
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge
              variant="outline"
              className="border-border-soft bg-bg-panel/40"
            >
              {currentProjectName
                ? `当前项目：${currentProjectName}`
                : "当前项目：默认工作区"}
            </Badge>
            <Badge
              variant="outline"
              className="border-border-soft bg-bg-panel/40 font-mono text-[10px]"
            >
              {root ?? "use resolveProjectRoot()"}
            </Badge>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            onClick={onOpenNuwaDialog}
            className="gap-2 bg-accent-primary hover:bg-accent-primary-hover"
          >
            <Bot className="h-4 w-4" />
            女娲蒸馏人物
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onOpenCreateDialog}
            className="gap-2"
          >
            <Plus className="h-4 w-4" />
            新建 Skill
          </Button>
        </div>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-4">
        <SummaryCard
          label="人物 Skill"
          value={scopeCounts.roundtable}
          icon={<Bot className="h-4 w-4" />}
        />
        <SummaryCard
          label="系统 Skill"
          value={scopeCounts.system}
          icon={<Brain className="h-4 w-4" />}
        />
        <SummaryCard
          label="项目 Skill"
          value={scopeCounts.project}
          icon={<Wrench className="h-4 w-4" />}
        />
        <SummaryCard
          label="工作区 Skill"
          value={scopeCounts.workspace}
          icon={<Wrench className="h-4 w-4" />}
        />
      </div>
    </section>
  );
}
