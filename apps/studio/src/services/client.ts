import type {
  ChatActionKind,
  ChatActionPriority,
  ChatFeaturePrioritization,
  ChatFeatureSnapshot,
  ChatInteractionMode,
  ChatProjectAssessment,
  ChatProjectExecutionAssessment,
  ChatRecommendedActionSource,
  ChatStage,
  ChatStageMeta,
  ChatThinkingEvent,
  ChatUiHint,
  ProjectInfo,
  ProjectRecipe,
  SkillRuntime,
} from "@workflow/protocol";
import type { BlueprintDraft } from "@/pages/start/artifacts";

export type ChatRecommendedAction = {
  id: string;
  kind: ChatActionKind;
  title: string;
  description?: string;
  priority: ChatActionPriority;
  reason: string;
  confirmRequired: boolean;
  enabled: boolean;
  blockedBy: string[];
  payload?: Record<string, unknown>;
  source: ChatRecommendedActionSource;
};

export type ChatClientContext = {
  projectRoot?: string;
};

export type WorkspacePreferencesResponse = {
  defaultProjectRoot: string | null;
};

export type ChatStageResolutionDebug = {
  requested_stage_provided: boolean;
  requested_stage: ChatStage;
  session_stage: ChatStage;
  inferred_stage: ChatStage;
  final_stage: ChatStage;
  used_requested_stage: boolean;
  requested_stage_capped_from?: ChatStage;
  session_stage_capped_from?: ChatStage;
  signals: {
    has_verified_project: boolean;
    create_project_requested: boolean;
    project_ready_by_readiness: boolean;
    has_recipe_signals: boolean;
    recipe_signal_sources: string[];
    has_blueprint_signals: boolean;
    blueprint_signal_score: number;
    blueprint_signal_breakdown: {
      target_users: number;
      problems: number;
      mvp_hypothesis: number;
      feature_candidates: number;
      inferred_goal: number;
    };
  };
};

export type ChatPromptDebugInfo = {
  stage: ChatStage;
  prompt_stage?: ChatStage;
  raw_llm_stage?: string;
  final_stage?: ChatStage;
  prompt_stage_resolution?: ChatStageResolutionDebug;
  final_stage_resolution?: ChatStageResolutionDebug;
  input_profile: {
    trimmedInput: string;
    charCount: number;
    recentMessageCount: number;
    hasStateSignals: boolean;
    isWeak: boolean;
  };
  selected_capabilities: Array<{
    capability: string;
    reason: string;
  }>;
  suppressed_capabilities: Array<{
    capability: string;
    reason: string;
  }>;
};

export type ChatMessageResponse = {
  chatId: string;
  session_persona_skill_ids?: string[];
  reply_md: string;
  reply_role?: "assistant" | "skill";
  speaker?: string;
  messages?: Array<{
    id: string;
    role: string;
    speaker?: string;
    content: string;
    created_at: string;
    meta?: Record<string, unknown>;
  }>;
  message?: {
    id: string;
    role: string;
    speaker?: string;
    content: string;
    created_at: string;
    meta?: Record<string, unknown>;
  };
  state: Record<string, unknown>;
  stage: ChatStage;
  stage_meta: ChatStageMeta;
  clarity: number;
  maturity: number;
  next_action: string;
  interaction_mode: ChatInteractionMode;
  reasoning_summary?: string;
  ui_hint?: ChatUiHint;
  project_assessment?: ChatProjectAssessment;
  project_execution_assessment?: ChatProjectExecutionAssessment;
  feature_snapshot?: ChatFeatureSnapshot;
  feature_prioritization?: ChatFeaturePrioritization;
  prompt_debug?: ChatPromptDebugInfo;
  recommended_actions: ChatRecommendedAction[];
  llm_source: string;
  action_buttons: Array<{
    id: string;
    label: string;
    action: string;
    primary?: boolean;
  }>;
  questions: {
    critical: string[];
    optional: string[];
    suggested_focus?: string;
  };
  blueprint?: null | {
    id: string;
    blueprint: BlueprintDraft;
    artifacts: {
      json: string;
      markdown: string;
    };
  };
  recipe?: null | {
    id: string;
    recipe: ProjectRecipe;
    artifacts: {
      json: string;
      markdown: string;
    };
  };
  project?: {
    id: string;
    name: string;
    root: string;
    workflowRoot: string;
  };
};

