import type { Context } from "hono";
import { streamSSE } from "hono/streaming";

export function streamWorkflowEventsHandler(c: Context) {
  return streamSSE(c, async (stream) => {
    for (let index = 0; index < 3; index += 1) {
      await stream.writeSSE({
        event: "heartbeat",
        data: JSON.stringify({
          at: new Date().toISOString(),
          seq: index + 1,
        }),
      });
      await stream.sleep(1000);
    }
  });
}
