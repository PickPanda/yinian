import {
  readRecord,
  readStringArray,
  readTrimmedString,
} from "../parser-utils";

export type EngineeringAgentOperationPlan = {
  kind: "apply_engineering_direction" | "apply_repo_layout";
  summary: string;
  technical_decisions: {
    frontend: string;
    backend: string;
    database: string;
    auth: string;
    deployment: string;
    repo_strategy: string;
  };
  repo_layout: {
    root_structure: string[];
    apps: string[];
    packages: string[];
    notes: string[];
  };
  architecture_rules: string[];
};

export type EngineeringAgentResult = {
  summary: string;
  technical_decisions: EngineeringAgentOperationPlan["technical_decisions"];
  architecture_rules: string[];
  repo_layout: EngineeringAgentOperationPlan["repo_layout"];
  risks: string[];
  operation_plan: EngineeringAgentOperationPlan;
  recommended_next_step: string;
};

export function parseEngineeringAgentResult(value: unknown): EngineeringAgentResult | null {
  const record = readRecord(value);
  if (!record) {
    return null;
  }

  const summary = readTrimmedString(record.summary);
  const recommendedNextStep = readTrimmedString(record.recommended_next_step);
  const technicalDecisions = readTechnicalDecisions(record.technical_decisions);
  const repoLayout = readRepoLayout(record.repo_layout);
  const operationPlan = readOperationPlan(record.operation_plan);

  if (!summary || !recommendedNextStep || !technicalDecisions || !repoLayout || !operationPlan) {
    return null;
  }

  return {
    summary,
    technical_decisions: technicalDecisions,
    architecture_rules: readStringArray(record.architecture_rules),
    repo_layout: repoLayout,
    risks: readStringArray(record.risks),
    operation_plan: operationPlan,
    recommended_next_step: recommendedNextStep,
  };
}

function readOperationPlan(value: unknown): EngineeringAgentOperationPlan | null {
  const record = readRecord(value);
  if (!record) {
    return null;
  }

  const kind =
    record.kind === "apply_engineering_direction" || record.kind === "apply_repo_layout"
      ? record.kind
      : null;
  const summary = readTrimmedString(record.summary);
  const technicalDecisions = readTechnicalDecisions(record.technical_decisions);
  const repoLayout = readRepoLayout(record.repo_layout);

  if (!kind || !summary || !technicalDecisions || !repoLayout) {
    return null;
  }

  return {
    kind,
    summary,
    technical_decisions: technicalDecisions,
    repo_layout: repoLayout,
    architecture_rules: readStringArray(record.architecture_rules),
  };
}

function readTechnicalDecisions(value: unknown) {
  const record = readRecord(value);
  if (!record) {
    return null;
  }

  const frontend = readTrimmedString(record.frontend);
  const backend = readTrimmedString(record.backend);
  const database = readTrimmedString(record.database);
  const auth = readTrimmedString(record.auth);
  const deployment = readTrimmedString(record.deployment);
  const repoStrategy = readTrimmedString(record.repo_strategy);

  if (!frontend || !backend || !database || !auth || !deployment || !repoStrategy) {
    return null;
  }

  return {
    frontend,
    backend,
    database,
    auth,
    deployment,
    repo_strategy: repoStrategy,
  };
}

function readRepoLayout(value: unknown) {
  const record = readRecord(value);
  if (!record) {
    return null;
  }

  return {
    root_structure: readStringArray(record.root_structure),
    apps: readStringArray(record.apps),
    packages: readStringArray(record.packages),
    notes: readStringArray(record.notes),
  };
}
