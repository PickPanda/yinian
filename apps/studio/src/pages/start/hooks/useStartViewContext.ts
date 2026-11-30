import * as React from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import {
  getChatIdFromPath,
  getChatViewKey,
  START_SYSTEM_ROOT,
} from "../utils/chatView";

export function useStartViewContext() {
  const workflowRoot = START_SYSTEM_ROOT;
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const routeChatId = React.useMemo(
    () => getChatIdFromPath(pathname),
    [pathname],
  );
  const currentViewChatKey = React.useMemo(
    () => getChatViewKey(routeChatId),
    [routeChatId],
  );
  const currentViewChatKeyRef = React.useRef(currentViewChatKey);
  const isDev = import.meta.env.DEV;

  React.useEffect(() => {
    currentViewChatKeyRef.current = currentViewChatKey;
  }, [currentViewChatKey]);

  return {
    workflowRoot,
    navigate,
    routeChatId,
    currentViewChatKey,
    currentViewChatKeyRef,
    isDev,
  };
}
