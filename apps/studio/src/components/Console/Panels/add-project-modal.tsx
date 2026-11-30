"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/uix";
import { Button } from "@/uix";
import { Input } from "@/uix";
import { Checkbox } from "@/uix";
import { Label } from "@/uix";
import {
  Folder,
  CheckCircle2,
  Info,
  ChevronDown,
  ChevronRight,
  Loader2,
  FileJson,
} from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, pickNativeProject, validateProject } from "@/services/client";
import { Badge } from "@/uix";

interface AddProjectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddProjectModal({ open, onOpenChange }: AddProjectModalProps) {
  const queryClient = useQueryClient();
  const [path, setPath] = React.useState("");
  const [name, setName] = React.useState("");
  const [initialize, setInitialize] = React.useState(true);
  const [isAdvancedOpen, setIsAdvancedOpen] = React.useState(false);

  const [hasWorkflowDir, setHasWorkflowDir] = React.useState(false);

  const createProjectMutation = useMutation({
    mutationFn: () =>
      api.createProject({
        root: path,
        name: name || undefined,
        initialize: !hasWorkflowDir && initialize,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      onOpenChange(false);
      setPath("");
      setName("");
      setInitialize(true);
    },
  });

  const validateProjectMutation = useMutation({
    mutationFn: (root: string) => validateProject(root),
    onSuccess: (data) => {
      setHasWorkflowDir(data.hasWorkflow);
      if (data.hasWorkflow) {
        setPath(data.root);
        setName(data.name);
        setInitialize(data.hasWorkflow);
      }
    },
  });

  const selectFolderMutation = useMutation({
    mutationFn: () => pickNativeProject(),
    onSuccess: (data) => {
      if (data.root) {
        setPath(data.root);
        validateProjectMutation.mutate(data.root);
      }
    },
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!path) return;
    createProjectMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!max-w-[900px] overflow-hidden">
        <div className="flex h-full">
          {/* Left Side - Form */}
          <div className="flex-1 p-8 space-y-8">
            <DialogHeader className="gap-1">
              <DialogTitle className="text-2xl font-bold">
                Add New Project
              </DialogTitle>
              <DialogDescription className="text-text-muted">
                Select a local directory to add a new workflow project.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleAdd} className="space-y-8">
              {/* Step 1: Project Directory */}
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-accent-primary text-white flex items-center justify-center text-xs font-bold">
                    1
                  </div>
                  <Label className="text-sm font-bold uppercase tracking-wider text-text-primary">
                    Project Directory
                  </Label>
                </div>

                <div className="pl-9 space-y-3">
                  <div className="text-xs text-text-muted mb-2">
                    Select the root directory of your project.
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="/Users/panda/code/my-project"
                      value={path}
                      onChange={(e) => setPath(e.target.value)}
                      className="bg-bg-panel border-border-soft"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      className="px-6"
                      onClick={() => selectFolderMutation.mutate()}
                      disabled={selectFolderMutation.isPending}
                    >
                      Browse
                    </Button>
                  </div>

                  {path && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-[11px] text-success font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Directory exists
                      </div>

                      {!hasWorkflowDir && (
                        <div className="bg-info/5 border border-info/20 rounded-lg p-3 flex gap-3">
                          <Info className="w-4 h-4 text-info shrink-0 mt-0.5" />
                          <div className="text-[11px] text-info leading-relaxed font-medium">
                            No project runtime directory found in this location.
                            <br />A new .yinian structure will be initialized.
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Step 2: Project Name */}
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-accent-primary text-white flex items-center justify-center text-xs font-bold">
                    2
                  </div>
                  <Label className="text-sm font-bold uppercase tracking-wider text-text-primary">
                    Project Name
                  </Label>
                </div>

                <div className="pl-9 space-y-2">
                  <div className="text-xs text-text-muted mb-2">
                    Project name will be used in the workspace.
                  </div>
                  <Input
                    placeholder="Workflow Engine"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="bg-bg-panel border-border-soft"
                  />
                  <div className="text-[10px] text-text-disabled">
                    You can change this name later in project settings.
                  </div>
                </div>
              </div>

              {/* Step 3: Initialize Workflow */}
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-accent-primary text-white flex items-center justify-center text-xs font-bold">
                    3
                  </div>
                  <Label className="text-sm font-bold uppercase tracking-wider text-text-primary">
                    Initialize Workflow
                  </Label>
                </div>

                <div className="pl-9 space-y-3">
                  <div className="text-xs text-text-muted mb-2">
                    Initialize .yinian directory and create basic structure.
                  </div>
                  <div className="flex items-start gap-3 p-4 rounded-lg bg-bg-panel border border-border-soft">
                    <Checkbox
                      id="initialize"
                      checked={initialize}
                      onCheckedChange={(checked) => setInitialize(!!checked)}
                      className="mt-1"
                    />
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <Label
                          htmlFor="initialize"
                          className="text-xs font-bold text-text-primary"
                        >
                          Initialize workflow in this project
                        </Label>
                        <Badge
                          variant="outline"
                          className="text-[9px] px-1.5 py-0 bg-accent-soft text-accent-primary border-accent-primary/20 uppercase font-black"
                        >
                          Recommended
                        </Badge>
                      </div>
                      <p className="text-[10px] text-text-disabled leading-relaxed">
                        If the project already has a .yinian directory, we will
                        reuse it. Existing .workflow projects remain compatible.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Advanced Options */}
              <div className="pl-9">
                <button
                  type="button"
                  onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
                  className="flex items-center gap-2 text-xs font-bold text-text-muted hover:text-text-primary transition-colors"
                >
                  {isAdvancedOpen ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )}
                  Advanced Options
                </button>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => onOpenChange(false)}
                  className="flex-1 h-11"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={!path || createProjectMutation.isPending}
                  className="flex-1 h-11 bg-accent-primary hover:bg-accent-primary-hover shadow-accent"
                >
                  {createProjectMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : null}
                  Add Project
                </Button>
              </div>
            </form>
          </div>

