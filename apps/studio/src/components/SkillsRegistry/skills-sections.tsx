import type { SkillSection } from "./model";
import { SkillRegistryCard } from "./skill-registry-card";
import { Badge } from "@/uix";

export function SkillsSections({
  isLoading,
  isError,
  sections,
}: {
  isLoading: boolean;
  isError: boolean;
  sections: SkillSection[];
}) {
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border-soft bg-bg-card p-6 text-sm text-text-secondary">
        正在加载 Skill registry...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-danger/20 bg-danger/10 p-6 text-sm text-danger">
        加载 Skill registry 失败
      </div>
    );
  }

  if (!sections.length) {
    return (
      <div className="rounded-2xl border border-border-soft bg-bg-card p-6 text-sm text-text-secondary">
        当前分类下还没有 Skill，点击右上角“新建 Skill”即可添加。
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {sections.map((section) => (
        <section
          key={section.id}
          className="rounded-2xl border border-border-soft bg-bg-card p-4"
        >
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent-primary">
                {section.eyebrow}
              </div>
              <div className="mt-1 text-lg font-semibold text-text-primary">
                {section.title}
              </div>
              <div className="mt-1 text-sm leading-6 text-text-secondary">
                {section.description}
              </div>
            </div>
            <Badge
              variant="outline"
              className="border-border-soft bg-bg-panel/50"
            >
              {section.skills.length} 个 Skill
            </Badge>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {section.skills.map((skill) => (
              <SkillRegistryCard key={skill.id} skill={skill} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
