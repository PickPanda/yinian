import type { Feature, StageName } from "@workflow/protocol"

export const PRIMARY_STAGE_ORDER: StageName[] = [
  "intake",
  "spec",
  "plan",
  "strategy",
  "build",
  "review",
  "tester",
  "debug",
]

export type StageUiState = "completed" | "current" | "pending"

export function getStageUiState(feature: Feature, stage: StageName): StageUiState {
  const stages: any = (feature as any).stages || {}
  const info = stages[stage]
  const status = typeof info?.status === "string" ? info.status : undefined

  if ((feature as any).current_stage === stage) return "current"
  if (status === "done") return "completed"
  return "pending"
}

export function getStageVersion(feature: Feature, stage: StageName): string | null {
  const stages: any = (feature as any).stages || {}
  const v = stages[stage]?.latest_version
  if (typeof v === "number") return `v${v}.0.0`
  return null
}

export function getNextStage(feature: Feature): StageName | null {
  const current = (feature as any).current_stage as StageName | undefined
  if (!current) return null

  const startIndex = PRIMARY_STAGE_ORDER.indexOf(current)
  const tail = startIndex >= 0 ? PRIMARY_STAGE_ORDER.slice(startIndex + 1) : PRIMARY_STAGE_ORDER
  const stages: any = (feature as any).stages || {}

  for (const s of tail) {
    const status = stages[s]?.status
    if (status === "done" || status === "skipped") continue
    return s
  }

  return null
}

