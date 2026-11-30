import * as React from "react";
import { Button } from "@/uix";
import { Copy, ThumbsDown, ThumbsUp } from "lucide-react";

type MessageActionsProps = {
  content: string;
  llmLabel?: string;
};

export function MessageActions({
  content,
  llmLabel = "AI",
}: MessageActionsProps) {
  const [copied, setCopied] = React.useState(false);
  const [feedback, setFeedback] = React.useState<"up" | "down" | null>(null);

  const handleCopy = React.useCallback(async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => {
        setCopied(false);
      }, 1500);
    } catch {
      setCopied(false);
    }
  }, [content]);

  const toggleFeedback = React.useCallback((value: "up" | "down") => {
    setFeedback((current) => (current === value ? null : value));
  }, []);


  const actions = [
    {
      key: "up",
      label: "赞",
      ariaLabel: "赞",
      size: "icon" as const,
      onClick: () => toggleFeedback("up"),
      icon: (
        <ThumbsUp
          className={feedback === "up" ? "h-4 w-4 text-accent-primary" : "h-4 w-4"}
        />
      ),
    },
    {
      key: "down",
      label: "踩",
      ariaLabel: "踩",
      size: "icon" as const,
      onClick: () => toggleFeedback("down"),
      icon: (
        <ThumbsDown
          className={feedback === "down" ? "h-4 w-4 text-warning" : "h-4 w-4"}
        />
      ),
    },
    {
      key: "copy",
      label: copied ? "已复制" : "复制",
      ariaLabel: "复制回答",
      size: "small" as const,
      onClick: () => void handleCopy(),
      icon: <Copy className="h-3.5 w-3.5" />,
    },
  ];

  return (
    <div className="mt-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-1">
        {actions.map((action) => (
          <Button
            key={action.key}
            type="button"
            variant="ghost"
            size={action.size}
            onClick={action.onClick}
            className="h-8 w-8 rounded-full bg-bg-panel/48 text-text-secondary hover:bg-bg-panel/60 hover:text-text-primary"
            aria-label={action.ariaLabel}
          >
            {action.icon}
          </Button>
        ))}
      </div>

      <div className="text-[10px] text-text-dim">{llmLabel}</div>
    </div>
  );
}
