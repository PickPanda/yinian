import fs from "node:fs";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_TIMEOUT_MS = 4_000;

export async function runPythonWorker<T>(input: {
  workerPath: string;
  payload: unknown;
  timeoutMs?: number;
}): Promise<T> {
  const pythonCommand = process.env.PYTHON_COMMAND ?? "python3";
  const workerPath = resolvePythonWorkerPath(input.workerPath);

  return new Promise<T>((resolve, reject) => {
    const child = spawn(pythonCommand, [workerPath], {
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    const timeoutMs = input.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const timeout = setTimeout(() => {
      child.kill("SIGTERM");
      reject(new Error(`python worker timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });

    child.on("close", (code) => {
      clearTimeout(timeout);

      if (code !== 0) {
        reject(
          new Error(`python worker failed with code ${code}: ${stderr.trim() || stdout.trim()}`),
        );
        return;
      }

      try {
        resolve(JSON.parse(stdout) as T);
      } catch (error) {
        reject(
          new Error(
            `python worker returned invalid JSON: ${
              error instanceof Error ? error.message : "unknown parse error"
            }`,
          ),
        );
      }
    });

    child.stdin.end(JSON.stringify(input.payload));
  });
}

function resolvePythonWorkerPath(workerPath: string) {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const normalizedWorkerPath = workerPath.replace(/^\.?\//, "");
  const candidates = [
    path.resolve(currentDir, normalizedWorkerPath),
    path.resolve(currentDir, "./workers", normalizedWorkerPath),
    path.resolve(process.cwd(), "src/workers", normalizedWorkerPath),
    path.resolve(process.cwd(), "dist/workers", normalizedWorkerPath),
    path.resolve(process.cwd(), "apps/server/src/workers", normalizedWorkerPath),
    path.resolve(process.cwd(), "apps/server/dist/workers", normalizedWorkerPath),
  ];

  const matched = candidates.find((candidate) => fs.existsSync(candidate));
  if (matched) {
    return matched;
  }

  throw new Error(`Python worker not found. Checked: ${candidates.join(", ")}`);
}
