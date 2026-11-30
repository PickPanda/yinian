import { InspectorInfoPanel } from "@/components/InspectorInfoPanel";
import type { InspectorComponentProps } from "@/layouts/inspector/types";

export function FeaturesInspector({
  currentProject,
}: InspectorComponentProps) {
  return (
    <InspectorInfoPanel
      title="Features"
      summary="这里看当前项目的 backlog 与推进节奏，不展开单个 Feature 的运行细节。"
      items={[
        ["Current Project", currentProject?.name ?? "未选择"],
        ["Inspector Mode", "Feature workspace overview"],
        ["Primary Focus", "列表 / 分组 / 下一步推进"],
      ]}
    />
  );
}
