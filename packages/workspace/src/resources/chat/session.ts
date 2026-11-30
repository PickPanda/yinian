import path from "node:path";
import {
  ChatSessionSchema,
  type ChatPurpose,
  type ChatSession,
  type ChatSessionStatus,
} from "@workflow/protocol";
import {
  ensureDir,
  listDir,
  remove,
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
import { loadChatMessages } from "./message";
import { loadChatState } from "./state";

async function sessionPath(root: string, chatId: string, scope?: ChatStorageScope) {
  return path.join(await resolveChatDir(root, chatId, { scope }), "session.json");
}

export type ChatSessionSummary = {
  id: string;
  title: string;
  preview: string;
  updated_at: string;
  created_at: string;
  status: ChatSessionStatus;
  stage: ChatSession["stage"];
  llm_source?: string;
  has_blueprint: boolean;
};

export async function createChatSession(input: {
  root: string;
  purpose: ChatPurpose;
  related?: ChatSession["related"];
  scope?: ChatStorageScope;
}) {
  const chatId = makeId("chat");
  const time = now();

  const session = ChatSessionSchema.parse({
    id: chatId,
    purpose: input.purpose,
    status: "active",
    related: input.related ?? {},
    stage: "explore",
    messages: [],
    created_at: time,
    updated_at: time,
  });

  const chatDir = await resolveChatDir(input.root, chatId, {
    purpose: input.purpose,
    related: input.related,
    scope: input.scope,
  });
  await ensureDir(chatDir);
  await writeJson(await sessionPath(input.root, chatId, input.scope), session);

  return session;
}

export async function loadChatSession(
  root: string,
  chatId: string,
  scope?: ChatStorageScope
) {
  const session = await readJsonSafe<ChatSession | null>(
    await sessionPath(root, chatId, scope),
    null
  );

  if (!session) {
    throw new Error(`Chat session not found: ${chatId}`);
  }

  return ChatSessionSchema.parse(session);
}

export async function saveChatSession(
  root: string,
  session: ChatSession,
  scope?: ChatStorageScope
) {
  const next = {
    ...session,
    updated_at: now(),
  };

  await writeJson(await sessionPath(root, session.id, scope), next);

  return next;
}

export async function setChatSessionStatus(
  root: string,
  chatId: string,
  status: ChatSessionStatus,
  scope?: ChatStorageScope
) {
  const session = await loadChatSession(root, chatId, scope);
  return saveChatSession(root, {
    ...session,
    status,
  }, scope);
}

export async function deleteChatSession(
  root: string,
  chatId: string,
  scope?: ChatStorageScope
) {
  await remove(await resolveChatDir(root, chatId, { scope }));
}

export async function enforceActiveChatSessionLimit(
  root: string,
  scope: ChatStorageScope = "incubating",
  maxActiveSessions = 20
) {
  const chatIds = await listDir(await resolveChatsRoot(root, { scope }));

  const sessions = await Promise.all(
    chatIds.map(async (chatId) => {
      try {
        return await loadChatSession(root, chatId, scope);
      } catch {
        return null;
      }
    })
  );

  const activeSessions = sessions
    .filter((item): item is ChatSession => Boolean(item))
    .filter((session) => session.status === "active")
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));

  const overflowSessions = activeSessions.slice(maxActiveSessions);

  await Promise.all(
    overflowSessions.map((session) =>
      saveChatSession(root, {
        ...session,
        status: "archived",
      }, scope)
    )
  );
}

export async function listChatSessions(
  root: string,
  scope: ChatStorageScope = "incubating"
): Promise<{
  active: ChatSessionSummary[];
  archived: ChatSessionSummary[];
}> {
  const chatIds = await listDir(await resolveChatsRoot(root, { scope }));

  const sessions = await Promise.all(
    chatIds.map(async (chatId) => {
      try {
        const session = await loadChatSession(root, chatId, scope);
        const messages = await loadChatMessages(root, chatId, scope);
        const state = await loadChatState<Record<string, unknown>>(
          root,
          chatId,
          {},
          scope
        );

        return buildChatSessionSummary(session, messages, state);
      } catch {
        return null;
      }
    })
  );

  const sorted = sessions
    .filter((item): item is ChatSessionSummary => Boolean(item))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));

  return {
    active: sorted.filter((item) => item.status === "active").slice(0, 20),
    archived: sorted.filter((item) => item.status === "archived"),
  };
}

