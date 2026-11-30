import { Hono } from "hono";
import { coerceSkillIdList } from "../modules/chat/persona/persona-state";
import { createRoundtableDiscussion } from "../modules/chat/persona/roundtable";
import {
  getChatSessionDetail,
  listChatSessionsForWorkflow,
  listRoundtableSkillsForWorkflow,
  removeChatSession,
  setChatArchivedStatus,
  updateSessionPersonas,
} from "../modules/chat/session/session-management";
import { streamChatThinkingHandler } from "../modules/chat/thinking";
import { handleChatMessage, retryChatMessage } from "../modules/chat/message-turn";

const router = new Hono();

router.get("/", async (c) => {
  const workflowRoot = c.req.query("workflowRoot");

  if (!workflowRoot) {
    return c.json({ error: "workflowRoot is required" }, 400);
  }

  return c.json(await listChatSessionsForWorkflow(workflowRoot));
});

router.get("/roundtable/skills", async (c) => {
  const workflowRoot = c.req.query("workflowRoot");

  if (!workflowRoot) {
    return c.json({ error: "workflowRoot is required" }, 400);
  }

  return c.json({
    skills: await listRoundtableSkillsForWorkflow(workflowRoot),
  });
});

router.get("/thinking/stream", streamChatThinkingHandler);

router.get("/:chatId", async (c) => {
  const workflowRoot = c.req.query("workflowRoot");
  const chatId = c.req.param("chatId");

  if (!workflowRoot) {
    return c.json({ error: "workflowRoot is required" }, 400);
  }

  return c.json(await getChatSessionDetail(workflowRoot, chatId));
});

router.post("/:chatId/personas", async (c) => {
  const body = await c.req.json();
  const workflowRoot = body.workflowRoot;
  const chatId = c.req.param("chatId");
  const requestedSkillIds = coerceSkillIdList(body.skillIds);

  if (!workflowRoot) {
    return c.json({ error: "workflowRoot is required" }, 400);
  }

  return c.json(
    await updateSessionPersonas({
      workflowRoot,
      chatId,
      requestedSkillIds,
    })
  );
});

router.post("/:chatId/roundtable", async (c) => {
  const body = await c.req.json();
  const workflowRoot = body.workflowRoot;
  const chatId = c.req.param("chatId");
  const requestedSkillIds = coerceSkillIdList(body.skillIds);
  const inputContext = typeof body.inputContext === "string" ? body.inputContext : "";

  if (!workflowRoot) {
    return c.json({ error: "workflowRoot is required" }, 400);
  }

  try {
    return c.json(
      await createRoundtableDiscussion({
        workflowRoot,
        chatId,
        requestedSkillIds,
        inputContext,
      })
    );
  } catch (error: any) {
    return c.json({ error: error.message }, 400);
  }
});

router.post("/:chatId/archive", async (c) => {
  const body = await c.req.json();
  const workflowRoot = body.workflowRoot;
  const archived = body.archived !== false;
  const chatId = c.req.param("chatId");

  if (!workflowRoot) {
    return c.json({ error: "workflowRoot is required" }, 400);
  }

  return c.json(
    await setChatArchivedStatus({
      workflowRoot,
      chatId,
      archived,
    })
  );
});

router.delete("/:chatId", async (c) => {
  const workflowRoot = c.req.query("workflowRoot");
  const chatId = c.req.param("chatId");

  if (!workflowRoot) {
    return c.json({ error: "workflowRoot is required" }, 400);
  }

  return c.json(await removeChatSession(workflowRoot, chatId));
});

router.post("/message", async (c) => {
  const body = await c.req.json();

  const workflowRoot = body.workflowRoot;
  const input = typeof body.input === "string" ? body.input : "";

  if (body.requestedAction) {
    return c.json(
      { error: "requestedAction is no longer supported for chat actions; use natural language input instead" },
      400
    );
  }

  if (!input.trim()) {
    return c.json({ error: "input is required" }, 400);
  }

  try {
    return c.json(
      await handleChatMessage({
        workflowRoot,
        input,
        chatId: body.chatId,
        mentionSkillIds: body.mentionSkillIds,
        sessionPersonaSkillIds: body.sessionPersonaSkillIds,
        clientContext: body.clientContext,
        thinkingRequestId:
          typeof body.thinkingRequestId === "string"
            ? body.thinkingRequestId
            : undefined,
      })
    );
  } catch (error: any) {
    console.error("[chat-route] /chat/message failed", {
      workflowRoot,
      chatId: body.chatId,
      input,
      error: error instanceof Error ? error.message : String(error),
    });
      return c.json(
        {
          error: error instanceof Error ? error.message : String(error),
          code:
            error && typeof error === "object" && "code" in error
              ? error.code
              : undefined,
          retryable:
            error && typeof error === "object" && "retryable" in error
              ? Boolean(error.retryable)
              : false,
          chatId:
            error && typeof error === "object" && "chatId" in error
              ? error.chatId
              : body.chatId,
        },
        error && typeof error === "object" && "status" in error && typeof error.status === "number"
          ? error.status
          : 400,
      );
  }
});

router.post("/retry", async (c) => {
  const body = await c.req.json();
  const workflowRoot = body.workflowRoot;
  const chatId = typeof body.chatId === "string" ? body.chatId : "";

  if (!workflowRoot) {
    return c.json({ error: "workflowRoot is required" }, 400);
  }

  if (!chatId) {
    return c.json({ error: "chatId is required" }, 400);
  }

  try {
    return c.json(
      await retryChatMessage({
        workflowRoot,
        chatId,
        sessionPersonaSkillIds: body.sessionPersonaSkillIds,
        clientContext: body.clientContext,
        thinkingRequestId:
          typeof body.thinkingRequestId === "string"
            ? body.thinkingRequestId
            : undefined,
      }),
    );
  } catch (error: any) {
    console.error("[chat-route] /chat/retry failed", {
      workflowRoot,
      chatId,
      error: error instanceof Error ? error.message : String(error),
    });
    return c.json(
      {
        error: error instanceof Error ? error.message : String(error),
        code:
          error && typeof error === "object" && "code" in error
            ? error.code
            : undefined,
        retryable:
          error && typeof error === "object" && "retryable" in error
            ? Boolean(error.retryable)
            : false,
        chatId,
      },
      error && typeof error === "object" && "status" in error && typeof error.status === "number"
        ? error.status
        : 400,
    );
  }
});

export default router;
