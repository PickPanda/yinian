import { Hono } from "hono";
import {
  getDashboardHandler,
  getFeatureDetailHandler,
  getFeaturesHandler,
  getFeatureSkillsHandler,
  getProjectHandler,
  getRunsHandler,
} from "../modules/workflow/feature";
import {
  createInstructionHandler,
} from "../modules/workflow/instructions";
import {
  createNuwaPersonaHandler,
  createSkillRegistryHandler,
  getInstalledSkillsHandler,
  getNuwaExamplesHandler,
  getSkillRegistryHandler,
  importNuwaExampleHandler,
} from "../modules/workflow/skill-registry";
import { streamWorkflowEventsHandler } from "../modules/workflow/events";
import {
  getWorkspacePreferencesHandler,
  updateWorkspacePreferencesHandler,
} from "./workspace-preferences";

const router = new Hono();
router.get("/workspace/preferences", getWorkspacePreferencesHandler);
router.post("/workspace/preferences", updateWorkspacePreferencesHandler);
router.get("/project", getProjectHandler);
router.get("/dashboard", getDashboardHandler);
router.get("/features", getFeaturesHandler);
router.get("/features/:id", getFeatureDetailHandler);
router.get("/skills", getFeatureSkillsHandler);
router.get("/skill-registry", getSkillRegistryHandler);
router.get("/skill-registry/installed-skills", getInstalledSkillsHandler);
router.get("/skill-registry/nuwa-examples", getNuwaExamplesHandler);
router.post("/skill-registry", createSkillRegistryHandler);
router.post("/skill-registry/nuwa-examples/import", importNuwaExampleHandler);
router.post("/skill-registry/nuwa-persona", createNuwaPersonaHandler);
router.get("/runs", getRunsHandler);
router.post("/instructions", createInstructionHandler);
router.get("/events/stream", streamWorkflowEventsHandler);

export default router;
