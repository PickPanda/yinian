import { createFileRoute } from "@tanstack/react-router";
import { RunsPage } from "@/pages/runs";
import { RunsInspector } from "@/pages/runs/inspector";

export const Route = createFileRoute("/runs")({
  beforeLoad: () => ({
    inspector: RunsInspector,
  }),
  component: RunsPage,
});
