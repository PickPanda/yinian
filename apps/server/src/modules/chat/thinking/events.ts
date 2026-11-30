import {
  CHAT_THINKING_DISPLAY_KINDS,
  CHAT_THINKING_EVENT_STATUSES,
  CHAT_THINKING_EVENT_TYPES,
  type ChatThinkingArtifact,
  type ChatThinkingDisplayKind,
  type ChatThinkingEvent,
  type ChatThinkingEventStatus,
  type ChatThinkingEventType,
} from "@workflow/protocol";

type ChatThinkingListener = (event: ChatThinkingEvent) => void;

type ChatThinkingChannel = {
  events: ChatThinkingEvent[];
  listeners: Set<ChatThinkingListener>;
  sequence: number;
  completed: boolean;
  cleanupTimer?: ReturnType<typeof setTimeout>;
};

const chatThinkingChannels = new Map<string, ChatThinkingChannel>();
const CHAT_THINKING_RETENTION_MS = 30_000;
const CHAT_THINKING_MAX_EVENTS = 32;

function getChatThinkingChannel(requestId: string) {
  const existing = chatThinkingChannels.get(requestId);
  if (existing) {
    if (existing.cleanupTimer) {
      clearTimeout(existing.cleanupTimer);
      existing.cleanupTimer = undefined;
    }
    return existing;
  }

  const created: ChatThinkingChannel = {
    events: [],
    listeners: new Set(),
    sequence: 0,
    completed: false,
  };
  chatThinkingChannels.set(requestId, created);
  return created;
}

function scheduleChatThinkingCleanup(requestId: string) {
  const channel = chatThinkingChannels.get(requestId);
  if (!channel || channel.cleanupTimer) {
    return;
  }

  channel.cleanupTimer = setTimeout(() => {
    chatThinkingChannels.delete(requestId);
  }, CHAT_THINKING_RETENTION_MS);
}

function resolveChatThinkingStatus(type: ChatThinkingEventType) {
  if (type === CHAT_THINKING_EVENT_TYPES.COMPLETED) {
    return CHAT_THINKING_EVENT_STATUSES.COMPLETED;
  }

  if (type === CHAT_THINKING_EVENT_TYPES.FAILED) {
    return CHAT_THINKING_EVENT_STATUSES.ERROR;
  }

  return CHAT_THINKING_EVENT_STATUSES.ACTIVE;
}

export function publishChatThinkingEvent(input: {
  requestId: string;
  type: ChatThinkingEventType;
  displayKind?: ChatThinkingDisplayKind;
  title: string;
  summary?: string;
  agent?: string;
  agentLabel?: string;
  chatId?: string;
  groupKey?: string;
  artifacts?: ChatThinkingArtifact[];
  startedAt?: string;
  completedAt?: string;
  durationMs?: number;
  status?: ChatThinkingEventStatus;
}) {
  const channel = getChatThinkingChannel(input.requestId);
  channel.sequence += 1;
  const createdAt = new Date().toISOString();

  const event: ChatThinkingEvent = {
    id: `${input.requestId}:${channel.sequence}`,
    request_id: input.requestId,
    sequence: channel.sequence,
    type: input.type,
    status: input.status ?? resolveChatThinkingStatus(input.type),
    display_kind: input.displayKind ?? resolveChatThinkingDisplayKind(input.type),
    title: input.title,
    summary: input.summary,
    agent: input.agent,
    agent_label: input.agentLabel,
    chat_id: input.chatId,
    group_key: input.groupKey,
    artifacts: input.artifacts ?? [],
    started_at: input.startedAt,
    created_at: createdAt,
    completed_at: input.completedAt,
    duration_ms: input.durationMs,
  };

  channel.events = [...channel.events, event].slice(-CHAT_THINKING_MAX_EVENTS);

  for (const listener of channel.listeners) {
    listener(event);
  }

  if (
    event.type === CHAT_THINKING_EVENT_TYPES.COMPLETED ||
    event.type === CHAT_THINKING_EVENT_TYPES.FAILED
  ) {
    channel.completed = true;
    scheduleChatThinkingCleanup(input.requestId);
  }

  return event;
}

function resolveChatThinkingDisplayKind(type: ChatThinkingEventType) {
  if (
    type === CHAT_THINKING_EVENT_TYPES.TURN_STARTED ||
    type === CHAT_THINKING_EVENT_TYPES.MAIN_AGENT_ANALYZING
  ) {
    return CHAT_THINKING_DISPLAY_KINDS.SUMMARY;
  }

  if (
    type === CHAT_THINKING_EVENT_TYPES.COMPLETED ||
    type === CHAT_THINKING_EVENT_TYPES.FAILED
  ) {
    return CHAT_THINKING_DISPLAY_KINDS.RESULT;
  }

  return CHAT_THINKING_DISPLAY_KINDS.STEP;
}

export function subscribeChatThinkingEvents(
  requestId: string,
  listener: ChatThinkingListener
) {
  const channel = getChatThinkingChannel(requestId);
  for (const event of channel.events) {
    listener(event);
  }
  channel.listeners.add(listener);

  return () => {
    const current = chatThinkingChannels.get(requestId);
    if (!current) {
      return;
    }

    current.listeners.delete(listener);
    if (current.listeners.size === 0 && current.completed) {
      scheduleChatThinkingCleanup(requestId);
    }
  };
}

export function createChatThinkingReporter(input: {
  requestId?: string;
  chatId?: string;
}) {
  const requestId = input.requestId?.trim();

  return {
    enabled: Boolean(requestId),
    publish(step: {
      type: ChatThinkingEventType;
      displayKind?: ChatThinkingDisplayKind;
      title: string;
      summary?: string;
      agent?: string;
      agentLabel?: string;
      status?: ChatThinkingEventStatus;
      groupKey?: string;
      artifacts?: ChatThinkingArtifact[];
      startedAt?: string;
      completedAt?: string;
      durationMs?: number;
    }) {
      if (!requestId) {
        return undefined;
      }

      return publishChatThinkingEvent({
        requestId,
        chatId: input.chatId,
        ...step,
      });
    },
  };
}
