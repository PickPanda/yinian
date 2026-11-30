import path from "node:path";
import {
  exists,
  listDir,
  resolveInstalledSkillDir,
} from "@workflow/workspace";
import { SHARED_SKILLS_DIR } from "@workflow/workspace";

export type InstalledSkillDescriptor = {
  skill_id: string;
  install_dir: string;
  entry: string;
  files: Record<string, string>;
  has_entry: boolean;
};

const CANDIDATE_REFERENCE_FILES: Array<[label: string, relativePath: string]> = [
  ["skill 模板", "references/skill-template.md"],
  ["提炼方法论补充", "references/extraction-framework.md"],
  ["references README", "references/README.md"],
];

export async function listInstalledSkills(): Promise<InstalledSkillDescriptor[]> {
  const skillIds = await listDir(SHARED_SKILLS_DIR);
  const results = await Promise.all(
    skillIds.map(async (skillId) => {
      const installDir = resolveInstalledSkillDir(skillId);
      const entry = "SKILL.md";
      const files = await collectInstalledSkillFiles(installDir);

      return {
        skill_id: skillId,
        install_dir: installDir,
        entry,
        files,
        has_entry: await exists(path.join(installDir, entry)),
      } satisfies InstalledSkillDescriptor;
    })
  );

  return results
    .filter((item) => item.has_entry)
    .sort((a, b) => a.skill_id.localeCompare(b.skill_id, "en"));
}

async function collectInstalledSkillFiles(installDir: string) {
  const entries = await Promise.all(
    CANDIDATE_REFERENCE_FILES.map(async ([label, relativePath]) => {
      const filePath = path.join(installDir, relativePath);
      return (await exists(filePath)) ? ([label, relativePath] as const) : null;
    })
  );

  return Object.fromEntries(
    entries.filter((item): item is readonly [string, string] => Boolean(item))
  );
}
