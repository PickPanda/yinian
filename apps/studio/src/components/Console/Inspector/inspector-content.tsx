import type { ProjectInfo } from "@workflow/protocol"
import { useFeatureStore } from "@/store/feature"
import { FeatureInspector } from "./feature-inspector"
import { ProjectInspector } from "./project-inspector"

export function InspectorContent({
  currentProject,
  onClose,
}: {
  currentProject: ProjectInfo | null
  onClose: () => void
}) {
  const feature = useFeatureStore((s) => s.feature)
  const selectedStage = useFeatureStore((s) => s.selectedStage)
  const runs = useFeatureStore((s) => s.runs)

  if (feature) {
    return (
      <div className="flex-1 overflow-y-auto custom-scrollbar p-5">
        <FeatureInspector feature={feature} selectedStage={selectedStage} runs={runs} />
      </div>
    )
  }

  return <ProjectInspector currentProject={currentProject} onClose={onClose} />
}

