import { Folder, Moon, Settings, Sun, Terminal } from "lucide-react";
import { useProjectStore } from "@/store/project";
import { useUiStore } from "@/store/ui";
import { useWorkspaceRoot } from "@/store/workspace";
import { ConsoleLogo, GlobalTopbar } from "@/components/Console";
import { Badge, Button } from "@/uix";
import { useActiveInspector } from "./inspector/useActiveInspector";

export function AppTopbar() {
  const consoleOpen = useUiStore((state) => state.consoleOpen);
  const toggleConsole = useUiStore((state) => state.toggleConsole);
  const theme = useUiStore((state) => state.theme);
  const toggleTheme = useUiStore((state) => state.toggleTheme);
  const currentProject = useProjectStore((state) => state.currentProject);
  const workspaceRoot = useWorkspaceRoot();
  const activeInspector = useActiveInspector();

  return (
    <GlobalTopbar>
      <div className="flex items-center gap-8">
        <ConsoleLogo />
        <div className="hidden h-4 w-px bg-border-soft md:block" />
        <div className="flex items-center gap-3">
          <Folder
            className={`w-4 h-4 ${currentProject ? "text-accent-primary" : "text-text-muted"}`}
          />
          <span className="text-xs font-bold text-text-primary">
            {currentProject ? currentProject.name : "No Project"}
          </span>
        </div>
        <div className="hidden items-center gap-2 text-[11px] text-text-muted lg:flex">
          <span>Project Root</span>
          <span className="max-w-[320px] truncate font-mono text-text-primary">
            {workspaceRoot ?? "未设置"}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 sm:flex">
          <Badge
            variant="outline"
            className="bg-bg-panel border-border-soft font-mono text-[10px] px-2 py-0"
          >
            <span className="mr-1.5 font-medium uppercase text-text-disabled">
              Model
            </span>
            <span className="font-bold text-accent-primary">GPT-4O</span>
          </Badge>
          <Badge
            variant="outline"
            className="bg-bg-panel border-border-soft font-mono text-[10px] px-2 py-0"
          >
            <span className="mr-1.5 font-medium uppercase text-text-disabled">
              Stage
            </span>
            <span className="font-bold text-info">ALPHA</span>
          </Badge>
        </div>

        <div className="mx-1 h-4 w-px bg-border-soft" />

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            className="h-8 w-8 text-text-muted hover:text-text-primary"
            title="Toggle Theme"
          >
            {theme === "dark" ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-text-muted hover:text-text-primary"
          >
            <Settings className="h-4 w-4" />
          </Button>
          {activeInspector ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleConsole}
              className={`h-8 w-8 ${consoleOpen ? "text-accent-primary bg-bg-hover" : "text-text-muted"}`}
              title="Toggle Inspector"
            >
              <Terminal className="h-4 w-4" />
            </Button>
          ) : null}
        </div>
      </div>
    </GlobalTopbar>
  );
}
