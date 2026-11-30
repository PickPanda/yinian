import { InspectorInfoPanel } from "@/components/InspectorInfoPanel";
import type { InspectorComponentProps } from "@/layouts/inspector/types";

export function WorkspaceInspector({
  currentProject,
  workspaceRoot,
}: InspectorComponentProps) {
  return (
    <InspectorInfoPanel
      title="Workspace"
      summary="全局工作台视角，先看整个工作空间，再决定进入哪个项目。"
      items={[
        ["Workspace Root", workspaceRoot ?? "未设置"],
        ["Current Project", currentProject?.name ?? "未选择"],
        ["Focus", "项目总览 / 全局阻塞 / 今日优先项"],
      ]}
    />
  );
}
