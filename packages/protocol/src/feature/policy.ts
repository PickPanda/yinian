import { z } from "zod";

export const FlowModeSchema = z.enum(["lite", "standard", "full"]);

export const ChangePolicySchema = z.enum([
  "changelog_first",
  "direct_modify",
]);

export const DebugPolicySchema = z.enum([
  "on_test_failure_only",
  "always",
]);

export const RepoSchema = z.object({
  root: z.string(),
  branch: z.string().optional(),
});

export type FlowMode = z.infer<typeof FlowModeSchema>;
export type ChangePolicy = z.infer<typeof ChangePolicySchema>;
export type DebugPolicy = z.infer<typeof DebugPolicySchema>;
export type Repo = z.infer<typeof RepoSchema>;