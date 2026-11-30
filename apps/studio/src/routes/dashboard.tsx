import { createFileRoute } from "@tanstack/react-router";
import { DashboardPage } from "@/pages/dashboard";
import { DashboardInspector } from "@/pages/dashboard/inspector";

export const Route = createFileRoute("/dashboard")({
  beforeLoad: () => ({
    inspector: DashboardInspector,
  }),
  component: DashboardPage,
});
