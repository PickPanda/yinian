import * as React from "react"
import type { Feature, StageName } from "@workflow/protocol"
import { Link } from "@tanstack/react-router"
import { Button } from "@/uix"
import { Badge } from "@/uix"
import { cn } from "@/lib/utils"
import { Play, ArrowUpRight } from "lucide-react"
import { getNextStage, PRIMARY_STAGE_ORDER } from "@/components/FeatureDetail/feature-stage"
import { getNextActionLabel } from "./next-action"

export function FeatureCard({
  feature,
  onRunNext,
  running,
  variant = "default",
}: {
  feature: Feature
  running: boolean
  onRunNext: (feature: Feature, nextStage: StageName | null) => void
  variant?: "default" | "compact"
}) {
  const id = (feature as any).id as string
  const name = ((feature as any).name as string) ?? id
  const status = (feature as any).status as string
  const currentStage = (feature as any).current_stage as StageName
  const nextStage = getNextStage(feature)

  return (
    <div className={cn("rounded-xl border border-border-soft bg-bg-card p-4", variant === "compact" && "p-3")}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div className="text-[12px] font-bold text-text-primary truncate">{id}</div>
            <Badge
              variant="outline"
              className={cn(
                "text-[9px] font-bold uppercase px-2 py-0.5 border-border-soft bg-bg-panel/30",
                status === "running" && "text-accent-primary border-accent-primary/20 bg-accent-soft",
                status === "active" && "text-success border-success/20 bg-success/10",
                status === "draft" && "text-text-muted",
                status === "blocked" && "text-danger border-danger/20 bg-danger/10",
                status === "done" && "text-success border-success/20 bg-success/10"
              )}
            >
              {status}
            </Badge>
          </div>
          <div className="mt-1 text-[10px] text-text-muted truncate">{name}</div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="small"
            className="h-8 gap-2 bg-accent-primary hover:bg-accent-primary-hover text-white"
            onClick={() => onRunNext(feature, nextStage)}
            disabled={!nextStage || running}
          >
            <Play className="h-4 w-4" />
            Run Next
          </Button>
          <Link to="/features/$featureId" params={{ featureId: id }}>
            <Button variant="outline" size="small" className="h-8 gap-2">
              Open
              <ArrowUpRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>

      <div className={cn("mt-3", variant === "compact" && "mt-2")}>
        <div className="flex items-center justify-between">
          <div className="text-[10px] text-text-muted">
            <span className="font-bold text-text-primary">{currentStage}</span>
            {status === "running" ? <span className="text-text-muted"> (Running)</span> : null}
          </div>
          <div className="text-[10px] text-text-disabled">
            {nextStage ? (
              <>
                Next: <span className="text-text-primary font-bold">{nextStage}</span>
              </>
            ) : (
              "—"
            )}
          </div>
        </div>

        <div className="mt-2">
          <StageRail feature={feature} />
        </div>

        <div className={cn("mt-3 rounded-lg border border-border-soft bg-bg-panel/10 px-3 py-2", variant === "compact" && "mt-2")}>
          <div className="text-[10px] font-bold text-text-disabled uppercase tracking-widest">Next Action</div>
          <div className="mt-1 text-[11px] text-text-primary font-medium">
            {getNextActionLabel(nextStage)}
          </div>
        </div>
      </div>
    </div>
  )
}

function StageRail({ feature }: { feature: Feature }) {
  const currentStage = (feature as any).current_stage as StageName
  const stages: any = (feature as any).stages || {}

  return (
    <div className="flex items-center gap-2">
      {PRIMARY_STAGE_ORDER.map((stage, idx) => {
        const info = stages[stage]
        const s = typeof info?.status === "string" ? info.status : undefined
        const completed = s === "done"
        const active = stage === currentStage
        const color = completed ? "bg-success" : active ? "bg-accent-primary" : "bg-border-soft"

        return (
          <div key={stage} className="flex items-center gap-2 flex-1 min-w-0">
            <div className={cn("h-2 w-2 rounded-full", color)} />
            {idx !== PRIMARY_STAGE_ORDER.length - 1 ? (
              <div className={cn("h-[2px] flex-1 rounded-full", completed ? "bg-success/40" : "bg-border-soft")} />
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

