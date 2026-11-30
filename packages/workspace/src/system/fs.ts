import fs from "node:fs/promises";

export async function remove(filePath: string): Promise<void> {
  await fs.rm(filePath, {
    recursive: true,
    force: true,
  });
}

export async function copyDir(
  src: string,
  dest: string,
  options: {
    overwrite?: boolean;
  } = {}
): Promise<void> {
  await fs.cp(src, dest, {
    recursive: true,
    force: options.overwrite ?? false,
    errorOnExist: !(options.overwrite ?? false),
  });
}

export async function listDir(
  dirPath: string
): Promise<string[]> {
  try {
    return await fs.readdir(dirPath);
  } catch {
    return [];
  }
}

export async function exists(
  filePath: string
): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

export async function ensureDir(
  dirPath: string
): Promise<void> {
  await fs.mkdir(dirPath, {
    recursive: true,
  });
}