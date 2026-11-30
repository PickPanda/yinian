import type { EngineeringAgentOperationPlan } from "@workflow/engine";
import { readRecord, readStringArray, readTrimmedString } from "../../../shared/value-readers";

export function applyEngineeringAgentOperationPlan(input: {
  state: Record<string, unknown>;
  summary: string;
  risks: string[];
  recommended_next_step: string;
  operation_plan: EngineeringAgentOperationPlan;
}) {
  const currentTechnicalDecisions = readRecord(input.state.technical_decisions) ?? {};
  const currentRepoLayout = readRecord(input.state.repo_layout) ?? {};

  return {
    ...input.state,
    technical_decisions: {
      ...currentTechnicalDecisions,
      frontend:
        readTrimmedString(currentTechnicalDecisions.frontend) ||
        input.operation_plan.technical_decisions.frontend,
      backend:
        readTrimmedString(currentTechnicalDecisions.backend) ||
        input.operation_plan.technical_decisions.backend,
      database:
        readTrimmedString(currentTechnicalDecisions.database) ||
        input.operation_plan.technical_decisions.database,
      auth:
        readTrimmedString(currentTechnicalDecisions.auth) ||
        input.operation_plan.technical_decisions.auth,
      deployment:
        readTrimmedString(currentTechnicalDecisions.deployment) ||
        input.operation_plan.technical_decisions.deployment,
      repo_strategy:
        readTrimmedString(currentTechnicalDecisions.repo_strategy) ||
        input.operation_plan.technical_decisions.repo_strategy,
    },
    repo_layout: {
      root_structure: mergeStringLists(
        currentRepoLayout.root_structure,
        input.operation_plan.repo_layout.root_structure
      ),
      apps: mergeStringLists(currentRepoLayout.apps, input.operation_plan.repo_layout.apps),
      packages: mergeStringLists(
        currentRepoLayout.packages,
        input.operation_plan.repo_layout.packages
      ),
      notes: mergeStringLists(currentRepoLayout.notes, input.operation_plan.repo_layout.notes),
    },
    engineering_direction: {
      summary: input.summary,
      technical_decisions: input.operation_plan.technical_decisions,
      architecture_rules: input.operation_plan.architecture_rules,
      repo_layout: input.operation_plan.repo_layout,
      risks: input.risks,
      operation_kind: input.operation_plan.kind,
      operation_summary: input.operation_plan.summary,
      operation_result: {
        technical_decisions: input.operation_plan.technical_decisions,
        repo_layout: input.operation_plan.repo_layout,
      },
      recommended_next_step: input.recommended_next_step,
      source: "engineering_agent",
      updated_at: new Date().toISOString(),
    },
  };
}

function mergeStringLists(current: unknown, next: string[]) {
  return Array.from(new Set([...readStringArray(current), ...next])).slice(0, 8);
}
