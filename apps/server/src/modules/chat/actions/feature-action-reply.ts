import type {
  commitFeatureCandidates,
  dedupeProjectFeatures,
  readProjectFeatureList,
  updateProjectFeature,
} from "@/modules/project-runtime/feature";
import { readTrimmedString } from "@/shared/value-readers";

export function buildFeatureCommitReply(
  snapshot: Awaited<ReturnType<typeof commitFeatureCandidates>>
) {
  const lines = [
    "已把当前候选 Features 同步到真实项目中。",
    "",
    `- 本次新增：${snapshot.created_count}`,
    `- 已存在跳过：${snapshot.existing_count}`,
    `- 当前 Feature 总数：${snapshot.total}`,
  ];

  if (snapshot.items.length > 0) {
    lines.push("", "当前 Features：");
    for (const item of snapshot.items.slice(0, 6)) {
      lines.push(`- ${item.name}`);
    }
  }

  return lines.join("\n");
}

export function buildFeatureListReply(
  result: Awaited<ReturnType<typeof readProjectFeatureList>>,
  payload?: Record<string, unknown>
) {
  if (isDuplicateOnlyFeatureRead(payload)) {
    return buildFeatureDuplicateCheckReply(result);
  }

  const lines = [`当前项目共有 ${result.total} 个 Feature。`];

  if (result.highlights.length > 0) {
    lines.push("", "重点 Feature：");
    for (const item of result.highlights) {
      lines.push(`- ${item.name}（${item.priority} / ${item.status}）：${item.reason}`);
    }
  }

  if (result.duplicate_groups.length > 0) {
    lines.push("", "发现重复项：");
    for (const group of result.duplicate_groups.slice(0, 5)) {
      lines.push(`- ${group.titles.join(" / ")}`);
    }
  }

  if (result.items.length > 0) {
    lines.push("", "Feature 列表：");
    for (const item of result.items.slice(0, 8)) {
      lines.push(`- ${item.name}（${item.priority} / ${item.status}）`);
    }
  }

  return lines.join("\n");
}

function buildFeatureDuplicateCheckReply(
  result: Awaited<ReturnType<typeof readProjectFeatureList>>
) {
  if (result.duplicate_groups.length === 0) {
    return "我重新核对过了，当前已经没有重复的 Feature。";
  }

  const lines = [`我重新核对了一遍，当前还剩 ${result.duplicate_groups.length} 组重复 Feature：`];

  for (const group of result.duplicate_groups.slice(0, 10)) {
    lines.push(`- ${group.titles.join(" / ")}`);
  }

  return lines.join("\n");
}

export function buildFeatureDedupeReply(
  result: Awaited<ReturnType<typeof dedupeProjectFeatures>>,
  postDedupeList: Awaited<ReturnType<typeof readProjectFeatureList>>
) {
  if (result.duplicate_group_count === 0) {
    return buildFeatureNoDedupeReply(postDedupeList);
  }

  const lines = [
    `已清理 ${result.duplicate_group_count} 组重复 Feature，当前列表已经更干净了。`,
    `- 保留：${result.kept_feature_ids.length}`,
    `- 删除：${result.removed_feature_ids.length}`,
    `- 当前 Feature 总数：${postDedupeList.total}`,
  ];

  if (result.removed_feature_ids.length > 0) {
    lines.push("", "已删除的重复 Feature：");
    for (const featureId of result.removed_feature_ids.slice(0, 8)) {
      lines.push(`- ${featureId}`);
    }
  }

  if (postDedupeList.highlights.length > 0) {
    lines.push("", "现在最值得继续推进的是：");
    for (const item of postDedupeList.highlights.slice(0, 3)) {
      lines.push(`- ${item.name}（${item.priority} / ${item.status}）：${item.reason}`);
    }
  }

  const nextStep = inferNextStepAfterFeatureDedupe(postDedupeList);
  if (nextStep) {
    lines.push("", `下一步建议：${nextStep}`);
  }

  return lines.join("\n");
}

export function buildFeatureUpdateReply(
  result: Awaited<ReturnType<typeof updateProjectFeature>>
) {
  const changed = result.changed_fields.length > 0 ? result.changed_fields.join("、") : "无";

  return [
    `已更新 Feature：${result.feature_name}。`,
    "",
    `- Feature ID：${result.feature_id}`,
    `- 修改字段：${changed}`,
    `- 当前状态：${result.feature.priority} / ${result.feature.status}`,
  ].join("\n");
}

function buildFeatureNoDedupeReply(
  postDedupeList: Awaited<ReturnType<typeof readProjectFeatureList>>
) {
  const lines = ["当前项目里没有发现重复 Feature，不需要清理。"];

  if (postDedupeList.highlights.length > 0) {
    lines.push("", "现在最值得继续推进的是：");
    for (const item of postDedupeList.highlights.slice(0, 3)) {
      lines.push(`- ${item.name}（${item.priority} / ${item.status}）：${item.reason}`);
    }
  }

  const nextStep = inferNextStepAfterFeatureDedupe(postDedupeList);
  if (nextStep) {
    lines.push("", `下一步建议：${nextStep}`);
  }

  return lines.join("\n");
}

function inferNextStepAfterFeatureDedupe(
  result: Awaited<ReturnType<typeof readProjectFeatureList>>
) {
  if (result.duplicate_groups.length > 0) {
    return `还剩 ${result.duplicate_groups.length} 组名称重复项，继续核对后再清理一轮。`;
  }

  const topFeature = result.highlights[0];
  if (topFeature) {
    return `优先把「${topFeature.name}」收成当前主推进项，继续补齐它的目标、范围和验收标准。`;
  }

  if (result.total > 0) {
    return "继续读取并确认优先级最高的 1 到 2 个 Feature，收敛本轮真正要推进的主链路。";
  }

  return "当前列表已经很干净了，可以开始补充下一批真实 Feature。";
}

function isDuplicateOnlyFeatureRead(payload?: Record<string, unknown>) {
  return (
    readTrimmedString(payload?.read_mode) === "duplicates_only" ||
    /重复/.test(
      `${readTrimmedString(payload?.focus_topic)} ${readTrimmedString(
        payload?.expected_outcome
      )}`.trim()
    )
  );
}
