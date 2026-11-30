import { createFileRoute } from "@tanstack/react-router";
import { StartPage } from "@/pages/start";
import { StartInspector } from "@/pages/start/inspector";

export const Route = createFileRoute("/start")({
  beforeLoad: () => ({
    inspector: StartInspector,
  }),
  component: StartPage,
});
