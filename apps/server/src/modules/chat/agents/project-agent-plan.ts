import type { ProjectAgentOperationPlan } from "@workflow/engine";
import { readRecord, readTrimmedString } from "../../../shared/value-readers";

export function applyProjectAgentOperationPlan(input: {
  state: Record<string, unknown>;
  summary: string;
  project_status: string;
  adoption_status: string;
  runtime_signals: string[];
  governance_focus: string[];
  top_blockers: string[];
  recommended_next_step: string;
  operation_plan: ProjectAgentOperationPlan;
}) {
  const currentDirection = readRecord(input.state.project_direction) ?? {};
  const nextIterationFocus =
    input.operation_plan.next_iteration_focus ||
    readTrimmedString(currentDirection.next_iteration_focus) ||
    input.recommended_next_step;
  const effectiveAdoptionStatus =
    input.operation_plan.adoption_status || input.adoption_status;

  return {
    ...input.state,
    top_blockers:
      input.operation_plan.top_blockers.length > 0
        ? input.operation_plan.top_blockers
        : input.top_blockers,
    next_iteration_focus: nextIterationFocus,
    project_direction: {
      ...currentDirection,
      summary: input.summary,
      project_status: input.project_status,
      adoption_status: effectiveAdoptionStatus,
      runtime_signals: input.runtime_signals,
      governance_focus:
        input.operation_plan.governance_focus.length > 0
          ? input.operation_plan.governance_focus
          : input.governance_focus,
      top_blockers:
        input.operation_plan.top_blockers.length > 0
          ? input.operation_plan.top_blockers
          : input.top_blockers,
      next_iteration_focus: nextIterationFocus,
      operation_kind: input.operation_plan.kind,
      operation_summary: input.operation_plan.summary,
      operation_result: {
        governance_focus: input.operation_plan.governance_focus,
        top_blockers: input.operation_plan.top_blockers,
        next_iteration_focus: nextIterationFocus,
        adoption_status: effectiveAdoptionStatus,
      },
      recommended_next_step: input.recommended_next_step,
      source: "project_agent",
      updated_at: new Date().toISOString(),
    },
  };
}
