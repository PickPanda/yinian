import path from "node:path";
import { readTextSafe } from "../system";
import type { LoadedWorkspace } from "./types";

export async function readArtifact(workspace: LoadedWorkspace, relativePath: string) {
  return await readTextSafe(path.join(workspace.root, relativePath));
}
