import { createBaseStore } from "@/store/createBaseStore";
import { createBoundStore } from "@/store/createBoundStore";
import {
  DEFAULT_START_INSPECTOR_STATE,
} from "./defaults";
import type { StartInspectorState } from "./types";

const startInspectorStore = createBaseStore<StartInspectorState>({
  debugName: "start-inspector-store",
  initializer: (set) => ({
    ...DEFAULT_START_INSPECTOR_STATE,
    sync: (snapshot) => set(snapshot),
    reset: () => set(DEFAULT_START_INSPECTOR_STATE),
  }),
});

export const useStartInspectorStore = createBoundStore(startInspectorStore);
