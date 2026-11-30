import type { ProjectInfo } from "@workflow/protocol";

export type LoadedWorkspace = {
  root: string;
  workflowRoot: string;
  project: ProjectInfo;
};
