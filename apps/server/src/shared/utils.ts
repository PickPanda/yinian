export function resolveProjectRoot() {
  return process.env.WORKFLOW_PROJECT_ROOT || process.cwd();
}
