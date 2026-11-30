import type { ChatStageMeta } from "@workflow/protocol";
import type { StartInspectorState } from "./types";

export const DEFAULT_STAGE_META: ChatStageMeta = {
  stage: "explore",
  label: "探索中",
  objective: "",
  next_step: "",
  pending_signals: [],
  readiness: {
    blueprint_ready: false,
    recipe_ready: false,
    project_ready: false,
    blueprint_missing: [],
    recipe_missing: [],
    missing_requirements: [],
  },
};

export const DEFAULT_START_INSPECTOR_STATE: Omit<
  StartInspectorState,
  "sync" | "reset"
> = {
  stage: "explore",
  stageMeta: DEFAULT_STAGE_META,
  roundtableSkills: [],
  selectedRoundtableSkillIds: [],
  actionButtons: [],
  loading: false,
  restoring: false,
  onRunActionButton: undefined,
  onClearRoundtableSkill: undefined,
  onSelectRoundtableSkill: undefined,
};
