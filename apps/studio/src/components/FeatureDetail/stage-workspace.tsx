import * as React from "react"
import type { Feature, StageName } from "@workflow/protocol"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/uix"
import { Badge } from "@/uix"
import { Button } from "@/uix"
import { cn } from "@/lib/utils"
import { Copy, Link2 } from "lucide-react"

export function StageWorkspace({
  feature,
  stage,
}: {
  feature: Feature
  stage: StageName
}) {
  const [drafts, setDrafts] = React.useState<Record<string, string>>({})
  const draft = drafts[stage] ?? buildDefaultDraft(feature, stage)

  React.useEffect(() => {
    setDrafts((prev) => {
      if (prev[stage] !== undefined) return prev
      return { ...prev, [stage]: buildDefaultDraft(feature, stage) }
    })
  }, [feature, stage])

  return (
    <div className="rounded-xl border border-border-soft bg-bg-card overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border-soft bg-bg-panel/20">
        <Tabs defaultValue="preview" className="w-full">
          <div className="flex items-center justify-between">
            <TabsList variant="line" className="p-0 h-8">
              <TabsTrigger value="edit" className="text-xs">
                Edit
              </TabsTrigger>
              <TabsTrigger value="preview" className="text-xs">
                Preview
              </TabsTrigger>
              <TabsTrigger value="context" className="text-xs">
                Context
              </TabsTrigger>
            </TabsList>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="small" className="h-8 gap-2">
                <Link2 className="h-4 w-4" />
                Copy Link
              </Button>
            </div>
          </div>

          <TabsContent value="edit" className="m-0">
            <div className="p-4">
              <textarea
                value={draft}
                onChange={(e) => setDrafts((prev) => ({ ...prev, [stage]: e.target.value }))}
                className="w-full h-[520px] resize-none rounded-lg border border-border-soft bg-bg-input p-4 font-mono text-[11px] leading-relaxed text-text-primary outline-none focus:border-accent-primary/40 focus:ring-2 focus:ring-accent-primary/15"
              />
            </div>
          </TabsContent>

          <TabsContent value="preview" className="m-0">
            <div className="p-6 space-y-6">
              <div className="flex items-start justify-between gap-6">
                <div className="min-w-0">
                  <div className="text-lg font-bold text-text-primary truncate">
                    {stage === "build" ? "Build Report v2.0.0" : `${capitalize(stage)} Workspace`}
                  </div>
                  <div className="text-[11px] text-text-muted mt-1">
                    {(feature as any).id} · stage: {stage}
                  </div>
                </div>
                <Button variant="outline" size="small" className="h-8 gap-2">
                  <Copy className="h-4 w-4" />
                  Copy
                </Button>
              </div>

              {stage === "build" ? <BuildReportPreview /> : <GenericPreview draft={draft} />}
            </div>
          </TabsContent>

          <TabsContent value="context" className="m-0">
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-border-soft bg-bg-panel/10 p-4">
                  <div className="text-[10px] font-bold text-text-disabled uppercase tracking-widest mb-2">
                    Inputs
                  </div>
                  <div className="space-y-2 text-[11px]">
                    <ContextRow label="feature" value={(feature as any).id} />
                    <ContextRow label="stage" value={stage} />
                    <ContextRow label="mode" value={(feature as any).flow_mode ?? "lite"} />
                  </div>
                </div>
                <div className="rounded-lg border border-border-soft bg-bg-panel/10 p-4">
                  <div className="text-[10px] font-bold text-text-disabled uppercase tracking-widest mb-2">
                    Dependencies
                  </div>
                  <div className="space-y-2 text-[11px]">
                    <ContextRow label="repo" value={(feature as any).repo?.root ?? "-"} />
                    <ContextRow label="branch" value={(feature as any).repo?.branch ?? "master"} />
                    <ContextRow label="policy" value={(feature as any).change_policy ?? "-"} />
                  </div>
                </div>
              </div>
              <div className="rounded-lg border border-border-soft bg-bg-input/40 p-4">
                <div className="text-[10px] font-bold text-text-disabled uppercase tracking-widest mb-2">
                  Notes
                </div>
                <div className="text-[11px] text-text-muted leading-relaxed">
                  Context is derived from the current project workspace and feature definition.
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

function ContextRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="text-text-disabled font-medium">{label}</div>
      <div className="text-text-primary font-mono text-[10px] truncate max-w-[240px]">{value}</div>
    </div>
  )
}

