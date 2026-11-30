import { create } from "zustand"
import type { Feature, Run, StageName } from "@workflow/protocol"

type FeatureInspectorState = {
  feature: Feature | null
  selectedStage: StageName | null
  runs: Run[]
  setFeature: (feature: Feature | null) => void
  setSelectedStage: (stage: StageName | null) => void
  setRuns: (runs: Run[]) => void
  clear: () => void
}

export const useFeatureStore = create<FeatureInspectorState>((set) => ({
  feature: null,
  selectedStage: null,
  runs: [],
  setFeature: (feature) => set({ feature }),
  setSelectedStage: (selectedStage) => set({ selectedStage }),
  setRuns: (runs) => set({ runs }),
  clear: () => set({ feature: null, selectedStage: null, runs: [] }),
}))

