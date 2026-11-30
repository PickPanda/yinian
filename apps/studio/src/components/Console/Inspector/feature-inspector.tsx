import * as React from "react"
import type { Feature, Run, StageName } from "@workflow/protocol"
import { cn } from "@/lib/utils"

export function FeatureInspector({
  feature,
  selectedStage,
  runs,
}: {
  feature: Feature
  selectedStage: StageName | null
  runs: Run[]
}) {
  const stageInfo: any = selectedStage ? (feature as any).stages?.[selectedStage] : null
  const status = (feature as any).status as string | undefined
  const currentStage = (feature as any).current_stage as string | undefined
  const featureId = (feature as any).id as string | undefined

  const recent = React.useMemo(() => {
    const fid = featureId
    const list = fid ? runs.filter((r: any) => r.featureId === fid) : runs
    return list.slice(0, 12)
  }, [runs, featureId])

  return (
    <div className="space-y-8">
      <section>
        <h4 className="text-[10px] font-bold text-text-disabled uppercase tracking-widest mb-4">
          Feature Info
        </h4>
        <div className="space-y-4">
          <Kv label="Feature ID" value={featureId ?? "-"} />
          <Kv label="Name" value={(feature as any).name ?? "-"} />
          <Kv label="Owner" value="panda" />
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10px] text-text-disabled uppercase font-medium mb-1">Status</div>
              <div className="flex items-center gap-1.5">
                <div
                  className={cn(
                    "w-1 h-1 rounded-full",
                    status === "active" && "bg-success",
                    status === "running" && "bg-accent-primary",
                    status === "blocked" && "bg-danger",
                    (!status || status === "draft") && "bg-text-disabled"
                  )}
                />
                <span className="text-[10px] font-bold uppercase text-text-primary">
                  {status ?? "unknown"}
                </span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-text-disabled uppercase font-medium mb-1">Stage</div>
              <div className="text-xs font-bold text-text-primary">{currentStage ?? "-"}</div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <h4 className="text-[10px] font-bold text-text-disabled uppercase tracking-widest mb-4">
          Stage Info
        </h4>
        <div className="space-y-4">
          <Kv label="Stage" value={selectedStage ?? currentStage ?? "-"} />
          <Kv label="Status" value={stageInfo?.status ?? "-"} />
          <Kv label="Current Version" value={typeof stageInfo?.latest_version === "number" ? `v${stageInfo.latest_version}.0.0` : "-"} />
          <Kv label="Model" value="gpt-5.2" />
          <Kv label="Skill" value={selectedStage ? suggestSkillId(selectedStage) : "-"} />
        </div>
      </section>

      <section>
        <h4 className="text-[10px] font-bold text-text-disabled uppercase tracking-widest mb-4">
          Runtime Logs
        </h4>
        <div className="bg-bg-input/50 rounded border border-border-soft p-4 font-mono text-[10px] leading-relaxed space-y-2 min-h-[260px]">
          {recent.length === 0 ? (
            <div className="text-text-muted">No runs yet</div>
          ) : (
            recent.map((r: any) => (
              <div key={r.runId} className="flex gap-2">
                <span className="text-text-disabled">
                  [{formatTime(r.startedAt)}]
                </span>
                <span className={cn("font-bold", runStatusColor(r.status))}>
                  {r.status}
                </span>
                <span className="text-text-muted">
                  stage: {r.stage}
                </span>
              </div>
            ))
          )}
          <div className="pt-2 border-t border-border-soft flex gap-2">
            <span className="text-accent-primary animate-pulse">{">"}</span>
            <span className="text-text-primary">Listening for events...</span>
          </div>
        </div>
      </section>
    </div>
  )
}

function Kv({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] text-text-disabled uppercase font-medium mb-1">{label}</div>
      <div className="text-xs font-bold text-text-primary break-words">{value}</div>
    </div>
  )
}

function runStatusColor(status: string) {
  if (status === "success") return "text-success"
  if (status === "failed") return "text-danger"
  if (status === "running") return "text-accent-primary"
  return "text-text-secondary"
}

function formatTime(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return "--:--:--"
  const hh = String(d.getHours()).padStart(2, "0")
  const mm = String(d.getMinutes()).padStart(2, "0")
  const ss = String(d.getSeconds()).padStart(2, "0")
  return `${hh}:${mm}:${ss}`
}

function suggestSkillId(stage: StageName) {
  if (stage === "build") return "build.resolve-api-contract"
  if (stage === "review") return "review.check-risk"
  return "-"
}
