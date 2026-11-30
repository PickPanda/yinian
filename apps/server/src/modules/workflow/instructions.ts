import type { Context } from "hono";
import { z } from "zod";
import { createInstruction, createRunRecord } from "@workflow/feature";
import { getWorkspace } from "../../lib/workspace/resolver";

const instructionSchema = z.object({
  featureId: z.string(),
  stage: z.string().optional(),
  intent: z.enum([
    "run-stage",
    "retry-stage",
    "append-changelog",
    "override-model",
    "inspect-artifact",
    "pause-feature",
    "resume-feature",
    "manual-note",
  ]),
  mode: z.enum(["quick-action", "form", "chat"]).default("form"),
  payload: z.record(z.any()).default({}),
});

export async function createInstructionHandler(c: Context) {
  try {
    const parsed = instructionSchema.parse(await c.req.json());
    const workspace = await getWorkspace(c);
    const instruction = await createInstruction(workspace, parsed);
    const run = await createRunRecord(workspace, {
      featureId: parsed.featureId,
      stage: parsed.stage || "manual",
      status: "queued",
      trigger: "ui",
      instructionId: instruction.id,
    });

    return c.json(
      {
        instruction,
        run,
      },
      201
    );
  } catch (error: any) {
    return c.json({ error: error.message }, 400);
  }
}
