import { z } from "zod";
import { BaseFeatureSchema } from "./feature";
import { LegacyStageNameSchema } from "./stage";

export const LegacyFeatureSchema = BaseFeatureSchema.extend({
  flow_id: z.literal("development").default("development"),
  current_stage: LegacyStageNameSchema,
});

export type LegacyFeature = z.infer<typeof LegacyFeatureSchema>;