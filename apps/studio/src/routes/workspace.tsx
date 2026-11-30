import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/pages/workspace";
import { WorkspaceInspector } from "@/pages/workspace/WorkspaceInspector";

export const Route = createFileRoute("/workspace")({
  beforeLoad: () => ({
    inspector: WorkspaceInspector,
  }),
  component: WorkspacePage,
});
