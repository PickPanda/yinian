import { z } from "zod";

export const ChatIterationFactsSchema = z.object({
  active_feature_id: z.string().optional(),
  active_feature_title: z.string().optional(),
  active_feature_stage: z.string().optional(),
  top_blockers: z.array(z.string()).default([]),
  next_iteration_focus: z.string().optional(),
  release_readiness: z.string().optional(),
});

export type ChatIterationFacts = z.infer<typeof ChatIterationFactsSchema>;
