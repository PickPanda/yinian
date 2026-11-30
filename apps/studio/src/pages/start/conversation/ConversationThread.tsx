import * as React from "react";
import { MessageActions } from "./MessageActions";
import { MessageCard } from "./MessageCard";
import { MarkdownContent } from "./MarkdownContent";
import { ScaffoldExecutionPlanCard } from "@/components/project/ScaffoldExecutionPlanCard";
import { Button } from "@/uix";
import type { ProjectDetailResponse } from "@/services/client";
import { ChevronDown, ChevronUp, Folder, Sparkles, Users } from "lucide-react";

type ConversationThreadMessage = {
  id: string;
  role: "user" | "assistant" | "skill";
  body: string;
  meta?: string;
  model?: string;
  speaker?: string;
  skillNames?: string[];
  project?: {
    id: string;
    name: string;
    root: string;
    workflowRoot?: string;
  };
};

type ConversationThreadProps = {
  messages: ConversationThreadMessage[];
  loading: boolean;
  restoring: boolean;
  error: string;
  errorActions?: Array<{
    label: string;
    onClick: () => void;
    disabled?: boolean;
  }>;
  expandedProjectId?: string | null;
  expandedProjectDetail?: ProjectDetailResponse | null;
  expandedProjectLoading?: boolean;
  expandedProjectError?: string;
  onToggleProject?: (project: ConversationThreadMessage["project"]) => void;
};

