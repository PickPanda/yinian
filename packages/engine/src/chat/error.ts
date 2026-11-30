import type { ChatStage } from "@workflow/protocol";

export class ChatTurnExecutionError extends Error {
  readonly code = "chat_turn_failed";
  readonly retryable = true;
  readonly stage: ChatStage;

  constructor(message: string, input: { stage: ChatStage; cause?: unknown }) {
    super(message);
    this.name = "ChatTurnExecutionError";
    this.stage = input.stage;
    this.cause = input.cause;
  }
}
