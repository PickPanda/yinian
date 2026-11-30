import { ProjectInspector } from "@/components/Console";
import type { InspectorComponentProps } from "@/layouts/inspector/types";

export function ProjectDetailInspector({
  currentProject,
  onClose,
}: InspectorComponentProps) {
  return <ProjectInspector currentProject={currentProject} onClose={onClose} />;
}
