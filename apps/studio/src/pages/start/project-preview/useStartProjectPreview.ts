import * as React from "react";
import { api, type ProjectDetailResponse } from "@/services/client";
import { buildProjectStoreSnapshot } from "../utils/liveStage";
import type { ConversationMessage } from "../conversation";

export function useStartProjectPreview(input: {
  setCurrentProject: (project: ProjectDetailResponse) => void;
}) {
  const { setCurrentProject } = input;
  const [expandedProjectId, setExpandedProjectId] = React.useState<
    string | null
  >(null);
  const [expandedProjectDetail, setExpandedProjectDetail] =
    React.useState<ProjectDetailResponse | null>(null);
  const [expandedProjectLoading, setExpandedProjectLoading] =
    React.useState(false);
  const [expandedProjectError, setExpandedProjectError] = React.useState("");

  const resetProjectPreview = React.useCallback(() => {
    setExpandedProjectId(null);
    setExpandedProjectDetail(null);
    setExpandedProjectLoading(false);
    setExpandedProjectError("");
  }, []);

  const openProjectDetail = React.useCallback(
    async (project: ConversationMessage["project"]) => {
      if (!project) {
        return;
      }

      if (expandedProjectId === project.id) {
        resetProjectPreview();
        return;
      }

      setCurrentProject(buildProjectStoreSnapshot(project));
      setExpandedProjectId(project.id);
      setExpandedProjectDetail(null);
      setExpandedProjectLoading(true);
      setExpandedProjectError("");

      try {
        const projectDetail = await api.project({
          root: project.root,
        });
        setExpandedProjectDetail(projectDetail);
      } catch (err) {
        const message = err instanceof Error ? err.message : "加载项目详情失败";
        setExpandedProjectError(message);
      } finally {
        setExpandedProjectLoading(false);
      }
    },
    [expandedProjectId, resetProjectPreview, setCurrentProject],
  );

  return {
    expandedProjectId,
    setExpandedProjectId,
    expandedProjectDetail,
    setExpandedProjectDetail,
    expandedProjectLoading,
    setExpandedProjectLoading,
    expandedProjectError,
    setExpandedProjectError,
    resetProjectPreview,
    openProjectDetail,
  };
}
