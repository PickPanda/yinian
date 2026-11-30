/**
 * delegation 回复增强层：
 * 负责把已执行的 delegation 结果整形成当前轮 assistant reply 的补充内容。
 */
import { readRecord, readStringArray, readTrimmedString } from "@/shared/value-readers";
import type { ChatDelegationExecution } from "../orchestration/delegation";

export function enhanceReplyWithDelegation(input: {
  replyMd: string;
  state: Record<string, unknown>;
  delegationExecution: ChatDelegationExecution;
}) {
  const delegationBlock = buildDelegationReplyBlock(input);
  if (!delegationBlock) {
    return input.replyMd;
  }

  const baseReply = input.replyMd.trim();
  if (!baseReply) {
    return delegationBlock;
  }

  return `${baseReply}\n\n${delegationBlock}`;
}

function buildDelegationReplyBlock(input: {
  state: Record<string, unknown>;
  delegationExecution: ChatDelegationExecution;
}) {
  if (
    input.delegationExecution.execution_result?.agent === "product" &&
    input.delegationExecution.node === "product_agent"
  ) {
    return buildProductDelegationReplyBlock(input);
  }

  return (
    buildEngineeringDelegationReplyBlock(input) ||
    buildArchitectureDelegationReplyBlock(input) ||
    buildFeatureDelegationReplyBlock(input) ||
    buildRoundtableDelegationReplyBlock(input) ||
    buildProjectDelegationReplyBlock(input)
  );
}

function buildProductDelegationReplyBlock(input: {
  state: Record<string, unknown>;
  delegationExecution: ChatDelegationExecution;
}) {
  const productDirection = readRecord(input.state.product_direction);
  if (!productDirection) {
    return "";
  }

  const lines = [
    "我补充看了一下产品方向：",
    buildBullet(readTrimmedString(productDirection.summary)),
    buildBullet(formatDecisionLine("产品形态", productDirection.product_shape)),
    buildBullet(
      formatListLine("目标用户", readStringArray(productDirection.target_users))
    ),
    buildBullet(
      formatListLine("核心问题", readStringArray(productDirection.core_problems))
    ),
    buildBullet(
      formatListLine("价值主张", readStringArray(productDirection.value_props))
    ),
    buildBullet(
      formatListLine("MVP 假设", readStringArray(productDirection.mvp_hypothesis))
    ),
    buildBullet(buildNextStepLine(readTrimmedString(productDirection.recommended_next_step))),
  ].filter(Boolean);

  return lines.join("\n");
}

function buildEngineeringDelegationReplyBlock(input: {
  state: Record<string, unknown>;
  delegationExecution: ChatDelegationExecution;
}) {
  if (
    input.delegationExecution.execution_result?.agent !== "engineering" ||
    input.delegationExecution.node !== "engineering_agent"
  ) {
    return "";
  }

  const engineeringDirection = readRecord(input.state.engineering_direction);
  if (!engineeringDirection) {
    return "";
  }

  const technicalDecisions = readRecord(engineeringDirection.technical_decisions);
  const repoLayout = readRecord(engineeringDirection.repo_layout);
  const lines = [
    "我补充看了一下工程方案：",
    buildBullet(readTrimmedString(engineeringDirection.summary)),
    buildBullet(formatDecisionLine("前端", technicalDecisions?.frontend)),
    buildBullet(formatDecisionLine("后端", technicalDecisions?.backend)),
    buildBullet(formatDecisionLine("数据库", technicalDecisions?.database)),
    buildBullet(formatDecisionLine("部署", technicalDecisions?.deployment)),
    buildBullet(
      formatListLine("架构规则", readStringArray(engineeringDirection.architecture_rules))
    ),
    buildBullet(formatListLine("目录布局", readStringArray(repoLayout?.root_structure))),
    buildBullet(
      buildNextStepLine(readTrimmedString(engineeringDirection.recommended_next_step))
    ),
  ].filter(Boolean);

  return lines.join("\n");
}

function buildFeatureDelegationReplyBlock(input: {
  state: Record<string, unknown>;
  delegationExecution: ChatDelegationExecution;
}) {
  if (
    input.delegationExecution.execution_result?.agent !== "feature" ||
    input.delegationExecution.node !== "feature_agent"
  ) {
    return "";
  }

  const featureDirection = readRecord(input.state.feature_direction);
  const featurePriorityResult = readRecord(input.state.feature_prioritization);
  const featureSnapshot = readRecord(input.state.feature_snapshot);
  const featureCandidates = Array.isArray(input.state.feature_candidates)
    ? input.state.feature_candidates
    : [];

  if (!featureDirection && !featurePriorityResult) {
    return "";
  }

  const lines = [
    "我已经结合项目里的真实功能情况做了补充判断：",
    buildBullet(readTrimmedString(featureDirection?.summary)),
    buildBullet(formatDecisionLine("当前重点", featurePriorityResult?.top_feature_title)),
    buildBullet(formatDecisionLine("原因", featurePriorityResult?.top_feature_reason)),
    buildBullet(formatFeatureSnapshotLine(featureSnapshot)),
    buildBullet(formatFeatureCandidateLine(featureCandidates)),
    buildBullet(
      buildNextStepLine(readTrimmedString(featureDirection?.recommended_next_step))
    ),
  ].filter(Boolean);

  return lines.join("\n");
}

