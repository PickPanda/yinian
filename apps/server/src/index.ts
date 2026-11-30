import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import chatRouter from "./routes/chat";
import healthRouter from "./routes/health";
import blueprintRouter from "./routes/blueprint";
import projectsRouter from "./routes/projects";
import workflowRouter from "./routes/workflow";

const app = new Hono();

app.use("*", logger());
app.use("*", cors());

// Routes
app.route("/api/health", healthRouter);
app.route("/api/projects", projectsRouter);
app.route("/api/chat", chatRouter);
app.route("/api", blueprintRouter);
app.route("/api", workflowRouter);

const port = Number(process.env.PORT || 8787);
console.log(`Workflow server running at http://localhost:${port}`);

export default {
  port,
  fetch: app.fetch,
};
