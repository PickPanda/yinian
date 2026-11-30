import { Hono } from "hono";
import { resolveProjectRoot } from "../shared/utils";

const router = new Hono();

router.get("/", (c) => {
  return c.json({
    name: "workflow-server",
    status: "ok",
    projectRoot: resolveProjectRoot(),
    now: new Date().toISOString(),
  });
});

export default router;
