import fs from "node:fs";
import path from "node:path";
import { ensureDir, writeJson, writeText } from "../system";
import { resolveExistingProjectRuntimeRoot } from "./runtime-root";


export async function ensureSampleWorkspace(root: string) {
  const workflowRoot = resolveExistingProjectRuntimeRoot(root);
  if (fs.existsSync(workflowRoot)) return;

  await ensureDir(workflowRoot);
  await ensureDir(path.join(workflowRoot, "features", "feature-account", "artifacts"));
  await ensureDir(path.join(workflowRoot, "features", "feature-wallet", "artifacts"));
  await ensureDir(path.join(workflowRoot, "skills"));
  await ensureDir(path.join(workflowRoot, "runs"));
  await ensureDir(path.join(workflowRoot, "instructions"));

  await writeJson(path.join(workflowRoot, "project.json"), {
    projectName: path.basename(root),
    workflowVersion: "1",
    root,
    workflowRoot,
  });

  await writeJson(path.join(workflowRoot, "features", "feature-account", "feature.json"), {
    featureId: "feature-account",
    title: "Account Refactor",
    currentStage: "build",
    recommendedNextStage: "review",
    status: "active",
    updatedAt: new Date().toISOString(),
    artifacts: [
      {
        kind: "change-report",
        path: ".yinian/features/feature-account/artifacts/change-report.md",
      },
      {
        kind: "build-report",
        path: ".yinian/features/feature-account/artifacts/build-report.md",
      },
    ],
  });

  await writeJson(path.join(workflowRoot, "features", "feature-wallet", "feature.json"), {
    featureId: "feature-wallet",
    title: "Wallet Changelog Iteration",
    currentStage: "change-report",
    recommendedNextStage: "build",
    status: "running",
    updatedAt: new Date().toISOString(),
    artifacts: [
      {
        kind: "changelog",
        path: ".yinian/features/feature-wallet/artifacts/2026-04-21.md",
      },
    ],
  });

  await writeJson(path.join(workflowRoot, "features", "feature-account", "timeline.json"), [
    { id: "evt_1", type: "changelog.added", message: "Changelog added for account feature", at: new Date().toISOString() },
    { id: "evt_2", type: "change-report.generated", message: "Generated change-report for account feature", at: new Date().toISOString() },
  ]);

  await writeJson(path.join(workflowRoot, "features", "feature-wallet", "timeline.json"), [
    { id: "evt_3", type: "changelog.added", message: "Wallet changelog added", at: new Date().toISOString() },
  ]);

  await writeJson(path.join(workflowRoot, "skills", "skills.json"), [
    {
      skillId: "build.resolve-api-contract",
      name: "Resolve API Contract",
      description: "Analyze changed APIs and normalize service usage.",
      version: "0.0.1",
      supportedStages: ["build", "review"],
      runnerType: "local",
    },
    {
      skillId: "review.check-risk",
      name: "Check Risk",
      description: "Inspect risk and regression points before merge.",
      version: "0.0.1",
      supportedStages: ["review", "tester"],
      runnerType: "local",
    },
  ]);

  await writeJson(path.join(workflowRoot, "runs", "runs.json"), [
    {
      runId: "run_001",
      featureId: "feature-account",
      stage: "build",
      status: "success",
      trigger: "cli",
      startedAt: new Date().toISOString(),
      endedAt: new Date().toISOString(),
    },
    {
      runId: "run_002",
      featureId: "feature-wallet",
      stage: "change-report",
      status: "running",
      trigger: "ui",
      startedAt: new Date().toISOString(),
    },
  ]);

  await writeText(path.join(workflowRoot, "features", "feature-account", "artifacts", "change-report.md"), "# Change Report\n\nAccount impact analysis.");
  await writeText(path.join(workflowRoot, "features", "feature-account", "artifacts", "build-report.md"), "# Build Report\n\nBuild completed.");
  await writeText(path.join(workflowRoot, "features", "feature-wallet", "artifacts", "2026-04-21.md"), "# Changelog\n\nWallet iteration notes.");
}
