import { z } from "zod";

export const CHAT_PROJECT_MODE_VALUES = [
  "incubation",
  "iteration",
  "adoption",
] as const;

export const ChatProjectModeSchema = z.enum(CHAT_PROJECT_MODE_VALUES);

export type ChatProjectMode = z.infer<typeof ChatProjectModeSchema>;
