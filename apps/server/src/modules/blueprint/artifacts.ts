import type { BlueprintSpec, ProjectRecipe } from "@workflow/protocol";
import {
  appendArtifact,
  makeId,
  now,
} from "@workflow/workspace";
import { writeWorkspaceJsonAndMarkdownArtifact } from "../../lib/workspace/artifacts";
import {
  loadBlueprintArtifactById as loadBlueprintArtifactByIdFromProject,
  loadProjectRecipeArtifactById as loadProjectRecipeArtifactByIdFromProject,
} from "../create-project/artifacts";
import {
  renderBlueprintMarkdown,
  renderProjectRecipeMarkdown,
} from "./markdown";

export async function persistBlueprintArtifacts(
  root: string,
  blueprint: BlueprintSpec
) {
  const artifacts = await writeWorkspaceJsonAndMarkdownArtifact({
    root,
    artifactDir: "blueprints",
    artifactId: blueprint.id,
    jsonFilename: "blueprint.json",
    jsonValue: blueprint,
    markdownFilename: "blueprint.md",
    markdownContent: renderBlueprintMarkdown(blueprint),
  });

  await appendArtifact(root, {
    id: makeId("artifact"),
    kind: "blueprint",
    path: artifacts.json,
    version: blueprint.version,
    meta: {
      blueprint_id: blueprint.id,
      format: "json",
    },
    created_at: now(),
  });

  await appendArtifact(root, {
    id: makeId("artifact"),
    kind: "doc",
    path: artifacts.markdown,
    version: blueprint.version,
    meta: {
      blueprint_id: blueprint.id,
      format: "markdown",
    },
    created_at: now(),
  });

  return artifacts;
}

export async function persistProjectRecipeArtifacts(
  root: string,
  recipe: ProjectRecipe
) {
  const artifacts = await writeWorkspaceJsonAndMarkdownArtifact({
    root,
    artifactDir: "project-recipes",
    artifactId: recipe.id,
    jsonFilename: "project-recipe.json",
    jsonValue: recipe,
    markdownFilename: "project-recipe.md",
    markdownContent: renderProjectRecipeMarkdown(recipe),
  });

  await appendArtifact(root, {
    id: makeId("artifact"),
    kind: "strategy",
    path: artifacts.json,
    version: 1,
    meta: {
      recipe_id: recipe.id,
      blueprint_id: recipe.blueprint_id,
      format: "json",
    },
    created_at: now(),
  });

  await appendArtifact(root, {
    id: makeId("artifact"),
    kind: "doc",
    path: artifacts.markdown,
    version: 1,
    meta: {
      recipe_id: recipe.id,
      blueprint_id: recipe.blueprint_id,
      format: "markdown",
    },
    created_at: now(),
  });

  return artifacts;
}

export async function overwriteProjectRecipeArtifacts(
  root: string,
  recipe: ProjectRecipe
) {
  return await writeWorkspaceJsonAndMarkdownArtifact({
    root,
    artifactDir: "project-recipes",
    artifactId: recipe.id,
    jsonFilename: "project-recipe.json",
    jsonValue: recipe,
    markdownFilename: "project-recipe.md",
    markdownContent: renderProjectRecipeMarkdown(recipe),
  });
}

export async function loadBlueprintArtifactById(root: string, blueprintId: string) {
  return await loadBlueprintArtifactByIdFromProject(root, blueprintId);
}

export async function loadProjectRecipeArtifactById(
  root: string,
  recipeId: string
) {
  return await loadProjectRecipeArtifactByIdFromProject(root, recipeId);
}
