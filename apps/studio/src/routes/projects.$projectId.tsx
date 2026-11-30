import { createFileRoute } from "@tanstack/react-router";
import { ProjectDetailPage } from "@/pages/project-detail";
import { ProjectDetailInspector } from "@/pages/project-detail/inspector";

export const Route = createFileRoute("/projects/$projectId")({
  beforeLoad: () => ({
    inspector: ProjectDetailInspector,
  }),
  component: ProjectDetailPage,
});
