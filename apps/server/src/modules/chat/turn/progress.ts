import {
  enforceActiveChatSessionLimit,
  loadChatSession,
  saveChatSession,
  saveChatState,
} from "@workflow/workspace";
import { type ChatStage } from "@workflow/protocol";
import {
  type ChatResponseMessage,
  buildChatResponseFromDetail,
} from "../response";
import { syncProjectFactsState } from "../facts";
import { getChatSessionDetail } from "../session";

export async function persistChatProgress(input: {
  workflowRoot: string;
  chatId: string;
  session: Awaited<ReturnType<typeof loadChatSession>>;
  nextState: Record<string, unknown>;
  stage: ChatStage;
}) {
  const factSynced = syncProjectFactsState({
    session: input.session,
    state: input.nextState,
  });
  await saveChatState(input.workflowRoot, input.chatId, factSynced.state);
  const session = await saveChatSession(input.workflowRoot, {
    ...input.session,
    stage: input.stage,
    status: "active",
  });
  await enforceActiveChatSessionLimit(input.workflowRoot, undefined, 20);
  return session;
}

export async function buildDetailResponse(
  workflowRoot: string,
  chatId: string,
  messages: ChatResponseMessage[]
) {
  const detail = await getChatSessionDetail(workflowRoot, chatId, {
    hydrateProjectPresenceOnEntry: false,
  });
  return buildChatResponseFromDetail(detail, messages);
}
