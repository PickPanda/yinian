import {
  readRecord,
  readStringArray,
  readTrimmedString,
} from "../parser-utils";

export type ArchitectureAgentOperationPlan = {
  kind: "apply_architecture_direction" | "align_module_layout";
  summary: string;
  system_boundaries: string[];
  module_layout: {
    frontend: string[];
    server: string[];
    runtime: string[];
  };
  dependency_rules: string[];
};

export type ArchitectureAgentResult = {
  summary: string;
  system_boundaries: string[];
  module_layout: ArchitectureAgentOperationPlan["module_layout"];
  dependency_rules: string[];
  risks: string[];
  operation_plan: ArchitectureAgentOperationPlan;
  recommended_next_step: string;
};

export function parseArchitectureAgentResult(value: unknown): ArchitectureAgentResult | null {
  const record = readRecord(value);
  if (!record) {
    return null;
  }

  const summary = readTrimmedString(record.summary);
  const recommendedNextStep = readTrimmedString(record.recommended_next_step);
  const moduleLayout = readModuleLayout(record.module_layout);
  const operationPlan = readOperationPlan(record.operation_plan);

  if (!summary || !recommendedNextStep || !moduleLayout || !operationPlan) {
    return null;
  }

  return {
    summary,
    system_boundaries: readStringArray(record.system_boundaries),
    module_layout: moduleLayout,
    dependency_rules: readStringArray(record.dependency_rules),
    risks: readStringArray(record.risks),
    operation_plan: operationPlan,
    recommended_next_step: recommendedNextStep,
  };
}

function readOperationPlan(value: unknown): ArchitectureAgentOperationPlan | null {
  const record = readRecord(value);
  if (!record) {
    return null;
  }

  const kind =
    record.kind === "apply_architecture_direction" || record.kind === "align_module_layout"
      ? record.kind
      : null;
  const summary = readTrimmedString(record.summary);
  const moduleLayout = readModuleLayout(record.module_layout);

  if (!kind || !summary || !moduleLayout) {
    return null;
  }

  return {
    kind,
    summary,
    system_boundaries: readStringArray(record.system_boundaries),
    module_layout: moduleLayout,
    dependency_rules: readStringArray(record.dependency_rules),
  };
}

function readModuleLayout(value: unknown) {
  const record = readRecord(value);
  if (!record) {
    return null;
  }

  return {
    frontend: readStringArray(record.frontend),
    server: readStringArray(record.server),
    runtime: readStringArray(record.runtime),
  };
}
