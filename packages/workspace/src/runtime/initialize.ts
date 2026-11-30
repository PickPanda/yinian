import path from "node:path";
import { ensureDir, exists, writeYaml, writeText } from "../system";
import {
  ensureProjectStorage,
  SHARED_SKILLS_DIR,
} from "./paths";

export type InitRuntimeOptions = {
  root: string;
  name?: string;
};

export type InitRuntimeResult = {
  root: string;
  yinianRoot: string;
  created: boolean;
};

export async function initRuntime(
  options: InitRuntimeOptions
): Promise<InitRuntimeResult> {
  const { root, name } = options;
  const { yinianRoot } = await ensureProjectStorage(root);
  const alreadyExists = await exists(yinianRoot);

  await ensureRuntimeDirs(yinianRoot);
  await ensureDir(SHARED_SKILLS_DIR);
  await ensureWorkspaceFile({
    root,
    yinianRoot,
    name,
  });

  await ensureDefaultContextFiles(yinianRoot);
  await ensureDefaultMemoryFile(yinianRoot);

  return {
    root,
    yinianRoot,
    created: !alreadyExists,
  };
}

async function ensureRuntimeDirs(yinianRoot: string) {
  const dirs = [
    "",
    "chats",
    "projects",
    "artifacts",
    "contexts",
    "memory",
  ];

  for (const dir of dirs) {
    await ensureDir(path.join(yinianRoot, dir));
  }
}

async function ensureWorkspaceFile(input: {
  root: string;
  yinianRoot: string;
  name?: string;
}) {
  const filePath = path.join(input.yinianRoot, "workspace.yaml");

  if (await exists(filePath)) return;

  const now = new Date().toISOString();

  await writeYaml(filePath, {
    version: 1,
    name: input.name ?? "YINIAN Workspace",
    root: input.root,
    created_at: now,
    updated_at: now,
  });
}

async function ensureDefaultContextFiles(yinianRoot: string) {
  const files = [
    "product.md",
    "architecture.md",
    "conventions.md",
  ];

  for (const filename of files) {
    const filePath = path.join(yinianRoot, "contexts", filename);

    if (!(await exists(filePath))) {
      await writeText(filePath, "");
    }
  }
}

async function ensureDefaultMemoryFile(yinianRoot: string) {
  const filePath = path.join(yinianRoot, "memory", "memory.md");

  if (!(await exists(filePath))) {
    await writeText(filePath, "");
  }
}
