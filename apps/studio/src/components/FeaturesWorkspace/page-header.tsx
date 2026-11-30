import * as React from "react"
import { Button } from "@/uix"
import { Input } from "@/uix"
import { Badge } from "@/uix"
import { Plus, Search, ChevronDown } from "lucide-react"

export function FeaturesWorkspaceHeader({
  search,
  onSearchChange,
}: {
  search: string
  onSearchChange: (v: string) => void
}) {
  return (
    <div className="flex items-start justify-between gap-6">
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          <div className="text-2xl font-bold text-text-primary">Features</div>
          <Badge variant="outline" className="text-[10px] font-bold px-2 py-0.5 bg-bg-panel/30 border-border-soft">
            AI Workspace
          </Badge>
        </div>
        <div className="text-[11px] text-text-muted mt-1">
          Task orchestration view with AI-first input and next-action guidance.
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-text-disabled absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search features..."
            className="pl-9 w-[260px] bg-bg-input border-border-soft h-9"
          />
        </div>

        <div className="flex items-center rounded-md overflow-hidden border border-border-soft bg-bg-card">
          <Button className="rounded-none border-0 bg-accent-primary hover:bg-accent-primary-hover text-white gap-2 px-4 h-9">
            <Plus className="h-4 w-4" />
            Create Feature
          </Button>
          <Button variant="ghost" size="icon" className="rounded-none border-l border-border-soft h-9 w-9 text-text-muted hover:text-text-primary">
            <ChevronDown className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}

