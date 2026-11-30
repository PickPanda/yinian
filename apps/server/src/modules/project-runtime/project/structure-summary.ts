import path from "node:path";
import { exists, listDir, readJsonSafe } from "@workflow/workspace";

type PackageJsonRecord = {
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

export type ProjectStructureSummary = {
  source: "project_root";
  root_entries: string[];
  apps: string[];
  packages: string[];
  config_files: string[];
  manifest_files: string[];
  scripts: string[];
  detected_stack: string[];
  engineering_readiness:
    | "bootstrap_needed"
    | "engineering_foundation_needed"
    | "feature_ready";
  should_foundation_first: boolean;
  missing_foundations: string[];
  reasoning: string[];
};

export async function loadProjectStructureSummary(projectRoot: string) {
  if (!projectRoot || !(await exists(projectRoot))) {
    return undefined;
  }

  const [rootEntries, apps, packages, packageJson, existingConfigFiles, existingManifestFiles] =
    await Promise.all([
      listDir(projectRoot),
      listLimitedDir(path.join(projectRoot, "apps")),
      listLimitedDir(path.join(projectRoot, "packages")),
      readJsonSafe<PackageJsonRecord | null>(path.join(projectRoot, "package.json"), null),
      pickExistingNames(projectRoot, [
        "tsconfig.json",
        "bunfig.toml",
        "turbo.json",
        "vite.config.ts",
        "vite.config.js",
        "next.config.ts",
        "next.config.js",
        "next.config.mjs",
        "eslint.config.js",
        "eslint.config.mjs",
      ]),
      pickExistingNames(projectRoot, [
        "package.json",
        "pnpm-workspace.yaml",
        "bun.lock",
        "bun.lockb",
        "pnpm-lock.yaml",
        "package-lock.json",
        "yarn.lock",
      ]),
    ]);

  const normalizedRootEntries = rootEntries.sort().slice(0, 16);
  const scripts = Object.keys(packageJson?.scripts ?? {}).sort().slice(0, 8);
  const detectedStack = detectStack(packageJson).slice(0, 8);
  const hasPackageManifest = existingManifestFiles.includes("package.json");
  const hasWorkspaceShape =
    apps.length > 0 ||
    packages.length > 0 ||
    normalizedRootEntries.includes("src") ||
    normalizedRootEntries.includes("app");
  const hasBuildConfig = existingConfigFiles.some((item) =>
    ["tsconfig.json", "bunfig.toml", "turbo.json", "vite.config.ts", "vite.config.js", "next.config.ts", "next.config.js", "next.config.mjs"].includes(item)
  );
  const missingFoundations = [
    !hasPackageManifest ? "package.json" : "",
    !hasWorkspaceShape ? "应用或包目录骨架" : "",
    !hasBuildConfig ? "TypeScript/构建配置" : "",
  ].filter((item) => item.length > 0);
  const engineeringReadiness =
    !hasPackageManifest && !hasWorkspaceShape
      ? "bootstrap_needed"
      : missingFoundations.length > 0
        ? "engineering_foundation_needed"
        : "feature_ready";

  return {
    source: "project_root",
    root_entries: normalizedRootEntries,
    apps,
    packages,
    config_files: existingConfigFiles,
    manifest_files: existingManifestFiles,
    scripts,
    detected_stack: detectedStack,
    engineering_readiness: engineeringReadiness,
    should_foundation_first: engineeringReadiness !== "feature_ready",
    missing_foundations: missingFoundations,
    reasoning: buildReasoning({
      engineeringReadiness,
      hasPackageManifest,
      hasWorkspaceShape,
      hasBuildConfig,
      detectedStack,
    }),
  } satisfies ProjectStructureSummary;
}

async function listLimitedDir(dirPath: string) {
  if (!(await exists(dirPath))) {
    return [];
  }

  return (await listDir(dirPath)).sort().slice(0, 8);
}

async function pickExistingNames(projectRoot: string, names: string[]) {
  const entries = await Promise.all(
    names.map(async (name) => ((await exists(path.join(projectRoot, name))) ? name : null))
  );

  return entries.filter((item): item is string => Boolean(item));
}

function detectStack(packageJson: PackageJsonRecord | null) {
  const deps = {
    ...(packageJson?.dependencies ?? {}),
    ...(packageJson?.devDependencies ?? {}),
  };

  return [
    deps.next ? "Next.js" : "",
    deps.react ? "React" : "",
    deps.vue ? "Vue" : "",
    deps.svelte ? "Svelte" : "",
    deps.vite ? "Vite" : "",
    deps.typescript ? "TypeScript" : "",
    deps.hono ? "Hono" : "",
    deps.express ? "Express" : "",
    deps.fastify ? "Fastify" : "",
    deps.prisma ? "Prisma" : "",
    deps.drizzle ? "Drizzle" : "",
    deps["@supabase/supabase-js"] ? "Supabase" : "",
    deps.tailwindcss ? "Tailwind CSS" : "",
  ].filter((item) => item.length > 0);
}

function buildReasoning(input: {
  engineeringReadiness: ProjectStructureSummary["engineering_readiness"];
  hasPackageManifest: boolean;
  hasWorkspaceShape: boolean;
  hasBuildConfig: boolean;
  detectedStack: string[];
}) {
  const reasons: string[] = [];

  if (input.engineeringReadiness === "bootstrap_needed") {
    reasons.push("项目根目录下还缺少稳定的工程骨架，当前应优先补基础工程化。");
  }

  if (!input.hasPackageManifest) {
    reasons.push("尚未检测到 package.json，运行时与依赖入口还不稳定。");
  }

  if (!input.hasWorkspaceShape) {
    reasons.push("尚未检测到 apps/packages/src/app 等核心目录骨架。");
  }

  if (!input.hasBuildConfig) {
    reasons.push("尚未检测到 TypeScript 或主构建配置，说明工程基础还未成形。");
  }

  if (input.detectedStack.length > 0) {
    reasons.push(`当前已检测到技术栈信号：${input.detectedStack.join("、")}。`);
  }

  if (reasons.length === 0) {
    reasons.push("项目已经具备基础工程骨架，可以围绕业务 Feature 继续拆分和治理。");
  }

  return reasons.slice(0, 5);
}
