import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

loadWorkspaceEnv();

const server = await import("./index");

export default server.default;

function loadWorkspaceEnv() {
  const startDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = findEnvCandidates(startDir);

  for (const envPath of candidates) {
    if (!fs.existsSync(envPath)) {
      continue;
    }

    const content = fs.readFileSync(envPath, "utf-8");
    applyEnv(content);
  }
}

function findEnvCandidates(startDir: string) {
  const candidates: string[] = [];
  let current = startDir;

  while (true) {
    candidates.push(path.join(current, ".env"));

    const parent = path.dirname(current);
    if (parent === current) {
      break;
    }

    current = parent;
  }

  return candidates.reverse();
}

function applyEnv(content: string) {
  for (const rawLine of content.split(/\r?\n/g)) {
    const line = rawLine.trim();

    if (!line || line.startsWith("#")) {
      continue;
    }

    const separatorIndex = line.indexOf("=");
    if (separatorIndex <= 0) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    const rawValue = line.slice(separatorIndex + 1).trim();

    if (!key || process.env[key] !== undefined) {
      continue;
    }

    process.env[key] = stripWrappingQuotes(rawValue);
  }
}

function stripWrappingQuotes(value: string) {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }

  return value;
}
