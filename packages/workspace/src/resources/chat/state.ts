import path from "node:path";
import { exists, readJsonSafe, writeJson } from "../../system";
import {
  ensureChatStorage,
  type ChatStorageScope,
  INCUBATING_CHATS_DIR,
  resolveProjectChatRoot,
} from "../../runtime/paths";

async function statePath(root: string, chatId: string, scope?: ChatStorageScope) {
  const globalChatRoot = await resolveStateRoot(root, chatId, scope);
  return path.join(
    globalChatRoot,
    chatId,
    "state.json"
  );
}

export async function loadChatState<T extends Record<string, unknown>>(
  root: string,
  chatId: string,
  fallback: T,
  scope?: ChatStorageScope
): Promise<T> {
  return readJsonSafe<T>(await statePath(root, chatId, scope), fallback);
}

export async function saveChatState<T extends Record<string, unknown>>(
  root: string,
  chatId: string,
  state: T,
  scope?: ChatStorageScope
) {
  await writeJson(await statePath(root, chatId, scope), state);
  return state;
}

async function resolveStateRoot(
  root: string,
  chatId: string,
  scope?: ChatStorageScope
) {
  const candidates =
    scope === "project"
      ? [resolveProjectChatRoot(root), INCUBATING_CHATS_DIR]
      : scope === "incubating"
        ? [INCUBATING_CHATS_DIR, resolveProjectChatRoot(root)]
        : [INCUBATING_CHATS_DIR, resolveProjectChatRoot(root)];

  for (const candidate of candidates) {
    if (await exists(path.join(candidate, chatId, "session.json"))) {
      return candidate;
    }
  }

  const { globalChatRoot } = await ensureChatStorage({
    root,
    scope,
  });
  return globalChatRoot;
}
