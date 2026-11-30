import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ProjectInfo } from "@workflow/protocol";

interface ProjectState {
  currentProject: ProjectInfo | null;
  setCurrentProject: (project: ProjectInfo | null) => void;
}

export const useProjectStore = create<ProjectState>()(
  persist(
    (set) => ({
      currentProject: null,
      setCurrentProject: (project) => set({ currentProject: project }),
    }),
    {
      name: "workflow-project-storage",
    }
  )
);
