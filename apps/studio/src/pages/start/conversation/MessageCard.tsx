import * as React from "react";
import { cn } from "@/lib/utils";

type MessageCardProps = {
  side?: "left" | "right";
  avatar?: React.ReactNode;
  title?: React.ReactNode;
  badge?: React.ReactNode;
  trailing?: React.ReactNode;
  body: React.ReactNode;
  footer?: React.ReactNode;
  caption?: React.ReactNode;
  backgroundClassName?: string;
  bodyClassName?: string;
  containerClassName?: string;
  contentClassName?: string;
  maxWidthClassName?: string;
};

export function MessageCard({
  side = "left",
  avatar,
  title,
  badge,
  trailing,
  body,
  footer,
  caption,
  backgroundClassName,
  bodyClassName,
  containerClassName,
  contentClassName,
  maxWidthClassName,
}: MessageCardProps) {
  const isRight = side === "right";

  return (
    <div
      className={cn(
        "flex gap-3",
        isRight && "justify-end",
        containerClassName,
      )}
    >
      {!isRight && avatar ? avatar : null}

      <div
        className={cn(
          "min-w-0",
          isRight ? "max-w-[86%]" : "flex-1",
          maxWidthClassName,
          contentClassName,
        )}
      >
        {title || badge || trailing ? (
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              {title ? (
                <div className="text-[12px] font-bold text-text-primary">
                  {title}
                </div>
              ) : null}
              {badge}
            </div>
            {trailing}
          </div>
        ) : null}

        <div
          className={cn(
            "px-4 py-3 text-[12.5px] leading-6",
            isRight
              ? "rounded-[18px] rounded-br-[6px]"
              : "mt-2 rounded-[18px]",
            backgroundClassName,
            bodyClassName,
          )}
        >
          {body}
        </div>

        {footer}

        {caption ? (
          <div
            className={cn(
              "mt-1 text-[10px] text-text-dim",
              isRight ? "pr-1 text-right" : "pl-1",
            )}
          >
            {caption}
          </div>
        ) : null}
      </div>

      {isRight && avatar ? avatar : null}
    </div>
  );
}
