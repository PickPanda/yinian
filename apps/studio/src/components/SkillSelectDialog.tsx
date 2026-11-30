import * as React from "react";
import { Check, Search } from "lucide-react";
import type { RoundtableSkillSpec } from "@/services/client";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
} from "@/uix";
import { cn } from "@/lib/utils";

type SkillSelectDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  skills: RoundtableSkillSpec[];
  value?: string;
  onChange: (skillId: string) => void;
  selectedIds?: string[];
};

export function SkillSelectDialog({
  open,
  onOpenChange,
  skills,
  value,
  onChange,
  selectedIds = [],
}: SkillSelectDialogProps) {
  const [query, setQuery] = React.useState("");

  const filteredSkills = React.useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) {
      return skills;
    }

    return skills.filter((skill) => {
      const haystacks = [
        skill.name,
        skill.id,
        skill.title,
        skill.category,
        skill.description,
      ];

      return haystacks.some((item) =>
        item.toLowerCase().includes(normalizedQuery),
      );
    });
  }, [query, skills]);

  React.useEffect(() => {
    if (!open) {
      setQuery("");
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-4 overflow-hidden p-0 sm:w-230 sm:max-w-230!">
        <div className="border-b border-border-soft px-6 py-5">
          <DialogHeader className="gap-1">
            <DialogTitle className="text-base font-semibold">
              选择 Skill
            </DialogTitle>
            <DialogDescription className="text-sm text-text-secondary">
              选择一个人物加入当前会话，后续在输入框里键入 `@`
              时会从当前会话人物池里点名。
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="px-6">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索 skill 名称、ID、标题"
              className="border-border-soft bg-bg-panel/60 pl-9"
            />
          </div>
        </div>

        <div className="max-h-105 overflow-y-auto px-6 pb-6">
          {filteredSkills.length ? (
            <div className="grid grid-cols-2 gap-3">
              {filteredSkills.map((skill) => {
                const isActive = value === skill.id;
                const isSelected = selectedIds.includes(skill.id);

                return (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => {
                      onChange(skill.id);
                      onOpenChange(false);
                    }}
                    className={cn(
                      "flex h-full w-full items-start gap-3 rounded-2xl border px-4 py-3 text-left transition-colors",
                      isActive || isSelected
                        ? "border-accent-primary/30 bg-accent-soft/30"
                        : "border-border-soft bg-bg-panel/40 hover:bg-bg-panel/70",
                    )}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-text-primary">
                          {skill.name}
                        </span>
                        <span className="rounded-full bg-bg-card px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-text-muted ring-1 ring-white/8">
                          {skill.category}
                        </span>
                        {isSelected ? (
                          <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-medium text-accent-primary">
                            已加入
                          </span>
                        ) : null}
                      </div>
                      <div className="text-[12px] font-medium text-text-secondary">
                        {skill.title}
                      </div>
                      <div className="line-clamp-2 text-[12px] leading-5 text-text-muted">
                        {skill.description}
                      </div>
                      <div className="text-[11px] text-text-muted">
                        {skill.id}
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant={isSelected ? "outline" : "primary"}
                      size="small"
                      className="shrink-0"
                    >
                      {isSelected ? "已加入" : "加入"}
                    </Button>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border-soft bg-bg-panel/40 px-4 py-10 text-center">
              <div className="text-sm font-medium text-text-primary">
                没有找到匹配的 Skill
              </div>
              <div className="mt-2 text-[12px] leading-5 text-text-secondary">
                试试搜索人物名称、ID 或标题。
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
