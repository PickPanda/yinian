import path from "node:path";
import {
  ArtifactSchema,
  type Artifact,
} from "@workflow/protocol";
import { readJsonSafe, writeJson } from "../../system";
import { resolveProjectYinianRoot } from "../../runtime/paths";

function artifactsPath(root: string) {
  return path.join(resolveProjectYinianRoot(root), "artifacts", "artifacts.json");
}

export async function listArtifacts(root: string) {
  const artifacts = await readJsonSafe<Artifact[]>(
    artifactsPath(root),
    []
  );

  return artifacts.map((item) => ArtifactSchema.parse(item));
}

export async function appendArtifact(root: string, artifact: Artifact) {
  const artifacts = await listArtifacts(root);
  const parsed = ArtifactSchema.parse(artifact);

  await writeJson(artifactsPath(root), [
    parsed,
    ...artifacts,
  ]);

  return parsed;
}
