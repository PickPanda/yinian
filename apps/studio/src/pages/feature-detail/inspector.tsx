import { FeatureInspector } from "@/components/Console";
import { InspectorInfoPanel } from "@/components/InspectorInfoPanel";
import type { InspectorComponentProps } from "@/layouts/inspector/types";

export function FeatureDetailInspector({
  feature,
  selectedStage,
  runs,
}: InspectorComponentProps) {
  if (!feature) {
    return (
      <InspectorInfoPanel
        title="Feature"
        summary="当前还没有加载到 Feature 详情。"
        items={[["Primary Focus", "等待 Feature 详情加载"]]}
      />
    );
  }

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar p-5">
      <FeatureInspector
        feature={feature}
        selectedStage={selectedStage}
        runs={runs}
      />
    </div>
  );
}
