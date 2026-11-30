import { cn } from "@/lib/utils"

export function RuntimeIndicator({ status = "active", label = "Active" }: { status?: "active" | "idle" | "error", label?: string }) {
  const statusColors = {
    active: "bg-success shadow-[0_0_8px_rgba(49,196,141,0.4)]",
    idle: "bg-warning",
    error: "bg-danger shadow-[0_0_8px_rgba(240,82,82,0.4)]",
  }

  return (
    <div className="flex items-center gap-2">
      <div className={cn("w-1.5 h-1.5 rounded-full", statusColors[status])}></div>
      <span className="text-[10px] font-bold text-text-muted uppercase tracking-widest">{label}</span>
    </div>
  )
}
