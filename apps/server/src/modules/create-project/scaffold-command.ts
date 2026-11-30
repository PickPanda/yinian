import { spawn } from "node:child_process";
import path from "node:path";

export type ProjectScaffoldCommand = {
  command: string;
  args: string[];
  cwd?: string;
  reason?: string;
};

export async function runProjectScaffoldCommands(input: {
  projectRoot: string;
  commands: ProjectScaffoldCommand[];
}) {
  const executed: Array<{
    command: string;
    args: string[];
    cwd: string;
  }> = [];

  for (const command of input.commands) {
    const cwd = resolveProjectCommandCwd(input.projectRoot, command.cwd);
    await runCommand({
      command: command.command,
      args: command.args,
      cwd,
    });
    executed.push({
      command: command.command,
      args: command.args,
      cwd,
    });
  }

  return executed;
}

export function normalizeProjectScaffoldCommand(
  projectRoot: string,
  command: ProjectScaffoldCommand
): ProjectScaffoldCommand {
  const normalizedCommand = command.command.trim();
  if (!normalizedCommand) {
    throw new Error("Invalid scaffold command: command is required");
  }

  if (!Array.isArray(command.args)) {
    throw new Error(`Invalid scaffold command args for ${normalizedCommand}`);
  }

  return {
    command: normalizedCommand,
    args: command.args.map((item) => String(item)),
    cwd: normalizeProjectCommandCwd(projectRoot, command.cwd),
    reason: command.reason?.trim() || undefined,
  };
}

function normalizeProjectCommandCwd(projectRoot: string, cwd?: string) {
  if (!cwd) {
    return undefined;
  }

  const raw = cwd.replace(/\\/g, "/").trim();
  if (!raw) {
    throw new Error(`Invalid scaffold command cwd: ${cwd}`);
  }

  const normalized = raw.replace(/^\.\/+/, "");
  if (raw === "." || normalized === "") {
    return ".";
  }

  if (
    normalized === "." ||
    normalized.startsWith("/") ||
    normalized.startsWith("../") ||
    normalized.includes("/../") ||
    normalized.includes("\0")
  ) {
    throw new Error(`Invalid scaffold command cwd: ${cwd}`);
  }

  const resolved = path.resolve(projectRoot, normalized);
  const normalizedRoot = path.resolve(projectRoot);
  if (resolved !== normalizedRoot && !resolved.startsWith(`${normalizedRoot}${path.sep}`)) {
    throw new Error(`Scaffold command cwd escapes project root: ${cwd}`);
  }

  return path.relative(projectRoot, resolved).replace(/\\/g, "/") || ".";
}

function resolveProjectCommandCwd(projectRoot: string, cwd?: string) {
  if (!cwd || cwd === ".") {
    return projectRoot;
  }
  return path.resolve(projectRoot, cwd);
}

async function runCommand(input: {
  command: string;
  args: string[];
  cwd: string;
}) {
  const child = spawn(input.command, input.args, {
    cwd: input.cwd,
    env: {
      ...process.env,
      CI: "1",
      npm_config_yes: "true",
      ADBLOCK: "1",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  const [stdout, stderr, exitCode] = await Promise.all([
    readStream(child.stdout),
    readStream(child.stderr),
    new Promise<number | null>((resolve, reject) => {
      child.once("error", reject);
      child.once("close", resolve);
    }),
  ]);

  if (exitCode !== 0) {
    throw new Error(
      [
        `Command failed: ${input.command} ${input.args.join(" ")}`,
        stdout.trim(),
        stderr.trim(),
      ]
        .filter(Boolean)
        .join("\n")
    );
  }
}

async function readStream(stream: NodeJS.ReadableStream | null) {
  if (!stream) {
    return "";
  }

  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
  }
  return Buffer.concat(chunks).toString("utf-8");
}
