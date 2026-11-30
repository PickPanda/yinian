import path from "node:path";
import { writeJson, writeText } from "@workflow/workspace";
import { resolveProjectWorkspaceRoot } from "./directories";

export type WorkspaceArtifactDirectory = "blueprints" | "project-recipes";

export function resolveWorkspaceArtifactRelativePath(
  artifactDir: WorkspaceArtifactDirectory,
  artifactId: string,
  filename: string
) {
  return path.join("artifacts", artifactDir, artifactId, filename);
}

export function resolveWorkspaceArtifactAbsolutePath(
  root: string,
  artifactDir: WorkspaceArtifactDirectory,
  artifactId: string,
  filename: string
) {
  return path.join(
    resolveProjectWorkspaceRoot(root),
    resolveWorkspaceArtifactRelativePath(artifactDir, artifactId, filename)
  );
}

export async function writeWorkspaceJsonAndMarkdownArtifact(input: {
  root: string;
  artifactDir: WorkspaceArtifactDirectory;
  artifactId: string;
  jsonFilename: string;
  jsonValue: unknown;
  markdownFilename: string;
  markdownContent: string;
}) {
  const jsonRelativePath = resolveWorkspaceArtifactRelativePath(
    input.artifactDir,
    input.artifactId,
    input.jsonFilename
  );
  const markdownRelativePath = resolveWorkspaceArtifactRelativePath(
    input.artifactDir,
    input.artifactId,
    input.markdownFilename
  );

  await writeJson(
    resolveWorkspaceArtifactAbsolutePath(
      input.root,
      input.artifactDir,
      input.artifactId,
      input.jsonFilename
    ),
    input.jsonValue
  );
  await writeText(
    resolveWorkspaceArtifactAbsolutePath(
      input.root,
      input.artifactDir,
      input.artifactId,
      input.markdownFilename
    ),
    input.markdownContent
  );

  return {
    json: jsonRelativePath,
    markdown: markdownRelativePath,
  };
}
