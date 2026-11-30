import { useMatches } from "@tanstack/react-router";
import type { InspectorRouteContext } from "./types";

export function useActiveInspector() {
  const matches = useMatches();

  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const match = matches[index] as { context?: InspectorRouteContext };
    if (match.context?.inspector) {
      return match.context.inspector;
    }
  }

  return undefined;
}
