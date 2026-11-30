import { createFileRoute } from "@tanstack/react-router";
import { FeatureDetailPage } from "@/pages/feature-detail";
import { FeatureDetailInspector } from "@/pages/feature-detail/inspector";

export const Route = createFileRoute("/features/$featureId")({
  beforeLoad: () => ({
    inspector: FeatureDetailInspector,
  }),
  component: FeatureDetailPage,
});
