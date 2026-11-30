import * as React from "react";
import { pickNativeProject } from "@/services/client";
import { useWorkspaceActions, useWorkspaceRoot } from "@/store/workspace";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
} from "@/uix";

export function DefaultProjectRootDialog(props: { open: boolean }) {
  const workspaceRoot = useWorkspaceRoot();
  const { setWorkspaceRoot } = useWorkspaceActions();
  const [workspaceDraft, setWorkspaceDraft] = React.useState(
    workspaceRoot ?? "",
  );
  const [workspacePicking, setWorkspacePicking] = React.useState(false);
  const [workspaceSaving, setWorkspaceSaving] = React.useState(false);
  const [submitError, setSubmitError] = React.useState("");

  React.useEffect(() => {
    setWorkspaceDraft(workspaceRoot ?? "");
  }, [workspaceRoot]);

  const handleSelectWorkspace = React.useCallback(async () => {
    setWorkspacePicking(true);

    try {
      const selected = await pickNativeProject();
      if (selected.root) {
        setWorkspaceDraft(selected.root);
        setSubmitError("");
      }
    } finally {
      setWorkspacePicking(false);
    }
  }, []);

  const handleConfirmWorkspace = React.useCallback(async () => {
    const nextRoot = workspaceDraft.trim();
    if (!nextRoot) {
      return;
    }

    setWorkspaceSaving(true);
    setSubmitError("");

    try {
      await setWorkspaceRoot(nextRoot);
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "同步默认项目目录失败",
      );
    } finally {
      setWorkspaceSaving(false);
    }
  }, [setWorkspaceRoot, workspaceDraft]);

  return (
    <Dialog open={props.open}>
      <DialogContent className="sm:max-w-xl" showCloseButton={false}>
        <DialogHeader className="gap-2">
          <DialogTitle>声明默认项目目录</DialogTitle>
          <DialogDescription className="text-sm leading-6 text-text-secondary">
            选择一念创建新项目时默认使用的目录。系统元数据仍统一写入
            `~/.yinian`。
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 rounded-2xl bg-bg-panel/50 p-4 ring-1 ring-white/6">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-dim">
              Default Project Root
            </div>
            <div className="mt-2 flex gap-2">
              <Input
                value={workspaceDraft}
                onChange={(event) => {
                  setWorkspaceDraft(event.target.value);
                  if (submitError) {
                    setSubmitError("");
                  }
                }}
                placeholder="/Users/panda/Documents/Workspace/Yinian"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  void handleSelectWorkspace();
                }}
                disabled={workspacePicking}
              >
                {workspacePicking ? "选择中..." : "选择目录"}
              </Button>
            </div>
          </div>
          <div className="text-[11.5px] leading-5 text-text-secondary">
            默认项目会创建到这里的 `projects/项目名-slug`
            下；你后续仍可以在创建确认时覆盖成其他目录。
          </div>
          {submitError ? (
            <div className="text-[11.5px] leading-5 text-danger">
              {submitError}
            </div>
          ) : null}
        </div>
        <div className="flex justify-end">
          <Button
            type="button"
            onClick={() => {
              void handleConfirmWorkspace();
            }}
            disabled={!workspaceDraft.trim() || workspaceSaving}
            className="bg-accent-primary text-black hover:opacity-90"
          >
            {workspaceSaving ? "同步中..." : "确认默认目录"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
