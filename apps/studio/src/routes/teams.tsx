import { createFileRoute } from "@tanstack/react-router";
import { TeamsPage } from "@/pages/teams";
import { TeamsInspector } from "@/pages/teams/TeamsInspector";

export const Route = createFileRoute("/teams")({
  beforeLoad: () => ({
    inspector: TeamsInspector,
  }),
  component: TeamsPage,
});
