import { createFileRoute } from "@tanstack/react-router";
import { SkillsPage } from "@/pages/skills";
import { SkillsInspector } from "@/pages/skills/inspector";

export const Route = createFileRoute("/skills")({
  beforeLoad: () => ({
    inspector: SkillsInspector,
  }),
  component: SkillsPage,
});
