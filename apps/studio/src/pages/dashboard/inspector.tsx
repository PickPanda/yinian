import { InspectorInfoPanel } from "@/components/InspectorInfoPanel";
import type { InspectorComponentProps } from "@/layouts/inspector/types";

export function DashboardInspector({
  currentProject,
}: InspectorComponentProps) {
  return (
    <InspectorInfoPanel
      title="Dashboard"
      summary="这里是单项目概览，聚焦当前项目内部的推进状态。"
      items={[
        ["Current Project", currentProject?.name ?? "未选择"],
        ["Inspector Mode", "Project overview"],
        ["Primary Focus", "feature 分布 / 近期运行 / 项目健康度"],
      ]}
    />
  );
}
