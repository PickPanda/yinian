import { Hono } from "hono";
import { z } from "zod";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { statSync, existsSync } from "node:fs";
import { basename } from "node:path";
import {
  hasProjectRuntime,
  loadWorkspace,
  initializeWorkflow,
  registerProject,
  listProjects,
  loadChatSession,
  loadChatState,
} from "@workflow/workspace";
import { CHAT_ACTION_KINDS } from "@workflow/protocol";
import { buildChatStageMeta } from "@workflow/engine";
import {
  loadBlueprintArtifactById,
  loadProjectRecipeArtifactById,
} from "../modules/create-project/artifacts";
import { materializeConfirmedProject } from "../modules/create-project/materialization";

const execFileAsync = promisify(execFile);
const router = new Hono();

const createProjectSchema = z.object({
  root: z.string(),
  name: z.string().optional(),
  initialize: z.boolean().default(false),
});

const validateProjectSchema = z.object({
  root: z.string(),
});

const materializeProjectSchema = z.object({
  workflowRoot: z.string(),
  chatId: z.string(),
  projectName: z.string().optional(),
  projectRoot: z.string().optional(),
});

function ensureValidDirectory(root: string) {
  if (!root?.trim()) {
    throw new Error("root is required");
  }

  if (!existsSync(root)) {
    throw new Error(`path not found: ${root}`);
  }

  const stat = statSync(root);
  if (!stat.isDirectory()) {
    throw new Error(`not a directory: ${root}`);
  }
}

function detectProject(root: string) {
  ensureValidDirectory(root);

  return {
    root,
    name: basename(root),
    hasWorkflow: hasProjectRuntime(root),
  };
}

async function pickDirectoryMacOS(): Promise<string> {
  const { stdout } = await execFileAsync("osascript", [
    "-e",
    'POSIX path of (choose folder with prompt "Select Project Folder")',
  ]);

  return stdout.trim().replace(/\/$/, "");
}

async function pickDirectoryLinux(): Promise<string> {
  const { stdout } = await execFileAsync("bash", [
    "-lc",
    'zenity --file-selection --directory --title="Select Project Folder"',
  ]);

  return stdout.trim().replace(/\/$/, "");
}

async function pickDirectoryWindows(): Promise<string> {
  const script = `
Add-Type -AssemblyName System.Windows.Forms
$dialog = New-Object System.Windows.Forms.FolderBrowserDialog
$dialog.Description = "Select Project Folder"
if ($dialog.ShowDialog() -eq "OK") {
  Write-Output $dialog.SelectedPath
}
`;

  const { stdout } = await execFileAsync("powershell", [
    "-NoProfile",
    "-Command",
    script,
  ]);

  return stdout.trim().replace(/[\\\/]$/, "");
}

async function pickNativeDirectory(): Promise<string> {
  switch (process.platform) {
    case "darwin":
      return pickDirectoryMacOS();
    case "linux":
      return pickDirectoryLinux();
    case "win32":
      return pickDirectoryWindows();
    default:
      throw new Error(`Unsupported platform: ${process.platform}`);
  }
}

router.get("/", async (c) => {
  const projects = await listProjects();
  return c.json({ projects });
});

router.post("/pick-native", async (c) => {
  try {
    const root = await pickNativeDirectory();

    if (!root) {
      return c.json({ error: "No folder selected" }, 400);
    }

    const detected = detectProject(root);

    return c.json(detected);
  } catch (error) {
    return c.json(
      {
        error: error instanceof Error ? error.message : "pick native folder failed",
      },
      500
    );
  }
});

router.post("/validate", async (c) => {
  try {
    const body = await c.req.json();
    const parsed = validateProjectSchema.parse(body);

    const detected = detectProject(parsed.root);

    return c.json(detected);
  } catch (error) {
    return c.json(
      {
        error: error instanceof Error ? error.message : "validate project failed",
      },
      400
    );
  }
});

router.post("/", async (c) => {
  try {
    const body = await c.req.json();
    const parsed = createProjectSchema.parse(body);

    ensureValidDirectory(parsed.root);

    if (parsed.initialize) {
      await initializeWorkflow(parsed.root);
    }

    const workspace = await loadWorkspace(parsed.root);
    const project = await registerProject({
      ...workspace.project,
      name: parsed.name ?? workspace.project.name,
    });

    return c.json(project, 201);
  } catch (error) {
    return c.json(
      {
        error: error instanceof Error ? error.message : "create project failed",
      },
      400
    );
  }
});

router.post("/materialize", async (c) => {
  try {
    const body = await c.req.json();
    const parsed = materializeProjectSchema.parse(body);
    const session = await loadChatSession(parsed.workflowRoot, parsed.chatId);
    const state = await loadChatState<Record<string, unknown>>(
      parsed.workflowRoot,
      parsed.chatId,
      {}
    );
    const stageMeta = buildChatStageMeta({
      stage: session.stage,
      currentState: state,
      nextAction: CHAT_ACTION_KINDS.CREATE_PROJECT,
    });

    if (!stageMeta.readiness.project_ready) {
      return c.json(
        {
          error: `当前还不能创建项目，仍缺少：${stageMeta.readiness.missing_requirements.join("、")}`,
          readiness: stageMeta.readiness,
        },
        400
      );
    }

    const blueprint = await loadBlueprintArtifactById(
      parsed.workflowRoot,
      session.related?.blueprint_id
    );
    const recipe = await loadProjectRecipeArtifactById(
      parsed.workflowRoot,
      session.related?.recipe_id
    );

    if (!blueprint || !recipe) {
      return c.json({ error: "当前会话缺少 Blueprint 或 Recipe" }, 400);
    }

    const result = await materializeConfirmedProject({
      incubationWorkflowRoot: parsed.workflowRoot,
      chatId: parsed.chatId,
      session,
      blueprint,
      recipe,
      projectName: parsed.projectName,
      projectRoot: parsed.projectRoot,
    });

    return c.json(
      {
        project: result.project,
        readiness: stageMeta.readiness,
      },
      201
    );
  } catch (error) {
    const status =
      error && typeof error === "object" && "status" in error && error.status === 503
        ? 503
        : 400;

    return c.json(
      {
        error: error instanceof Error ? error.message : "materialize project failed",
        code:
          error && typeof error === "object" && "code" in error
            ? error.code
            : undefined,
        retryable:
          error && typeof error === "object" && "retryable" in error
            ? Boolean(error.retryable)
            : false,
      },
      status
    );
  }
});

export default router;