          {/* Right Side - Preview */}
          <div className="w-[300px] bg-bg-panel/30 border-l border-border-soft p-8 space-y-8">
            <div className="space-y-6">
              <h4 className="text-sm font-bold text-text-primary">
                What will be created?
              </h4>

              <div className="space-y-4">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-bg-card border border-border-soft">
                  <Folder className="w-5 h-5 text-text-disabled" />
                  <span className="text-xs font-mono text-text-secondary">
                    .yinian/
                  </span>
                </div>

                <div className="pl-8 space-y-4 relative before:absolute before:left-2 before:top-0 before:bottom-4 before:w-px before:bg-border-soft">
                  <div className="flex items-center gap-3 relative before:absolute before:-left-[25px] before:top-1/2 before:w-4 before:h-px before:bg-border-soft">
                    <FileJson className="w-4 h-4 text-text-disabled" />
                    <span className="text-[11px] font-mono text-text-muted">
                      project.json
                    </span>
                  </div>
                  <div className="flex items-center gap-3 relative before:absolute before:-left-[25px] before:top-1/2 before:w-4 before:h-px before:bg-border-soft">
                    <Folder className="w-4 h-4 text-text-disabled" />
                    <span className="text-[11px] font-mono text-text-muted">
                      features/
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="text-[10px] font-bold text-text-disabled uppercase tracking-widest mb-1">
                  This will initialize:
                </div>
                <div className="space-y-2">
                  {[
                    "Create .yinian directory",
                    "Generate project configuration",
                    "Create features directory",
                    "Setup basic workflow structure",
                  ].map((item, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 text-[11px] text-success font-medium"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-info/5 border border-info/20 rounded-lg p-4 flex gap-3">
              <Info className="w-4 h-4 text-info shrink-0 mt-0.5" />
              <div className="space-y-2">
                <div className="text-xs font-bold text-info">
                  Already have a .yinian?
                </div>
                <p className="text-[10px] text-info leading-relaxed font-medium">
                  If this project already contains a .yinian directory, we'll
                  use the existing configuration. Legacy .workflow projects also work.
                </p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
