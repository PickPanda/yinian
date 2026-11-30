import * as React from "react"
import type { Feature, StageName } from "@workflow/protocol"
import { Badge } from "@/uix"
import { cn } from "@/lib/utils"
import { CheckCircle2, Circle, PlayCircle } from "lucide-react"
import { getStageUiState, getStageVersion, PRIMARY_STAGE_ORDER } from "./feature-stage"

export function StageCards({
  feature,
  value,
  onValueChange,
}: {
  feature: Feature
  value: StageName
  onValueChange: (stage: StageName) => void
}) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-8">
      {PRIMARY_STAGE_ORDER.map((stage) => (
        <StageCard
          key={stage}
          feature={feature}
          stage={stage}
          active={value === stage}
          onClick={() => onValueChange(stage)}
        />
      ))}
    </div>
  )
}

function StageCard({
  feature,
  stage,
  active,
  onClick,
}: {
  feature: Feature
  stage: StageName
  active: boolean
  onClick: () => void
}) {
  const state = getStageUiState(feature, stage)
  const version = getStageVersion(feature, stage)

  const icon =
    state === "completed" ? (
      <CheckCircle2 className="h-4 w-4 text-success" />
    ) : state === "current" ? (
      <PlayCircle className="h-4 w-4 text-accent-primary" />
    ) : (
      <Circle className="h-4 w-4 text-text-disabled" />
    )

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full flex-col gap-1 rounded-lg border border-border-soft bg-bg-card px-3 py-2 text-left transition-colors hover:bg-bg-hover",
        active && "border-accent-primary/40 ring-1 ring-accent-primary/20"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {icon}
          <div className="text-[11px] font-bold text-text-primary truncate">{stage}</div>
        </div>
        {state === "current" && (
          <Badge className="bg-accent-soft text-accent-primary border border-accent-primary/20 text-[9px] px-1.5 py-0">
            current
          </Badge>
        )}
      </div>

      <div className="flex items-center justify-between">
        <div className="text-[10px] text-text-disabled font-mono">{version ?? "v0.0.0"}</div>
        <div
          className={cn(
            "text-[9px] font-bold uppercase",
            state === "completed" && "text-success",
            state === "current" && "text-accent-primary",
            state === "pending" && "text-text-disabled"
          )}
        >
          {state === "completed" ? "done" : state === "current" ? "active" : "pending"}
        </div>
      </div>
    </button>
  )
}

