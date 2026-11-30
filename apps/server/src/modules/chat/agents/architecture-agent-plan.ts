import type { ArchitectureAgentOperationPlan } from "@workflow/engine";
import { readRecord } from "../../../shared/value-readers";

export function applyArchitectureAgentOperationPlan(input: {
  state: Record<string, unknown>;
  summary: string;
  risks: string[];
  recommended_next_step: string;
  operation_plan: ArchitectureAgentOperationPlan;
}) {
  const currentDirection = readRecord(input.state.architecture_direction) ?? {};

  return {
    ...input.state,
    architecture_direction: {
      ...currentDirection,
      summary: input.summary,
      system_boundaries: input.operation_plan.system_boundaries,
      module_layout: input.operation_plan.module_layout,
      dependency_rules: input.operation_plan.dependency_rules,
      risks: input.risks,
      operation_kind: input.operation_plan.kind,
      operation_summary: input.operation_plan.summary,
      operation_result: {
        system_boundaries: input.operation_plan.system_boundaries,
        module_layout: input.operation_plan.module_layout,
      },
      recommended_next_step: input.recommended_next_step,
      source: "architecture_agent",
      updated_at: new Date().toISOString(),
    },
  };
}
