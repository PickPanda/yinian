import * as React from "react";
import { ApiRequestError, type ChatMessageResponse } from "@/services/client";
import type { ConversationMessage } from "../utils/conversation";

export function useStartConversationState(input: {
  currentViewChatKey: string;
  currentViewChatKeyRef: React.MutableRefObject<string>;
  navigate: ReturnType<typeof import("@tanstack/react-router").useNavigate>;
}) {
  const { currentViewChatKey, currentViewChatKeyRef, navigate } = input;
  const chatInputRef = React.useRef<HTMLDivElement | null>(null);
  const [draft, setDraft] = React.useState("");
  const [chatId, setChatId] = React.useState<string>();
  const [messages, setMessages] = React.useState<ConversationMessage[]>([]);
  const [state, setState] = React.useState<Record<string, unknown>>({});
  const [lastResult, setLastResult] =
    React.useState<ChatMessageResponse | null>(null);
  const [loadingChatKeys, setLoadingChatKeys] = React.useState<string[]>([]);
  const [restoring, setRestoring] = React.useState(true);
  const [error, setError] = React.useState("");
  const [retryableChatId, setRetryableChatId] = React.useState<string | null>(
    null,
  );
  const loading = loadingChatKeys.includes(currentViewChatKey);

  const startChatLoading = React.useCallback((chatKey: string) => {
    setLoadingChatKeys((current) =>
      current.includes(chatKey) ? current : [...current, chatKey],
    );
  }, []);

  const stopChatLoading = React.useCallback((chatKey: string) => {
    setLoadingChatKeys((current) => current.filter((item) => item !== chatKey));
  }, []);

  const clearPageError = React.useCallback(() => {
    setError("");
    setRetryableChatId(null);
  }, []);

  const showPlainError = React.useCallback((message: string) => {
    setError(message);
    setRetryableChatId(null);
  }, []);

  const handleChatRequestError = React.useCallback(
    async (err: unknown, fallbackMessage: string, requestChatKey: string) => {
      if (currentViewChatKeyRef.current !== requestChatKey) {
        return;
      }

      const message = err instanceof Error ? err.message : fallbackMessage;
      setError(message);

      if (err instanceof ApiRequestError && err.retryable) {
        const nextChatId = err.chatId ?? chatId;
        setRetryableChatId(nextChatId ?? null);
        if (nextChatId) {
          setChatId(nextChatId);
          await navigate({
            to: "/start/$chatId",
            replace: true,
            params: {
              chatId: nextChatId,
            },
          });
        }
        return;
      }

      setRetryableChatId(null);
    },
    [chatId, currentViewChatKeyRef, navigate],
  );

  const focusChatComposer = React.useCallback(() => {
    const editor = chatInputRef.current?.querySelector(
      '[contenteditable="true"]',
    ) as HTMLDivElement | null;
    editor?.focus();
  }, []);

  return {
    chatInputRef,
    draft,
    setDraft,
    chatId,
    setChatId,
    messages,
    setMessages,
    state,
    setState,
    lastResult,
    setLastResult,
    restoring,
    setRestoring,
    error,
    retryableChatId,
    loading,
    startChatLoading,
    stopChatLoading,
    clearPageError,
    showPlainError,
    handleChatRequestError,
    focusChatComposer,
  };
}
