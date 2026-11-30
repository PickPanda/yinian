import path from "node:path";
import { readTextSafe, writeText } from "../system";
import { resolveProjectYinianRoot } from "./paths";

function memoryPath(root: string) {
  return path.join(resolveProjectYinianRoot(root), "memory", "memory.md");
}

export async function readWorkspaceMemory(root: string) {
  return readTextSafe(memoryPath(root));
}

export async function writeWorkspaceMemory(
  root: string,
  content: string
) {
  await writeText(memoryPath(root), content);
}

export async function appendWorkspaceMemory(
  root: string,
  content: string
) {
  const current = await readWorkspaceMemory(root);

  const next = [
    current.trim(),
    "",
    content.trim(),
  ]
    .filter(Boolean)
    .join("\n\n");

  await writeWorkspaceMemory(root, next);

  return next;
}
