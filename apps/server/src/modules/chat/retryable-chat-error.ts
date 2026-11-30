export class RetryableChatError extends Error {
  readonly code = "chat_turn_failed";
  readonly retryable = true;
  readonly status = 503;
  readonly chatId?: string;

  constructor(message: string, input?: { chatId?: string }) {
    super(message);
    this.name = "RetryableChatError";
    this.chatId = input?.chatId;
  }
}
