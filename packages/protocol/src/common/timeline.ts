import { z } from "zod";

export const TimelineEventTypeSchema = z.enum([
  "feature_created",
  "stage_started",
  "stage_completed",
  "stage_failed",
  "artifact_created",
  "skill_invoked",
  "decision_made",
  "system",
]);

export const TimelineEventSchema = z.object({
  id: z.string(),

  type: TimelineEventTypeSchema,

  message: z.string(),

  /**
   * 关联对象（可选）
   */
  feature_id: z.string().optional(),
  stage_id: z.string().optional(),
  run_id: z.string().optional(),

  meta: z.record(z.string(), z.any()).default({}),

  created_at: z.string(),
});

export type TimelineEvent = z.infer<typeof TimelineEventSchema>;