import type { LLMMessage } from "../types";

export function systemMessage(content: string): LLMMessage {
  return {
    role: "system",
    content,
  };
}

export function userMessage(content: string): LLMMessage {
  return {
    role: "user",
    content,
  };
}

export function assistantMessage(content: string): LLMMessage {
  return {
    role: "assistant",
    content,
  };
}

export function buildMessages(input: {
  system?: string;
  user: string;
  history?: LLMMessage[];
}): LLMMessage[] {
  const messages: LLMMessage[] = [];

  if (input.system) {
    messages.push(systemMessage(input.system));
  }

  if (input.history?.length) {
    messages.push(...input.history);
  }

  messages.push(userMessage(input.user));

  return messages;
}