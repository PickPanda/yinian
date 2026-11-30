/**
 * chat state 事实同步层：
 * 负责把 client context、pending action 与项目存在性同步回 state。
 */
import {
  readTrimmedString,
} from "../../../shared/value-readers";
import { readPendingAction } from "../actions/confirmation";
import type { ChatProjectPresence } from "./project-presence";
export { readProjectPresenceFromState } from "./project-presence";

export function mergeClientContext(
  state: Record<string, unknown>,
  clientContext: unknown
) {
  if (
    !clientContext ||
    typeof clientContext !== "object" ||
    Array.isArray(clientContext)
  ) {
    return state;
  }

  const record = clientContext as Record<string, unknown>;
  const projectRoot = readTrimmedString(record.projectRoot);

  if (!projectRoot) {
    return state;
  }

  return {
    ...state,
    project_root: projectRoot,
  };
}

export function withProjectPresenceFact(
  state: Record<string, unknown>,
  projectPresence: ChatProjectPresence
) {
  return {
    ...state,
    project_presence: projectPresence,
  };
}

export function syncPendingActionState<T extends Record<string, unknown>>(
  state: T
): T {
  const pendingAction = readPendingAction(state);
  if (!pendingAction) {
    return state;
  }

  const patch: Record<string, unknown> = {};
  const projectName = readTrimmedString(pendingAction.payload.project_name);
  if (projectName) {
    patch.project_name = projectName;
  }
  const projectRoot = readTrimmedString(pendingAction.payload.project_root);
  if (projectRoot) {
    patch.project_root = projectRoot;
  }

  return Object.keys(patch).length > 0
    ? ({
        ...state,
        ...patch,
      } as T)
    : state;
}