function BuildReportPreview() {
  const steps = [
    { step: 1, name: "Install dependencies", status: "success", time: "12s" },
    { step: 2, name: "Type check", status: "success", time: "8s" },
    { step: 3, name: "Lint code", status: "success", time: "15s" },
    { step: 4, name: "Unit tests", status: "success", time: "45s" },
    { step: 5, name: "Build assets", status: "success", time: "18s" },
  ]

  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <div className="text-xs font-bold text-text-primary">Summary</div>
        <div className="text-[11px] text-text-muted leading-relaxed">
          本次构建已完成，依赖安装、类型检查、单测与资源构建全部通过。
        </div>
      </section>

      <section className="space-y-3">
        <div className="text-xs font-bold text-text-primary">Environment</div>
        <ul className="text-[11px] text-text-muted space-y-1">
          <li className="flex items-center justify-between">
            <span>Node.js</span>
            <span className="font-mono text-text-secondary">18.19.0</span>
          </li>
          <li className="flex items-center justify-between">
            <span>OS</span>
            <span className="font-mono text-text-secondary">macOS 14.4</span>
          </li>
          <li className="flex items-center justify-between">
            <span>Build Tool</span>
            <span className="font-mono text-text-secondary">Vite 6.2.0</span>
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <div className="text-xs font-bold text-text-primary">Build Steps</div>
        <div className="overflow-hidden rounded-lg border border-border-soft">
          <div className="grid grid-cols-[56px_1fr_96px_72px] gap-0 bg-bg-panel/20 text-[10px] font-bold text-text-disabled uppercase tracking-widest">
            <div className="px-3 py-2">Step</div>
            <div className="px-3 py-2">Description</div>
            <div className="px-3 py-2">Status</div>
            <div className="px-3 py-2">Time</div>
          </div>
          {steps.map((s) => (
            <div
              key={s.step}
              className="grid grid-cols-[56px_1fr_96px_72px] gap-0 border-t border-border-soft text-[11px]"
            >
              <div className="px-3 py-2 font-mono text-text-secondary">{s.step}</div>
              <div className="px-3 py-2 text-text-primary">{s.name}</div>
              <div className="px-3 py-2">
                <Badge className="text-[9px] px-1.5 py-0 bg-success/10 text-success border border-success/20">
                  {s.status}
                </Badge>
              </div>
              <div className="px-3 py-2 font-mono text-text-secondary">{s.time}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

function GenericPreview({ draft }: { draft: string }) {
  const blocks = draft.split(/\n{2,}/g).filter(Boolean)
  return (
    <div className="space-y-4">
      {blocks.map((b, i) => (
        <div
          key={i}
          className={cn(
            "rounded-lg border border-border-soft bg-bg-panel/10 p-4 text-[11px] leading-relaxed text-text-primary whitespace-pre-wrap"
          )}
        >
          {b}
        </div>
      ))}
    </div>
  )
}

function buildDefaultDraft(feature: Feature, stage: StageName) {
  const id = (feature as any).id ?? "feature"
  if (stage === "build") {
    return [
      `# Build Report`,
      ``,
      `Feature: ${id}`,
      `Stage: build`,
      ``,
      `## Summary`,
      `- Build completed successfully`,
      `- Type check passed`,
      `- Unit tests passed`,
      ``,
      `## Notes`,
      `- Replace with real build output when runtime integration is ready`,
    ].join("\n")
  }

  return [
    `# ${capitalize(stage)}`,
    ``,
    `Feature: ${id}`,
    ``,
    `Describe work-in-progress for this stage here.`,
  ].join("\n")
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

