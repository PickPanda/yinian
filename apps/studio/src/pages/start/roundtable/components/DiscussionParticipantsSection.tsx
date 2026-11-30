import * as React from "react";
import { Plus } from "lucide-react";
import type { RoundtableSkillSpec } from "@/services/client";
import { SkillSelectDialog } from "@/components/SkillSelectDialog";
import { Button } from "@/uix";
import { SessionSectionHeader } from "../../session-insights/components/SessionSectionHeader";

type DiscussionParticipantsSectionProps = {
  roundtableSkills: RoundtableSkillSpec[];
  selectedRoundtableSkillIds: string[];
  onClearRoundtableSkill: (skillId: string) => void;
  onSelectRoundtableSkill: (skillId: string) => void;
};

export function DiscussionParticipantsSection({
  roundtableSkills,
  selectedRoundtableSkillIds,
  onClearRoundtableSkill,
  onSelectRoundtableSkill,
}: DiscussionParticipantsSectionProps) {
  const [skillDialogOpen, setSkillDialogOpen] = React.useState(false);
  const [skillDialogValue, setSkillDialogValue] = React.useState<string>();

  const selectedRoundtableSkills = React.useMemo(
    () =>
      roundtableSkills.filter((skill) =>
        selectedRoundtableSkillIds.includes(skill.id),
      ),
    [roundtableSkills, selectedRoundtableSkillIds],
  );

  const handleSkillDialogChange = React.useCallback(
    (skillId: string) => {
      setSkillDialogValue(skillId);
      onSelectRoundtableSkill(skillId);
    },
    [onSelectRoundtableSkill],
  );

  return (
    <section className="rounded-3xl bg-bg-card/96 p-4 shadow-card ring-1 ring-white/4">
      <div className="space-y-3">
        <SessionSectionHeader
          index="P"
          title="Founder Council Seats"
          emphasis="secondary"
        />
        <div className="text-[11.5px] leading-5 text-text-secondary">
          已加入本轮讨论：
        </div>
      </div>

      <div className="mt-4 space-y-4">
        {selectedRoundtableSkills.length ? (
          <div className="space-y-3">
            {selectedRoundtableSkills.map((skill) => (
              <button
                key={skill.id}
                type="button"
                onClick={() => onClearRoundtableSkill(skill.id)}
                className="flex w-full items-center gap-4 rounded-2xl border border-border-soft bg-bg-panel/45 px-5 py-4 text-left transition-colors hover:border-border-strong hover:bg-bg-panel/60"
                title="移除角色"
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-xl font-bold ${getSeatAvatarTone(skill)}`}
                >
                  {getSeatAvatar(skill)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-semibold text-text-primary">
                    {skill.name}
                  </div>
                  <div className="truncate text-[12px] text-text-secondary">
                    {getSeatSubtitle(skill)}
                  </div>
                </div>
                <div className="h-3.5 w-3.5 shrink-0 rounded-full bg-success shadow-[0_0_10px_rgba(34,197,94,0.4)]" />
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border-soft bg-bg-panel/35 px-4 py-5 text-[12px] leading-6 text-text-secondary">
            当前还没有加入角色。添加后，他们会作为本轮讨论的固定视角参与后续推理。
          </div>
        )}

        <Button
          type="button"
          variant="outline"
          size="medium"
          onClick={() => setSkillDialogOpen(true)}
          disabled={!roundtableSkills.length}
          className="h-14 w-full rounded-2xl border-dashed bg-bg-panel/35 text-[15px] text-text-secondary hover:bg-bg-panel/50 hover:text-text-primary"
        >
          <Plus className="mr-1 h-4 w-4" />
          添加角色
        </Button>
      </div>

      <SkillSelectDialog
        open={skillDialogOpen}
        onOpenChange={setSkillDialogOpen}
        skills={roundtableSkills}
        value={skillDialogValue}
        selectedIds={selectedRoundtableSkillIds}
        onChange={handleSkillDialogChange}
      />
    </section>
  );
}

function getSeatAvatar(skill: RoundtableSkillSpec) {
  if (skill.avatar?.trim()) {
    return skill.avatar.trim();
  }

  const normalizedName = skill.name.toLowerCase();
  if (normalizedName.includes("musk") || skill.name.includes("马斯克"))
    return "⚡";
  if (normalizedName.includes("jobs")) return "🎨";
  if (normalizedName.includes("yc")) return "🚀";
  if (normalizedName.includes("cto")) return "🛠";
  if (normalizedName.includes("user") || skill.name.includes("用户"))
    return "👤";

  return skill.name.slice(0, 1).toUpperCase();
}

function getSeatAvatarTone(skill: RoundtableSkillSpec) {
  const key = `${skill.name} ${skill.title} ${skill.category}`.toLowerCase();

  if (key.includes("musk") || key.includes("战略")) {
    return "bg-red-500/12 text-red-300";
  }
  if (key.includes("jobs") || key.includes("体验") || key.includes("product")) {
    return "bg-amber-500/12 text-amber-300";
  }
  if (key.includes("yc") || key.includes("市场") || key.includes("market")) {
    return "bg-emerald-500/12 text-emerald-300";
  }
  if (
    key.includes("cto") ||
    key.includes("执行") ||
    key.includes("engineering")
  ) {
    return "bg-slate-400/12 text-slate-200";
  }
  if (key.includes("user") || key.includes("需求")) {
    return "bg-violet-500/12 text-violet-300";
  }

  return "bg-accent-soft text-accent-primary";
}

function getSeatSubtitle(skill: RoundtableSkillSpec) {
  const parts = [skill.title, skill.category].filter(Boolean);
  if (parts.length) {
    return parts.join(" · ");
  }

  return skill.description || "Founder Council Member";
}
