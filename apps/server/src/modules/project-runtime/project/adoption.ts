import type { ChatProjectFacts, ProjectInfo } from "@workflow/protocol";
import { readRecord, readStringArray, readTrimmedString } from "@/shared/value-readers";

export function buildProjectAdoption(input: {
  projectFacts?: ChatProjectFacts;
  project?: ProjectInfo;
  state: Record<string, unknown>;
  featureCount: number;
}) {
  const source = input.projectFacts?.project_source;
  const isImported = source === "imported";
  const projectDirection = readRecord(input.state.project_direction);
  const stateAdoption = readRecord(input.state.project_adoption);

  return {
    source: source ?? "unknown",
    status: resolveAdoptionStatus({
      imported: isImported,
      projectExists: input.projectFacts?.project_exists === true,
      featureCount: input.featureCount,
    }),
    project_name:
      input.project?.name ||
      readTrimmedString(input.state.project_name) ||
      readTrimmedString(stateAdoption?.project_name),
    project_root:
      input.projectFacts?.project_root ||
      input.project?.root ||
      readTrimmedString(input.state.project_root),
    project_workflow_root:
      input.project?.workflowRoot ||
      readTrimmedString(input.state.project_workflow_root),
    summary:
      readTrimmedString(stateAdoption?.summary) ||
      readTrimmedString(projectDirection?.summary) ||
      buildAdoptionSummary({
        imported: isImported,
        projectName: input.project?.name,
        featureCount: input.featureCount,
      }),
    suggested_next_step:
      readTrimmedString(stateAdoption?.suggested_next_step) ||
      readTrimmedString(projectDirection?.recommended_next_step) ||
      (isImported
        ? "先完成项目扫描和 backlog 梳理，再决定最优先推进的 Feature。"
        : "当前不是项目接管主场。"),
    known_constraints: readStringArray(stateAdoption?.known_constraints).slice(0, 4),
  };
}

function resolveAdoptionStatus(input: {
  imported: boolean;
  projectExists: boolean;
  featureCount: number;
}) {
  if (!input.imported) {
    return "not_applicable";
  }

  if (!input.projectExists) {
    return "awaiting_binding";
  }

  return input.featureCount > 0 ? "scanned" : "needs_scan";
}

function buildAdoptionSummary(input: {
  imported: boolean;
  projectName?: string;
  featureCount: number;
}) {
  if (!input.imported) {
    return "当前不是导入项目接管场景。";
  }

  if (input.featureCount > 0) {
    return `${input.projectName || "当前项目"} 已完成初步扫描，已经能围绕现有 Feature 进入接管推进。`;
  }

  return `${input.projectName || "当前项目"} 已绑定到会话，但还需要先完成项目扫描和 backlog 建立。`;
}
