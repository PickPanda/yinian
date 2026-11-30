import { z } from "zod";

export const RunStatusSchema = z.enum([
  "queued",
  "running",
  "success",
  "failed",
]);

export const RunSchema = z.object({
  id: z.string(),

  feature_id: z.string(),

  flow_id: z.string(),

  stage_id: z.string(),

  status: RunStatusSchema,

  /**
   * 谁触发的
   */
  trigger: z.enum(["user", "system", "agent"]).default("agent"),

  /**
   * 对应 Skill / Agent
   */
  skill_id: z.string().optional(),

  /**
   * 可选日志文件路径（后面再用）
   */
  log_path: z.string().optional(),

  started_at: z.string(),
  ended_at: z.string().optional(),
});

export type Run = z.infer<typeof RunSchema>;