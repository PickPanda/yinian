import { z } from "zod";
import { FeatureStatusSchema } from "./status";

export const LegacyStageNameSchema = z.enum([
  "intake",
  "spec",
  "plan",
  "strategy",
  "changelog",
  "change-report",
  "build",
  "review",
  "tester",
  "debug",
  "done",
  "blocked",
  "manual",
]);

export const StageNameNormalizedSchema = z.preprocess((value) => {
  if (typeof value !== "string") return value;
  return value.trim().toLowerCase().replace(/^\d+\s*[-_]\s*/g, "");
}, z.string());

export const StageSchema = z.object({
  latest_version: z.number().default(0),
  status: FeatureStatusSchema,
});

export const FlowStagesSchema = z
  .record(z.string(), StageSchema)
  .transform((stages) => {
    const out: Record<string, z.infer<typeof StageSchema>> = {};

    for (const [key, value] of Object.entries(stages)) {
      const normalized = key.trim().toLowerCase().replace(/^\d+\s*[-_]\s*/g, "");
      out[normalized] = value;
    }

    return out;
  });

export type LegacyStageName = z.infer<typeof LegacyStageNameSchema>;
export type StageName = LegacyStageName;
export type Stage = z.infer<typeof StageSchema>;
