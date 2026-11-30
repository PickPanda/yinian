export const START_SYSTEM_ROOT = "/Users/panda/Documents/Yinian";
export const START_PROMPT_DEBUG_STORAGE_KEY = "yinian:start:prompt-debug";

export function getChatIdFromPath(pathname: string) {
  const match = pathname.match(/^\/start\/([^/?#]+)/);
  const chatId = match?.[1];
  return chatId ? decodeURIComponent(chatId) : undefined;
}

const NEW_CHAT_VIEW_KEY = "__new__";

export function getChatViewKey(chatId?: string) {
  return chatId?.trim() || NEW_CHAT_VIEW_KEY;
}
