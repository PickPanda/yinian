import { z } from "zod";

export const ArtifactKindSchema = z.enum([
  // 通用
  "file",
  "doc",
  "json",

  // workflow
  "intake",
  "spec",
  "plan",
  "strategy",
  "build",
  "review",
  "test",
  "debug",

  // blueprint / idea
  "blueprint",
  "idea",
]);

export const ArtifactSchema = z.object({
  id: z.string(),

  kind: ArtifactKindSchema,

  /**
   * 物理路径
   */
  path: z.string(),

  /**
   * 归属（用于 UI / 追踪）
   */
  feature_id: z.string().optional(),
  stage: z.string().optional(),

  /**
   * 版本
   */
  version: z.number().int().default(1),

  /**
   * 元信息（扩展用）
   */
  meta: z.record(z.string(), z.any()).default({}),

  created_at: z.string(),
});

export type Artifact = z.infer<typeof ArtifactSchema>;