export type RoundtableSkillSpec = {
  id: string;
  name: string;
  kind: "persona" | "capability" | "tool";
  source: "builtin" | "user" | "imported" | "generated";
  scope: "roundtable" | "system" | "project" | "workspace" | "general";
  visibility: "public" | "internal";
  title: string;
  category: string;
  description: string;
  avatar?: string;
  prompt: string;
  runtime?: SkillRuntime;
  style: string;
  enabled: boolean;
  created_at?: string;
  updated_at?: string;
};

export type ProjectScaffoldCommandDetail = {
  command: string;
  args: string[];
  cwd?: string;
  reason?: string;
};

export type ProjectScaffoldDetail = {
  skill_id: string;
  llm_source: string;
  strategy: "synthesize" | "bootstrap_then_overlay";
  template: string;
  commands: ProjectScaffoldCommandDetail[];
  generated_at: string;
  generated_files: string[];
  project_id: string;
  project_root: string;
  plan_markdown: string;
};

export type ProjectDetailResponse = ProjectInfo & {
  scaffold: ProjectScaffoldDetail | null;
};

export type ChatHistoryResponse = {
  chatId: string;
  session_persona_skill_ids: string[];
  session: {
    id: string;
    purpose: string;
    stage: ChatStage;
    created_at: string;
    updated_at: string;
  };
  messages: Array<{
    id: string;
    role: string;
    speaker?: string;
    content: string;
    created_at: string;
    meta?: Record<string, unknown>;
  }>;
  state: Record<string, unknown>;
  last_result: null | {
    stage?: ChatStage;
    stage_meta?: ChatStageMeta;
    clarity?: number;
    maturity?: number;
    next_action?: string;
    interaction_mode?: ChatInteractionMode;
    reasoning_summary?: string;
    ui_hint?: ChatUiHint;
    project_assessment?: ChatProjectAssessment;
    project_execution_assessment?: ChatProjectExecutionAssessment;
    feature_snapshot?: ChatFeatureSnapshot;
    feature_prioritization?: ChatFeaturePrioritization;
    prompt_debug?: ChatPromptDebugInfo;
    recommended_actions?: ChatRecommendedAction[];
    llm_source?: string;
    action_buttons?: Array<{
      id: string;
      label: string;
      action: string;
      primary?: boolean;
    }>;
    questions?: {
      critical?: string[];
      optional?: string[];
      suggested_focus?: string;
    };
  };
  blueprint?: null | {
    id: string;
    blueprint: BlueprintDraft;
    artifacts: {
      json: string;
      markdown: string;
    };
  };
  recipe?: null | {
    id: string;
    recipe: ProjectRecipe;
    artifacts: {
      json: string;
      markdown: string;
    };
  };
};

export type ChatThinkingStreamHandle = {
  requestId: string;
  close: () => void;
};

export type ChatPersonaSelectionResponse = {
  chatId: string;
  state: Record<string, unknown>;
  session_persona_skill_ids: string[];
};

export type ProjectRecipeDraftResponse = {
  recipe: ProjectRecipe;
  artifacts: {
    json: string;
    markdown: string;
  };
};

export type ProjectRecipeChatResponse = {
  reply_md: string;
  recipe: ProjectRecipe;
  artifacts: {
    json: string;
    markdown: string;
  };
};

export type MaterializeProjectResponse = {
  project: ProjectInfo;
  readiness: ChatStageMeta["readiness"];
};

export type RoundtableRunResponse = {
  chatId: string;
  message: {
    id: string;
    role: string;
    speaker?: string;
    content: string;
    created_at: string;
    meta?: Record<string, unknown>;
  };
  state: Record<string, unknown>;
  llm_source: string;
  roundtable: {
    id: string;
    idea_id: string;
    mode: string;
    skill_ids: string[];
    input_context: string;
    opinions: Array<{
      skill_id: string;
      skill_name: string;
      summary: string;
      observations: string[];
      risks: string[];
      suggestions: string[];
      decision_impact: string;
      should_update_canvas: boolean;
    }>;
    synthesis: {
      summary: string;
      consensus: string[];
      conflicts: string[];
      recommended_next_step: string;
    };
    created_at: string;
  };
};

