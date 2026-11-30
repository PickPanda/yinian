import path from "node:path";
import { readTextSafe, writeText } from "../system";
import { resolveProjectYinianRoot } from "./paths";

export type WorkspaceContextKind =
  | "product"
  | "architecture"
  | "conventions"
  | "custom";

function contextPath(root: string, name: string) {
  return path.join(resolveProjectYinianRoot(root), "contexts", `${name}.md`);
}

export async function readWorkspaceContext(
  root: string,
  name: string
) {
  return readTextSafe(contextPath(root, name));
}

export async function writeWorkspaceContext(
  root: string,
  name: string,
  content: string
) {
  await writeText(contextPath(root, name), content);
}

export async function loadDefaultWorkspaceContexts(root: string) {
  const [product, architecture, conventions] = await Promise.all([
    readWorkspaceContext(root, "product"),
    readWorkspaceContext(root, "architecture"),
    readWorkspaceContext(root, "conventions"),
  ]);

  return {
    product,
    architecture,
    conventions,
  };
}
