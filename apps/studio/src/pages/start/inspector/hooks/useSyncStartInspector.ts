import * as React from "react";
import type { ChatMessageResponse, RoundtableSkillSpec } from "@/services/client";
import type { ChatStage, ChatStageMeta } from "@workflow/protocol";
import { useStartInspectorStore } from "../../store";

export function useSyncStartInspector(input: {
  stage: ChatStage;
  stageMeta: ChatStageMeta;
  roundtableSkills: RoundtableSkillSpec[];
  selectedRoundtableSkillIds: string[];
  actionButtons: ChatMessageResponse["action_buttons"];
  loading: boolean;
  restoring: boolean;
  onRunActionButton: (
    action: ChatMessageResponse["action_buttons"][number],
  ) => void;
  onClearRoundtableSkill: (skillId: string) => void;
  onSelectRoundtableSkill: (skillId: string) => void;
}) {
  const syncStartInspector = useStartInspectorStore((state) => state.sync);
  const resetStartInspector = useStartInspectorStore((state) => state.reset);
  const {
    stage,
    stageMeta,
    roundtableSkills,
    selectedRoundtableSkillIds,
    actionButtons,
    loading,
    restoring,
    onRunActionButton,
    onClearRoundtableSkill,
    onSelectRoundtableSkill,
  } = input;

  React.useEffect(() => {
    syncStartInspector({
      stage,
      stageMeta,
      roundtableSkills,
      selectedRoundtableSkillIds,
      actionButtons,
      loading,
      restoring,
      onRunActionButton: (action) => {
        onRunActionButton(action);
      },
      onClearRoundtableSkill,
      onSelectRoundtableSkill,
    });
  }, [
    actionButtons,
    loading,
    onClearRoundtableSkill,
    onRunActionButton,
    onSelectRoundtableSkill,
    restoring,
    roundtableSkills,
    selectedRoundtableSkillIds,
    stage,
    stageMeta,
    syncStartInspector,
  ]);

  React.useEffect(
    () => () => {
      resetStartInspector();
    },
    [resetStartInspector],
  );
}
