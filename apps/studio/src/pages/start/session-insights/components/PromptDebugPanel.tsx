import type { ChatPromptDebugInfo } from "@/services/client";
import { SessionSectionHeader } from "./SessionSectionHeader";

type PromptDebugPanelProps = {
  debug: ChatPromptDebugInfo;
};

export function PromptDebugPanel({ debug }: PromptDebugPanelProps) {
  const promptStage = debug.prompt_stage ?? debug.stage;
  const rawLlmStage = debug.raw_llm_stage ?? "(missing)";
  const finalStage = debug.final_stage ?? "(missing)";

  return (
    <details className="rounded-3xl bg-bg-card/96 p-4 shadow-card ring-1 ring-white/4">
      <summary className="cursor-pointer list-none">
        <div className="flex items-center justify-between gap-3">
          <SessionSectionHeader
            index="PD"
            title="Prompt Debug"
            emphasis="secondary"
          />
          <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-text-dim">
            开发态
          </span>
        </div>
      </summary>

      <div className="mt-3 space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <DebugFact label="Prompt Stage" value={promptStage} />
          <DebugFact label="Raw LLM Stage" value={rawLlmStage} />
          <DebugFact label="Final Stage" value={finalStage} />
          <DebugFact
            label="Input Chars"
            value={String(debug.input_profile.charCount)}
          />
          <DebugFact
            label="Recent Messages"
            value={String(debug.input_profile.recentMessageCount)}
          />
          <DebugFact
            label="Weak Input"
            value={debug.input_profile.isWeak ? "true" : "false"}
          />
          <DebugFact
            label="State Signals"
            value={debug.input_profile.hasStateSignals ? "true" : "false"}
          />
          <DebugFact
            label="Trimmed Input"
            value={debug.input_profile.trimmedInput || "(empty)"}
          />
        </div>

        <DebugDecisionList
          title="Selected Capabilities"
          items={debug.selected_capabilities}
          emptyLabel="没有命中的 capability"
        />

        <DebugDecisionList
          title="Suppressed Capabilities"
          items={debug.suppressed_capabilities}
          emptyLabel="没有被抑制的 capability"
        />

        <DebugJsonBlock
          title="Prompt Stage Resolution"
          value={debug.prompt_stage_resolution}
        />

        <DebugJsonBlock
          title="Final Stage Resolution"
          value={debug.final_stage_resolution}
        />
      </div>
    </details>
  );
}

function DebugFact(input: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-bg-panel/76 px-3 py-2 ring-1 ring-white/4">
      <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-dim">
        {input.label}
      </div>
      <div className="mt-1 break-all font-mono text-[11.5px] text-text-primary">
        {input.value}
      </div>
    </div>
  );
}

function DebugDecisionList(input: {
  title: string;
  items: ChatPromptDebugInfo["selected_capabilities"];
  emptyLabel: string;
}) {
  return (
    <div className="rounded-2xl bg-bg-panel/50 p-3 ring-1 ring-white/4">
      <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-dim">
        {input.title}
      </div>

      {input.items.length ? (
        <div className="mt-3 space-y-2">
          {input.items.map((item) => (
            <div
              key={`${item.capability}-${item.reason}`}
              className="rounded-xl bg-bg-panel/76 px-3 py-2 ring-1 ring-white/4"
            >
              <div className="font-mono text-[11.5px] text-text-primary">
                {item.capability}
              </div>
              <div className="mt-1 text-[11px] leading-5 text-text-secondary">
                {item.reason}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-3 text-[11px] text-text-secondary">
          {input.emptyLabel}
        </div>
      )}
    </div>
  );
}

function DebugJsonBlock(input: {
  title: string;
  value: Record<string, unknown> | undefined;
}) {
  return (
    <div className="rounded-2xl bg-bg-panel/50 p-3 ring-1 ring-white/4">
      <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-dim">
        {input.title}
      </div>
      <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-words rounded-xl bg-bg-panel/76 px-3 py-2 font-mono text-[11px] leading-5 text-text-primary ring-1 ring-white/4">
        {input.value ? JSON.stringify(input.value, null, 2) : "(missing)"}
      </pre>
    </div>
  );
}
