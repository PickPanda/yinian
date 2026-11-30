import { getProject } from "@workflow/workspace";
import { readTrimmedString } from "@/shared/value-readers";
import { resolveProjectWorkspaceRoot } from "@/lib/workspace/directories";

export async function resolveProjectRuntimeTarget(input: {
  state: Record<string, unknown>;
  payload?: Record<string, unknown>;
}) {
  const projectId =
    readTrimmedString(input.payload?.project_id) ||
    readTrimmedString(input.state.project_id);
  const projectRoot =
    readTrimmedString(input.payload?.project_root) ||
    readTrimmedString(input.state.project_root);
  const projectWorkflowRoot =
    readTrimmedString(input.payload?.project_workflow_root) ||
    readTrimmedString(input.state.project_workflow_root);
  const registryProject = projectId ? await getProject(projectId) : null;

  return {
    projectId,
    projectRoot: projectRoot || registryProject?.root || "",
    projectWorkflowRoot:
      projectWorkflowRoot ||
      registryProject?.workflowRoot ||
      (projectRoot ? resolveProjectWorkspaceRoot(projectRoot) : ""),
    registryProject,
  };
}
