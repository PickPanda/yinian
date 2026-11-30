import {
  createFileRoute,
  Outlet,
  useRouterState,
} from "@tanstack/react-router";
import { FeaturesPage } from "@/pages/features";
import { FeaturesInspector } from "@/pages/features/inspector";

export const Route = createFileRoute("/features")({
  beforeLoad: () => ({
    inspector: FeaturesInspector,
  }),
  component: FeaturesLayout,
});

function FeaturesLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  if (pathname === "/features") return <FeaturesPage />;
  return <Outlet />;
}
