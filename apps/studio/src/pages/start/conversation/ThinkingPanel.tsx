import type { ChatThinkingEvent } from "@workflow/protocol";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  FileText,
  LoaderCircle,
  NotebookText,
  Sparkles,
  TerminalSquare,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function ThinkingPanel(input: {
  events: ChatThinkingEvent[];
  visible: boolean;
}) {
  const latestEvent = input.events[input.events.length - 1];
  const activeEvents = input.events.filter(
    (event) => event.status === "active",
  );

  if (!input.visible || !latestEvent) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-accent-primary/15 bg-accent-soft/20 px-4 py-4 shadow-[inset_0_0_0_1px_rgba(50,240,140,0.03)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-primary">
            <Sparkles className="h-3.5 w-3.5" />
            Thinking
          </div>
          <div className="mt-2 text-[13px] font-medium text-text-primary">
            {latestEvent.title}
          </div>
          {latestEvent.summary ? (
            <div className="mt-1 text-[12px] leading-6 text-text-secondary">
              {latestEvent.summary}
            </div>
          ) : null}
        </div>
        <div className="rounded-full border border-accent-primary/15 bg-bg-panel/70 px-2.5 py-1 text-[10px] font-medium text-text-secondary">
          {activeEvents.length > 0 ? "Running" : "Ready"}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-[10px] text-text-dim">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-bg-panel/70 px-2.5 py-1">
          <Clock3 className="h-3 w-3" />
          {input.events.length} steps
        </div>
        {latestEvent.duration_ms ? (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-bg-panel/70 px-2.5 py-1">
            <Clock3 className="h-3 w-3" />
            {formatDuration(latestEvent.duration_ms)}
          </div>
        ) : null}
      </div>
      <div className="mt-4 space-y-3">
        {input.events.map((event, index) => {
          const isLatest = index === input.events.length - 1;
          const Icon = resolveEventIcon(event);

          return (
            <div
              key={event.id}
              className={cn(
                "flex items-start gap-3 text-[11.5px]",
                isLatest ? "text-text-primary" : "text-text-secondary",
              )}
            >
              <div className="flex w-5 shrink-0 justify-center pt-0.5">
                <Icon
                  className={cn(
                    "h-3.5 w-3.5",
                    event.status === "error"
                      ? "text-danger"
                      : isLatest
                        ? "text-accent-primary"
                        : "text-text-dim",
                  )}
                />
              </div>
              <div className="min-w-0 flex-1 rounded-xl border border-white/5 bg-bg-panel/45 px-3 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="font-medium text-text-primary">
                    {event.title}
                  </div>
                  {event.agent_label ? (
                    <span className="rounded-full bg-bg-panel px-2 py-0.5 text-[10px] text-text-dim ring-1 ring-white/6">
                      {event.agent_label}
                    </span>
                  ) : null}
                  {event.duration_ms ? (
                    <span className="text-[10px] text-text-dim">
                      {formatDuration(event.duration_ms)}
                    </span>
                  ) : null}
                </div>
                {event.summary ? (
                  <div className="mt-1 text-[11px] leading-6 text-text-secondary">
                    {event.summary}
                  </div>
                ) : null}
                {event.artifacts.length > 0 ? (
                  <div className="mt-2 space-y-1.5">
                    {event.artifacts.map((artifact, artifactIndex) => (
                      <div
                        key={`${event.id}:${artifact.kind}:${artifact.action}:${artifactIndex}`}
                        className="flex items-start gap-2 rounded-lg bg-bg-panel/75 px-2.5 py-1.5 text-[10.5px] text-text-dim"
                      >
                        <ArtifactIcon
                          kind={artifact.kind}
                          action={artifact.action}
                        />
                        <div className="min-w-0">
                          <span className="font-medium text-text-secondary">
                            {artifact.label}
                          </span>
                          {artifact.value ? `: ${artifact.value}` : ""}
                          {artifact.path ? ` (${artifact.path})` : ""}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function resolveEventIcon(event: ChatThinkingEvent) {
  if (event.status === "error") {
    return AlertTriangle;
  }

  if (event.status === "completed") {
    return CheckCircle2;
  }

  if (event.display_kind === "action") {
    return LoaderCircle;
  }

  if (event.display_kind === "result") {
    return CheckCircle2;
  }

  return Sparkles;
}

function ArtifactIcon(input: {
  kind: ChatThinkingEvent["artifacts"][number]["kind"];
  action: ChatThinkingEvent["artifacts"][number]["action"];
}) {
  if (input.action === "validate") {
    return (
      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-primary" />
    );
  }

  if (input.kind === "file") {
    return <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-text-dim" />;
  }

  if (input.kind === "command") {
    return (
      <TerminalSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-text-dim" />
    );
  }

  return <NotebookText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-text-dim" />;
}

function formatDuration(durationMs: number) {
  if (durationMs < 1000) {
    return `${durationMs}ms`;
  }

  return `${(durationMs / 1000).toFixed(durationMs >= 10_000 ? 0 : 1)}s`;
}