async function resolveChatDir(
  root: string,
  chatId: string,
  options: {
    purpose?: ChatPurpose;
    related?: ChatSession["related"];
    scope?: ChatStorageScope;
  } = {}
) {
  const chatsRoot = options.purpose || options.related || options.scope
    ? await resolveChatsRoot(root, options)
    : await resolveExistingChatsRoot(root, chatId, options.scope);
  return resolveChatDirFromStorageRoot(chatsRoot, chatId);
}

async function resolveChatsRoot(
  root: string,
  options: {
    purpose?: ChatPurpose;
    related?: ChatSession["related"];
    scope?: ChatStorageScope;
  } = {}
) {
  const { globalChatRoot } = await ensureChatStorage({
    root,
    purpose: options.purpose,
    related: options.related,
    scope: options.scope,
  });
  return globalChatRoot;
}

async function resolveExistingChatsRoot(
  root: string,
  chatId: string,
  scope?: ChatStorageScope
) {
  const candidates = scope === "project"
    ? [resolveProjectChatRoot(root), INCUBATING_CHATS_DIR]
    : scope === "incubating"
      ? [INCUBATING_CHATS_DIR, resolveProjectChatRoot(root)]
      : [INCUBATING_CHATS_DIR, resolveProjectChatRoot(root)];

  for (const candidate of candidates) {
    const sessionFile = path.join(candidate, chatId, "session.json");
    const existsInCandidate = await readJsonSafe<ChatSession | null>(
      sessionFile,
      null
    );
    if (existsInCandidate) {
      return candidate;
    }
  }

  return scope === "project"
    ? resolveProjectChatRoot(root)
    : INCUBATING_CHATS_DIR;
}

function resolveChatDirFromStorageRoot(chatsRoot: string, chatId: string) {
  return path.join(chatsRoot, chatId);
}

function buildChatSessionSummary(
  session: ChatSession,
  messages: Array<{
    role: string;
    content: string;
    meta?: Record<string, unknown>;
  }>,
  state: Record<string, unknown>
): ChatSessionSummary {
  const firstUserMessage = messages.find((message) => message.role === "user");
  const lastMessage = [...messages].reverse().find((message) => message.content);
  const lastAssistantMessage = [...messages]
    .reverse()
    .find((message) => message.role === "assistant");

  const title =
    extractChatTitle(
      readStateString(state, "inferred_goal"),
      firstUserMessage?.content,
      readStateString(state, "summary")
    ) ??
    "未命名会话";

  const preview =
    lastMessage?.content.trim() ??
    readStateString(state, "summary") ??
    "还没有对话内容";

  const llmSource =
    lastAssistantMessage?.meta &&
    typeof lastAssistantMessage.meta.llm_source === "string"
      ? lastAssistantMessage.meta.llm_source
      : undefined;

  return {
    id: session.id,
    title: trimText(title, 32),
    preview: trimText(preview, 64),
    updated_at: session.updated_at,
    created_at: session.created_at,
    status: session.status,
    stage: session.stage,
    llm_source: llmSource,
    has_blueprint: Boolean(session.related.blueprint_id),
  };
}

function readStateString(state: Record<string, unknown>, key: string) {
  const value = state[key];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function extractChatTitle(...candidates: Array<string | undefined>) {
  for (const candidate of candidates) {
    if (!candidate) continue;

    const normalized = candidate
      .replace(/\*\*/g, "")
      .replace(/[#>`_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (!normalized) continue;

    const firstLine = normalized.split("\n")[0]?.trim() ?? normalized;
    const firstSentence =
      firstLine
        .split(/[。！？!?;；\n]/)
        .map((item) => item.trim())
        .find(Boolean) ?? firstLine;

    const compactTitle = firstSentence
      .replace(/^当前方向\s*/g, "")
      .replace(/^总结[:：]?\s*/g, "")
      .replace(/^我想做(一个|一款|个)?/g, "")
      .trim();

    if (compactTitle) {
      return trimText(compactTitle, 20);
    }
  }

  return undefined;
}

function trimText(value: string, maxLength: number) {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength - 1)}...`;
}
