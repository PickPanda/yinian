export type RoundtableSynthesisOperationPlan = {
  kind: "apply_roundtable_direction" | "resolve_roundtable_focus";
  summary: string;
  participants: string[];
  consensus: string[];
  conflicts: string[];
};

export function applyRoundtableSynthesisPlan(input: {
  state: Record<string, unknown>;
  summary: string;
  recommended_next_step: string;
  operation_plan: RoundtableSynthesisOperationPlan;
}) {
  return {
    ...input.state,
    roundtable_direction: {
      participants: input.operation_plan.participants,
      summary: input.summary,
      consensus: input.operation_plan.consensus,
      conflicts: input.operation_plan.conflicts,
      operation_kind: input.operation_plan.kind,
      operation_summary: input.operation_plan.summary,
      operation_result: {
        participants: input.operation_plan.participants,
        consensus: input.operation_plan.consensus,
        conflicts: input.operation_plan.conflicts,
      },
      recommended_next_step: input.recommended_next_step,
      source: "roundtable_agent",
      updated_at: new Date().toISOString(),
    },
  };
}
