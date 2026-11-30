import path from "node:path";
import { z } from "zod";
import {
  SkillCategorySchema,
  SkillSpecSchema,
  type SkillRuntime,
  type SkillSpec,
} from "@workflow/protocol";
import {
  buildInstalledSkillRuntime,
} from "@workflow/engine";
import {
  exists,
  listDir,
  readTextSafe,
  remove,
  resolveInstalledSkillDir,
  importInstalledSkillDirectory,
  saveSkill,
} from "@workflow/workspace";
import { ensureNuwaSkillInstalled } from "./persona";

const NUWA_INSTALL_DIR = resolveInstalledSkillDir("nuwa-skill");
const NUWA_EXAMPLES_DIR = path.join(NUWA_INSTALL_DIR, "examples");

const ImportNuwaExampleInputSchema = z.object({
  root: z.string().min(1),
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

export type NuwaExampleDescriptor = {
  example_id: string;
  source_dir: string;
  name: string;
  title: string;
  description: string;
  prompt: string;
  category: z.infer<typeof SkillCategorySchema>;
  style: string;
  has_fidelity: boolean;
  references_count: number;
};

export type ImportNuwaExampleInput = z.infer<typeof ImportNuwaExampleInputSchema>;

export async function listNuwaExamples(): Promise<NuwaExampleDescriptor[]> {
  await ensureNuwaSkillInstalled();
  const exampleIds = await listDir(NUWA_EXAMPLES_DIR);
  const examples = await Promise.all(
    exampleIds.map(async (exampleId) => {
      const sourceDir = path.join(NUWA_EXAMPLES_DIR, exampleId);
      const skillPath = path.join(sourceDir, "SKILL.md");

      if (!(await exists(skillPath))) {
        return null;
      }

      const markdown = await readTextSafe(skillPath);
      const metadata = parseNuwaExampleMetadata(exampleId, markdown);

      return {
        example_id: exampleId,
        source_dir: sourceDir,
        name: metadata.name,
        title: metadata.title,
        description: metadata.description,
        prompt: metadata.prompt,
        category: "custom" as const,
        style: "direct",
        has_fidelity: await exists(path.join(sourceDir, "FIDELITY.md")),
        references_count: await countMarkdownFiles(path.join(sourceDir, "references")),
      } satisfies NuwaExampleDescriptor;
    })
  );

  return examples
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
}

export async function importNuwaExampleAsSkill(
  rawInput: ImportNuwaExampleInput
): Promise<SkillSpec> {
  const input = ImportNuwaExampleInputSchema.parse(rawInput);
  await ensureNuwaSkillInstalled();

  const sourceDir = path.join(NUWA_EXAMPLES_DIR, input.example_id);
  const sourceSkillPath = path.join(sourceDir, "SKILL.md");
  if (!(await exists(sourceSkillPath))) {
    throw new Error(`Nuwa example "${input.example_id}" does not exist`);
  }

  const targetDir = await importInstalledSkillDirectory({
    skillId: input.id,
    sourceDir,
  });

  try {
    const runtime = await buildImportedNuwaRuntime(targetDir, input.id);
    const now = new Date().toISOString();
    const skill = SkillSpecSchema.parse({
      id: input.id,
      name: input.name,
      kind: "persona",
      source: "imported",
      scope: "roundtable",
      title: input.title,
      category: input.category,
      description: input.description,
      prompt: input.prompt,
      runtime,
      style: input.style,
      enabled: true,
      avatar: input.avatar,
      created_at: now,
      updated_at: now,
    });

    return await saveSkill(input.root, skill);
  } catch (error) {
    await remove(targetDir);
    throw error;
  }
}

async function buildImportedNuwaRuntime(
  targetDir: string,
  skillId: string
): Promise<SkillRuntime> {
  const files: Record<string, string> = {};

  if (await exists(path.join(targetDir, "FIDELITY.md"))) {
    files["保真度评分卡"] = "FIDELITY.md";
  }

  if (await exists(path.join(targetDir, "README.md"))) {
    files["说明文档"] = "README.md";
  }

  return buildInstalledSkillRuntime({
    skillId,
    files,
  });
}

function parseNuwaExampleMetadata(exampleId: string, markdown: string) {
  const frontmatter = extractFrontmatter(markdown);
  const h1 = markdown.match(/^#\s+(.+)$/m)?.[1]?.trim();
  const displayName =
    h1?.split("·")[0]?.trim() ||
    fromKebabCase(exampleId.replace(/-perspective$/i, "").replace(/-mentor$/i, ""));
  const description =
    frontmatter.description ||
    `${displayName} 的女娲人物 Skill，可直接作为思维顾问参与讨论。`;

  return {
    name: displayName,
    title: `${displayName} 视角顾问`,
    description: description.trim(),
    prompt: [
      `你现在以“${displayName}”的视角参与讨论。`,
      "优先给出这个人物会如何判断、取舍和行动，而不是做旁观式总结。",
      "如果超出已知材料范围，请明确说明不确定，不要编造事实。",
    ].join("\n"),
  };
}

function extractFrontmatter(markdown: string) {
  const block = markdown.match(/^---\n([\s\S]*?)\n---/);
  if (!block) {
    return { description: "" };
  }

  const lines = (block[1] ?? "").split("\n");
  let description = "";
  let collectingDescription = false;

  for (const line of lines) {
    if (line.startsWith("description: |")) {
      collectingDescription = true;
      continue;
    }

    if (!collectingDescription) {
      continue;
    }

    if (!line.startsWith("  ")) {
      break;
    }

    description += `${line.slice(2)}\n`;
  }

  return {
    description: description.trim(),
  };
}

async function countMarkdownFiles(dirPath: string): Promise<number> {
  if (!(await exists(dirPath))) {
    return 0;
  }

  const entries = await listDir(dirPath);
  let count = 0;

  for (const entry of entries) {
    const childPath = path.join(dirPath, entry);
    if (await exists(path.join(childPath, "SKILL.md"))) {
      continue;
    }

    if (entry.toLowerCase().endsWith(".md")) {
      count += 1;
      continue;
    }

    count += await countMarkdownFiles(childPath);
  }

  return count;
}

function fromKebabCase(value: string) {
  return value
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
