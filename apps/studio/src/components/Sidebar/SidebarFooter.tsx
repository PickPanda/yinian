import { Monitor, MoreVertical, User } from "lucide-react"

export function SidebarFooter() {
  return (
    <div className="p-4 border-t border-border-soft space-y-4">
      <div className="bg-bg-panel/50 rounded p-3 border border-border-soft">
        <div className="text-[10px] text-text-disabled uppercase font-bold mb-1 text-center">
          Runtime Env
        </div>
        <div className="text-[11px] text-text-primary font-mono flex items-center justify-center gap-2">
          <Monitor className="w-3 h-3 text-info" />
          local_v1.0.2
        </div>
      </div>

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
    </div>
  )
}
