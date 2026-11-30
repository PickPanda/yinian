import * as React from "react";
import { START_PROMPT_DEBUG_STORAGE_KEY } from "../utils/chatView";

export function useStartPromptDebug(isDev: boolean) {
  const [promptDebugEnabled, setPromptDebugEnabled] = React.useState(false);

  React.useEffect(() => {
    if (!isDev || typeof window === "undefined") {
      return;
    }

    const storedValue = window.localStorage.getItem(
      START_PROMPT_DEBUG_STORAGE_KEY,
    );
    setPromptDebugEnabled(storedValue === "1");
  }, [isDev]);

  React.useEffect(() => {
    if (!isDev || typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(
      START_PROMPT_DEBUG_STORAGE_KEY,
      promptDebugEnabled ? "1" : "0",
    );
  }, [isDev, promptDebugEnabled]);

  return {
    promptDebugEnabled,
    setPromptDebugEnabled,
  };
}
