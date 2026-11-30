import { getFeatureById, getProjectSummary, listFeatures, listRuns, listSkills } from "@workflow/engine";
import { loadWorkspace } from "@workflow/workspace";

const cwd = process.env.WORKFLOW_PROJECT_ROOT || process.cwd();
const workspace = loadWorkspace(cwd);

const [, , scope, action, maybeId] = process.argv;

function output(value: unknown) {
  console.log(JSON.stringify(value, null, 2));
}

if (!scope) {
  console.log("Usage: workflow <project|feature|skill|run> <inspect|list|show> [id]");
  process.exit(0);
}

if (scope === "project" && action === "inspect") {
  output(getProjectSummary(workspace));
  process.exit(0);
}

if (scope === "feature" && action === "list") {
  output(listFeatures(workspace));
  process.exit(0);
}

if (scope === "feature" && action === "show" && maybeId) {
  output(getFeatureById(workspace, maybeId));
  process.exit(0);
}

if (scope === "skill" && action === "list") {
  output(listSkills(workspace));
  process.exit(0);
}

if (scope === "run" && action === "list") {
  output(listRuns(workspace));
  process.exit(0);
}

console.log("Unknown command");
process.exit(1);
