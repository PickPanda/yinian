import { composeGroundedReply } from "@workflow/engine";
import type { ProjectInfo } from "@workflow/protocol";
import { loadChatMessages } from "@workflow/workspace";
import { buildProjectCreatedReply } from "./materialization-support";

export async function composeProjectCompletionReply(input: {
  workflowRoot: string;
  chatId: string;
  project: ProjectInfo;
}) {
  const messages = await loadChatMessages(input.workflowRoot, input.chatId);
  return await composeGroundedReply({
    userInput: messages.findLast((message) => message.role === "user")?.content ?? "创建项目",
    executionResult: { kind: "create_project", status: "completed", project: input.project },
    currentFacts: { registered_project: input.project },
    discussionContext: { recent_messages: messages.slice(-6) },
    fallbackReply: buildProjectCreatedReply(input.project),
  });
}
