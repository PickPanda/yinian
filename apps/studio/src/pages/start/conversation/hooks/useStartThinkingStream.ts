import * as React from "react";
import type { ChatThinkingEvent } from "@workflow/protocol";
import {
  openChatThinkingStream,
  type ChatThinkingStreamHandle,
} from "@/services/client";

function createThinkingRequestId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `thinking-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function useStartThinkingStream(workflowRoot: string) {
  const streamRef = React.useRef<ChatThinkingStreamHandle | null>(null);
  const [thinkingEvents, setThinkingEvents] = React.useState<ChatThinkingEvent[]>(
    [],
  );

  const stopThinkingStream = React.useCallback(() => {
    streamRef.current?.close();
    streamRef.current = null;
    setThinkingEvents([]);
  }, []);

  const startThinkingStream = React.useCallback(() => {
    const requestId = createThinkingRequestId();
    streamRef.current?.close();
    setThinkingEvents([]);
    streamRef.current = openChatThinkingStream({
      workflowRoot,
      requestId,
      onEvent: (event) => {
        setThinkingEvents((current) => {
          if (current.some((item) => item.id === event.id)) {
            return current;
          }

          return [...current, event]
            .sort((left, right) => left.sequence - right.sequence)
            .slice(-24);
        });
      },
    });

    return requestId;
  }, [workflowRoot]);

  React.useEffect(() => {
    return () => {
      streamRef.current?.close();
      streamRef.current = null;
    };
  }, []);

  return {
    thinkingEvents,
    startThinkingStream,
    stopThinkingStream,
  };
}
