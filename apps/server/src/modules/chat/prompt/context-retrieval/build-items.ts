import type { BlueprintSpec, ChatSession, ProjectRecipe } from "@workflow/protocol";
import type { PromptRetrievalItem } from "./types";

type PromptStateSummary = {
  summary: string;
  inferred_goal: string;
  project_name: string;
  project_root: string;
  product_shape: string;
  target_users: string[];
  problems: string[];
  value_props: string[];
  mvp_hypothesis: string[];
  risks: string[];
  open_questions: string[];
  technical_decisions: Record<string, string>;
  repo_layout?: {
    root_structure: string[];
  };
  active_persona_skill_names: string[];
  feature_candidates: string[];
  project_presence?: {
    project_name: string;
    project_root: string;
  };
  pending_action?: {
    kind: string;
    title: string;
    payload: {
      project_name: string;
      project_root: string;
    };
  };
};

export function buildPromptRetrievalItems(input: {
  messages: ChatSession["messages"] | undefined;
  summarizedState: PromptStateSummary;
  blueprint?: BlueprintSpec | null;
  recipe?: ProjectRecipe | null;
}) {
  const items: PromptRetrievalItem[] = [];

  items.push(...buildMessageItems(input.messages));
  items.push(...buildStateItems(input.summarizedState));
  items.push(...buildBlueprintItems(input.blueprint));
  items.push(...buildRecipeItems(input.recipe));

  return items.filter((item) => item.text.trim().length > 0);
}

function buildMessageItems(messages: ChatSession["messages"] | undefined) {
  if (!Array.isArray(messages)) {
    return [];
  }

  const items: PromptRetrievalItem[] = [];

  messages.forEach((message, index) => {
    if (!message || typeof message !== "object") {
      return;
    }

    const content =
      typeof message.content === "string" ? truncateText(message.content, 320) : "";
    if (!content) {
      return;
    }

    items.push({
      id: `message-${index}`,
      kind: "message",
      label: `${message.role === "assistant" ? "assistant" : "user"}#${index + 1}`,
      text: content,
      priority: message.role === "user" ? 1.05 : 1,
    });
  });

  return items;
}

function buildStateItems(state: PromptStateSummary) {
  const items: PromptRetrievalItem[] = [];

  pushStateItem(items, "summary", "state.summary", state.summary, 1.05);
  pushStateItem(items, "goal", "state.goal", state.inferred_goal, 1.05);
  pushStateItem(items, "project-name", "state.project_name", state.project_name);
  pushStateItem(items, "project-root", "state.project_root", state.project_root);
  pushStateItem(items, "product-shape", "state.product_shape", state.product_shape);
  pushStateItem(items, "target-users", "state.target_users", state.target_users.join(" | "));
  pushStateItem(items, "problems", "state.problems", state.problems.join(" | "));
  pushStateItem(items, "value-props", "state.value_props", state.value_props.join(" | "));
  pushStateItem(items, "mvp", "state.mvp_hypothesis", state.mvp_hypothesis.join(" | "));
  pushStateItem(items, "risks", "state.risks", state.risks.join(" | "));
  pushStateItem(items, "questions", "state.open_questions", state.open_questions.join(" | "));
  pushStateItem(
    items,
    "personas",
    "state.active_persona_skill_names",
    state.active_persona_skill_names.join(" | "),
  );
  pushStateItem(
    items,
    "feature-candidates",
    "state.feature_candidates",
    state.feature_candidates.join(" | "),
    1.05,
  );

  const technicalDecisions = Object.entries(state.technical_decisions)
    .map(([key, value]) => `${key}: ${value}`)
    .join(" | ");
  pushStateItem(items, "technical-decisions", "state.technical_decisions", technicalDecisions);

  const rootStructure = state.repo_layout?.root_structure?.join(" | ") ?? "";
  pushStateItem(items, "repo-layout", "state.repo_layout", rootStructure);

  const projectPresence = [
    state.project_presence?.project_name,
    state.project_presence?.project_root,
  ]
    .filter(Boolean)
    .join(" | ");
  pushStateItem(items, "project-presence", "state.project_presence", projectPresence);

  if (state.pending_action) {
    pushStateItem(
      items,
      "pending-action",
      "state.pending_action",
      [
        state.pending_action.kind,
        state.pending_action.title,
        state.pending_action.payload.project_name,
        state.pending_action.payload.project_root,
      ]
        .filter(Boolean)
        .join(" | "),
        1.1,
    );
  }

  return items;
}

