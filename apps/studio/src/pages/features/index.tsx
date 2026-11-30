import * as React from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { Feature, Run, Skill, StageName } from "@workflow/protocol"
import { api } from "@/services/client"
import { useProjectStore } from "@/store/project"
import { Link } from "@tanstack/react-router"
import { Button } from "@/uix"
import { Folder, ArrowRight } from "lucide-react"
import {
  AiCommandBar,
  FeatureCard,
  FeaturesRightSidebar,
  FeaturesWorkspaceHeader,
  FocusPanel,
} from "@/components/FeaturesWorkspace"

export function FeaturesPage() {
  const queryClient = useQueryClient()
  const currentProject = useProjectStore((s) => s.currentProject)
  const root = currentProject?.root

  const [search, setSearch] = React.useState("")
  const [command, setCommand] = React.useState("")

  const featuresQuery = useQuery({
    queryKey: ["features", root],
    queryFn: () => api.features({ root }),
    enabled: !!root,
  })

  const runsQuery = useQuery({
    queryKey: ["runs", root],
    queryFn: () => api.runs({ root }),
    enabled: !!root,
  })

  const skillsQuery = useQuery({
    queryKey: ["skills", root],
    queryFn: () => api.skills({ root }),
    enabled: !!root,
  })

  const features = ((featuresQuery.data?.features ?? []) as Feature[]).slice()
  const runs = (runsQuery.data?.runs ?? []) as Run[]
  const skills = (skillsQuery.data?.skills ?? []) as Skill[]

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return features
    return features.filter((f: any) => {
      const id = String(f.id ?? "")
      const name = String(f.name ?? "")
      return id.toLowerCase().includes(q) || name.toLowerCase().includes(q)
    })
  }, [features, search])

  const groups = React.useMemo(() => groupFeatures(filtered), [filtered])
  const focus = React.useMemo(() => pickFocus(groups), [groups])

  const runMutation = useMutation({
    mutationFn: async (input: { feature: Feature; nextStage: StageName | null }) => {
      if (!root) throw new Error("project not selected")
      if (!input.nextStage) throw new Error("no next stage")
      const id = (input.feature as any).id as string
      return api.createInstruction(
        {
          featureId: id,
          stage: input.nextStage,
          intent: "run-stage",
          mode: "form",
          payload: {},
        },
        { root }
      )
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["runs", root] })
      await queryClient.invalidateQueries({ queryKey: ["features", root] })
    },
  })

  if (!currentProject) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="w-16 h-16 rounded-full bg-bg-panel flex items-center justify-center mb-6">
          <Folder className="w-8 h-8 text-text-disabled" />
        </div>
        <h2 className="text-2xl font-bold text-text-primary">No Project Selected</h2>
        <p className="text-text-muted mt-2 max-w-md">
          Please select a project from the project list to view and manage features.
        </p>
        <div className="mt-6">
          <Link to="/projects">
            <Button className="gap-2 bg-accent-primary hover:bg-accent-primary-hover shadow-accent">
              Go to Projects
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px] items-start">
      <div className="space-y-6">
        <FeaturesWorkspaceHeader search={search} onSearchChange={setSearch} />

        <AiCommandBar
          value={command}
          onChange={setCommand}
          onSubmit={() => {
            setCommand("")
          }}
        />

        <FocusPanel
          feature={focus}
          running={runMutation.isPending}
          onRunNext={(feature, nextStage) => runMutation.mutate({ feature, nextStage })}
        />

        <Section
          title="Running"
          count={groups.running.length}
          rightLabel="View all →"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {groups.running.map((f: any) => (
              <FeatureCard
                key={f.id}
                feature={f}
                running={runMutation.isPending}
                onRunNext={(feature, nextStage) => runMutation.mutate({ feature, nextStage })}
              />
            ))}
          </div>
        </Section>

        <Section title="Draft" count={groups.draft.length}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {groups.draft.map((f: any) => (
              <FeatureCard
                key={f.id}
                feature={f}
                variant="compact"
                running={runMutation.isPending}
                onRunNext={(feature, nextStage) => runMutation.mutate({ feature, nextStage })}
              />
            ))}
            <div className="rounded-xl border border-dashed border-border-soft bg-bg-card p-4 flex items-center justify-center text-center">
              <div>
                <div className="text-[12px] font-bold text-text-primary">＋ Create Feature</div>
                <div className="text-[10px] text-text-muted mt-1">从想法开始，AI 帮你完成</div>
              </div>
            </div>
          </div>
        </Section>

        <Section title="Completed" count={groups.completed.length}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {groups.completed.map((f: any) => (
              <FeatureCard
                key={f.id}
                feature={f}
                variant="compact"
                running={runMutation.isPending}
                onRunNext={(feature, nextStage) => runMutation.mutate({ feature, nextStage })}
              />
            ))}
          </div>
        </Section>

        <Section title="Blocked" count={groups.blocked.length}>
          <div className="grid grid-cols-1 gap-4">
            {groups.blocked.map((f: any) => (
              <FeatureCard
                key={f.id}
                feature={f}
                variant="compact"
                running={runMutation.isPending}
                onRunNext={(feature, nextStage) => runMutation.mutate({ feature, nextStage })}
              />
            ))}
          </div>
        </Section>
      </div>

      <FeaturesRightSidebar
        total={filtered.length}
        running={groups.running.length}
        draft={groups.draft.length}
        blocked={groups.blocked.length}
        runs={runs}
        skills={skills}
      />
    </div>
  )
}

function Section({
  title,
  count,
  rightLabel,
  children,
}: {
  title: string
  count: number
  rightLabel?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="text-[12px] font-bold text-text-primary">{title}</div>
          <div className="text-[10px] font-mono text-text-disabled">({count})</div>
        </div>
        {rightLabel ? <div className="text-[10px] text-accent-primary font-bold">{rightLabel}</div> : null}
      </div>
      {children}
    </div>
  )
}

function groupFeatures(features: Feature[]) {
  const running: Feature[] = []
  const draft: Feature[] = []
  const completed: Feature[] = []
  const blocked: Feature[] = []

  for (const f of features as any[]) {
    const status = String(f.status ?? "")
    if (status === "blocked") {
      blocked.push(f)
      continue
    }
    if (status === "done") {
      completed.push(f)
      continue
    }
    if (status === "draft") {
      draft.push(f)
      continue
    }
    running.push(f)
  }

  return { running, draft, completed, blocked }
}

function pickFocus(groups: ReturnType<typeof groupFeatures>) {
  return groups.running[0] ?? groups.draft[0] ?? groups.blocked[0] ?? groups.completed[0] ?? null
}
