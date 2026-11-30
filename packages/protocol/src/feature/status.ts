import { z } from "zod";

export const FeatureStatusSchema = z.enum([
  "draft",
  "active",
  "running",
  "blocked",
  "done",
  "failed",
  "pending",
  "skipped",
]);

export type FeatureStatus = z.infer<typeof FeatureStatusSchema>;