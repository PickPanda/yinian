import { Hono } from "hono";
import { z } from "zod";
import {
  chatProjectRecipe,
  generateBlueprint,
  generateProjectRecipeDraft,
} from "../modules/blueprint/orchestration";

const router = new Hono();

const generateBlueprintSchema = z.object({
  root: z.string().optional(),
  workflowRoot: z.string().optional(),
  chatId: z.string().optional(),
  currentState: z.record(z.string(), z.any()).optional(),
});

const generateProjectRecipeDraftSchema = z.object({
  root: z.string().optional(),
  workflowRoot: z.string().optional(),
  chatId: z.string().optional(),
  blueprintId: z.string().optional(),
  blueprint: z.record(z.string(), z.any()).optional(),
});

const projectRecipeChatSchema = z.object({
  root: z.string().optional(),
  workflowRoot: z.string().optional(),
  chatId: z.string().optional(),
  input: z.string(),
});

router.post("/blueprint/generate", async (c) => {
  try {
    const body = await c.req.json();
    const parsed = generateBlueprintSchema.parse(body);
    const root = parsed.root ?? parsed.workflowRoot;

    if (!root) {
      return c.json({ error: "root is required" }, 400);
    }

    const result = await generateBlueprint({
      root,
      chatId: parsed.chatId,
      currentState: parsed.currentState,
    });

    return c.json({
      blueprint: result.blueprint,
      artifacts: result.artifacts,
    });
  } catch (error: any) {
    return c.json({ error: error.message }, 400);
  }
});

router.post("/blueprint/project-recipe-draft", async (c) => {
  try {
    const body = await c.req.json();
    const parsed = generateProjectRecipeDraftSchema.parse(body);
    const root = parsed.root ?? parsed.workflowRoot;

    if (!root) {
      return c.json({ error: "root is required" }, 400);
    }

    const result = await generateProjectRecipeDraft({
      root,
      chatId: parsed.chatId,
      blueprintId: parsed.blueprintId,
      blueprint: parsed.blueprint ?? null,
    });

    return c.json({
      recipe: result.recipe,
      artifacts: result.artifacts,
    });
  } catch (error: any) {
    return c.json({ error: error.message }, 400);
  }
});

router.post("/project-recipes/:recipeId/chat", async (c) => {
  try {
    const body = await c.req.json();
    const parsed = projectRecipeChatSchema.parse(body);
    const root = parsed.root ?? parsed.workflowRoot;
    const recipeId = c.req.param("recipeId");

    if (!root) {
      return c.json({ error: "root is required" }, 400);
    }

    const result = await chatProjectRecipe({
      root,
      recipeId,
      chatId: parsed.chatId,
      message: parsed.input,
    });

    return c.json({
      reply_md: result.reply_md,
      recipe: result.recipe,
      artifacts: result.artifacts,
    });
  } catch (error: any) {
    if (error.message === "recipe not found") {
      return c.json({ error: error.message }, 404);
    }

    return c.json({ error: error.message }, 400);
  }
});

export default router;
