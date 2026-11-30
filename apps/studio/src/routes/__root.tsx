import { createRootRoute } from "@tanstack/react-router";
import { AppShell } from "@/layouts/AppShell";

export const Route = createRootRoute({
  component: AppShell,
});
