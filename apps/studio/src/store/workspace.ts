import { api } from "@/services/client";
import { createPersistedStore } from "./createPersistedStore";

interface WorkspaceState {
  workspaceRoot: string | null;
  setWorkspaceRoot: (root: string) => Promise<void>;
  clearWorkspaceRoot: () => Promise<void>;
}

export const useWorkspaceStore = createPersistedStore<WorkspaceState>(
  (set) => ({
    workspaceRoot: null,
    setWorkspaceRoot: async (root) => {
      const nextRoot = root.trim() || null;
      const preferences = await api.updateWorkspacePreferences({
        defaultProjectRoot: nextRoot,
      });
      set({
        workspaceRoot: preferences.defaultProjectRoot?.trim() || null,
      });
    },
    clearWorkspaceRoot: async () => {
      const preferences = await api.updateWorkspacePreferences({
        defaultProjectRoot: null,
      });
      set({
        workspaceRoot: preferences.defaultProjectRoot?.trim() || null,
      });
    },
  }),
  {
    name: "workflow-workspace-storage",
  },
  "workspace-store",
);

export function useWorkspaceRoot() {
  return useWorkspaceStore((state) => state.workspaceRoot);
}

export function useWorkspaceActions() {
  return useWorkspaceStore((state) => ({
    setWorkspaceRoot: state.setWorkspaceRoot,
    clearWorkspaceRoot: state.clearWorkspaceRoot,
  }));
}
