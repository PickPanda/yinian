/**
 * session artifact 读取层：
 * 负责按会话关联加载 blueprint 与 recipe 产物及其路径信息。
 */
import {
  loadBlueprintArtifactById,
  loadProjectRecipeArtifactById,
} from "../../create-project/artifacts";
import { resolveWorkspaceArtifactRelativePath } from "../../../lib/workspace/artifacts";

export async function loadSessionBlueprint(root: string, blueprintId?: string) {
  if (!blueprintId) {
    return null;
  }

  const blueprint = await loadBlueprintArtifactById(root, blueprintId);
  if (!blueprint) {
    return null;
  }

  return {
    id: blueprintId,
    blueprint,
    artifacts: {
      json: resolveWorkspaceArtifactRelativePath(
        "blueprints",
        blueprintId,
        "blueprint.json"
      ),
      markdown: resolveWorkspaceArtifactRelativePath(
        "blueprints",
        blueprintId,
        "blueprint.md"
      ),
    },
  };
}

export async function loadSessionRecipe(root: string, recipeId?: string) {
  if (!recipeId) {
    return null;
  }

  const recipe = await loadProjectRecipeArtifactById(root, recipeId);
  if (!recipe) {
    return null;
  }

  return {
    id: recipeId,
    recipe,
    artifacts: {
      json: resolveWorkspaceArtifactRelativePath(
        "project-recipes",
        recipeId,
        "project-recipe.json"
      ),
      markdown: resolveWorkspaceArtifactRelativePath(
        "project-recipes",
        recipeId,
        "project-recipe.md"
      ),
    },
  };
}
