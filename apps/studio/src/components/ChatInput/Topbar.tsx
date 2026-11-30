import { Paperclip } from "lucide-react";
import { Button } from "@/uix";
import { topbar, button } from "./style";

type ChatInputTopbarProps = {
  onAttach?: () => void;
  disabled?: boolean;
};

export function ChatInputTopbar({
  onAttach,
  disabled,
}: ChatInputTopbarProps) {
  if (!onAttach) {
    return null;
  }

  return (
    <div className={topbar()}>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={onAttach}
        disabled={disabled}
        aria-label="附件"
        className={button({ variant: "icon" })}
      >
        <Paperclip size={17} strokeWidth={1.8} />
      </Button>
    </div>
  );
}
