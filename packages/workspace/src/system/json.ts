import {
  readText,
  writeText,
} from "./text";

import { exists } from "./fs";

export async function readJson<T>(
  filePath: string
): Promise<T> {
  return JSON.parse(
    await readText(filePath)
  ) as T;
}

export async function writeJson(
  filePath: string,
  value: unknown
): Promise<void> {
  await writeText(
    filePath,
    JSON.stringify(value, null, 2)
  );
}

export async function readJsonSafe<T>(
  filePath: string,
  fallback: T
): Promise<T> {
  if (!(await exists(filePath))) {
    return fallback;
  }

  try {
    return JSON.parse(
      await readText(filePath)
    ) as T;
  } catch {
    return fallback;
  }
}