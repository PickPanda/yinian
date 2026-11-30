import type { ComponentType } from "react";
import type { Feature, ProjectInfo, Run, StageName } from "@workflow/protocol";

export type InspectorComponentProps = {
  currentProject: ProjectInfo | null;
  onClose: () => void;
  workspaceRoot?: string | null;
  feature: Feature | null;
  selectedStage: StageName | null;
  runs: Run[];
};

export type InspectorComponent = ComponentType<InspectorComponentProps>;

export type InspectorRouteContext = {
  inspector?: InspectorComponent;
};
