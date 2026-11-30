import path from "node:path";
import {
  ensureDir,
  writeJson,
  writeText,
} from "@workflow/workspace";
import type {
  BlueprintSpec,
  ProjectInfo,
  ProjectRecipe,
} from "@workflow/protocol";
import {
  normalizeProjectScaffoldCommand,
  runProjectScaffoldCommands,
  type ProjectScaffoldCommand,
} from "./scaffold-command";
import {
  LEGACY_COMMON_ARCHITECTURE_DOC_RELATIVE_PATH,
  PROJECT_AGENTS_DOC_RELATIVE_PATH,
  PROJECT_CONVENTION_DOC_RELATIVE_PATH,
  renderCommonArchitectureGuidelinesMarkdown,
  renderProjectAgentsMarkdown,
  renderProjectConventionMarkdown,
} from "./rules";

export type MaterializeProjectScaffoldInput = {
  project: ProjectInfo;
  blueprint: BlueprintSpec;
  recipe: ProjectRecipe;
};

export type ProjectScaffoldTextFile = {
  relativePath: string;
  content: string;
};

export type ProjectScaffoldJsonFile = {
  relativePath: string;
  value: unknown;
};

export type ProjectScaffoldSeedDirectory = {
  relativePath: string;
  readme: string;
};

export type ProjectScaffoldStrategy = "synthesize" | "bootstrap_then_overlay";

export type ProjectScaffoldArtifact = {
  strategy: ProjectScaffoldStrategy;
  template: string;
  scaffoldPlanMarkdown: string;
  commands: ProjectScaffoldCommand[];
  textFiles: ProjectScaffoldTextFile[];
  jsonFiles: ProjectScaffoldJsonFile[];
  seedDirectories: ProjectScaffoldSeedDirectory[];
};

export async function materializeProjectScaffold(
  input: MaterializeProjectScaffoldInput,
  options: {
    artifact: ProjectScaffoldArtifact;
    llmSource: string;
    skillId?: string;
  }
) {
  const artifact = options.artifact;
  const enforcedTextFiles = buildEnforcedProjectTextFiles(input);
  const normalizedCommands = artifact.commands.map((command) =>
    normalizeProjectScaffoldCommand(input.project.root, command)
  );

  if (normalizedCommands.length) {
    await runProjectScaffoldCommands({
      projectRoot: input.project.root,
      commands: normalizedCommands,
    });
  }

  for (const file of artifact.textFiles) {
    await writeText(path.join(input.project.root, file.relativePath), file.content);
  }

  for (const file of artifact.jsonFiles) {
    await writeJson(path.join(input.project.root, file.relativePath), file.value);
  }

  for (const directory of artifact.seedDirectories) {
    await ensureDir(path.join(input.project.root, directory.relativePath));
    await writeText(
      path.join(input.project.root, directory.relativePath, "README.md"),
      directory.readme
    );
  }

  for (const file of enforcedTextFiles) {
    await writeText(path.join(input.project.root, file.relativePath), file.content);
  }

  await writeJson(
    path.join(input.project.workflowRoot, "bootstrap", "scaffold.json"),
    {
      skill_id: options.skillId ?? "create-project",
      llm_source: options.llmSource,
      strategy: artifact.strategy,
      template: artifact.template,
      commands: normalizedCommands,
      generated_at: new Date().toISOString(),
      project_id: input.project.id,
      project_root: input.project.root,
      generated_files: Array.from(
        new Set([
          ...artifact.textFiles.map((file) => file.relativePath),
          ...artifact.jsonFiles.map((file) => file.relativePath),
          ...artifact.seedDirectories.map((dir) =>
            path.join(dir.relativePath, "README.md")
          ),
          ...enforcedTextFiles.map((file) => file.relativePath),
        ])
      ),
    }
  );
  await writeText(
    path.join(input.project.workflowRoot, "bootstrap", "scaffold-plan.md"),
    artifact.scaffoldPlanMarkdown
  );
}

function buildEnforcedProjectTextFiles(
  input: MaterializeProjectScaffoldInput
): ProjectScaffoldTextFile[] {
  return [
    {
      relativePath: PROJECT_CONVENTION_DOC_RELATIVE_PATH,
      content: renderProjectConventionMarkdown(input.recipe),
    },
    {
      relativePath: LEGACY_COMMON_ARCHITECTURE_DOC_RELATIVE_PATH,
      content: renderCommonArchitectureGuidelinesMarkdown(input.recipe),
    },
    {
      relativePath: PROJECT_AGENTS_DOC_RELATIVE_PATH,
      content: renderProjectAgentsMarkdown(input.project.name, input.recipe),
    },
  ];
}
