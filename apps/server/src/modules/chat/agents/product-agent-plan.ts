import type { ProductAgentOperationPlan } from "@workflow/engine";
import { readStringArray, readTrimmedString } from "@/shared/value-readers";

export function applyProductAgentOperationPlan(input: {
  state: Record<string, unknown>;
  summary: string;
  recommended_next_step: string;
  operation_plan: ProductAgentOperationPlan;
}) {
  return {
    ...input.state,
    product_shape:
      readTrimmedString(input.state.product_shape) || input.operation_plan.product_shape,
    target_users: mergeStringLists(
      input.state.target_users,
      input.operation_plan.target_users
    ),
    problems: mergeStringLists(input.state.problems, input.operation_plan.problems),
    value_props: mergeStringLists(
      input.state.value_props,
      input.operation_plan.value_props
    ),
    mvp_hypothesis: mergeStringLists(
      input.state.mvp_hypothesis,
      input.operation_plan.mvp_hypothesis
    ),
    risks: mergeStringLists(input.state.risks, input.operation_plan.risks),
    product_direction: {
      summary: input.summary,
      product_shape: input.operation_plan.product_shape,
      target_users: input.operation_plan.target_users,
      core_problems: input.operation_plan.problems,
      value_props: input.operation_plan.value_props,
      mvp_hypothesis: input.operation_plan.mvp_hypothesis,
      risks: input.operation_plan.risks,
      operation_kind: input.operation_plan.kind,
      operation_summary: input.operation_plan.summary,
      operation_result: {
        product_shape: input.operation_plan.product_shape,
        target_users: input.operation_plan.target_users,
        problems: input.operation_plan.problems,
        value_props: input.operation_plan.value_props,
        mvp_hypothesis: input.operation_plan.mvp_hypothesis,
      },
      recommended_next_step: input.recommended_next_step,
      source: "product_agent",
      updated_at: new Date().toISOString(),
    },
  };
}

function mergeStringLists(current: unknown, next: string[]) {
  return Array.from(new Set([...readStringArray(current), ...next])).slice(0, 8);
}
