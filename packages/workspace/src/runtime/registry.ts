import type { ProjectInfo } from "@workflow/protocol";
import {
  ensureDir,
  exists,
  listDir,
  readJsonSafe,
  remove,
  writeJson,
} from "../system";
import {
  GLOBAL_PROJECTS_INDEX_PATH,
  GLOBAL_PROJECTS_REGISTRY_DIR,
  resolveGlobalProjectRecordDir,
  resolveGlobalProjectRecordPath,
} from "./paths";

async function readRegistryIndex() {
  return await readJsonSafe<ProjectInfo[]>(GLOBAL_PROJECTS_INDEX_PATH, []);
}

async function writeRegistryIndex(projects: ProjectInfo[]) {
  await ensureDir(GLOBAL_PROJECTS_REGISTRY_DIR);
  await writeJson(GLOBAL_PROJECTS_INDEX_PATH, projects);
}

async function readProjectsFromRecordDirs() {
  const entries = await listDir(GLOBAL_PROJECTS_REGISTRY_DIR);
  const projects = await Promise.all(
    entries
      .filter((entry) => entry !== "index.json")
      .map(async (entry) => {
        return await readJsonSafe<ProjectInfo | null>(
          resolveGlobalProjectRecordPath(decodeURIComponent(entry)),
          null
        );
      })
  );

  return projects.filter((item): item is ProjectInfo => Boolean(item));
}

async function writeProjectRecord(project: ProjectInfo) {
  const recordPath = resolveGlobalProjectRecordPath(project.id);
  await ensureDir(resolveGlobalProjectRecordDir(project.id));
  await writeJson(recordPath, project);
}

async function ensureGlobalProjectRegistry() {
  await ensureDir(GLOBAL_PROJECTS_REGISTRY_DIR);

  if (await exists(GLOBAL_PROJECTS_INDEX_PATH)) {
    return;
  }

  const fromRecords = await readProjectsFromRecordDirs();
  if (fromRecords.length > 0) {
    await writeRegistryIndex(sortProjects(fromRecords));
    return;
  }

  await writeRegistryIndex([]);
}

function sortProjects(projects: ProjectInfo[]) {
  return [...projects].sort((a, b) =>
    (b.updated_at || b.created_at || "").localeCompare(
      a.updated_at || a.created_at || ""
    )
  );
}

function mergeProjectInfo(current: ProjectInfo | undefined, project: ProjectInfo) {
  const now = new Date().toISOString();

  return {
    ...(current ?? {}),
    ...project,
    created_at: current?.created_at ?? project.created_at ?? now,
    updated_at: now,
  } satisfies ProjectInfo;
}

export async function listGlobalProjects(): Promise<ProjectInfo[]> {
  await ensureGlobalProjectRegistry();
  return await readRegistryIndex();
}

export async function getGlobalProject(projectId: string) {
  await ensureGlobalProjectRegistry();

  const project = await readJsonSafe<ProjectInfo | null>(
    resolveGlobalProjectRecordPath(projectId),
    null
  );

  if (project) {
    return project;
  }

  const projects = await readRegistryIndex();
  return projects.find((item) => item.id === projectId);
}

export async function registerGlobalProject(project: ProjectInfo): Promise<ProjectInfo> {
  await ensureGlobalProjectRegistry();

  const projects = await readRegistryIndex();
  const current = projects.find(
    (item) => item.id === project.id || item.root === project.root
  );
  const next = mergeProjectInfo(current, project);

  console.info("[project-registry] upserting global project entry", {
    projectId: next.id,
    projectRoot: next.root,
    matchedById: current?.id === next.id,
    matchedByRoot: current?.root === next.root,
    previousProjectId: current?.id,
    previousProjectRoot: current?.root,
  });

  const remaining = projects.filter(
    (item) => item.id !== current?.id && item.root !== current?.root
  );
  const updated = sortProjects([next, ...remaining]);

  await writeProjectRecord(next);
  await writeRegistryIndex(updated);

  if (current && current.id !== next.id) {
    await remove(resolveGlobalProjectRecordDir(current.id));
  }

  return next;
}

export async function removeGlobalProject(projectId: string) {
  await ensureGlobalProjectRegistry();

  const projects = await readRegistryIndex();
  const next = projects.filter((item) => item.id !== projectId);

  await remove(resolveGlobalProjectRecordDir(projectId));
  await writeRegistryIndex(next);
}

export async function listProjects() {
  return await listGlobalProjects();
}

export async function getProject(projectId: string) {
  return await getGlobalProject(projectId);
}

export async function registerProject(project: ProjectInfo) {
  return await registerGlobalProject(project);
}

export async function removeProject(projectId: string) {
  await removeGlobalProject(projectId);
}
