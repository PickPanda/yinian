import type { Context } from "hono";
import { streamSSE } from "hono/streaming";
import { subscribeChatThinkingEvents } from "./events";

export function streamChatThinkingHandler(c: Context) {
  const requestId = c.req.query("requestId")?.trim();

  if (!requestId) {
    return c.json({ error: "requestId is required" }, 400);
  }

  return streamSSE(c, async (stream) => {
    let settled = false;
    let resolveDone: (() => void) | undefined;

    const done = new Promise<void>((resolve) => {
      resolveDone = resolve;
    });

    const unsubscribe = subscribeChatThinkingEvents(requestId, (event) => {
      void stream.writeSSE({
        event: "thinking",
        data: JSON.stringify(event),
      });

      if (event.status !== "active" && !settled) {
        settled = true;
        resolveDone?.();
      }
    });

    const abortHandler = () => {
      if (settled) {
        return;
      }
      settled = true;
      resolveDone?.();
    };

    c.req.raw.signal.addEventListener("abort", abortHandler, { once: true });

    await done;

    unsubscribe();
    c.req.raw.signal.removeEventListener("abort", abortHandler);
  });
}
