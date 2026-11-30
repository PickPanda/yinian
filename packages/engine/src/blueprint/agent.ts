import path from "node:path";
import {
  BlueprintSpecSchema,
  type BlueprintSpec,
  type BuiltinFlowId,
} from "@workflow/protocol";
import { buildMessages, runLLM, safeParseJson } from "@workflow/llm";
import { makeId, now } from "@workflow/workspace";
import { BLUEPRINT_PROMPT } from "./prompt";

export type RunBlueprintDraftInput = {
  current_state?: Record<string, unknown>;
  project_root?: string;
};

export async function runBlueprintDraft({
  current_state,
  project_root,
}: RunBlueprintDraftInput): Promise<BlueprintSpec> {
  const fallback = buildBlueprintFallback(current_state ?? {}, project_root);

  try {
    const response = await runLLM({
      profile: "strong_reasoning",
      responseFormat: "json",
      temperature: 0.3,
      messages: buildMessages({
        system: BLUEPRINT_PROMPT,
        user: buildBlueprintUserPrompt({
          current_state: current_state ?? {},
          fallback,
        }),
      }),
    });

    const json = safeParseJson(response.content);
    const parsed = BlueprintSpecSchema.safeParse(json);

    if (parsed.success) {
      return parsed.data;
    }
  } catch {
    // Fall back to a deterministic draft so the V0.3 chain remains usable.
  }

  return fallback;
}

function buildBlueprintUserPrompt(input: {
  current_state: Record<string, unknown>;
  fallback: BlueprintSpec;
}) {
  return `
当前结构化状态：

${JSON.stringify(input.current_state, null, 2)}

如果信息不足，请至少输出一份不弱于以下草案质量的 BlueprintSpec：

${JSON.stringify(input.fallback, null, 2)}

请输出 BlueprintSpec JSON。
`;
}

function buildBlueprintFallback(
  state: Record<string, unknown>,
  projectRoot?: string
): BlueprintSpec {
  const timestamp = now();
  const blueprintId = makeId("bp");
  const projectName =
    readString(state, "project_name") ??
    readNestedString(state, ["smart_defaults", "project_name"]) ??
    inferProjectName(state, projectRoot);

  const projectTagline =
    readString(state, "product_shape") ??
    readString(state, "summary") ??
    "AI Native Workspace";

  const mission =
    readString(state, "inferred_goal") ??
    readString(state, "summary") ??
    "让 AI 持续推进项目，而不是只回答问题。";

  const targetUsers = readStringArray(state, "target_users");
  const problems = readStringArray(state, "problems");
  const valueProps = readStringArray(state, "value_props");
  const risks = readStringArray(state, "risks");
  const mvpHypothesis = readStringArray(state, "mvp_hypothesis");
  const openQuestions = readStringArray(state, "open_questions");
  const featureCandidates = readFeatureCandidates(state);

  return BlueprintSpecSchema.parse({
    id: blueprintId,
    idea_id: readString(state, "idea_id") ?? readString(state, "chat_id") ?? blueprintId,
    version: 1,
    status: "draft",
    project: {
      id: slugify(projectName),
      name: projectName,
      tagline: projectTagline,
      mission,
    },
    positioning: {
      target_users: targetUsers,
      core_problem: problems,
      value_props: valueProps,
      differentiation: buildDifferentiation(state),
    },
    mvp_scope: {
      include: mvpHypothesis,
      exclude: buildMvpExcludes(state),
    },
    stack: {
      frontend: readNestedString(state, ["smart_defaults", "frontend"]),
      backend: readNestedString(state, ["smart_defaults", "backend"]),
      runtime: readNestedString(state, ["smart_defaults", "runtime"]),
      database: readNestedString(state, ["smart_defaults", "database"]),
      ai: readNestedString(state, ["smart_defaults", "ai"]),
      notes: [],
    },
    milestones: [
      {
        id: "m1",
        title: "MVP",
        goal: mission,
        order: 1,
      },
    ],
    features: featureCandidates.map((item, index) => ({
      id: item.id || `feature-${index + 1}`,
      title: item.title,
      description: item.description,
      priority: index < 2 ? "P0" : "P1",
      stage: "idea",
      depends_on: [],
    })),
    risks,
    immediate_next_steps: buildImmediateNextSteps(
      mvpHypothesis,
      openQuestions,
      featureCandidates.map((item) => item.title)
    ),
    created_at: timestamp,
    updated_at: timestamp,
  });
}

function inferProjectName(
  state: Record<string, unknown>,
  projectRoot?: string
) {
  const goal = readString(state, "inferred_goal");
  if (goal) {
    return compactTitle(goal);
  }

  if (projectRoot) {
    return path.basename(projectRoot);
  }

  return "Untitled Blueprint";
}

function compactTitle(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "Untitled Blueprint";
  return trimmed.length > 32 ? `${trimmed.slice(0, 32).trim()}...` : trimmed;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/gi, "-")
    .replace(/^-+|-+$/g, "") || "project";
}

function buildDifferentiation(state: Record<string, unknown>) {
  const productShape = readString(state, "product_shape");
  return productShape ? [productShape] : [];
}

function buildMvpExcludes(state: Record<string, unknown>) {
  const defaults = readNestedArray(state, ["smart_defaults", "exclude"]);
  return defaults.length ? defaults : [];
}

function buildImmediateNextSteps(
  mvpHypothesis: string[],
  openQuestions: string[],
  features: string[]
) {
  const steps = [
    ...mvpHypothesis.slice(0, 2).map((item) => `确认 MVP 范围：${item}`),
    ...features.slice(0, 2).map((item) => `细化 Feature：${item}`),
    ...openQuestions.slice(0, 2).map((item) => `回答关键问题：${item}`),
  ];

  return Array.from(new Set(steps)).slice(0, 6);
}

function readString(
  state: Record<string, unknown>,
  key: string
) {
  const value = state[key];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function readNestedString(
  state: Record<string, unknown>,
  keys: string[]
) {
  const value = readNested(state, keys);
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function readStringArray(
  state: Record<string, unknown>,
  key: string
) {
  const value = state[key];
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

function readNestedArray(
  state: Record<string, unknown>,
  keys: string[]
) {
  const value = readNested(state, keys);
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

function readNested(
  state: Record<string, unknown>,
  keys: string[]
): unknown {
  let current: unknown = state;

  for (const key of keys) {
    if (!current || typeof current !== "object" || Array.isArray(current)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[key];
  }

  return current;
}

function readFeatureCandidates(state: Record<string, unknown>) {
  const value = state.feature_candidates;
  if (!Array.isArray(value)) return [];

  return value
    .map((item, index) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return null;
      const record = item as Record<string, unknown>;
      const title = typeof record.title === "string" ? record.title.trim() : "";
      if (!title) return null;

      return {
        id: slugify(title) || `feature-${index + 1}`,
        title,
        description:
          typeof record.description === "string" ? record.description.trim() : "",
        flow_id: normalizeFlowId(record.flow_id),
      };
    })
    .filter(
      (
        item
      ): item is {
        id: string;
        title: string;
        description: string;
        flow_id: BuiltinFlowId;
      } => Boolean(item)
    );
}

function normalizeFlowId(value: unknown): BuiltinFlowId {
  return value === "design" ||
    value === "research" ||
    value === "content"
    ? value
    : "development";
}
