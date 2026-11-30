import path from "node:path";
import { readJsonSafe, writeJson } from "../system";
import { resolveProjectYinianRoot } from "./paths";

export type WorkspaceProject = {
  id: string;
  name: string;
  root: string;

  /**
   * 项目自己的本地运行时目录。
   * 默认是 projectRoot/.yinian，兼容旧的 projectRoot/.workflow
   */
  workflow_root?: string;

  status?: "active" | "paused" | "archived";

  meta?: Record<string, unknown>;

  created_at: string;
  updated_at: string;
};

function projectsPath(root: string) {
  return path.join(resolveProjectYinianRoot(root), "projects", "projects.json");
}

export async function listWorkspaceProjects(
  root: string
): Promise<WorkspaceProject[]> {
  return readJsonSafe<WorkspaceProject[]>(projectsPath(root), []);
}

export async function registerWorkspaceProject(
  root: string,
  input: {
    id: string;
    name: string;
    projectRoot: string;
    workflowRoot?: string;
    meta?: Record<string, unknown>;
  }
): Promise<WorkspaceProject> {
  const projects = await listWorkspaceProjects(root);
  const now = new Date().toISOString();

  const next: WorkspaceProject = {
    id: input.id,
    name: input.name,
    root: input.projectRoot,
    workflow_root: input.workflowRoot,
    status: "active",
    meta: input.meta ?? {},
    created_at: now,
    updated_at: now,
  };

  const index = projects.findIndex((item) => item.id === input.id);

  if (index >= 0) {
    const current = projects[index];

    if (!current) {
      throw new Error("Project registry is out of sync");
    }

    console.info("[workspace-projects] updating existing workspace project", {
      workspaceRoot: root,
      projectId: input.id,
      projectRoot: input.projectRoot,
      previousProjectRoot: current.root,
    });

    projects[index] = {
      ...current,
      ...next,
      created_at: current.created_at,
      updated_at: now,
    };
  } else {
    console.info("[workspace-projects] creating workspace project", {
      workspaceRoot: root,
      projectId: input.id,
      projectRoot: input.projectRoot,
    });
    projects.unshift(next);
  }

  await writeJson(projectsPath(root), projects);

  return next;
}

export async function removeWorkspaceProject(
  root: string,
  projectId: string
) {
  const projects = await listWorkspaceProjects(root);

  await writeJson(
    projectsPath(root),
    projects.filter((item) => item.id !== projectId)
  );
}

export async function getWorkspaceProject(
  root: string,
  projectId: string
) {
  const projects = await listWorkspaceProjects(root);
  return projects.find((item) => item.id === projectId);
}
