import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Plus,
  Search,
  LayoutGrid,
  List,
  Folder,
  MoreVertical,
  ArrowRight,
  Monitor as MonitorIcon,
  Loader2,
} from "lucide-react";
import { Button } from "@/uix";
import { Input } from "@/uix";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/uix";
import { Card } from "@/uix";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/client";
import { useProjectStore } from "@/store/project";
import type { ProjectInfo } from "@workflow/protocol";

import { AddProjectModal } from "@/components/Console";

export function ProjectsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const { currentProject, setCurrentProject } = useProjectStore();

  const { data, isLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => api.projects(),
  });

  const projects = data?.projects || [];
  const normalizedSearch = search.trim().toLowerCase();

  const filteredProjects = projects.filter((project: ProjectInfo) => {
    if (!normalizedSearch) {
      return true;
    }

    return (
      project.name.toLowerCase().includes(normalizedSearch) ||
      project.root.toLowerCase().includes(normalizedSearch)
    );
  });

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-text-primary">
            Projects
          </h1>
          <p className="text-text-muted mt-1">
            Manage your workflow projects and open a workspace.
          </p>
        </div>
        <Button
          className="gap-2 bg-primary hover:bg-primary-hover shadow-accent"
          onClick={() => setIsAddModalOpen(true)}
        >
          <Plus className="w-4 h-4" />
          New Project
        </Button>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-disabled" />
          <Input
            placeholder="Search projects..."
            className="pl-9 bg-bg-panel/50 border-border-soft"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <Select defaultValue="last-opened">
            <SelectTrigger className="w-[180px] bg-bg-panel/50 border-border-soft">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="last-opened">Sort by: Last opened</SelectItem>
              <SelectItem value="name">Sort by: Name</SelectItem>
              <SelectItem value="features">Sort by: Features</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex items-center border border-border-soft rounded-md overflow-hidden">
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 rounded-none bg-bg-hover text-accent-primary"
            >
              <LayoutGrid className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 rounded-none text-text-disabled hover:text-text-primary"
            >
              <List className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-8 h-8 animate-spin text-accent-primary" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project: ProjectInfo) => {
            const isSelected = currentProject?.root === project.root;
            return (
              <Card
                key={project.root}
                className={`group relative flex flex-col p-6 bg-bg-panel transition-all duration-300 ${
                  isSelected
                    ? "border-accent-primary ring-1 ring-accent-primary/20 shadow-lg shadow-accent-primary/5"
                    : "border-border-soft hover:border-accent-primary/50"
                }`}
              >
                {isSelected && (
                  <div className="absolute top-3 right-3 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-accent-soft text-accent-primary text-[10px] font-bold uppercase tracking-wider">
                    Current
                  </div>
                )}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${
                        isSelected
                          ? "bg-accent-soft text-accent-primary"
                          : "bg-bg-app text-text-disabled group-hover:bg-accent-soft group-hover:text-accent-primary"
                      }`}
                    >
                      <Folder className="w-6 h-6" />
                    </div>
                    <div>
                      <h3
                        className={`font-bold transition-colors ${
                          isSelected
                            ? "text-accent-primary"
                            : "text-text-primary group-hover:text-accent-primary"
                        }`}
                      >
                        {project.name}
                      </h3>
                      <p className="text-xs text-text-disabled mt-0.5 font-mono truncate max-w-[180px]">
                        {project.root}
                      </p>
                    </div>
                  </div>
                  {!isSelected && (
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-text-disabled hover:text-text-primary"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-4 py-4 border-y border-border-soft/50 my-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-text-muted">
                      <span className="text-xs font-bold text-text-primary">
                        {project.feature_count.total}
                      </span>
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-text-disabled font-medium">
                      Features
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-text-muted">
                      <span className="text-xs font-bold text-text-primary">
                        {project.progress}%
                      </span>
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-text-disabled font-medium">
                      Progress
                    </div>
                  </div>
                  <div className="space-y-1 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <div
                        className={`w-1.5 h-1.5 rounded-full bg-success`}
                      ></div>
                      <span className="text-xs font-bold text-text-primary capitalize">
                        {project.status}
                      </span>
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-text-disabled font-medium">
                      Status
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-4">
                  <div className="flex items-center gap-1.5 text-[11px] text-text-disabled">
                    <MonitorIcon className="w-3 h-3" />
                    <span>v{project.workflowVersion}</span>
                  </div>
                  <Button
                    variant={isSelected ? "primary" : "ghost"}
                    size="small"
                    className={`gap-1.5 h-8 px-3 group/btn ${
                      isSelected
                        ? "bg-accent-primary hover:bg-accent-primary-hover text-white shadow-accent"
                        : "text-accent-primary hover:bg-accent-soft"
                    }`}
                    onClick={() => {
                      setCurrentProject(project);
                      void navigate({
                        to: "/projects/$projectId",
                        params: {
                          projectId: project.id,
                        },
                      });
                    }}
                  >
                    {isSelected ? "Selected" : "Open"}
                    <ArrowRight className="w-3 h-3 transition-transform group-hover/btn:translate-x-0.5" />
                  </Button>
                </div>
              </Card>
            );
          })}

          {filteredProjects.length === 0 && (
            <div className="lg:col-span-3 py-12 border-2 border-dashed border-border-soft rounded-2xl flex flex-col items-center justify-center text-center bg-bg-panel/20">
              <div className="w-12 h-12 rounded-full bg-bg-app flex items-center justify-center mb-4">
                <Folder className="w-6 h-6 text-text-disabled" />
              </div>
              <h4 className="text-sm font-bold text-text-primary">
                No projects found
              </h4>
              <p className="text-xs text-text-muted mt-1">
                Try adding a new project or changing your search.
              </p>
            </div>
          )}
        </div>
      )}

      <AddProjectModal open={isAddModalOpen} onOpenChange={setIsAddModalOpen} />
    </div>
  );
}
