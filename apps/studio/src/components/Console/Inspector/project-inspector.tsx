import * as React from "react"
import type { ProjectInfo } from "@workflow/protocol"
import { ChevronDown, User, MoreVertical } from "lucide-react"
import { Button } from "@/uix"

export function ProjectInspector({
  currentProject,
  onClose,
}: {
  currentProject: ProjectInfo | null
  onClose: () => void
}) {
  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-8">
      <section>
        <div className="flex items-center justify-between mb-4 group cursor-pointer">
          <h4 className="text-[10px] font-bold text-text-disabled uppercase tracking-widest">Project Info</h4>
          <ChevronDown className="w-3 h-3 text-text-disabled group-hover:text-text-primary transition-transform" />
        </div>
        <div className="space-y-4">
          <div>
            <div className="text-[10px] text-text-disabled uppercase font-medium mb-1">Project Name</div>
            <div className="text-xs font-bold text-text-primary">
              {currentProject ? currentProject.name : "None"}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-text-disabled uppercase font-medium mb-1">Root Path</div>
            <div className="text-[10px] font-mono text-text-secondary break-all">
              {currentProject ? currentProject.root : "Not selected"}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10px] text-text-disabled uppercase font-medium mb-1">Workflow Version</div>
              <div className="text-xs font-bold text-text-primary">
                {currentProject ? currentProject.workflowVersion : "-"}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-text-disabled uppercase font-medium mb-1">Status</div>
              <div className="flex items-center gap-1.5 justify-end">
                <div className={`w-1 h-1 rounded-full ${currentProject ? "bg-success" : "bg-text-disabled"}`}></div>
                <span className={`text-[10px] font-bold uppercase ${currentProject ? "text-success" : "text-text-disabled"}`}>
                  {currentProject ? "Active" : "Offline"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <h4 className="text-[10px] font-bold text-text-disabled uppercase tracking-widest mb-4">Project Stats</h4>
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-bg-card rounded border border-border-soft p-3">
            <div className="text-[9px] text-text-disabled uppercase mb-1 font-medium">Features</div>
            <div className="text-lg font-bold text-text-primary">8</div>
          </div>
          <div className="bg-bg-card rounded border border-border-soft p-3">
            <div className="text-[9px] text-text-disabled uppercase mb-1 font-medium">Runs</div>
            <div className="text-lg font-bold text-text-primary">6</div>
          </div>
          <div className="bg-bg-card rounded border border-border-soft p-3 border-l-2 border-l-danger/50">
            <div className="text-[9px] text-text-disabled uppercase mb-1 font-medium">Blocked</div>
            <div className="text-lg font-bold text-danger">1</div>
          </div>
          <div className="bg-bg-card rounded border border-border-soft p-3 border-l-2 border-l-success/50">
            <div className="text-[9px] text-text-disabled uppercase mb-1 font-medium">Completed</div>
            <div className="text-lg font-bold text-success">24</div>
          </div>
        </div>
      </section>

      <section className="flex-1">
        <h4 className="text-[10px] font-bold text-text-disabled uppercase tracking-widest mb-4">Runtime Logs</h4>
        <div className="bg-bg-input/50 rounded border border-border-soft p-4 font-mono text-[10px] leading-relaxed space-y-2 min-h-[200px]">
          <div className="flex gap-2">
            <span className="text-text-disabled">[10:22:18]</span>
            <span className="text-text-secondary italic">Switched to project:</span>
          </div>
          <div className="ml-4 text-success font-bold">{currentProject ? currentProject.name : "workflow-engine"}</div>
          <div className="flex gap-2">
            <span className="text-text-disabled">[10:22:18]</span>
            <span className="text-text-muted">Loading project config...</span>
          </div>
          <div className="flex gap-2">
            <span className="text-text-disabled">[10:22:18]</span>
            <span className="text-text-muted">Scanning features...</span>
          </div>
          <div className="flex gap-2">
            <span className="text-text-disabled">[10:22:18]</span>
            <span className="text-info font-bold">8 features found</span>
          </div>
          <div className="flex gap-2 text-success">
            <span className="text-text-disabled">[10:22:18]</span>
            <span className="font-bold tracking-tighter">Runtime ready</span>
          </div>
          <div className="pt-2 border-t border-border-soft flex gap-2">
            <span className="text-accent-primary animate-pulse">{">"}</span>
            <span className="text-text-primary">Listening for events...</span>
          </div>
        </div>
      </section>

      <section className="pt-2 border-t border-border-soft">
        <div className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-bg-hover transition-colors cursor-pointer group">
          <div className="w-8 h-8 rounded-full bg-bg-panel flex items-center justify-center border border-border-soft">
            <User className="w-4 h-4 text-text-muted group-hover:text-text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-bold text-text-primary truncate">panda</div>
            <div className="text-[10px] text-text-disabled uppercase font-medium">Owner</div>
          </div>
          <MoreVertical className="w-3 h-3 text-text-disabled" />
        </div>
        <div className="mt-3 flex items-center justify-center">
          <Button variant="outline" size="small" onClick={onClose} className="h-8">
            Close
          </Button>
        </div>
      </section>
    </div>
  )
}
