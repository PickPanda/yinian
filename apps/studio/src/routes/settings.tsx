import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/pages/settings";
import { SettingsInspector } from "@/pages/settings/inspector";

export const Route = createFileRoute("/settings")({
  beforeLoad: () => ({
    inspector: SettingsInspector,
  }),
  component: SettingsPage,
});
