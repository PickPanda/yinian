import { createFileRoute } from "@tanstack/react-router";
import { ProjectsPage } from "@/pages/projects";
import { ProjectsInspector } from "@/pages/projects/inspector";

export const Route = createFileRoute("/projects")({
  beforeLoad: () => ({
    inspector: ProjectsInspector,
  }),
  component: ProjectsPage,
});
