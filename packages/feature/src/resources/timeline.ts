import path from "node:path";
import {
  TimelineEventSchema,
  type TimelineEvent,
} from "@workflow/protocol";
import {
  readJsonSafe,
  writeJson,
  makeId,
  now,
} from "@workflow/workspace";
import type { LoadedFeatureRuntime } from "../runtime";

function timelinePath(
  runtime: LoadedFeatureRuntime,
  featureId: string
) {
  return path.join(
    runtime.workflowRoot,
    "features",
    featureId,
    "timeline.json"
  );
}

export async function loadFeatureTimeline(
  runtime: LoadedFeatureRuntime,
  featureId: string
) {
  const events = await readJsonSafe<TimelineEvent[]>(
    timelinePath(runtime, featureId),
    []
  );

  return events.map((item) => TimelineEventSchema.parse(item));
}

export async function appendFeatureTimeline(
  runtime: LoadedFeatureRuntime,
  featureId: string,
  event: Omit<TimelineEvent, "id" | "created_at">
) {
  const events = await loadFeatureTimeline(runtime, featureId);

  const next = TimelineEventSchema.parse({
    ...event,
    id: makeId("event"),
    feature_id: featureId,
    created_at: now(),
  });

  await writeJson(timelinePath(runtime, featureId), [
    ...events,
    next,
  ]);

  return next;
}