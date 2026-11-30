import { InspectorInfoPanel } from "@/components/InspectorInfoPanel";
import type { InspectorComponentProps } from "@/layouts/inspector/types";

export function SettingsInspector({
  currentProject,
  workspaceRoot,
}: InspectorComponentProps) {
  return (
    <InspectorInfoPanel
      title="Settings"
      summary="这里处理系统配置与偏好，不混入项目运行信息。"
      items={[
        ["Workspace Root", workspaceRoot ?? "未设置"],
        ["Current Project", currentProject?.name ?? "未选择"],
        ["Primary Focus", "偏好设置 / 环境配置"],
      ]}
    />
  );
}