export type SkillRegistryResponse = {
  skills: RoundtableSkillSpec[];
};

export type InstalledSkillDescriptor = {
  skill_id: string;
  install_dir: string;
  entry: string;
  files: Record<string, string>;
  has_entry: boolean;
};

export type InstalledSkillRegistryResponse = {
  skills: InstalledSkillDescriptor[];
};

export type NuwaExampleDescriptor = {
  example_id: string;
  source_dir: string;
  name: string;
  title: string;
  description: string;
  prompt: string;
  category: string;
  style: string;
  has_fidelity: boolean;
  references_count: number;
};

export type NuwaExamplesResponse = {
  examples: NuwaExampleDescriptor[];
};

export type NuwaPersonaCreateResponse = {
  skill: RoundtableSkillSpec;
  source: "nuwa-skill" | "local_fallback";
};

export type NuwaExampleImportResponse = {
  skill: RoundtableSkillSpec;
  source: "nuwa-example";
  example_id: string;
};

export type ChatSessionSummary = {
  id: string;
  title: string;
  preview: string;
  updated_at: string;
  created_at: string;
  status: "active" | "archived";
  stage: string;
  stage_meta?: ChatStageMeta;
  llm_source?: string;
  has_blueprint: boolean;
};

export type ChatSessionListResponse = {
  active: ChatSessionSummary[];
  archived: ChatSessionSummary[];
};


export interface RequestContext {
  root?: string;
  featureId?: string;
  includeInternal?: boolean;
}

export type ChatScope = "incubating" | "project";

type ApiErrorPayload = {
  error?: string;
  code?: string;
  retryable?: boolean;
  chatId?: string;
};

export class ApiRequestError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly retryable: boolean;
  readonly chatId?: string;

  constructor(
    message: string,
    input: {
      status: number;
      code?: string;
      retryable?: boolean;
      chatId?: string;
    },
  ) {
    super(message);
    this.name = "ApiRequestError";
    this.status = input.status;
    this.code = input.code;
    this.retryable = Boolean(input.retryable);
    this.chatId = input.chatId;
  }
}

const API_BASE = "http://localhost:8787/api";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, options);
  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";
    const payload = contentType.includes("application/json")
      ? await response.json().catch(() => null)
      : null;
    const detail =
      payload && typeof payload === "object"
        ? ((payload as ApiErrorPayload).error ?? "")
        : await response.text().catch(() => "");
    throw new ApiRequestError(
      detail
        ? `Request failed: ${response.status} ${detail}`
        : `Request failed: ${response.status}`,
      {
        status: response.status,
        code:
          payload && typeof payload === "object"
            ? (payload as ApiErrorPayload).code
            : undefined,
        retryable:
          payload && typeof payload === "object"
            ? (payload as ApiErrorPayload).retryable
            : false,
        chatId:
          payload && typeof payload === "object"
            ? (payload as ApiErrorPayload).chatId
            : undefined,
      },
    );
  }
  return response.json() as Promise<T>;
}

export function openChatThinkingStream(input: {
  workflowRoot: string;
  requestId: string;
  onEvent: (event: ChatThinkingEvent) => void;
}) {
  const source = new EventSource(
    `${API_BASE}/chat/thinking/stream?${new URLSearchParams({
      workflowRoot: input.workflowRoot,
      requestId: input.requestId,
    }).toString()}`,
  );

  source.addEventListener("thinking", (message) => {
    if (!(message instanceof MessageEvent)) {
      return;
    }

    try {
      input.onEvent(JSON.parse(message.data) as ChatThinkingEvent);
    } catch {
      // Ignore malformed transient events to keep the stream resilient.
    }
  });

  source.onerror = () => {
    source.close();
  };

  return {
    requestId: input.requestId,
    close: () => source.close(),
  } satisfies ChatThinkingStreamHandle;
}

export async function pickNativeProject() {
  const res = await request<{
    root: string;
    name: string;
    hasWorkflow: boolean;
  }>("/projects/pick-native", {
    method: "POST",
  });

  return res;
}

export async function validateProject(root: string) {
  const res = await request<{
    root: string;
    name: string;
    hasWorkflow: boolean;
  }>("/projects/validate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ root }),
  });

  return res;
}

