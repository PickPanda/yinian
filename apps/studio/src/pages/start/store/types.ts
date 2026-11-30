import type { ChatStage, ChatStageMeta } from "@workflow/protocol";
import type { ChatMessageResponse, RoundtableSkillSpec } from "@/services/client";

export type StartInspectorRecommendedAction =
  ChatMessageResponse["recommended_actions"][number];
export type StartInspectorActionButton =
  ChatMessageResponse["action_buttons"][number];

export type StartInspectorCallbacks = {
  onRunActionButton?: (
    action: StartInspectorActionButton,
  ) => void | Promise<void>;
  onClearRoundtableSkill?: (skillId: string) => void | Promise<void>;
  onSelectRoundtableSkill?: (skillId: string) => void | Promise<void>;
};

export type StartInspectorSnapshot = StartInspectorCallbacks & {
  stage: ChatStage;
  stageMeta: ChatStageMeta;
  roundtableSkills: RoundtableSkillSpec[];
  selectedRoundtableSkillIds: string[];
  actionButtons: StartInspectorActionButton[];
  loading: boolean;
  restoring: boolean;
};

export type StartInspectorState = StartInspectorSnapshot & {
  sync: (snapshot: StartInspectorSnapshot) => void;
  reset: () => void;
};