function buildBlueprintItems(blueprint?: BlueprintSpec | null) {
  if (!blueprint) {
    return [];
  }

  return buildArtifactItems("blueprint", [
    { id: "project", label: "blueprint.project", text: joinFields([
      blueprint.project.name,
      blueprint.project.tagline,
      blueprint.project.mission,
    ]), priority: 1.05 },
    { id: "target-users", label: "blueprint.target_users", text: blueprint.positioning.target_users.join(" | ") },
    { id: "core-problem", label: "blueprint.core_problem", text: blueprint.positioning.core_problem.join(" | ") },
    { id: "value-props", label: "blueprint.value_props", text: blueprint.positioning.value_props.join(" | ") },
    { id: "mvp-include", label: "blueprint.mvp_include", text: blueprint.mvp_scope.include.join(" | "), priority: 1.05 },
    { id: "mvp-exclude", label: "blueprint.mvp_exclude", text: blueprint.mvp_scope.exclude.join(" | ") },
    {
      id: "features",
      label: "blueprint.features",
      text: blueprint.features
        .slice(0, 8)
        .map((feature) => joinFields([feature.title, feature.description, feature.priority]))
        .join(" | "),
      priority: 1.08,
    },
    { id: "risks", label: "blueprint.risks", text: blueprint.risks.join(" | ") },
    {
      id: "next-steps",
      label: "blueprint.immediate_next_steps",
      text: blueprint.immediate_next_steps.join(" | "),
      priority: 1.04,
    },
  ]);
}

function buildRecipeItems(recipe?: ProjectRecipe | null) {
  if (!recipe) {
    return [];
  }

  return buildArtifactItems("recipe", [
    { id: "project", label: "recipe.project", text: joinFields([
      recipe.project.name,
      recipe.project.tagline,
      recipe.project.mission,
    ]), priority: 1.05 },
    {
      id: "product-scope",
      label: "recipe.product_scope",
      text: joinFields([
        recipe.product_scope.summary,
        recipe.product_scope.mvp_goal,
        recipe.product_scope.target_users.join(" | "),
        recipe.product_scope.feature_titles.join(" | "),
      ]),
      priority: 1.08,
    },
    {
      id: "technical-decisions",
      label: "recipe.technical_decisions",
      text: Object.entries(recipe.technical_decisions)
        .map(([key, value]) => `${key}: ${value}`)
        .join(" | "),
      priority: 1.04,
    },
    {
      id: "architecture-rules",
      label: "recipe.architecture_rules",
      text: recipe.architecture_rules.join(" | "),
    },
    {
      id: "repo-layout",
      label: "recipe.repo_layout",
      text: joinFields([
        recipe.repo_layout.root_structure.join(" | "),
        recipe.repo_layout.apps.join(" | "),
        recipe.repo_layout.packages.join(" | "),
      ]),
    },
    {
      id: "open-decisions",
      label: "recipe.open_decisions",
      text: recipe.open_decisions.join(" | "),
      priority: 1.06,
    },
    {
      id: "decision-log",
      label: "recipe.decision_log",
      text: recipe.decision_log.join(" | "),
    },
  ]);
}

function buildArtifactItems(
  prefix: "blueprint" | "recipe",
  items: Array<{ id: string; label: string; text: string; priority?: number }>,
) {
  return items
    .filter((item) => item.text.trim().length > 0)
    .map((item) => ({
      id: `${prefix}-${item.id}`,
      kind: "artifact" as const,
      label: item.label,
      text: truncateText(item.text, 360),
      priority: item.priority ?? 1,
    }));
}

function pushStateItem(
  items: PromptRetrievalItem[],
  id: string,
  label: string,
  text: string,
  priority = 1,
) {
  if (!text.trim()) {
    return;
  }

  items.push({
    id: `state-${id}`,
    kind: "state",
    label,
    text: truncateText(text, 320),
    priority,
  });
}

function joinFields(parts: string[]) {
  return parts.filter((part) => part.trim().length > 0).join(" | ");
}

function truncateText(value: string, maxChars: number) {
  const normalized = value.trim();
  if (normalized.length <= maxChars) {
    return normalized;
  }

  return `${normalized.slice(0, Math.max(0, maxChars - 1)).trimEnd()}...`;
}