export function ConversationThread({
  messages,
  loading,
  restoring,
  error,
  errorActions,
  expandedProjectId,
  expandedProjectDetail,
  expandedProjectLoading,
  expandedProjectError,
  onToggleProject,
}: ConversationThreadProps) {
  const hasConversation = messages.length > 0;
  const scrollContainerRef = React.useRef<HTMLDivElement | null>(null);
  const bottomAnchorRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const container = scrollContainerRef.current;
    const bottomAnchor = bottomAnchorRef.current;
    if (!container || !bottomAnchor) return;

    window.requestAnimationFrame(() => {
      bottomAnchor.scrollIntoView({ block: "end" });
    });
  }, [messages, loading, restoring]);

  return (
    <div
      ref={scrollContainerRef}
      className="flex-1 overflow-y-auto scrollbar-auto-hide"
    >
      <div className="flex min-h-full flex-col gap-4">
        {!hasConversation && !loading && !restoring ? (
          <div className="flex min-h-full flex-1 flex-col items-center justify-center rounded-3xl py-8 text-center">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-accent-primary">
              <Sparkles className="h-4 w-4" />
              Founder Council Warmup
            </div>
            <div className="mt-3 text-[24px] font-semibold tracking-tight text-text-primary">
              一念起，万物生
            </div>
          </div>
        ) : null}

        {messages.map((message) => {
          if (message.role === "user") {
            return (
              <MessageCard
                key={message.id}
                side="right"
                body={
                  <MarkdownContent
                    content={message.body}
                    preserveLineBreaks
                    className="text-[13px] leading-7 text-text-primary"
                  />
                }
                caption={message.meta ?? "You"}
                backgroundClassName="bg-accent-soft shadow-[inset_0_0_0_1px_rgba(50,240,140,0.08)]"
              />
            );
          }

          if (message.role === "skill") {
            return (
              <MessageCard
                key={message.id}
                side="left"
                avatar={
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-info/80 text-[13px] font-bold text-primary-foreground shadow-accent">
                    <Users className="h-4 w-4" />
                  </div>
                }
                title={message.speaker ?? "Founder Council"}
                badge={
                  <span className="rounded-full bg-bg-panel/70 px-2 py-0.5 text-[10px] font-medium text-info ring-1 ring-white/4">
                    {message.speaker === "Founder Council"
                      ? "Roundtable"
                      : "Persona"}
                  </span>
                }
                body={<MarkdownContent content={message.body} />}
                footer={
                  message.skillNames?.length ? (
                    <div className="mt-2 flex flex-wrap gap-2 px-1">
                      {message.skillNames.map((name) => (
                        <span
                          key={`${message.id}-${name}`}
                          className="rounded-full bg-bg-panel/70 px-2 py-0.5 text-[10px] font-medium text-text-secondary ring-1 ring-white/4"
                        >
                          {name}
                        </span>
                      ))}
                    </div>
                  ) : undefined
                }
                backgroundClassName="bg-info/8"
              />
            );
          }

          return (
            <MessageCard
              key={message.id}
              side="left"
              avatar={
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-primary text-[13px] font-bold text-primary-foreground shadow-accent">
                  Y
                </div>
              }
              title="YINIAN"
              badge={
                <span className="rounded-full bg-bg-panel/70 px-2 py-0.5 text-[10px] font-medium text-text-secondary ring-1 ring-white/4">
                  Council Host
                </span>
              }
              body={<MarkdownContent content={message.body} />}
              footer={
                <>
                  <MessageActions
                    content={message.body}
                    llmLabel={message.model ?? "AI"}
                  />
                  {message.project ? (
                    <div className="mt-2 flex flex-wrap gap-2 px-1">
                      <Button
                        type="button"
                        variant="outline"
                        className="h-8 gap-2 border-accent-primary/25 bg-accent-soft/40 text-accent-primary hover:bg-accent-soft"
                        onClick={() => onToggleProject?.(message.project)}
                      >
                        <Folder className="h-3.5 w-3.5" />
                        {expandedProjectId === message.project.id
                          ? "收起项目详情"
                          : "查看项目详情"}
                        {expandedProjectId === message.project.id ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </Button>
                      <div className="flex items-center rounded-full bg-bg-panel/70 px-3 py-1 text-[10px] font-medium text-text-secondary ring-1 ring-white/4">
                        Project ID: {message.project.id}
                      </div>
                      {expandedProjectId === message.project.id ? (
                        <div className="mt-2 w-full rounded-2xl bg-bg-app/80 px-4 py-4 text-[11.5px] ring-1 ring-white/6">
                          {expandedProjectLoading ? (
                            <div className="text-text-secondary">
                              正在加载项目详情...
                            </div>
                          ) : expandedProjectError ? (
                            <div className="text-danger">
                              {expandedProjectError}
                            </div>
                          ) : (
                            <div className="space-y-3">
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <div className="text-[12px] font-semibold text-text-primary">
                                    {expandedProjectDetail?.name ??
                                      message.project.name}
                                  </div>
                                  <div className="mt-1 text-[10px] uppercase tracking-[0.14em] text-text-dim">
                                    对话内项目快照
                                  </div>
                                </div>
                                <div className="rounded-full bg-accent-soft px-2.5 py-1 text-[10px] font-medium text-accent-primary ring-1 ring-accent-primary/15">
                                  {expandedProjectDetail?.status ?? "active"}
                                </div>
                              </div>
                              <div className="grid gap-3 md:grid-cols-2">
                                <InlineInfoBlock
                                  label="项目目录"
                                  value={
                                    expandedProjectDetail?.root ??
                                    message.project.root
                                  }
                                  mono
                                />
                                <InlineInfoBlock
                                  label="运行时目录"
                                  value={
                                    expandedProjectDetail?.workflowRoot ??
                                    message.project.workflowRoot ??
                                    "-"
                                  }
                                  mono
                                />
                                <InlineInfoBlock
                                  label="当前阶段"
                                  value={
                                    expandedProjectDetail?.current_stage ??
                                    "spec"
                                  }
                                />
                                <InlineInfoBlock
                                  label="下一步"
                                  value={
                                    expandedProjectDetail?.next_move ||
                                    "继续在对话中推进 Feature 与后续演化"
                                  }
                                />
                              </div>
                              <div>
                                <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-text-dim">
                                  项目摘要
                                </div>
                                <div className="mt-1 text-[11.5px] leading-6 text-text-secondary">
                                  {expandedProjectDetail?.summary ||
                                    "项目已创建成功，可以继续在当前对话里查看 Bootstrap、Feature 草稿和后续演化入口。"}
                                </div>
                              </div>
                              <div className="grid grid-cols-3 gap-2">
                                <InlineMetric
                                  label="Progress"
                                  value={`${
                                    expandedProjectDetail?.progress ?? 0
                                  }%`}
                                />
                                <InlineMetric
                                  label="Features"
                                  value={String(
                                    expandedProjectDetail?.feature_count
                                      .total ?? 0,
                                  )}
                                />
                                <InlineMetric
                                  label="Active"
                                  value={String(
                                    expandedProjectDetail?.feature_count
                                      .active ?? 0,
                                  )}
                                />
                              </div>
                              <ScaffoldExecutionPlanCard
                                scaffold={expandedProjectDetail?.scaffold}
                                compact
                              />
                            </div>
                          )}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </>
              }
              backgroundClassName="bg-bg-panel/68"
            />
          );
        })}

        {loading ? (
          <div className="flex items-center gap-2 rounded-xl bg-bg-panel/44 px-4 py-3 text-[12px] text-text-muted">
            <div className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-primary animate-pulse" />
              <span className="h-1.5 w-1.5 rounded-full bg-accent-primary/70 animate-pulse [animation-delay:200ms]" />
              <span className="h-1.5 w-1.5 rounded-full bg-accent-primary/50 animate-pulse [animation-delay:400ms]" />
            </div>
            <span>思考中</span>
          </div>
        ) : null}

        {restoring ? (
          <div className="flex items-center gap-2 rounded-xl bg-bg-panel/44 px-4 py-3 text-[12px] text-text-mute">
            <div className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-info animate-pulse" />
              <span className="h-1.5 w-1.5 rounded-full bg-info/70 animate-pulse [animation-delay:200ms]" />
              <span className="h-1.5 w-1.5 rounded-full bg-info/50 animate-pulse [animation-delay:400ms]" />
            </div>
            <span>正在恢复会话...</span>
          </div>
        ) : null}

        {error ? (
          <div className="rounded-xl bg-danger/10 px-4 py-3 text-[12px] text-danger shadow-[inset_0_0_0_1px_rgba(246,90,90,0.2)]">
            <div>{error}</div>
            {errorActions?.length ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {errorActions.map((action) => (
                  <Button
                    key={action.label}
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={action.onClick}
                    disabled={action.disabled}
                    className="rounded-full border-danger/25 bg-danger/5 text-danger hover:bg-danger/10"
                  >
                    {action.label}
                  </Button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
        <div ref={bottomAnchorRef} />
      </div>
    </div>
  );
}

function InlineInfoBlock(input: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="rounded-xl bg-bg-panel/76 px-3 py-3 ring-1 ring-white/4">
      <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-text-dim">
        {input.label}
      </div>
      <div
        className={`mt-1 break-all text-[11.5px] text-text-secondary ${
          input.mono ? "font-mono" : ""
        }`}
      >
        {input.value}
      </div>
    </div>
  );
}

function InlineMetric(input: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-bg-panel/76 px-3 py-3 ring-1 ring-white/4">
      <div className="text-[10px] uppercase tracking-[0.14em] text-text-dim">
        {input.label}
      </div>
      <div className="mt-1 text-[13px] font-semibold text-text-primary">
        {input.value}
      </div>
    </div>
  );
}
