import { cn } from "@/lib/utils"

export function ConsoleLogo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 mr-4", className)}>
      <div className="w-7 h-7 rounded bg-accent-primary flex items-center justify-center shadow-accent">
        <span className="text-white text-xs font-black">W</span>
      </div>
      <div className="text-sm font-black tracking-widest uppercase italic">Workflow</div>
    </div>
  )
}
