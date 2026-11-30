import * as React from "react"
import type { Run, Skill } from "@workflow/protocol"
import { Badge } from "@/uix"
import { cn } from "@/lib/utils"
import { Link } from "@tanstack/react-router"

export function FeaturesRightSidebar({
  total,
  running,
  draft,
  blocked,
  runs,
  skills,
}: {
  total: number
  running: number
  draft: number
  blocked: number
  runs: Run[]
  skills: Skill[]
}) {
  const recent = React.useMemo(() => {
    return runs
      .slice()
      .sort((a: any, b: any) => String(b.startedAt).localeCompare(String(a.startedAt)))
      .slice(0, 6)
  }, [runs])

  const popular = React.useMemo(() => {
    return skills
      .slice()
      .sort((a: any, b: any) => (b.supportedStages?.length ?? 0) - (a.supportedStages?.length ?? 0))
      .slice(0, 6)
  }, [skills])

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border-soft bg-bg-card overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border-soft bg-bg-panel/20">
          <div className="text-[11px] font-bold text-text-primary">Overview</div>
          <div className="text-[10px] text-text-disabled">All Time</div>
        </div>
        <div className="grid grid-cols-2 gap-3 p-4">
          <StatTile label="Total Features" value={total} variant="info" />
          <StatTile label="Running" value={running} variant="accent" />
          <StatTile label="Draft" value={draft} variant="muted" />
          <StatTile label="Blocked" value={blocked} variant="danger" />
        </div>
      </div>

      <div className="rounded-xl border border-border-soft bg-bg-card overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border-soft bg-bg-panel/20">
          <div className="text-[11px] font-bold text-text-primary">Recent Activity</div>
          <Link to="/runs" className="text-[10px] text-accent-primary font-bold hover:underline">
            View all
          </Link>
        </div>
        <div className="p-4 space-y-3">
          {recent.length === 0 ? (
            <div className="text-[11px] text-text-muted">No recent runs</div>
          ) : (
            recent.map((r: any) => (
              <div key={r.runId} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-text-primary truncate">{r.featureId}</div>
                  <div className="text-[10px] text-text-muted truncate">
                    {r.stage} · {formatAgo(r.startedAt)}
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[9px] font-bold uppercase px-2 py-0.5 border-border-soft bg-bg-panel/30",
                    r.status === "success" && "text-success border-success/20 bg-success/10",
                    r.status === "failed" && "text-danger border-danger/20 bg-danger/10",
                    r.status === "running" && "text-accent-primary border-accent-primary/20 bg-accent-soft",
                    r.status === "queued" && "text-text-muted"
                  )}
                >
                  {r.status}
                </Badge>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="rounded-xl border border-border-soft bg-bg-card overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border-soft bg-bg-panel/20">
          <div className="text-[11px] font-bold text-text-primary">Popular Skills</div>
          <Link to="/skills" className="text-[10px] text-accent-primary font-bold hover:underline">
            View all
          </Link>
        </div>
        <div className="p-4 space-y-3">
          {popular.length === 0 ? (
            <div className="text-[11px] text-text-muted">No skills</div>
          ) : (
            popular.map((s: any) => (
              <div key={s.skillId} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-text-primary truncate">{s.name}</div>
                  <div className="text-[10px] font-mono text-text-disabled truncate">{s.skillId}</div>
                </div>
                <Badge variant="outline" className="text-[9px] font-bold px-2 py-0.5">
                  {(s.supportedStages?.length ?? 0) as number}
                </Badge>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

function StatTile({
  label,
  value,
  variant,
}: {
  label: string
  value: number
  variant: "info" | "accent" | "danger" | "muted"
}) {
  return (
    <div className={cn("rounded-xl border border-border-soft bg-bg-panel/10 p-3")}>
      <div className="text-[10px] text-text-disabled uppercase font-bold tracking-widest">{label}</div>
      <div
        className={cn(
          "mt-2 text-2xl font-bold",
          variant === "info" && "text-text-primary",
          variant === "accent" && "text-accent-primary",
          variant === "danger" && "text-danger",
          variant === "muted" && "text-text-secondary"
        )}
      >
        {value}
      </div>
    </div>
  )
}

function formatAgo(iso: string) {
  const d = new Date(iso)
  const ms = d.getTime()
  if (Number.isNaN(ms)) return "—"
  const diff = Date.now() - ms
  const m = Math.floor(diff / 60000)
  if (m < 1) return "just now"
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const days = Math.floor(h / 24)
  return `${days}d ago`
}

