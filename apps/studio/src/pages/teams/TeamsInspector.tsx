import { InspectorInfoPanel } from "@/components/InspectorInfoPanel";
import type { InspectorComponentProps } from "@/layouts/inspector/types";

export function TeamsInspector({
  currentProject,
  workspaceRoot,
}: InspectorComponentProps) {
  return (
    <InspectorInfoPanel
      title="Teams"
      summary="这里承载团队或角色信息，保持独立语义。"
      items={[
        ["Workspace Root", workspaceRoot ?? "未设置"],
        ["Current Project", currentProject?.name ?? "未选择"],
        ["Primary Focus", "团队上下文 / 协作视角"],
      ]}
    />
  );
}
