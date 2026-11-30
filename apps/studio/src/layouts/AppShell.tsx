import { Outlet } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/router-devtools";
import { DefaultProjectRootDialog } from "@/components/DefaultProjectRootDialog";
import { Sidebar } from "@/components/Sidebar";
import { useWorkspaceRoot } from "@/store/workspace";
import { AppInspector } from "./AppInspector";
import { AppTopbar } from "./AppTopbar";

export function AppShell() {
  const workspaceRoot = useWorkspaceRoot();
  const workspaceReady = Boolean(workspaceRoot?.trim());

  return (
    <div className="flex h-screen flex-col overflow-hidden font-sans text-foreground selection:bg-accent-soft selection:text-accent-primary">
      <AppTopbar />

      <div className="relative flex flex-1 gap-1 overflow-hidden">
        <Sidebar />

        <main className="relative flex flex-1 gap-1 overflow-hidden">
          <div className="custom-scrollbar flex-1 overflow-y-auto rounded-sm bg-background">
            <div className="mx-auto h-full max-w-12xl p-4 lg:p-4">
              <Outlet />
            </div>
          </div>

          <AppInspector />
        </main>
      </div>

      <DefaultProjectRootDialog open={!workspaceReady} />
      <TanStackRouterDevtools position="bottom-right" />
    </div>
  );
}
