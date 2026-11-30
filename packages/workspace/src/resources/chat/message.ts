import path from "node:path";
import {
  ChatMessageSchema,
  type ChatMessage,
} from "@workflow/protocol";
import {
  exists,
  readJsonSafe,
  writeJson,
  makeId,
  now,
} from "../../system";
import {
  ensureChatStorage,
  type ChatStorageScope,
  INCUBATING_CHATS_DIR,
  resolveProjectChatRoot,
} from "../../runtime/paths";

async function messagesPath(root: string, chatId: string, scope?: ChatStorageScope) {
  const globalChatRoot = await resolveMessagesRoot(root, chatId, scope);
  return path.join(
    globalChatRoot,
    chatId,
    "messages.json"
  );
}

export async function loadChatMessages(
  root: string,
  chatId: string,
  scope?: ChatStorageScope
) {
  const messages = await readJsonSafe<ChatMessage[]>(
    await messagesPath(root, chatId, scope),
    []
  );

  return messages.map((item) => ChatMessageSchema.parse(item));
}

export async function appendChatMessage(
  root: string,
  chatId: string,
  message: Omit<ChatMessage, "id" | "created_at">,
  scope?: ChatStorageScope
) {
  const messages = await loadChatMessages(root, chatId, scope);

  const nextMessage = ChatMessageSchema.parse({
    ...message,
    id: makeId("msg"),
    created_at: now(),
  });

  await writeJson(await messagesPath(root, chatId, scope), [
    ...messages,
    nextMessage,
  ]);

  return nextMessage;
}

async function resolveMessagesRoot(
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
