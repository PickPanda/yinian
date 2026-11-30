import { Brain, Folder, History, LayoutDashboard, Puzzle } from "lucide-react"

interface NavItem {
  to?: string
  label?: string
  icon?: React.FC<{ className?: string }>
  groupName?: string
  children?: NavItem[]
}

const NAV_ITEMS: NavItem[] = [
  { to: "/start", label: "念起", icon: Brain },
  {
    groupName: "Workspace",
    children: [
      { to: "/workspace", label: "Workspace", icon: Folder },
      { to: "/projects", label: "Projects", icon: Folder },
      { to: "/features", label: "Features", icon: Puzzle },
      { to: "/teams", label: "Teams", icon: LayoutDashboard },
    ],
  },
  {
    groupName: "Resources",
    children: [
      { to: "/skills", label: "Skills", icon: Brain },
      { to: "/runs", label: "Runs", icon: History },
    ],
  },
  {
    groupName: "System",
    children: [
      { to: "/settings", label: "Settings", icon: LayoutDashboard },
    ],
  },
] as const


export { NAV_ITEMS }