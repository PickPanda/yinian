import YAML from "yaml";

import {
  readText,
  writeText,
} from "./text";

import { exists } from "./fs";

export async function readYaml<T>(
  filePath: string
): Promise<T> {
  return YAML.parse(
    await readText(filePath)
  ) as T;
}

export async function writeYaml(
  filePath: string,
  value: unknown
): Promise<void> {
  await writeText(
    filePath,
    YAML.stringify(value)
  );
}

export async function readYamlSafe<T>(
  filePath: string,
  fallback: T
): Promise<T> {
  if (!(await exists(filePath))) {
    return fallback;
  }

  try {
    return YAML.parse(
      await readText(filePath)
    ) as T;
  } catch {
    return fallback;
  }
}