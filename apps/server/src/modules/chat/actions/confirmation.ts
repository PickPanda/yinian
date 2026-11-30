/**
 * 待确认动作状态层：
 * 负责 pending action 的读取、构造、更新与清理。
 */
import type { ChatRecommendedAction } from "./action-types";
import type { ChatActionKind } from "@workflow/protocol";
import {
  readOptionalTrimmedString,
  readTrimmedString,
} from "../../../shared/value-readers";

export type ChatPendingAction = {
  kind: ChatActionKind;
  title: string;
  payload: Record<string, unknown>;
  created_at: string;
  updated_at?: string;
};

export function readPendingAction(
  state: Record<string, unknown>
): ChatPendingAction | null {
  const value = state.pending_action;
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const kind = readTrimmedString(record.kind);
  if (!kind) {
    return null;
  }

  return {
    kind: kind as ChatActionKind,
    title: readTrimmedString(record.title) || "待执行动作",
    payload:
      record.payload && typeof record.payload === "object" && !Array.isArray(record.payload)
        ? (record.payload as Record<string, unknown>)
        : {},
    created_at: readTrimmedString(record.created_at) || new Date().toISOString(),
    updated_at: readOptionalTrimmedString(record.updated_at),
  };
}

export function setPendingAction(
  state: Record<string, unknown>,
  pending: ChatPendingAction
) {
  return {
    ...state,
    pending_action: pending,
  };
}

export function clearPendingAction(state: Record<string, unknown>) {
  if (!("pending_action" in state)) {
    return state;
  }

  const nextState = { ...state };
  delete nextState.pending_action;
  return nextState;
}

export function buildPendingAction(
  action: ChatRecommendedAction,
): ChatPendingAction {
  return {
    kind: action.kind,
    title: action.title,
    payload:
      action.payload && typeof action.payload === "object" ? action.payload : {},
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export function patchPendingAction(input: {
  pending: ChatPendingAction;
  payloadPatch?: Record<string, unknown>;
}) {
  const payloadPatch =
    input.payloadPatch && typeof input.payloadPatch === "object"
      ? input.payloadPatch
      : {};

  return {
    ...input.pending,
    payload: {
      ...input.pending.payload,
      ...payloadPatch,
    },
    updated_at: new Date().toISOString(),
  };
}
