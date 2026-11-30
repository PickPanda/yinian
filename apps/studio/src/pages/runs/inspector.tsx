import { InspectorInfoPanel } from "@/components/InspectorInfoPanel";
import type { InspectorComponentProps } from "@/layouts/inspector/types";

export function RunsInspector({
  currentProject,
}: InspectorComponentProps) {
  return (
    <InspectorInfoPanel
      title="Runs"
      summary="这里关注最近执行记录、状态波动和失败痕迹。"
      items={[
        ["Current Project", currentProject?.name ?? "未选择"],
        ["Inspector Mode", "Run timeline"],
        ["Primary Focus", "最近执行 / 失败 / 重试"],
      ]}
    />
  );
}
