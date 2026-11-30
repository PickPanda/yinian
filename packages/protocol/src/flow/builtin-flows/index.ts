import type { BuiltinFlowId, FlowSpec } from "../flow";
import { DEVELOPMENT_FLOW } from "./development";
import { DESIGN_FLOW } from "./design";
import { RESEARCH_FLOW } from "./research";
import { CONTENT_FLOW } from "./content";

export { DEVELOPMENT_FLOW } from "./development";
export { DESIGN_FLOW } from "./design";
export { RESEARCH_FLOW } from "./research";
export { CONTENT_FLOW } from "./content";

export const BUILTIN_FLOWS = {
  development: DEVELOPMENT_FLOW,
  design: DESIGN_FLOW,
  research: RESEARCH_FLOW,
  content: CONTENT_FLOW
} satisfies Record<BuiltinFlowId, FlowSpec>;

export const BUILTIN_FLOW_LIST = Object.values(BUILTIN_FLOWS);

export function getBuiltinFlow(flowId: BuiltinFlowId): FlowSpec {
  return BUILTIN_FLOWS[flowId];
}

export function getBuiltinFlowStage(flowId: BuiltinFlowId, stageId: string) {
  return BUILTIN_FLOWS[flowId].stages.find((stage) => stage.id === stageId);
}

export function getFirstStageId(flowId: BuiltinFlowId): string {
  const flow = getBuiltinFlow(flowId);
  const firstStage = [...flow.stages].sort((a, b) => a.order - b.order)[0];

  if (!firstStage) {
    throw new Error(`Flow "${flowId}" has no stages`);
  }

  return firstStage.id;
}

export function getNextStageId(flowId: BuiltinFlowId, currentStageId: string) {
  const flow = getBuiltinFlow(flowId);
  const stages = [...flow.stages].sort((a, b) => a.order - b.order);
  const currentIndex = stages.findIndex((stage) => stage.id === currentStageId);

  if (currentIndex === -1) {
    return undefined;
  }

  return stages[currentIndex + 1]?.id;
}