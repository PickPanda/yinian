import {
  readRecord,
  readStringArray,
  readTrimmedString,
} from "../parser-utils";

export type ProjectAgentOperationPlan = {
  kind: "sync_project_governance" | "sync_adoption_status";
  summary: string;
  governance_focus: string[];
  top_blockers: string[];
  next_iteration_focus?: string;
  adoption_status?: string;
};

export type ProjectAgentResult = {
  summary: string;
  project_status: string;
  adoption_status: string;
  runtime_signals: string[];
  governance_focus: string[];
  top_blockers: string[];
  operation_plan: ProjectAgentOperationPlan;
  recommended_next_step: string;
};

export function parseProjectAgentResult(value: unknown): ProjectAgentResult | null {
  const record = readRecord(value);
  if (!record) {
    return null;
  }

  const summary = readTrimmedString(record.summary);
  const projectStatus = readTrimmedString(record.project_status);
  const adoptionStatus = readTrimmedString(record.adoption_status);
  const recommendedNextStep = readTrimmedString(record.recommended_next_step);
  const operationPlan = readProjectOperationPlan(record.operation_plan);

  if (!summary || !projectStatus || !adoptionStatus || !recommendedNextStep || !operationPlan) {
    return null;
  }

  return {
    summary,
    project_status: projectStatus,
    adoption_status: adoptionStatus,
    runtime_signals: readStringArray(record.runtime_signals),
    governance_focus: readStringArray(record.governance_focus),
    top_blockers: readStringArray(record.top_blockers),
    operation_plan: operationPlan,
    recommended_next_step: recommendedNextStep,
  };
}

function readProjectOperationPlan(value: unknown): ProjectAgentOperationPlan | null {
  const record = readRecord(value);
  if (!record) {
    return null;
  }

  const kind =
    record.kind === "sync_project_governance" || record.kind === "sync_adoption_status"
      ? record.kind
      : null;
  const summary = readTrimmedString(record.summary);

  if (!kind || !summary) {
    return null;
  }

  return {
    kind,
    summary,
    governance_focus: readStringArray(record.governance_focus),
    top_blockers: readStringArray(record.top_blockers),
    next_iteration_focus: readTrimmedString(record.next_iteration_focus) || undefined,
    adoption_status: readTrimmedString(record.adoption_status) || undefined,
  };
}
