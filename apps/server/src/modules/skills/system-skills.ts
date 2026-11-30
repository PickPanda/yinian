import {
  listSkills,
} from "@workflow/workspace";
import {
  SkillSpecSchema,
  type SkillSpec,
} from "@workflow/protocol";
import { buildCreateProjectSkillDefinition } from "./create-project-skill";
import builtinRoundtableSkillsData from "./builtin-roundtable-skills.json";
import {
  syncManagedSkills,
  type ManagedSkillDefinition,
} from "./skill-manager";

const BUILTIN_ROUNDTABLE_SKILLS: SkillSpec[] = builtinRoundtableSkillsData.map(
  (skill) => SkillSpecSchema.parse(skill)
);

export async function ensureSystemSkills(root: string) {
  const definitions: ManagedSkillDefinition[] = [
    ...BUILTIN_ROUNDTABLE_SKILLS.map(createBuiltinRoundtableDefinition),
    await buildCreateProjectSkillDefinition(),
  ];

  await syncManagedSkills(root, definitions);
  return await listSkills(root);
}

function createBuiltinRoundtableDefinition(
  skill: SkillSpec
): ManagedSkillDefinition {
  return {
    skill,
    merge: ({ current, incoming, now }) => ({
      ...current,
      source: incoming.source,
      scope: incoming.scope,
      visibility: incoming.visibility,
      updated_at: now,
    }),
  };
}
