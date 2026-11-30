import { InspectorInfoPanel } from "@/components/InspectorInfoPanel";
import type { InspectorComponentProps } from "@/layouts/inspector/types";

export function ProjectsInspector({
  currentProject,
  workspaceRoot,
}: InspectorComponentProps) {
  return (
    <InspectorInfoPanel
      title="Projects"
      summary="这里是项目清单与进入入口，帮助你从工作空间切换到具体项目。"
      items={[
        ["Workspace Root", workspaceRoot ?? "未设置"],
        ["Current Project", currentProject?.name ?? "未选择"],
        ["Primary Focus", "项目列表 / 选择 / 进入详情"],
      ]}
    />
  );
}
