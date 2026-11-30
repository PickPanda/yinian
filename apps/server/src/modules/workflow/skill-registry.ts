import type { Context } from "hono";
import { z } from "zod";
import { listSkills as listSkillRegistry, saveSkill } from "@workflow/workspace";
import {
  SkillCategorySchema,
  SkillSpecSchema,
  type SkillKind,
  type SkillScope,
} from "@workflow/protocol";
import { readTrimmedString } from "../../shared/value-readers";
import { listInstalledSkills } from "../skills/installed-registry";
import { ensureRoundtableSkills } from "../skills/roundtable-skills";
import { importNuwaExampleAsSkill, listNuwaExamples } from "../nuwa/examples";
import { draftNuwaPersonaSkill } from "../nuwa/persona";
import { resolveProjectRoot } from "../../shared/utils";

const createSkillRegistrySchema = SkillSpecSchema.extend({
  root: z.string().optional(),
});

const importNuwaExampleSchema = z.object({
  root: z.string().optional(),
  example_id: z.string().min(1),
  id: z.string().min(1),
  name: z.string().min(1),
  title: z.string().min(1),
  category: SkillCategorySchema,
  description: z.string().min(1),
  prompt: z.string().min(1),
  style: z.string().min(1),
  avatar: z.string().optional(),
});

const nuwaPersonaSchema = z.object({
  root: z.string().optional(),
  name: z.string().min(1),
  focus: z.string().optional(),
  useCase: z.string().optional(),
  sourceNotes: z.string().optional(),
});

export async function getSkillRegistryHandler(c: Context) {
  return await withRegistryHandler(c, async () => {
    const root = await resolveRegistryRoot(c.req.query("root"));
    const includeInternal = c.req.query("includeInternal") === "true";
    const skills = await listSkillRegistry(root);
    return c.json({
      skills: includeInternal
        ? skills
        : skills.filter((skill) => skill.visibility !== "internal"),
    });
  });
}

export async function getInstalledSkillsHandler(c: Context) {
  return await withRegistryHandler(c, async () => {
    return c.json({
      skills: await listInstalledSkills(),
    });
  });
}

export async function getNuwaExamplesHandler(c: Context) {
  return await withRegistryHandler(c, async () => {
    return c.json({
      examples: await listNuwaExamples(),
    });
  });
}

export async function createSkillRegistryHandler(c: Context) {
  return await withRegistryHandler(c, async () => {
    const body = createSkillRegistrySchema.parse(await c.req.json());
    const root = await resolveRegistryRoot(body.root);
    const { root: _root, ...skillInput } = body;

    const existing = await listSkillRegistry(root);
    if (existing.some((skill) => skill.id === skillInput.id)) {
      return c.json({ error: `Skill "${skillInput.id}" already exists` }, 409);
    }

    const now = new Date().toISOString();
    const skill = SkillSpecSchema.parse({
      ...skillInput,
      source: skillInput.source ?? "user",
      scope: skillInput.scope ?? inferSkillScope(skillInput.kind),
      visibility: skillInput.visibility ?? "public",
      runtime: skillInput.runtime ?? { type: "prompt" },
      created_at: now,
      updated_at: now,
    });

    return c.json(
      {
        skill: await saveSkill(root, skill),
      },
      201
    );
  });
}

export async function importNuwaExampleHandler(c: Context) {
  return await withRegistryHandler(c, async () => {
    const body = importNuwaExampleSchema.parse(await c.req.json());
    const root = await resolveRegistryRoot(body.root);

    const existing = await listSkillRegistry(root);
    if (existing.some((skill) => skill.id === body.id)) {
      return c.json({ error: `Skill "${body.id}" already exists` }, 409);
    }

    const skill = await importNuwaExampleAsSkill({
      ...body,
      root,
    });

    return c.json(
      {
        skill,
        source: "nuwa-example",
        example_id: body.example_id,
      },
      201
    );
  });
}

export async function createNuwaPersonaHandler(c: Context) {
  return await withRegistryHandler(c, async () => {
    const parsed = nuwaPersonaSchema.parse(await c.req.json());
    const root = await resolveRegistryRoot(parsed.root);

    const drafted = await draftNuwaPersonaSkill({
      name: parsed.name,
      focus: parsed.focus,
      useCase: parsed.useCase,
      sourceNotes: parsed.sourceNotes,
    });
    const existing = await listSkillRegistry(root);

    if (existing.some((skill) => skill.id === drafted.skill.id)) {
      return c.json({ error: `Skill "${drafted.skill.id}" already exists` }, 409);
    }

    const now = new Date().toISOString();
    const skill = SkillSpecSchema.parse({
      ...drafted.skill,
      runtime: drafted.skill.runtime ?? { type: "prompt" },
      created_at: now,
      updated_at: now,
    });

    return c.json(
      {
        skill: await saveSkill(root, skill),
        source: drafted.source,
      },
      201
    );
  });
}

function inferSkillScope(kind: SkillKind): SkillScope {
  switch (kind) {
    case "persona":
      return "roundtable";
    case "tool":
      return "workspace";
    case "capability":
      return "workspace";
  }
}

async function withRegistryHandler(
  c: Context,
  handler: () => Promise<Response>
) {
  try {
    return await handler();
  } catch (error) {
    return c.json({ error: getErrorMessage(error) }, 400);
  }
}

async function resolveRegistryRoot(root?: string) {
  const resolvedRoot = readTrimmedString(root) || resolveProjectRoot();
  await ensureRoundtableSkills(resolvedRoot);
  return resolvedRoot;
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}
