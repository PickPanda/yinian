import * as React from "react"
import { cn } from "@/lib/utils"

export function GlobalTopbar({ children }: { children: React.ReactNode }) {
  return (
    <header className="h-[var(--header-height)] flex-shrink-0 bg-[var(--bg-topbar)] flex items-center justify-between px-6 z-30">
      {children}
    </header>
  )
}
