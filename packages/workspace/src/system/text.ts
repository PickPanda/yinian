import fs from "node:fs/promises";
import path from "node:path";
import { exists, ensureDir } from "./fs";

export async function readText(
  filePath: string
): Promise<string> {
  return fs.readFile(filePath, "utf-8");
}

export async function writeText(
  filePath: string,
  content: string
): Promise<void> {
  await ensureDir(path.dirname(filePath));

  await fs.writeFile(
    filePath,
    content,
    "utf-8"
  );
}

export async function readTextSafe(
  filePath: string
): Promise<string> {
  if (!(await exists(filePath))) {
    return "";
  }

  return readText(filePath);
}