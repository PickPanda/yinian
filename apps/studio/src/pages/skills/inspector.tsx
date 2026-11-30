import { InspectorInfoPanel } from "@/components/InspectorInfoPanel";
import type { InspectorComponentProps } from "@/layouts/inspector/types";

export function SkillsInspector({
  currentProject,
  workspaceRoot,
}: InspectorComponentProps) {
  return (
    <InspectorInfoPanel
      title="Skills"
      summary="这里管理工作空间和项目内可用技能，不展示项目运行态细节。"
      items={[
        ["Workspace Root", workspaceRoot ?? "未设置"],
        ["Current Project", currentProject?.name ?? "未选择"],
        ["Primary Focus", "技能注册 / 可用性 / 来源"],
      ]}
    />
  );
}
