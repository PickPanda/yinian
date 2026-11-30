import * as React from "react"
import type { Feature, StageName } from "@workflow/protocol"
import { Button } from "@/uix"
import { Badge } from "@/uix"
import { Link } from "@tanstack/react-router"
import { cn } from "@/lib/utils"
import { Play, ArrowUpRight, Sparkles } from "lucide-react"
import { getNextStage } from "@/components/FeatureDetail/feature-stage"
import { getNextActionLabel } from "./next-action"

export function FocusPanel({
  feature,
  running,
  onRunNext,
}: {
  feature: Feature | null
  running: boolean
  onRunNext: (feature: Feature, nextStage: StageName | null) => void
}) {
  if (!feature) return null

  const id = (feature as any).id as string
  const name = (feature as any).name as string
  const status = (feature as any).status as string
  const currentStage = (feature as any).current_stage as StageName
  const nextStage = getNextStage(feature)

  return (
    <div className="rounded-xl border border-border-soft bg-bg-card p-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-[11px] font-bold text-text-primary">
          <Sparkles className="h-4 w-4 text-accent-primary" />
          Focus
          <span className="text-text-muted font-medium">AI 为你推荐的下一步行动</span>
        </div>
        <Link to="/features" className="text-[10px] text-accent-primary font-bold hover:underline">
          View all →
        </Link>
      </div>

      <div className="mt-4 flex items-stretch justify-between gap-6">
        <div className="flex items-start gap-4 min-w-0">
          <div className="h-10 w-10 rounded-xl bg-accent-soft border border-accent-primary/15 flex items-center justify-center">
            <div className="h-4 w-4 rounded-sm bg-accent-primary/80" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div className="text-[12px] font-bold text-text-primary truncate">{id}</div>
              <Badge
                variant="outline"
                className={cn(
                  "text-[9px] font-bold uppercase px-2 py-0.5 border-border-soft bg-bg-panel/30",
                  status === "running" && "text-accent-primary border-accent-primary/20 bg-accent-soft",
                  status === "active" && "text-success border-success/20 bg-success/10",
                  status === "blocked" && "text-danger border-danger/20 bg-danger/10"
                )}
              >
                {status}
              </Badge>
            </div>
            <div className="text-[10px] text-text-muted truncate mt-1">{name}</div>
            <div className="mt-2 text-[10px] text-text-muted">
              <span className="font-bold text-text-primary">{currentStage}</span>
              {status === "running" ? <span className="text-text-muted"> (Running)</span> : null}
            </div>
          </div>
        </div>

        <div className="flex-1 rounded-xl border border-border-soft bg-bg-panel/10 p-4 min-w-0">
          <div className="flex items-center justify-between gap-4">
            <Badge className="text-[9px] px-2 py-0 bg-accent-soft text-accent-primary border border-accent-primary/20">
              Next Action
            </Badge>
            {nextStage ? (
              <div className="text-[10px] text-text-muted">
                Next: <span className="text-text-primary font-bold">{nextStage}</span>
              </div>
            ) : null}
          </div>
          <div className="mt-2 text-[12px] font-bold text-text-primary">
            {getNextActionLabel(nextStage)}
          </div>
          <div className="mt-1 text-[10px] text-text-muted">
            Reason: {currentStage} 阶段已完成，下一步进入 {nextStage ?? "—"} 阶段
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Button
            className="h-9 gap-2 bg-accent-primary hover:bg-accent-primary-hover text-white"
            disabled={!nextStage || running}
            onClick={() => onRunNext(feature, nextStage)}
          >
            <Play className="h-4 w-4" />
            Run {nextStage ?? "Next"}
          </Button>
          <Link to="/features/$featureId" params={{ featureId: id }}>
            <Button variant="outline" className="h-9 gap-2 w-full">
              Open Feature
              <ArrowUpRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}

