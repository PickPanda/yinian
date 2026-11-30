import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/uix";
import { Check, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export type PersonaOption = {
  id: string;
  name: string;
  title?: string;
  description?: string;
};

type PersonaSelectorProps = {
  options: PersonaOption[];
  filteredOptions: PersonaOption[];
  mode?: "session" | "mention";
  selectedId?: string;
  selectedIds?: string[];
  open: boolean;
  activeIndex: number;
  anchorPosition: {
    top: number;
    left: number;
  };
  children?: React.ReactNode;
  disabled?: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectOption: (option: PersonaOption) => void;
  onToggleOption?: (option: PersonaOption) => void;
  onAddPersona?: () => void;
  onCloseAutoFocus?: () => void;
};

export function PersonaSelector({
  options,
  filteredOptions,
  mode = "mention",
  selectedId,
  selectedIds = [],
  open,
  activeIndex,
  onOpenChange,
  onSelectOption,
  onToggleOption,
  onAddPersona,
  children,
  onCloseAutoFocus,
}: PersonaSelectorProps) {
  if (!options.length && !onAddPersona) {
    return null;
  }

  return (
    <DropdownMenu modal={false} open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={10}
        className="z-30 w-64 rounded-2xl border border-white/10 bg-[#171a20]/98 p-2 text-white shadow-[0_20px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onCloseAutoFocus?.();
        }}
      >
        <div className="px-3 pb-2 pt-1 text-[11px] font-medium text-white/45">
          {mode === "session" ? "加入当前对话的人物" : "选择一个人物"}
        </div>
        <div className="max-h-72 overflow-y-auto">
          {filteredOptions.length ? (
            filteredOptions.map((option, index) => (
              <DropdownMenuItem
                key={option.id}
                onSelect={(event) => {
                  if (mode === "session") {
                    event.preventDefault();
                    onToggleOption?.(option);
                    return;
                  }

                  onSelectOption(option);
                }}
                className={cn(
                  "rounded-xl px-3 py-2 text-white/88 outline-none transition-colors data-highlighted:bg-white/8 data-highlighted:text-white",
                  (index === activeIndex ||
                    option.id === selectedId ||
                    selectedIds.includes(option.id)) &&
                    "bg-white/10 text-white",
                )}
              >
                <div className="flex w-full items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium">
                      {mode === "session" ? option.name : `@${option.name}`}
                    </div>
                  </div>
                  <Check
                    className={cn(
                      "h-4 w-4 shrink-0 text-accent-primary transition-opacity",
                      option.id === selectedId ||
                        selectedIds.includes(option.id)
                        ? "opacity-100"
                        : "opacity-0",
                    )}
                  />
                </div>
              </DropdownMenuItem>
            ))
          ) : (
            <div className="px-3 py-3 text-sm text-white/45">
              {mode === "session"
                ? "还没有可加入的人物"
                : "当前会话里没有可 @ 的人物"}
            </div>
          )}
        </div>
        {onAddPersona ? (
          <>
            <DropdownMenuSeparator className="my-2 bg-white/10" />
            <DropdownMenuItem
              onSelect={() => onAddPersona()}
              className="rounded-xl px-3 py-3 text-white/88 outline-none transition-colors data-highlighted:bg-white/8 data-highlighted:text-white"
            >
              <div className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                <span className="text-[13px] font-medium">女娲蒸馏人物</span>
              </div>
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
