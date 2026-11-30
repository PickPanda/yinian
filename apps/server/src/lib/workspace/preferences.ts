import path from "node:path";
import { z } from "zod";
import {
  YINIAN_HOME_DIR,
  readJsonSafe,
  writeJson,
} from "@workflow/workspace";

const WORKSPACE_PREFERENCES_PATH = path.join(
  YINIAN_HOME_DIR,
  "preferences",
  "workspace.json",
);

const WorkspacePreferencesSchema = z.object({
  defaultProjectRoot: z.string().trim().min(1).nullable().default(null),
});

export const UpdateWorkspacePreferencesSchema = z.object({
  defaultProjectRoot: z.string().trim().min(1).nullable(),
});

export async function readWorkspacePreferences() {
  return WorkspacePreferencesSchema.parse(
    await readJsonSafe(WORKSPACE_PREFERENCES_PATH, {
      defaultProjectRoot: null,
    }),
  );
}

export async function writeWorkspacePreferences(input: {
  defaultProjectRoot: string | null;
}) {
  const next = WorkspacePreferencesSchema.parse(input);
  await writeJson(WORKSPACE_PREFERENCES_PATH, next);
  return next;
}
