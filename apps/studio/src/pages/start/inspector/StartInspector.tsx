import type { InspectorComponentProps } from "@/layouts/inspector/types";
import { Badge, Button } from "@/uix";
import { DiscussionParticipantsSection } from "../roundtable/components/DiscussionParticipantsSection";
import { useStartInspectorStore } from "../store";

export function StartInspector(_: InspectorComponentProps) {
  const stage = useStartInspectorStore((state) => state.stage);
  const stageMeta = useStartInspectorStore((state) => state.stageMeta);
  const roundtableSkills = useStartInspectorStore(
    (state) => state.roundtableSkills,
  );
  const selectedRoundtableSkillIds = useStartInspectorStore(
    (state) => state.selectedRoundtableSkillIds,
  );
  const actionButtons = useStartInspectorStore((state) => state.actionButtons);
  const loading = useStartInspectorStore((state) => state.loading);
  const restoring = useStartInspectorStore((state) => state.restoring);
  const onRunActionButton = useStartInspectorStore(
    (state) => state.onRunActionButton,
  );
  const onClearRoundtableSkill = useStartInspectorStore(
    (state) => state.onClearRoundtableSkill,
  );
  const onSelectRoundtableSkill = useStartInspectorStore(
    (state) => state.onSelectRoundtableSkill,
  );
  const disabled = loading || restoring;

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar p-5">
      <div className="space-y-4">
        <DiscussionParticipantsSection
          roundtableSkills={roundtableSkills}
          selectedRoundtableSkillIds={selectedRoundtableSkillIds}
          onClearRoundtableSkill={(skillId) => {
            void onClearRoundtableSkill?.(skillId);
          }}
          onSelectRoundtableSkill={(skillId) => {
            void onSelectRoundtableSkill?.(skillId);
          }}
        />

        <section className="rounded-3xl bg-bg-card/96 p-4 shadow-card ring-1 ring-white/4">
          <SectionHeader title="孵化控制器" index="S" />
          <div className="mt-3 rounded-2xl bg-bg-panel/60 p-3 ring-1 ring-white/6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-dim">
                  当前阶段
                </div>
                <div className="mt-2 text-[15px] font-semibold text-text-primary">
                  {stageMeta.label}
                </div>
              </div>
              <Badge
                variant="outline"
                className="bg-bg-card/70 text-[10px] font-bold uppercase tracking-[0.14em] text-text-primary"
              >
                {stage}
              </Badge>
            </div>
            <div className="mt-3 text-[11.5px] leading-5 text-text-secondary">
              固定显示当前孵化阶段，作为你操作和切换的坐标。
            </div>
          </div>
        </section>

        <section className="rounded-3xl bg-bg-card/96 p-4 shadow-card ring-1 ring-white/4">
          <SectionHeader title="Actions" index="A" />
          <div className="mt-3 flex flex-wrap gap-2">
            {actionButtons.map((action) => (
              <Button
                key={action.id}
                type="button"
                variant={action.primary ? "primary" : "outline"}
                size="xs"
                disabled={disabled}
                onClick={() => {
                  void onRunActionButton?.(action);
                }}
                className="rounded-full"
              >
                {action.label}
              </Button>
            ))}
            {!actionButtons.length ? (
              <div className="text-[11.5px] leading-5 text-text-secondary">
                当前还没有可直接执行的系统动作，先继续对话或补齐关键信息。
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}

function SectionHeader({ title, index }: { title: string; index: string }) {
  return (
    <div className="flex items-center gap-2 text-sm font-bold text-text-primary">
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-accent-soft text-[11px] font-bold text-accent-primary">
        {index}
      </span>
      {title}
    </div>
  );
}
