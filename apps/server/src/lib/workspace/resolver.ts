import type { Context } from "hono";
import { loadWorkspace, listProjects } from "@workflow/workspace";
import { resolveProjectRoot } from "../../shared/utils";

export async function getWorkspace(c: Context) {
  const root = c.req.query("root");
  const featureId = c.req.query("featureId") || c.req.param("id");

  if (root) {
    return await loadWorkspace(root);
  }

  if (featureId) {
    const projects = await listProjects();
    const foundProject = projects.find((project) => project.name === featureId);

    if (foundProject) {
      return await loadWorkspace(foundProject.root);
    }

    throw new Error(`Feature "${featureId}" not found in any registered projects`);
  }

  return await loadWorkspace(resolveProjectRoot());
}
