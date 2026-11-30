import type { Context } from "hono";
import {
  buildDashboardSummary,
  buildFeatureTimeline,
  getFeatureById,
  listFeatures,
  listRuns,
  listSkills as listFeatureSkills,
} from "@workflow/feature";
import { getWorkspace } from "../../lib/workspace/resolver";
import { buildProjectDetail } from "./project-detail";

export async function getProjectHandler(c: Context) {
  try {
    const workspace = await getWorkspace(c);
    return c.json(await buildProjectDetail(workspace));
  } catch (error: any) {
    return c.json({ error: error.message }, 400);
  }
}

export async function getDashboardHandler(c: Context) {
  try {
    const workspace = await getWorkspace(c);
    return c.json(await buildDashboardSummary(workspace));
  } catch (error: any) {
    return c.json({ error: error.message }, 400);
  }
}

export async function getFeaturesHandler(c: Context) {
  try {
    const workspace = await getWorkspace(c);
    return c.json({
      features: await listFeatures(workspace),
    });
  } catch (error: any) {
    return c.json({ error: error.message }, 400);
  }
}

export async function getFeatureDetailHandler(c: Context) {
  try {
    const workspace = await getWorkspace(c);
    const featureId = c.req.param("id");
    if (!featureId) {
      return c.json({ error: "Feature id is required" }, 400);
    }
    const feature = await getFeatureById(workspace, featureId);

    if (!feature) {
      return c.json({ message: "Feature not found" }, 404);
    }

    return c.json({
      feature,
      timeline: await buildFeatureTimeline(workspace, feature.id),
    });
  } catch (error: any) {
    return c.json({ error: error.message }, 400);
  }
}

export async function getFeatureSkillsHandler(c: Context) {
  try {
    const workspace = await getWorkspace(c);
    return c.json({
      skills: await listFeatureSkills(workspace),
    });
  } catch (error: any) {
    return c.json({ error: error.message }, 400);
  }
}

export async function getRunsHandler(c: Context) {
  try {
    const workspace = await getWorkspace(c);
    return c.json({
      runs: await listRuns(workspace),
    });
  } catch (error: any) {
    return c.json({ error: error.message }, 400);
  }
}
