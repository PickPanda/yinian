import { Button } from "@/uix";
import { useProjectStore } from "@/store/project";
import { useUiStore } from "@/store/ui";
import { useFeatureStore } from "@/store/feature";
import { useWorkspaceRoot } from "@/store/workspace";
import { useActiveInspector } from "./inspector/useActiveInspector";

export function AppInspector() {
  const consoleOpen = useUiStore((state) => state.consoleOpen);
  const toggleConsole = useUiStore((state) => state.toggleConsole);
  const currentProject = useProjectStore((state) => state.currentProject);
  const workspaceRoot = useWorkspaceRoot();
  const feature = useFeatureStore((state) => state.feature);
  const selectedStage = useFeatureStore((state) => state.selectedStage);
  const runs = useFeatureStore((state) => state.runs);
  const InspectorComponent = useActiveInspector();

  if (!InspectorComponent) {
    return null;
  }

  return (
    <aside
      className={`
        shrink-0 bg-bg-sidebar flex flex-col overflow-hidden z-10
        transition-[width,opacity] duration-300 ease-in-out rounded-sm
        ${consoleOpen ? "w-(--inspector-width) opacity-100" : "w-0 opacity-0 pointer-events-none"}
      `}
    >
      <div className="flex h-12 items-center justify-between border-b border-border-soft bg-bg-panel/20 p-4">
        <div className="flex items-center gap-2">
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-text-muted">
            Inspector
          </h3>
          <div className="ml-4 flex items-center gap-1.5">
            <div className="h-1.5 w-1.5 rounded-full bg-success" />
            <span className="text-[9px] font-bold uppercase tracking-tighter text-success">
              Runtime Connected
            </span>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 text-text-disabled hover:text-text-primary"
          onClick={toggleConsole}
        >
          <span className="text-xs">✕</span>
        </Button>
      </div>

      <InspectorComponent
        currentProject={currentProject}
        onClose={toggleConsole}
        workspaceRoot={workspaceRoot}
        feature={feature}
        selectedStage={selectedStage}
        runs={runs}
      />
    </aside>
  );
}
