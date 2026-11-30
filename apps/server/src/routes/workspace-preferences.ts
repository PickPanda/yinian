import type { Context } from "hono";
import {
  readWorkspacePreferences,
  UpdateWorkspacePreferencesSchema,
  writeWorkspacePreferences,
} from "../lib/workspace/preferences";

export async function getWorkspacePreferencesHandler(c: Context) {
  return c.json(await readWorkspacePreferences());
}

export async function updateWorkspacePreferencesHandler(c: Context) {
  try {
    const body = await c.req.json();
    const parsed = UpdateWorkspacePreferencesSchema.parse(body);
    return c.json(
      await writeWorkspacePreferences({
        defaultProjectRoot: parsed.defaultProjectRoot,
      }),
    );
  } catch (error) {
    return c.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "update workspace preferences failed",
      },
      400,
    );
  }
}
