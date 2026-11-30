import * as React from "react"
import { Button } from "@/uix"
import { Input } from "@/uix"
import { cn } from "@/lib/utils"
import { Mic, Send, Sparkles } from "lucide-react"

const quickActions = [
  { key: "create", label: "Create Feature" },
  { key: "continue", label: "Continue Feature" },
  { key: "fix", label: "Fix Issue" },
  { key: "refactor", label: "Refactor Code" },
  { key: "docs", label: "Improve Docs" },
]

export function AiCommandBar({
  value,
  onChange,
  onSubmit,
}: {
  value: string
  onChange: (v: string) => void
  onSubmit: () => void
}) {
  return (
    <div className="rounded-xl border border-border-soft bg-bg-card px-4 py-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-[11px] font-bold text-text-primary">
          <Sparkles className="h-4 w-4 text-accent-primary" />
          AI Workspace
        </div>
        <div className="text-[10px] text-text-disabled">
          Tip: 你可以用自然语言描述需求，AI 会帮你生成并推进完整工作流
        </div>
      </div>

      <div className="mt-3 flex items-start gap-3">
        <div className="flex-1">
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="What do you want to build or change?"
            className="bg-bg-input border-border-soft h-10"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault()
                onSubmit()
              }
            }}
          />

          <div className="mt-3 flex flex-wrap gap-2">
            {quickActions.map((a) => (
              <button
                key={a.key}
                type="button"
                onClick={() => onChange(a.label)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-md border border-border-soft bg-bg-panel/20 px-2.5 py-1 text-[10px] font-bold text-text-secondary hover:bg-bg-hover hover:text-text-primary transition-colors"
                )}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 pt-0.5">
          <Button variant="ghost" size="icon" className="h-10 w-10 text-text-muted hover:text-text-primary">
            <Mic className="h-4 w-4" />
          </Button>
          <Button
            className="h-10 w-10 p-0 bg-accent-primary hover:bg-accent-primary-hover text-white"
            onClick={onSubmit}
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}