function buildArchitectureDelegationReplyBlock(input: {
  state: Record<string, unknown>;
  delegationExecution: ChatDelegationExecution;
}) {
  if (
    input.delegationExecution.execution_result?.agent !== "architecture" ||
    input.delegationExecution.node !== "architecture_agent"
  ) {
    return "";
  }

  const architectureDirection = readRecord(input.state.architecture_direction);
  const moduleLayout = readRecord(architectureDirection?.module_layout);
  if (!architectureDirection) {
    return "";
  }

  const lines = [
    "我补充看了一下整体结构：",
    buildBullet(readTrimmedString(architectureDirection.summary)),
    buildBullet(
      formatListLine(
        "系统边界",
        readStringArray(architectureDirection.system_boundaries)
      )
    ),
    buildBullet(formatListLine("前端布局", readStringArray(moduleLayout?.frontend))),
    buildBullet(formatListLine("服务端布局", readStringArray(moduleLayout?.server))),
    buildBullet(formatListLine("运行时布局", readStringArray(moduleLayout?.runtime))),
    buildBullet(
      formatListLine("依赖规则", readStringArray(architectureDirection.dependency_rules))
    ),
    buildBullet(
      buildNextStepLine(readTrimmedString(architectureDirection.recommended_next_step))
    ),
  ].filter(Boolean);

  return lines.join("\n");
}

function buildRoundtableDelegationReplyBlock(input: {
  state: Record<string, unknown>;
  delegationExecution: ChatDelegationExecution;
}) {
  if (
    input.delegationExecution.execution_result?.agent !== "roundtable" ||
    input.delegationExecution.node !== "roundtable_agent"
  ) {
    return "";
  }

  const roundtableDirection = readRecord(input.state.roundtable_direction);
  if (!roundtableDirection) {
    return "";
  }

  const lines = [
    "我补充整理了一下多方观点：",
    buildBullet(
      formatListLine("参与角色", readStringArray(roundtableDirection.participants))
    ),
    buildBullet(readTrimmedString(roundtableDirection.summary)),
    buildBullet(formatListLine("共识", readStringArray(roundtableDirection.consensus))),
    buildBullet(formatListLine("分歧 / 风险", readStringArray(roundtableDirection.conflicts))),
    buildBullet(
      buildNextStepLine(readTrimmedString(roundtableDirection.recommended_next_step))
    ),
  ].filter(Boolean);

  return lines.join("\n");
}

function buildProjectDelegationReplyBlock(input: {
  state: Record<string, unknown>;
  delegationExecution: ChatDelegationExecution;
}) {
  if (
    input.delegationExecution.execution_result?.agent !== "project" ||
    input.delegationExecution.node !== "project_agent"
  ) {
    return "";
  }

  const projectDirection = readRecord(input.state.project_direction);
  if (!projectDirection) {
    return "";
  }

  const lines = [
    "我补充核对了一下当前项目情况：",
    buildBullet(readTrimmedString(projectDirection.summary)),
    buildBullet(formatDecisionLine("项目状态", projectDirection.project_status)),
    buildBullet(formatDecisionLine("接管状态", projectDirection.adoption_status)),
    buildBullet(
      formatListLine("当前信号", readStringArray(projectDirection.runtime_signals))
    ),
    buildBullet(
      formatListLine("当前重点", readStringArray(projectDirection.governance_focus))
    ),
    buildBullet(formatListLine("主要阻塞", readStringArray(projectDirection.top_blockers))),
    buildBullet(formatDecisionLine("下一步重点", projectDirection.next_iteration_focus)),
    buildBullet(buildNextStepLine(readTrimmedString(projectDirection.recommended_next_step))),
  ].filter(Boolean);

  return lines.join("\n");
}

function buildBullet(value: string, label?: string) {
  const normalized = value.trim();
  if (!normalized) {
    return "";
  }

  return label ? `- ${label}：${normalized}` : `- ${normalized}`;
}

function formatListLine(label: string, items: string[]) {
  const normalized = items.filter((item) => item.trim().length > 0).slice(0, 3);
  if (!normalized.length) {
    return "";
  }

  return `${label}：${normalized.join("；")}`;
}

function formatDecisionLine(label: string, value: unknown) {
  const normalized = readTrimmedString(value);
  if (!normalized) {
    return "";
  }

  return `${label}：${normalized}`;
}

function formatFeatureCandidateLine(value: unknown[]) {
  const titles = value
    .map((item) => {
      const record = readRecord(item);
      return record ? readTrimmedString(record.title) : "";
    })
    .filter((item) => item.length > 0)
    .slice(0, 3);

  if (!titles.length) {
    return "";
  }

  return `相关功能方向：${titles.join("；")}`;
}

function formatFeatureSnapshotLine(value: Record<string, unknown> | undefined) {
  if (!value) {
    return "";
  }

  if (typeof value.total === "number") {
    return `目前项目里共有 ${value.total} 个真实功能项。`;
  }

  return "";
}

function buildNextStepLine(value: string) {
  const normalized = value.trim();
  if (!normalized) {
    return "";
  }

  return `下一步建议：${normalized}`;
}