function buildQuery(ctx?: RequestContext) {
  if (!ctx) return "";
  const params = new URLSearchParams();
  if (ctx.root) params.append("root", ctx.root);
  if (ctx.featureId) params.append("featureId", ctx.featureId);
  if (ctx.includeInternal) params.append("includeInternal", "true");
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export const api = {
  health: () => request<{ status: string; name: string }>("/health"),
  sendMessage: (data: {
    workflowRoot: string;
    input: string;
    chatId?: string;
    mentionSkillIds?: string[];
    sessionPersonaSkillIds?: string[];
    clientContext?: ChatClientContext;
    thinkingRequestId?: string;
    chatScope?: ChatScope;
  }) =>
    request<ChatMessageResponse>("/chat/message", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),
  retryChatTurn: (data: {
    workflowRoot: string;
    chatId: string;
    sessionPersonaSkillIds?: string[];
    clientContext?: ChatClientContext;
    thinkingRequestId?: string;
  }) =>
    request<ChatMessageResponse>("/chat/retry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),
  getChat: (data: { workflowRoot: string; chatId: string; chatScope?: ChatScope }) =>
    request<ChatHistoryResponse>(
      `/chat/${data.chatId}?${new URLSearchParams({
        workflowRoot: data.workflowRoot,
        ...(data.chatScope ? { chatScope: data.chatScope } : {}),
      }).toString()}`
    ),
  updateChatPersonas: (data: {
    workflowRoot: string;
    chatId: string;
    skillIds: string[];
  }) =>
    request<ChatPersonaSelectionResponse>(`/chat/${data.chatId}/personas`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workflowRoot: data.workflowRoot,
        skillIds: data.skillIds,
      }),
    }),
  listChats: (data: { workflowRoot: string; chatScope?: ChatScope }) =>
    request<ChatSessionListResponse>(
      `/chat?${new URLSearchParams({
        workflowRoot: data.workflowRoot,
        ...(data.chatScope ? { chatScope: data.chatScope } : {}),
      }).toString()}`
    ),
  roundtableSkills: (data: { workflowRoot: string }) =>
    request<{ skills: RoundtableSkillSpec[] }>(
      `/chat/roundtable/skills?${new URLSearchParams({
        workflowRoot: data.workflowRoot,
      }).toString()}`
    ),
  runRoundtable: (data: {
    workflowRoot: string;
    chatId: string;
    skillIds?: string[];
    inputContext?: string;
  }) =>
    request<RoundtableRunResponse>(`/chat/${data.chatId}/roundtable`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workflowRoot: data.workflowRoot,
        skillIds: data.skillIds ?? [],
        inputContext: data.inputContext,
      }),
    }),
  skillRegistry: (ctx?: RequestContext) =>
    request<SkillRegistryResponse>(`/skill-registry${buildQuery(ctx)}`),
  installedSkillRegistry: () =>
    request<InstalledSkillRegistryResponse>("/skill-registry/installed-skills"),
  nuwaExamples: () =>
    request<NuwaExamplesResponse>("/skill-registry/nuwa-examples"),
  createSkillRegistryEntry: (data: {
    root?: string;
    id: string;
    name: string;
    kind: "persona" | "capability" | "tool";
    source?: "builtin" | "user" | "imported" | "generated";
    scope?: "roundtable" | "system" | "project" | "workspace" | "general";
    visibility?: "public" | "internal";
    title: string;
    category: string;
    description: string;
    prompt: string;
    runtime?: SkillRuntime;
    style?: string;
    enabled?: boolean;
    avatar?: string;
  }) =>
    request<{ skill: RoundtableSkillSpec }>("/skill-registry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),
  createNuwaPersonaSkill: (data: {
    root?: string;
    name: string;
    focus?: string;
    useCase?: string;
    sourceNotes?: string;
  }) =>
    request<NuwaPersonaCreateResponse>("/skill-registry/nuwa-persona", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),
  importNuwaExampleSkill: (data: {
    root?: string;
    example_id: string;
    id: string;
    name: string;
    title: string;
    category: string;
    description: string;
    prompt: string;
    style: string;
    avatar?: string;
  }) =>
    request<NuwaExampleImportResponse>("/skill-registry/nuwa-examples/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),
  archiveChat: (data: {
    workflowRoot: string;
    chatId: string;
    archived?: boolean;
    chatScope?: ChatScope;
  }) =>
    request<{ chatId: string; status: "active" | "archived" }>(
      `/chat/${data.chatId}/archive`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workflowRoot: data.workflowRoot,
          archived: data.archived ?? true,
          chatScope: data.chatScope,
        }),
      }
    ),
  deleteChat: (data: { workflowRoot: string; chatId: string; chatScope?: ChatScope }) =>
    request<{ chatId: string; deleted: boolean }>(
      `/chat/${data.chatId}?${new URLSearchParams({
        workflowRoot: data.workflowRoot,
        ...(data.chatScope ? { chatScope: data.chatScope } : {}),
      }).toString()}`,
      {
        method: "DELETE",
      }
    ),
  dashboard: (ctx?: RequestContext) =>
    request<any>(`/dashboard${buildQuery(ctx)}`),
  project: (ctx?: RequestContext) =>
    request<ProjectDetailResponse>(`/project${buildQuery(ctx)}`),
  projects: () =>
    request<{
      projects: ProjectInfo[];
    }>("/projects"),
  workspacePreferences: () =>
    request<WorkspacePreferencesResponse>("/workspace/preferences"),
  updateWorkspacePreferences: (data: {
    defaultProjectRoot: string | null;
  }) =>
    request<WorkspacePreferencesResponse>("/workspace/preferences", {
      method: "POST",
      body: JSON.stringify(data),
      headers: { "Content-Type": "application/json" },
    }),
  createProject: (data: {
    root: string;
    name?: string;
    initialize?: boolean;
  }) =>
    request<any>("/projects", {
      method: "POST",
      body: JSON.stringify(data),
      headers: { "Content-Type": "application/json" },
    }),
  materializeProject: (data: {
    workflowRoot: string;
    chatId: string;
    projectName?: string;
    projectRoot?: string;
  }) =>
    request<MaterializeProjectResponse>("/projects/materialize", {
      method: "POST",
      body: JSON.stringify(data),
      headers: { "Content-Type": "application/json" },
    }),
  features: (ctx?: RequestContext) =>
    request<{ features: any[] }>(`/features${buildQuery(ctx)}`),
  feature: (id: string, ctx?: RequestContext) =>
    request<any>(`/features/${id}${buildQuery({ ...ctx, featureId: id })}`),
  skills: (ctx?: RequestContext) =>
    request<{ skills: any[] }>(`/skills${buildQuery(ctx)}`),
  runs: (ctx?: RequestContext) =>
    request<{ runs: any[] }>(`/runs${buildQuery(ctx)}`),
  createInstruction: (
    data: {
      featureId: string;
      stage?: string;
      intent:
        | "run-stage"
        | "retry-stage"
        | "append-changelog"
        | "override-model"
        | "inspect-artifact"
        | "pause-feature"
        | "resume-feature"
        | "manual-note";
      mode?: "quick-action" | "form" | "chat";
      payload?: Record<string, unknown>;
    },
    ctx?: RequestContext
  ) =>
    request<{ instruction: any; run: any }>(`/instructions${buildQuery(ctx)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...data,
        mode: data.mode ?? "form",
        payload: data.payload ?? {},
      }),
    }),
  generateBlueprint: (data: {
    root?: string;
    workflowRoot?: string;
    chatId?: string;
    currentState?: Record<string, unknown>;
  }) =>
    request<{
      blueprint: any;
      artifacts: {
        json: string;
        markdown: string;
      };
    }>("/blueprint/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),
  generateProjectRecipeDraft: (data: {
    root?: string;
    workflowRoot?: string;
    chatId?: string;
    blueprintId?: string;
    blueprint?: Record<string, unknown>;
  }) =>
    request<ProjectRecipeDraftResponse>("/blueprint/project-recipe-draft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),
  updateProjectRecipe: (data: {
    root?: string;
    workflowRoot?: string;
    chatId?: string;
    recipeId: string;
    input: string;
  }) =>
    request<ProjectRecipeChatResponse>(
      `/project-recipes/${encodeURIComponent(data.recipeId)}/chat`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          root: data.root,
          workflowRoot: data.workflowRoot,
          chatId: data.chatId,
          input: data.input,
        }),
      },
    ),
};
