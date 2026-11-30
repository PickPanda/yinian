import * as React from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useParams, Link } from "@tanstack/react-router"
import type { Feature, Run, Skill, StageName, TimelineEvent } from "@workflow/protocol"
import { api } from "@/services/client"
import { useProjectStore } from "@/store/project"
import { useFeatureStore } from "@/store/feature"
import {
  ChangelogPanel,
  FeatureHeader,
  getNextStage,
  StageCards,
  StageWorkspace,
} from "@/components/FeatureDetail"
import { Button } from "@/uix"
import { ArrowRight, Folder } from "lucide-react"

export function FeatureDetailPage() {
  const queryClient = useQueryClient()
  const { featureId } = useParams({ from: "/features/$featureId" })
  const currentProject = useProjectStore((s) => s.currentProject)
  const root = currentProject?.root

  const featureQuery = useQuery({
    queryKey: ["feature", featureId, root],
    queryFn: () => api.feature(featureId, root ? { root } : undefined),
    enabled: !!featureId && !!root,
  })

  const skillsQuery = useQuery({
    queryKey: ["skills", root],
    queryFn: () => api.skills({ root }),
    enabled: !!root,
  })

  const runsQuery = useQuery({
    queryKey: ["runs", root],
    queryFn: () => api.runs({ root }),
    enabled: !!root,
  })

  const feature = featureQuery.data?.feature as Feature | undefined
  const timeline = (featureQuery.data?.timeline ?? []) as TimelineEvent[]
  const skills = (skillsQuery.data?.skills ?? []) as Skill[]
  const runs = (runsQuery.data?.runs ?? []) as Run[]

  const [selectedStage, setSelectedStage] = React.useState<StageName>("build")
  const [selectedSkillId, setSelectedSkillId] = React.useState<string | null>(null)

  const setFeature = useFeatureStore((s) => s.setFeature)
  const setSelectedStageStore = useFeatureStore((s) => s.setSelectedStage)
  const setRunsStore = useFeatureStore((s) => s.setRuns)
  const clearFeature = useFeatureStore((s) => s.clear)

  React.useEffect(() => {
    if (!feature) return
    const current = (feature as any).current_stage as StageName | undefined
    setSelectedStage(current ?? "build")
  }, [featureId, feature])

  React.useEffect(() => {
    setFeature(feature ?? null)
    setSelectedStageStore(feature ? selectedStage : null)
    setRunsStore(runs)
  }, [feature, selectedStage, runs, setFeature, setSelectedStageStore, setRunsStore])

  React.useEffect(() => {
    return () => clearFeature()
  }, [clearFeature])

  const nextStage = feature ? getNextStage(feature) : null

  const runMutation = useMutation({
    mutationFn: async (input: { stage: string; intent: "run-stage" | "retry-stage" | "manual-note" }) => {
      if (!feature) throw new Error("feature not loaded")
      if (!root) throw new Error("project not selected")
      return api.createInstruction(
        {
          featureId: (feature as any).id,
          stage: input.stage,
          intent: input.intent,
          mode: "form",
          payload: {
            skillId: selectedSkillId ?? undefined,
          },
        },
        { root }
      )
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["runs", root] })
      await queryClient.invalidateQueries({ queryKey: ["feature", featureId, root] })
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
          Select a project to view feature details and run stages.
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

  if (featureQuery.isLoading || !feature) {
    return <div className="text-text-muted text-sm">Loading feature...</div>
  }

  const changelogEntries = buildChangelogEntries(timeline)

  return (
    <div className="space-y-6">
      <FeatureHeader
        feature={feature}
        projectName={currentProject.name}
        nextStage={nextStage}
        skills={skills}
        selectedSkillId={selectedSkillId}
        onSkillChange={setSelectedSkillId}
        onRunNextStage={() => {
          if (!nextStage) return
          runMutation.mutate({ stage: nextStage, intent: "run-stage" })
        }}
        onRetry={() => {
          const s = (feature as any).current_stage ?? selectedStage
          runMutation.mutate({ stage: s, intent: "retry-stage" })
        }}
        onDebug={() => {
          runMutation.mutate({ stage: selectedStage, intent: "manual-note" })
        }}
        running={runMutation.isPending}
      />

      <StageCards feature={feature} value={selectedStage} onValueChange={setSelectedStage} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_1fr] items-start">
        <ChangelogPanel entries={changelogEntries} />
        <div className="space-y-6">
          <StageWorkspace feature={feature} stage={selectedStage} />
          <NextActionBar
            currentStage={(feature as any).current_stage ?? selectedStage}
            nextStage={nextStage}
            running={runMutation.isPending}
            onRun={() => {
              if (!nextStage) return
              runMutation.mutate({ stage: nextStage, intent: "run-stage" })
            }}
          />
        </div>
      </div>
    </div>
  )
}

function NextActionBar({
  currentStage,
  nextStage,
  running,
  onRun,
}: {
  currentStage: string
  nextStage: StageName | null
  running: boolean
  onRun: () => void
}) {
  return (
    <div className="rounded-xl border border-border-soft bg-bg-card px-4 py-3 flex items-center justify-between">
      <div className="text-[11px] text-text-muted">
        Current: <span className="text-text-primary font-bold">{currentStage}</span>{" "}
        {nextStage ? (
          <>
            · Next: <span className="text-text-primary font-bold">{nextStage}</span>
          </>
        ) : null}
      </div>
      <Button
        className="bg-accent-primary hover:bg-accent-primary-hover text-white"
        onClick={onRun}
        disabled={!nextStage || running}
      >
        Run {nextStage ? `${nextStage}` : "Next"}
      </Button>
    </div>
  )
}

function buildChangelogEntries(timeline: TimelineEvent[]) {
  const list = timeline
    .filter((e: any) => typeof e.type === "string" && e.type.includes("changelog"))
    .slice()
    .sort((a: any, b: any) => String(b.at).localeCompare(String(a.at)))

  if (list.length === 0) return []

  return list.map((e: any, i: number) => {
    const d = new Date(e.at)
    const dateLabel = Number.isNaN(d.getTime())
      ? String(e.at)
      : d.toISOString().slice(0, 10)
    return {
      id: e.id ?? `ch_${i}`,
      dateLabel,
      title: e.message ?? e.type,
      version: `v${Math.max(1, list.length - i)}.0.0`,
      status: i === 0 ? "Completed" : undefined,
    }
  })
}
