import { readTrimmedString } from "./value-readers";

export function slugify(value: string) {
  return readTrimmedString(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
