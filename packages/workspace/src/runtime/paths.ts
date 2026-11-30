import os from "node:os";
import path from "node:path";
import {
  copyDir,
  ensureDir,
  exists,
  listDir,
} from "../system";
import type { ChatPurpose, ChatSession } from "@workflow/protocol";
import {
  resolveLegacyProjectRuntimeRoot,
  resolveProjectRuntimeRoot,
} from "../workspace/runtime-root";

export const YINIAN_DIR = ".yinian";
export const YINIAN_HOME_DIR =
  process.env.YINIAN_HOME_DIR?.trim() || path.join(os.homedir(), YINIAN_DIR);
export const SHARED_SKILLS_DIR = path.join(YINIAN_HOME_DIR, "skills");
export const GLOBAL_CHATS_DIR = path.join(YINIAN_HOME_DIR, "chats");
export const INCUBATING_CHATS_DIR = path.join(GLOBAL_CHATS_DIR, "incubating");
export const GLOBAL_PROJECTS_REGISTRY_DIR = path.join(YINIAN_HOME_DIR, "projects");
export const GLOBAL_PROJECTS_INDEX_PATH = path.join(
  GLOBAL_PROJECTS_REGISTRY_DIR,
  "index.json"
);
export type ChatStorageScope = "incubating" | "project";

export function resolveLegacyYinianRoot(root: string) {
  return resolveLegacyProjectRuntimeRoot(root);
}

export function resolveProjectStorageName(root: string) {
  const projectName = path.basename(root);
  return (
    projectName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .replace(/-{2,}/g, "-") || "workspace"
  );
}

export function resolveProjectYinianRoot(root: string) {
  return resolveProjectRuntimeRoot(root);
}

export function resolveLegacyGlobalProjectYinianRoot(root: string) {
  return path.join(YINIAN_HOME_DIR, resolveProjectStorageName(root));
}

export function resolveGlobalProjectRecordDir(projectId: string) {
  return path.join(GLOBAL_PROJECTS_REGISTRY_DIR, encodeURIComponent(projectId));
}

export function resolveGlobalProjectRecordPath(projectId: string) {
  return path.join(resolveGlobalProjectRecordDir(projectId), "project.json");
}

export async function ensureProjectStorage(root: string) {
  const yinianRoot = resolveProjectYinianRoot(root);
  const legacyYinianRoot = resolveLegacyYinianRoot(root);
  const legacyGlobalYinianRoot = resolveLegacyGlobalProjectYinianRoot(root);

  await ensureDir(YINIAN_HOME_DIR);
  await ensureDir(SHARED_SKILLS_DIR);

  const hasProjectStorage = await exists(yinianRoot);
  const hasLegacyStorage = await exists(legacyYinianRoot);
  const hasLegacyGlobalStorage = await exists(legacyGlobalYinianRoot);

  if (!hasProjectStorage && hasLegacyStorage) {
    await copyDir(legacyYinianRoot, yinianRoot);
    await migrateLegacySkillsToShared(legacyYinianRoot);
  } else if (!hasProjectStorage && hasLegacyGlobalStorage) {
    await copyDir(legacyGlobalYinianRoot, yinianRoot);
    await migrateLegacySkillsToShared(legacyGlobalYinianRoot);
  }

  return {
    yinianRoot,
    sharedSkillsRoot: SHARED_SKILLS_DIR,
    legacyYinianRoot,
    legacyGlobalYinianRoot,
  };
}

export function resolveChatStorageName(root: string) {
  return resolveProjectStorageName(root);
}

export function resolveGlobalChatRoot(root: string) {
  return path.join(GLOBAL_CHATS_DIR, resolveChatStorageName(root));
}

export function resolveProjectChatRoot(root: string) {
  return resolveGlobalChatRoot(root);
}

export function shouldUseIncubatingChatBucket(input: {
  purpose?: ChatPurpose;
  related?: ChatSession["related"];
}) {
  return (
    input.purpose === "idea_incubation" &&
    !input.related?.project_id &&
    !input.related?.feature_id
  );
}

export async function ensureChatStorage(input: {
  root: string;
  purpose?: ChatPurpose;
  related?: ChatSession["related"];
  scope?: ChatStorageScope;
}) {
  const globalChatRoot =
    input.scope === "incubating"
      ? INCUBATING_CHATS_DIR
      : input.scope === "project"
        ? resolveProjectChatRoot(input.root)
        : shouldUseIncubatingChatBucket(input)
          ? INCUBATING_CHATS_DIR
          : resolveProjectChatRoot(input.root);
  const projectYinianChatsRoot = path.join(
    resolveProjectYinianRoot(input.root),
    "chats"
  );
  const legacyChatsRoot = path.join(resolveLegacyYinianRoot(input.root), "chats");

  await ensureDir(YINIAN_HOME_DIR);
  await ensureDir(GLOBAL_CHATS_DIR);
  await ensureDir(INCUBATING_CHATS_DIR);

  if (!(await exists(globalChatRoot))) {
    if (await exists(projectYinianChatsRoot)) {
      await copyDir(projectYinianChatsRoot, globalChatRoot);
    } else if (await exists(legacyChatsRoot)) {
      await copyDir(legacyChatsRoot, globalChatRoot);
    } else {
      await ensureDir(globalChatRoot);
    }
  }

  return {
    globalChatRoot,
    projectYinianChatsRoot,
    legacyChatsRoot,
  };
}

async function migrateLegacySkillsToShared(legacyYinianRoot: string) {
  const legacySkillsRoot = path.join(legacyYinianRoot, "skills");
  const skillIds = await listDir(legacySkillsRoot);

  for (const skillId of skillIds) {
    const sourceDir = path.join(legacySkillsRoot, skillId);
    const targetDir = path.join(SHARED_SKILLS_DIR, skillId);

    if (await exists(targetDir)) {
      continue;
    }

    await copyDir(sourceDir, targetDir);
  }
}
