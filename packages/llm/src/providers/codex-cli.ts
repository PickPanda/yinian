import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import type {
  LLMProviderConfig,
  RunLLMParams,
  RunLLMResult,
} from "../types";

export async function runCodexCli(
  params: RunLLMParams,
  config: LLMProviderConfig
): Promise<RunLLMResult> {
  const prompt = params.messages
    .map((message) => `${message.role.toUpperCase()}:\n${message.content}`)
    .join("\n\n");

  const command = process.env.CODEX_COMMAND ?? "codex";
  const pythonCommand = process.env.PYTHON_COMMAND ?? "python3";
  const timeoutMs = params.timeoutMs ?? 180_000;
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "yinian-codex-"));
  const outputFile = path.join(tempDir, "last-message.txt");
  const promptFile = path.join(tempDir, "prompt.txt");
  fs.writeFileSync(promptFile, prompt, "utf-8");
  const pythonScript = `
import json
import os
import shlex
import subprocess

command = shlex.quote(os.environ["YINIAN_CODEX_COMMAND"])
model = shlex.quote(os.environ["YINIAN_CODEX_MODEL"])
prompt_file = shlex.quote(os.environ["YINIAN_CODEX_PROMPT_FILE"])
output_file = shlex.quote(os.environ["YINIAN_CODEX_OUTPUT_FILE"])
shell = os.environ.get("YINIAN_CODEX_SHELL", "/bin/zsh")

cmd = f"cat {prompt_file} | {command} exec -m {model} --ephemeral --dangerously-bypass-approvals-and-sandbox --skip-git-repo-check --color never -o {output_file}"
p = subprocess.run(
    cmd,
    shell=True,
    text=True,
    capture_output=True,
    executable=shell,
)
print(json.dumps({
    "code": p.returncode,
    "stdout": p.stdout,
    "stderr": p.stderr,
}))
`;

  return new Promise((resolve, reject) => {
    const child = spawn(pythonCommand, ["-c", pythonScript], {
      stdio: ["ignore", "pipe", "pipe"],
      env: {
        ...process.env,
        YINIAN_CODEX_COMMAND: command,
        YINIAN_CODEX_MODEL: config.model,
        YINIAN_CODEX_PROMPT_FILE: promptFile,
        YINIAN_CODEX_OUTPUT_FILE: outputFile,
      },
    });

    let stdout = "";
    let stderr = "";

    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      cleanup();
      reject(new Error(`codex-cli timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    child.stdout.on("data", (data) => {
      stdout += data.toString();
    });

    child.stderr.on("data", (data) => {
      stderr += data.toString();
    });

    child.on("error", (error) => {
      clearTimeout(timer);
      cleanup();
      reject(error);
    });

    child.on("close", (code) => {
      clearTimeout(timer);

      if (code !== 0) {
        cleanup();
        reject(
          new Error(
            `codex-cli failed with code ${code}: ${stderr || stdout}`
          )
        );
        return;
      }

      let payload: {
        code: number;
        stdout: string;
        stderr: string;
      };

      try {
        payload = JSON.parse(stdout);
      } catch {
        cleanup();
        reject(
          new Error(`codex-cli bridge parse failed: ${stdout || stderr}`)
        );
        return;
      }

      if (payload.code !== 0) {
        cleanup();
        reject(
          new Error(
            `codex-cli failed with code ${payload.code}: ${payload.stderr || payload.stdout}`
          )
        );
        return;
      }

      const content = fs.existsSync(outputFile)
        ? fs.readFileSync(outputFile, "utf-8").trim()
        : payload.stdout.trim();

      cleanup();

      resolve({
        content,
        provider: "codex-cli",
        model: config.model,
        raw: {
          stdout: payload.stdout,
          stderr: payload.stderr,
          code: payload.code,
        },
      });
    });

    function cleanup() {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });
}
