import * as React from "react";
import { api } from "@/services/client";
import { useStartRoundtableState } from "./hooks/useStartRoundtableState";

export function useStartRoundtableFeature(input: {
  workflowRoot: string;
  chatId?: string;
  setConversationState: React.Dispatch<
    React.SetStateAction<Record<string, unknown>>
  >;
  showPlainError: (message: string) => void;
}) {
  const { workflowRoot, chatId, setConversationState, showPlainError } = input;
  const roundtable = useStartRoundtableState(workflowRoot);

  const persistSessionPersonaSkillIds = React.useCallback(
    async (skillIds: string[]) => {
      roundtable.setSelectedRoundtableSkillIds(skillIds);

      if (!chatId) {
        return;
      }

      try {
        const result = await api.updateChatPersonas({
          workflowRoot,
          chatId,
          skillIds,
        });
        setConversationState(result.state ?? {});
        roundtable.setSelectedRoundtableSkillIds(
          result.session_persona_skill_ids ?? [],
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "更新当前会话人物失败";
        showPlainError(message);
      }
    },
    [
      chatId,
      roundtable,
      setConversationState,
      showPlainError,
      workflowRoot,
    ],
  );

  const clearRoundtableSkill = React.useCallback(
    (skillId: string) => {
      const nextSkillIds = roundtable.selectedRoundtableSkillIds.filter(
        (id) => id !== skillId,
      );
      void persistSessionPersonaSkillIds(nextSkillIds);
    },
    [persistSessionPersonaSkillIds, roundtable.selectedRoundtableSkillIds],
  );

  const selectRoundtableSkill = React.useCallback(
    (skillId: string) => {
      const nextSkillIds = roundtable.selectedRoundtableSkillIds.includes(
        skillId,
      )
        ? roundtable.selectedRoundtableSkillIds
        : [...roundtable.selectedRoundtableSkillIds, skillId];
      void persistSessionPersonaSkillIds(nextSkillIds);
    },
    [persistSessionPersonaSkillIds, roundtable.selectedRoundtableSkillIds],
  );

  return {
    ...roundtable,
    persistSessionPersonaSkillIds,
    clearRoundtableSkill,
    selectRoundtableSkill,
  };
}
