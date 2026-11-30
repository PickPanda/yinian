import * as React from "react"
import type { Feature, Skill, StageName } from "@workflow/protocol"
import { Link } from "@tanstack/react-router"
import { Badge } from "@/uix"
import { Button } from "@/uix"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/uix"
import { cn } from "@/lib/utils"
import { ChevronDown, Play, RotateCcw, Bug, Star, MoreHorizontal, ArrowLeft } from "lucide-react"

export function FeatureHeader({
  feature,
  projectName,
  onRunNextStage,
  onRetry,
  onDebug,
  nextStage,
  skills,
  selectedSkillId,
  onSkillChange,
  running,
}: {
  feature: Feature
  projectName?: string | null
  nextStage: StageName | null
  skills: Skill[]
  selectedSkillId: string | null
  onSkillChange: (skillId: string | null) => void
  onRunNextStage: () => void
  onRetry: () => void
  onDebug: () => void
  running: boolean
}) {
  const status = (feature as any).status as string | undefined

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-6">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/features"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border-soft bg-bg-card text-text-muted hover:bg-bg-hover hover:text-text-primary"
            title="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>

          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] text-text-disabled font-medium">
              <span className="inline-flex items-center gap-2">
                <span className="text-text-muted">Projects</span>
                <span className="text-text-disabled">›</span>
                <span className="text-text-muted">{projectName ?? "Project"}</span>
                <span className="text-text-disabled">›</span>
                <span className="text-text-muted">Features</span>
                <span className="text-text-disabled">›</span>
                <span className="text-text-primary font-bold truncate">{(feature as any).id}</span>
              </span>
            </div>

            <div className="mt-1 flex items-center gap-2 min-w-0">
              <div className="text-xl font-bold text-text-primary truncate">{(feature as any).id}</div>
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px] font-bold uppercase px-2 py-0.5 border-border-soft bg-bg-panel/50",
                  status === "active" && "text-success border-success/20 bg-success/10",
                  status === "draft" && "text-text-muted",
                  status === "blocked" && "text-danger border-danger/20 bg-danger/10",
                  status === "running" && "text-accent-primary border-accent-primary/20 bg-accent-soft"
                )}
              >
                {status ?? "unknown"}
              </Badge>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-text-muted hover:text-text-primary">
                <Star className="h-4 w-4" />
              </Button>
            </div>

            <div className="text-[11px] text-text-muted mt-0.5 truncate">{(feature as any).name}</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <RunNextStageButton
            nextStage={nextStage}
            skills={skills}
            selectedSkillId={selectedSkillId}
            onSkillChange={onSkillChange}
            onRun={onRunNextStage}
            running={running}
          />

          <Button variant="outline" className="gap-2" onClick={onRetry} disabled={running}>
            <RotateCcw className="h-4 w-4" />
            Retry
          </Button>

          <Button variant="outline" className="gap-2" onClick={onDebug} disabled={running}>
            <Bug className="h-4 w-4" />
            Debug
          </Button>

          <Button variant="ghost" size="icon" className="h-9 w-9 text-text-muted hover:text-text-primary">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}

function RunNextStageButton({
  nextStage,
  skills,
  selectedSkillId,
  onSkillChange,
  onRun,
  running,
}: {
  nextStage: StageName | null
  skills: Skill[]
  selectedSkillId: string | null
  onSkillChange: (skillId: string | null) => void
  onRun: () => void
  running: boolean
}) {
  const filtered = React.useMemo(() => {
    if (!nextStage) return []
    return skills.filter((s: any) => Array.isArray(s.supportedStages) && s.supportedStages.includes(nextStage))
  }, [skills, nextStage])

  const label = nextStage ? `Run Next Stage` : "Run"

  return (
    <div className="flex items-center rounded-md overflow-hidden border border-border-soft bg-bg-card">
      <Button
        className="rounded-none border-0 bg-accent-primary hover:bg-accent-primary-hover text-white gap-2 px-4"
        onClick={onRun}
        disabled={!nextStage || running}
      >
        <Play className="h-4 w-4" />
        {label}
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="rounded-none border-l border-border-soft h-9 w-9 text-text-muted hover:text-text-primary"
            disabled={!nextStage || running}
          >
            <ChevronDown className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          <DropdownMenuLabel>Skill</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={selectedSkillId ?? ""}
            onValueChange={(v) => onSkillChange(v || null)}
          >
            <DropdownMenuRadioItem value="">Auto</DropdownMenuRadioItem>
            {filtered.map((s: any) => (
              <DropdownMenuRadioItem key={s.skillId} value={s.skillId}>
                <div className="flex items-center justify-between w-full">
                  <span className="truncate">{s.name}</span>
                  <span className="text-[10px] font-mono text-text-disabled">{s.skillId}</span>
                </div>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled>
            <span className="text-text-disabled">
              Next: {nextStage ?? "-"}
            </span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

