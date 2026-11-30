/**
 * 项目存在性事实层：
 * 定义并读取 chat 会话里的 project presence 状态。
 */
import {
  readOptionalTrimmedString,
  readTrimmedString,
} from "../../../shared/value-readers";

export type ChatProjectPresence = {
  checked: boolean;
  exists: boolean;
  source?: "session_entry";
  checked_at?: string;
  project_id?: string;
  project_name?: string;
  project_root?: string;
  project_workflow_root?: string;
};

export function buildChatProjectPresence(
  input: ChatProjectPresence
): ChatProjectPresence {
  return input;
}

export function readChatProjectPresence(
  value: unknown
): ChatProjectPresence {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return buildChatProjectPresence({
      checked: false,
      exists: false,
    });
  }

  const record = value as Record<string, unknown>;
  return buildChatProjectPresence({
    checked: record.checked === true,
    exists: record.exists === true,
    source: record.source === "session_entry" ? "session_entry" : undefined,
    checked_at: readOptionalTrimmedString(record.checked_at),
    project_id: readOptionalTrimmedString(record.project_id),
    project_name: readOptionalTrimmedString(record.project_name),
    project_root: readOptionalTrimmedString(record.project_root),
    project_workflow_root: readOptionalTrimmedString(
      record.project_workflow_root
    ),
  });
}

export function readProjectPresenceFromState(state: Record<string, unknown>) {
  return readChatProjectPresence(state.project_presence);
}

export function readVerifiedProjectFromState(state: Record<string, unknown>) {
  const projectPresence = readProjectPresenceFromState(state);

  return {
    exists: projectPresence.exists,
    project_id: readTrimmedString(projectPresence.project_id),
    project_root: readTrimmedString(projectPresence.project_root),
    project_workflow_root: readTrimmedString(projectPresence.project_workflow_root),
  };
}
