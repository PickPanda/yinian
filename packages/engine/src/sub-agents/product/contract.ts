import {
  readRecord,
  readStringArray,
  readTrimmedString,
} from "../parser-utils";

export type ProductAgentOperationPlan = {
  kind: "apply_product_direction" | "refine_mvp_scope";
  summary: string;
  product_shape: string;
  target_users: string[];
  problems: string[];
  value_props: string[];
  mvp_hypothesis: string[];
  risks: string[];
};

export type ProductAgentResult = {
  summary: string;
  product_shape: string;
  target_users: string[];
  problems: string[];
  value_props: string[];
  mvp_hypothesis: string[];
  risks: string[];
  operation_plan: ProductAgentOperationPlan;
  recommended_next_step: string;
};

export function parseProductAgentResult(value: unknown): ProductAgentResult | null {
  const record = readRecord(value);
  if (!record) {
    return null;
  }

  const summary = readTrimmedString(record.summary);
  const recommendedNextStep = readTrimmedString(record.recommended_next_step);
  const operationPlan = readOperationPlan(record.operation_plan);

  if (!summary || !recommendedNextStep || !operationPlan) {
    return null;
  }

  return {
    summary,
    product_shape: readTrimmedString(record.product_shape),
    target_users: readStringArray(record.target_users),
    problems: readStringArray(record.problems),
    value_props: readStringArray(record.value_props),
    mvp_hypothesis: readStringArray(record.mvp_hypothesis),
    risks: readStringArray(record.risks),
    operation_plan: operationPlan,
    recommended_next_step: recommendedNextStep,
  };
}

function readOperationPlan(value: unknown): ProductAgentOperationPlan | null {
  const record = readRecord(value);
  if (!record) {
    return null;
  }

  const kind =
    record.kind === "apply_product_direction" || record.kind === "refine_mvp_scope"
      ? record.kind
      : null;
  const summary = readTrimmedString(record.summary);
  const productShape = readTrimmedString(record.product_shape);

  if (!kind || !summary || !productShape) {
    return null;
  }

  return {
    kind,
    summary,
    product_shape: productShape,
    target_users: readStringArray(record.target_users),
    problems: readStringArray(record.problems),
    value_props: readStringArray(record.value_props),
    mvp_hypothesis: readStringArray(record.mvp_hypothesis),
    risks: readStringArray(record.risks),
  };
}
