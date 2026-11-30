import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/client";
import { Badge } from "@/uix";
import { Card } from "@/uix";
import { Button } from "@/uix";
import { 
  ChevronRight, 
  Circle, 
  History, 
  Puzzle, 
  Clock,
  ArrowRight,
  Folder
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useProjectStore } from "@/store/project";
import { formatProjectName } from "@/lib/utils";

export function DashboardPage() {
  const { currentProject } = useProjectStore();
  const featureId = currentProject?.name;

  const dashboardQuery = useQuery({
    queryKey: ["dashboard", featureId],
    queryFn: () => api.dashboard({ featureId }),
    enabled: !!featureId,
  });

  const projectQuery = useQuery({
    queryKey: ["project", featureId],
    queryFn: () => api.project({ featureId }),
    enabled: !!featureId,
  });

  const featuresQuery = useQuery({
    queryKey: ["features", featureId],
    queryFn: () => api.features({ featureId }),
    enabled: !!featureId,
  });

  const dashboard = dashboardQuery.data;
  const project = projectQuery.data;
  const features = featuresQuery.data?.features || [];

  if (!featureId) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="w-16 h-16 rounded-full bg-bg-panel flex items-center justify-center mb-6">
          <Folder className="w-8 h-8 text-text-disabled" />
        </div>
        <h2 className="text-2xl font-bold text-text-primary">No Project Selected</h2>
        <p className="text-text-muted mt-2 max-w-md">
          Please select a project from the project list to view its dashboard and manage features.
        </p>
        <Link to="/projects" className="mt-8">
          <Button className="bg-accent-primary hover:bg-accent-primary-hover shadow-accent">
            Go to Projects
          </Button>
        </Link>
      </div>
    );
  }

  const stageDistribution = [
    { label: "changelog", color: "bg-blue-500", key: "changelog" },
    { label: "change-report", color: "bg-orange-500", key: "change-report" },
    { label: "build", color: "bg-green-500", key: "build" },
    { label: "review", color: "bg-purple-500", key: "review" },
    { label: "tester", color: "bg-yellow-500", key: "tester" },
    { label: "debug", color: "bg-red-500", key: "debug" },
  ];

  return (
    <div className="space-y-10 mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-text-primary">Dashboard</h1>
          <p className="text-text-muted mt-2 text-lg">Project overview and workflow health.</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1 bg-accent-soft border border-accent-primary/20 rounded-full">
          <div className="w-1.5 h-1.5 rounded-full bg-accent-primary animate-pulse"></div>
          <span className="text-xs font-bold text-accent-primary uppercase tracking-widest">Live</span>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6 bg-bg-panel border-border-soft shadow-sm hover:shadow-md transition-shadow">
          <div className="text-[10px] font-bold text-text-disabled uppercase tracking-widest mb-3">Project</div>
          <div className="text-2xl font-bold text-text-primary truncate mb-1">
            {formatProjectName(project?.name ?? "") || "Workflow Engine"}
          </div>
          <div className="text-[10px] text-text-disabled font-mono truncate">{project?.root || "/Users/panda/code/workflow-engine"}</div>
        </Card>

        <Card className="p-6 bg-bg-panel border-border-soft shadow-sm hover:shadow-md transition-shadow">
          <div className="text-[10px] font-bold text-text-disabled uppercase tracking-widest mb-3">Features</div>
          <div className="flex items-baseline gap-2">
            <div className="text-4xl font-bold text-text-primary">{dashboard?.summary?.totalFeatures ?? 8}</div>
            <div className="text-[10px] text-text-disabled font-medium">Total features</div>
          </div>
        </Card>

        <Card className="p-6 bg-bg-panel border-border-soft shadow-sm hover:shadow-md transition-shadow">
          <div className="text-[10px] font-bold text-text-disabled uppercase tracking-widest mb-3">Blocked</div>
          <div className="flex items-baseline gap-2">
            <div className="text-4xl font-bold text-danger">{dashboard?.summary?.blockedFeatures ?? 1}</div>
            <div className="text-[10px] text-text-disabled font-medium">1 blocked</div>
          </div>
        </Card>

        <Card className="p-6 bg-bg-panel border-border-soft shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="text-[10px] font-bold text-text-disabled uppercase tracking-widest mb-3">Latest Runs</div>
          <div className="flex items-baseline gap-2">
            <div className="text-4xl font-bold text-accent-primary">{dashboard?.recentRuns?.length ?? 6}</div>
            <div className="text-[10px] text-text-disabled font-medium">In last 24h</div>
          </div>
          {/* SVG Sparkline */}
          <div className="absolute bottom-6 right-6 h-8 w-24">
            <svg viewBox="0 0 100 40" className="w-full h-full overflow-visible">
              <path
                d="M 0 35 Q 15 35, 25 20 T 45 25 T 65 10 T 85 20 T 100 5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                className="text-danger/60"
              />
            </svg>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column - Features Table */}
        <div className="lg:col-span-8 space-y-6">
          <Card className="bg-bg-panel border-border-soft overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-border-soft bg-bg-panel/50 flex items-center justify-between">
              <h3 className="text-[11px] font-bold text-text-primary uppercase tracking-widest flex items-center gap-2">
                <Puzzle className="w-3.5 h-3.5 text-accent-primary" />
                Features
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border-soft bg-bg-panel/30">
                    <th className="px-6 py-3 text-[10px] font-bold text-text-disabled uppercase tracking-wider">Feature</th>
                    <th className="px-6 py-3 text-[10px] font-bold text-text-disabled uppercase tracking-wider">Current Stage</th>
                    <th className="px-6 py-3 text-[10px] font-bold text-text-disabled uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-[10px] font-bold text-text-disabled uppercase tracking-wider">Updated</th>
                    <th className="px-6 py-3 text-[10px] font-bold text-text-disabled uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-soft">
                  {features.map((feature: any) => (
                    <tr key={feature.featureId} className="hover:bg-bg-hover transition-colors group">
                      <td className="px-6 py-4">
                        <div className="text-sm font-bold text-text-primary group-hover:text-accent-primary transition-colors">{feature.featureId}</div>
                        <div className="text-[10px] text-text-disabled mt-0.5">{feature.title || "Module description"}</div>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant="outline" className="bg-success-soft/20 text-success border-success/20 text-[10px] font-bold uppercase px-2 py-0">
                          {feature.currentStage}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Circle className={`w-1.5 h-1.5 fill-current ${
                            feature.status === 'active' || feature.status === 'success' ? 'text-success' : 
                            feature.status === 'running' ? 'text-orange-500' : 
                            feature.status === 'pending' ? 'text-blue-500' :
                            'text-danger'
                          }`} />
                          <span className="text-[11px] font-medium text-text-secondary capitalize">{feature.status}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-[11px] text-text-disabled font-medium">
                        {feature.updatedAt ? "2m ago" : "-"}
                      </td>
                      <td className="px-6 py-4">
                        <Link 
                          to="/features/$featureId" 
                          params={{ featureId: feature.featureId }}
                          className="p-1 hover:bg-bg-panel rounded-md transition-colors block w-fit"
                        >
                          <ChevronRight className="w-4 h-4 text-text-disabled group-hover:text-accent-primary" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-6 py-3 border-t border-border-soft bg-bg-panel/30 flex justify-end">
              <Link to="/features" className="text-[10px] font-bold text-text-muted hover:text-accent-primary flex items-center gap-1.5 transition-colors group">
                View all features
                <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </Card>
        </div>

        {/* Right Column - Side Panels */}
        <div className="lg:col-span-4 space-y-8">
          {/* Stage Distribution */}
          <Card className="bg-bg-panel border-border-soft overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-border-soft bg-bg-panel/50">
              <h3 className="text-[11px] font-bold text-text-primary uppercase tracking-widest flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-accent-primary" />
                Stage Distribution
              </h3>
            </div>
            <div className="p-6 space-y-5">
              {stageDistribution.map((stage) => {
                const count = dashboard?.stageCounts?.[stage.key] || 0;
                const percentage = dashboard?.summary?.totalFeatures ? (count / dashboard.summary.totalFeatures) * 100 : 0;
                return (
                  <div key={stage.key} className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-medium">
                      <span className="text-text-secondary capitalize">{stage.label}</span>
                      <span className="text-text-primary font-bold">{count}</span>
                    </div>
                    <div className="h-1.5 w-full bg-bg-hover rounded-full overflow-hidden">
                      <div 
                        className={`h-full ${stage.color} rounded-full transition-all duration-500`} 
                        style={{ width: `${Math.max(2, percentage)}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Recent Runs */}
          <Card className="bg-bg-panel border-border-soft overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-border-soft bg-bg-panel/50">
              <h3 className="text-[11px] font-bold text-text-primary uppercase tracking-widest flex items-center gap-2">
                <History className="w-3.5 h-3.5 text-accent-primary" />
                Recent Runs
              </h3>
            </div>
            <div className="divide-y divide-border-soft">
              {(dashboard?.recentRuns || []).map((run: any) => (
                <div key={run.runId} className="p-4 hover:bg-bg-hover transition-colors flex items-center justify-between group">
                  <div className="flex items-center gap-3">
                    <div className={`w-1.5 h-1.5 rounded-full ${run.status === 'success' ? 'bg-success' : run.status === 'running' ? 'bg-info animate-pulse' : 'bg-danger'}`}></div>
                    <div>
                      <div className="text-xs font-bold text-text-primary group-hover:text-accent-primary transition-colors">{run.featureId}</div>
                      <div className="text-[10px] text-text-disabled font-medium mt-0.5">{run.stage}</div>
                    </div>
                  </div>
                  <Badge variant="outline" className={`text-[9px] font-bold uppercase px-1.5 py-0 ${
                    run.status === 'success' ? 'bg-success-soft/20 text-success border-success/20' : 
                    run.status === 'running' ? 'bg-info-soft/20 text-info border-info/20' : 
                    'bg-danger-soft/20 text-danger border-danger/20'
                  }`}>
                    {run.status}
                  </Badge>
                </div>
              ))}
              {(!dashboard?.recentRuns || dashboard.recentRuns.length === 0) && (
                <div className="p-8 text-center text-[11px] text-text-disabled italic">
                  No recent runs
                </div>
              )}
            </div>
            <div className="px-6 py-3 border-t border-border-soft bg-bg-panel/30 flex justify-end">
              <Link to="/runs" className="text-[10px] font-bold text-text-muted hover:text-accent-primary flex items-center gap-1.5 transition-colors group">
                View all runs
                <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
