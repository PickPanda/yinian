import * as React from "react";
import { Link, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Folder, FolderGit2, LayoutDashboard } from "lucide-react";
import { ScaffoldExecutionPlanCard } from "@/components/project/ScaffoldExecutionPlanCard";
import { api } from "@/services/client";
import { useProjectStore } from "@/store/project";
import { Badge, Button, Card } from "@/uix";

export function ProjectDetailPage() {
  const { projectId } = useParams({ from: "/projects/$projectId" });
  const currentProject = useProjectStore((state) => state.currentProject);
  const setCurrentProject = useProjectStore((state) => state.setCurrentProject);

  const projectsQuery = useQuery({
    queryKey: ["projects"],
    queryFn: () => api.projects(),
  });

  const projectFromRegistry = React.useMemo(
    () =>
      projectsQuery.data?.projects.find(
        (project) => project.id === projectId,
      ) ?? null,
    [projectId, projectsQuery.data?.projects],
  );

  const projectQuery = useQuery({
    queryKey: ["project", projectFromRegistry?.root],
    queryFn: () => api.project({ root: projectFromRegistry?.root }),
    enabled: Boolean(projectFromRegistry?.root),
  });

  const project = projectQuery.data ?? projectFromRegistry ?? null;
  const scaffoldDetail = projectQuery.data?.scaffold ?? null;

  React.useEffect(() => {
    if (!project) {
      return;
    }

    if (
      currentProject?.id === project.id &&
      currentProject.root === project.root
    ) {
      return;
    }

    setCurrentProject(project);
  }, [currentProject?.id, currentProject?.root, project, setCurrentProject]);

  if (projectsQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-24 text-sm text-text-secondary">
        正在加载项目详情...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="w-16 h-16 rounded-full bg-bg-panel flex items-center justify-center mb-6">
          <Folder className="w-8 h-8 text-text-disabled" />
        </div>
        <h2 className="text-2xl font-bold text-text-primary">未找到项目</h2>
        <p className="mt-2 max-w-md text-text-muted">
          找不到 ID 为 `{projectId}` 的项目。它可能还未注册，或已被移动。
        </p>
        <Link to="/projects" className="mt-8">
          <Button className="bg-accent-primary hover:bg-accent-primary-hover shadow-accent">
            返回项目列表
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="bg-bg-panel border-border-soft">
              Project Detail
            </Badge>
            <Badge
              variant="outline"
              className="bg-accent-soft text-accent-primary border-accent-primary/20"
            >
              {project.status}
            </Badge>
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-text-primary">
            {project.name}
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            项目已从对话流程落地。这里是进入 Dashboard、Features 与后续 Agent
            演化的起点。
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/dashboard">
            <Button className="gap-2 bg-accent-primary hover:bg-accent-primary-hover shadow-accent">
              <LayoutDashboard className="h-4 w-4" />
              打开 Dashboard
            </Button>
          </Link>
          <Link to="/features">
            <Button
              variant="outline"
              className="gap-2 border-border-soft bg-bg-panel/60"
            >
              查看 Features
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.9fr)]">
        <Card className="p-6 bg-bg-panel border-border-soft">
          <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-dim">
            项目概览
          </div>
          <div className="mt-4 space-y-4">
            <div>
              <div className="text-xs font-semibold text-text-primary">
                Summary
              </div>
              <div className="mt-1 text-sm leading-6 text-text-secondary">
                {project.summary || "暂无摘要"}
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold text-text-primary">
                Next Move
              </div>
              <div className="mt-1 text-sm leading-6 text-text-secondary">
                {project.next_move || "尚未定义下一步"}
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold text-text-primary">
                Goals
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {project.goals.length ? (
                  project.goals.map((goal) => (
                    <span
                      key={goal}
                      className="rounded-full bg-bg-app px-3 py-1 text-[11px] text-text-secondary ring-1 ring-white/6"
                    >
                      {goal}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-text-muted">暂无目标条目</span>
                )}
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-6 bg-bg-panel border-border-soft">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-text-dim">
            <FolderGit2 className="h-4 w-4" />
            运行时信息
          </div>
          <div className="mt-4 space-y-4 text-sm">
            <div>
              <div className="text-xs font-semibold text-text-primary">
                Project ID
              </div>
              <div className="mt-1 font-mono text-text-secondary">
                {project.id}
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold text-text-primary">
                Project Root
              </div>
              <div className="mt-1 break-all font-mono text-text-secondary">
                {project.root}
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold text-text-primary">
                Runtime Root
              </div>
              <div className="mt-1 break-all font-mono text-text-secondary">
                {project.workflowRoot}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="rounded-2xl bg-bg-app p-4">
                <div className="text-[10px] uppercase tracking-wider text-text-disabled">
                  Progress
                </div>
                <div className="mt-2 text-2xl font-bold text-text-primary">
                  {project.progress}%
                </div>
              </div>
              <div className="rounded-2xl bg-bg-app p-4">
                <div className="text-[10px] uppercase tracking-wider text-text-disabled">
                  Features
                </div>
                <div className="mt-2 text-2xl font-bold text-text-primary">
                  {project.feature_count.total}
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <ScaffoldExecutionPlanCard scaffold={scaffoldDetail} />
    </div>
  );
}
