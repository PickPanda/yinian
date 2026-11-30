import {
  CHAT_ACTION_KINDS,
  CHAT_THINKING_ARTIFACT_ACTIONS,
  CHAT_THINKING_ARTIFACT_KINDS,
  type ChatSession,
  type ChatThinkingArtifact,
} from "@workflow/protocol";
import {
  readRecord,
  readStringArray,
  readTrimmedString,
} from "@/shared/value-readers";

const MAX_ARTIFACT_FILE_COUNT = 6;

export function createSessionContextArtifacts(
  session: Pick<ChatSession, "related">
): ChatThinkingArtifact[] {
  const artifacts: ChatThinkingArtifact[] = [];
  const blueprintId = readTrimmedString(session.related?.blueprint_id);
  const recipeId = readTrimmedString(session.related?.recipe_id);

  if (blueprintId) {
    artifacts.push(
      createFileArtifact({
        action: CHAT_THINKING_ARTIFACT_ACTIONS.READ,
        label: "读取 Blueprint",
        path: `artifacts/blueprints/${blueprintId}/blueprint.json`,
      })
    );
  }

  if (recipeId) {
    artifacts.push(
      createFileArtifact({
        action: CHAT_THINKING_ARTIFACT_ACTIONS.READ,
        label: "读取 Project Recipe",
        path: `artifacts/project-recipes/${recipeId}/project-recipe.json`,
      })
    );
  }

  return artifacts;
}

export function createRuntimeValidationArtifacts(
  state: Record<string, unknown>
): ChatThinkingArtifact[] {
  const artifacts: ChatThinkingArtifact[] = [];
  const runtime = readRecord(state.project_runtime);
  const featureSnapshot = readRecord(state.feature_snapshot);
  const projectWorkflowRoot =
    readTrimmedString(runtime?.project_workflow_root) ||
    readTrimmedString(state.project_workflow_root);

  if (projectWorkflowRoot) {
    artifacts.push(
      createFileArtifact({
        action: CHAT_THINKING_ARTIFACT_ACTIONS.READ,
        label: "读取项目清单",
        path: `${projectWorkflowRoot}/project.json`,
      }),
      createFileArtifact({
        action: CHAT_THINKING_ARTIFACT_ACTIONS.READ,
        label: "读取运行记录",
        path: `${projectWorkflowRoot}/runs/runs.json`,
      })
    );
  }

  const featureTotal =
    typeof runtime?.feature_total === "number"
      ? runtime.feature_total
      : typeof featureSnapshot?.total === "number"
        ? featureSnapshot.total
        : undefined;
  const runTotal =
    typeof runtime?.run_total === "number" ? runtime.run_total : undefined;

  if (typeof featureTotal === "number" || typeof runTotal === "number") {
    artifacts.push(
      createNoteArtifact({
        action: CHAT_THINKING_ARTIFACT_ACTIONS.VALIDATE,
        label: "运行时核验",
        value: [
          typeof featureTotal === "number" ? `Features ${featureTotal}` : "",
          typeof runTotal === "number" ? `Runs ${runTotal}` : "",
        ]
          .filter(Boolean)
          .join(" / "),
      })
    );
  }

  const featureItems = (Array.isArray(featureSnapshot?.items)
    ? featureSnapshot.items
    : []
  )
    .map((item: unknown) => readRecord(item))
    .filter((item): item is Record<string, unknown> => Boolean(item))
    .slice(0, 3);

  if (projectWorkflowRoot && featureItems?.length) {
    for (const item of featureItems) {
      const featureId = readTrimmedString(item.id);
      if (!featureId) {
        continue;
      }

      artifacts.push(
        createFileArtifact({
          action: CHAT_THINKING_ARTIFACT_ACTIONS.READ,
          label: `读取 Feature ${featureId}`,
          path: buildFeatureFilePath(projectWorkflowRoot, featureId),
        })
      );
    }
  }

  return artifacts.slice(0, MAX_ARTIFACT_FILE_COUNT);
}

export function createActionExecutionArtifacts(
  execution: unknown
): ChatThinkingArtifact[] {
  const record = readRecord(execution);
  if (!record) {
    return [];
  }

  const actionKind = readTrimmedString(record.kind);
  const artifacts: ChatThinkingArtifact[] = [];

  const blueprint = readRecord(record.blueprint);
  const recipe = readRecord(record.recipe);
  const project = readRecord(record.project);
  const scaffoldRuntime = readRecord(record.scaffoldRuntime);
  const featureSnapshot = readRecord(record.feature_snapshot);

  artifacts.push(
    ...createArtifactFilesFromRecord(blueprint, "Blueprint"),
    ...createArtifactFilesFromRecord(recipe, "Project Recipe")
  );

  if (actionKind === CHAT_ACTION_KINDS.CREATE_PROJECT && project && scaffoldRuntime) {
    artifacts.push(...createProjectScaffoldArtifacts(project, scaffoldRuntime));
  }

  if (featureSnapshot) {
    artifacts.push(...createFeatureActionArtifacts(actionKind, record, featureSnapshot));
  }

  return artifacts.slice(0, 12);
}

function createArtifactFilesFromRecord(
  record: Record<string, unknown> | undefined,
  label: string
) {
  const artifacts = readRecord(record?.artifacts);
  if (!artifacts) {
    return [];
  }

  const jsonPath = readTrimmedString(artifacts.json);
  const markdownPath = readTrimmedString(artifacts.markdown);
  const result: ChatThinkingArtifact[] = [];

  if (jsonPath) {
    result.push(
      createFileArtifact({
        action: CHAT_THINKING_ARTIFACT_ACTIONS.CREATE,
        label: `${label} JSON`,
        path: jsonPath,
      })
    );
  }

  if (markdownPath) {
    result.push(
      createFileArtifact({
        action: CHAT_THINKING_ARTIFACT_ACTIONS.CREATE,
        label: `${label} Markdown`,
        path: markdownPath,
      })
    );
  }

  return result;
}

function createProjectScaffoldArtifacts(
  project: Record<string, unknown>,
  scaffoldRuntime: Record<string, unknown>
) {
  const projectRoot = readTrimmedString(project.root);
  const artifact = readRecord(scaffoldRuntime.artifact);
  if (!projectRoot || !artifact) {
    return [];
  }

  const result: ChatThinkingArtifact[] = [];
  const commands = Array.isArray(artifact.commands) ? artifact.commands : [];
  const textFiles = Array.isArray(artifact.textFiles) ? artifact.textFiles : [];
  const jsonFiles = Array.isArray(artifact.jsonFiles) ? artifact.jsonFiles : [];
  const seedDirectories = Array.isArray(artifact.seedDirectories)
    ? artifact.seedDirectories
    : [];

  for (const command of commands.slice(0, 4)) {
    const record = readRecord(command);
    const executable = readTrimmedString(record?.command);
    if (!executable) {
      continue;
    }

    result.push(
      createCommandArtifact({
        label: readTrimmedString(record?.reason) || "执行初始化命令",
        command: executable,
        args: readStringArray(record?.args),
        cwd: readTrimmedString(record?.cwd) || projectRoot,
      })
    );
  }

  const fileEntries = [
    ...textFiles.map((item: unknown) => ({ record: readRecord(item), suffix: "" })),
    ...jsonFiles.map((item: unknown) => ({ record: readRecord(item), suffix: "" })),
    ...seedDirectories.map((item: unknown) => ({
      record: readRecord(item),
      suffix: "/README.md",
    })),
  ]
    .map((item) => {
      const relativePath = readTrimmedString(item.record?.relativePath);
      if (!relativePath) {
        return null;
      }

      return createFileArtifact({
        action: CHAT_THINKING_ARTIFACT_ACTIONS.CREATE,
        label: "生成项目文件",
        path: `${projectRoot}/${relativePath}${item.suffix}`,
      });
    })
    .filter((item): item is ReturnType<typeof createFileArtifact> => Boolean(item))
    .slice(0, MAX_ARTIFACT_FILE_COUNT);

  result.push(...fileEntries);

  const strategy = readTrimmedString(artifact.strategy);
  const template = readTrimmedString(artifact.template);
  if (strategy || template) {
    result.push(
      createNoteArtifact({
        action: CHAT_THINKING_ARTIFACT_ACTIONS.VALIDATE,
        label: "脚手架校验",
        value: [strategy ? `strategy=${strategy}` : "", template ? `template=${template}` : ""]
          .filter(Boolean)
          .join(" / "),
      })
    );
  }

  return result;
}

function createFeatureActionArtifacts(
  actionKind: string,
  execution: Record<string, unknown>,
  featureSnapshot: Record<string, unknown>
) {
  const projectWorkflowRoot = readTrimmedString(
    featureSnapshot.project_workflow_root
  );
  if (!projectWorkflowRoot) {
    return [];
  }

  const result: ChatThinkingArtifact[] = [];

  if (actionKind === CHAT_ACTION_KINDS.READ_FEATURE_LIST) {
    result.push(
      ...createFeatureFileArtifacts({
        projectWorkflowRoot,
        featureIds: readFeatureIds(featureSnapshot).slice(0, 3),
        action: CHAT_THINKING_ARTIFACT_ACTIONS.READ,
        label: "读取 Feature",
      })
    );
  }

  if (actionKind === CHAT_ACTION_KINDS.UPDATE_FEATURE) {
    const featureId = readTrimmedString(execution.feature_id);
    if (featureId) {
      result.push(
        ...createFeatureFileArtifacts({
          projectWorkflowRoot,
          featureIds: [featureId],
          action: CHAT_THINKING_ARTIFACT_ACTIONS.UPDATE,
          label: "更新 Feature",
        })
      );
    }

    const changedFields = readStringArray(execution.changed_fields);
    if (changedFields.length > 0) {
      result.push(
        createNoteArtifact({
          action: CHAT_THINKING_ARTIFACT_ACTIONS.VALIDATE,
          label: "变更字段",
          value: changedFields.join("、"),
        })
      );
    }
  }

  if (actionKind === CHAT_ACTION_KINDS.DEDUPE_FEATURE) {
    result.push(
      ...createFeatureFileArtifacts({
        projectWorkflowRoot,
        featureIds: readStringArray(execution.removed_feature_ids).slice(0, 3),
        action: CHAT_THINKING_ARTIFACT_ACTIONS.DELETE,
        label: "删除重复 Feature",
      })
    );

    const duplicateGroupCount =
      typeof execution.duplicate_group_count === "number"
        ? execution.duplicate_group_count
        : undefined;

    if (typeof duplicateGroupCount === "number") {
      result.push(
        createNoteArtifact({
          action: CHAT_THINKING_ARTIFACT_ACTIONS.VALIDATE,
          label: "去重核验",
          value: `处理 ${duplicateGroupCount} 组重复项`,
        })
      );
    }
  }

  if (actionKind === CHAT_ACTION_KINDS.CREATE_FEATURE) {
    const createdCount =
      typeof featureSnapshot.created_count === "number"
        ? featureSnapshot.created_count
        : undefined;

    if (typeof createdCount === "number" && createdCount > 0) {
      result.push(
        createNoteArtifact({
          action: CHAT_THINKING_ARTIFACT_ACTIONS.VALIDATE,
          label: "Feature 落盘",
          value: `新增 ${createdCount} 个 Feature 文件`,
        })
      );
    }
  }

  return result;
}

function createFeatureFileArtifacts(input: {
  projectWorkflowRoot: string;
  featureIds: string[];
  action: ChatThinkingArtifact["action"];
  label: string;
}) {
  return input.featureIds
    .filter(Boolean)
    .map((featureId) =>
      createFileArtifact({
        action: input.action,
        label: `${input.label} ${featureId}`,
        path: buildFeatureFilePath(input.projectWorkflowRoot, featureId),
      })
    );
}

function readFeatureIds(featureSnapshot: Record<string, unknown>) {
  return (
    (Array.isArray(featureSnapshot.items) ? featureSnapshot.items : [])
      .map((item: unknown) => readTrimmedString(readRecord(item)?.id))
      .filter(Boolean) as string[] | undefined
  ) ?? [];
}

function buildFeatureFilePath(projectWorkflowRoot: string, featureId: string) {
  return `${projectWorkflowRoot}/features/${featureId}/feature.yaml`;
}

function createFileArtifact(input: {
  action: ChatThinkingArtifact["action"];
  label: string;
  path: string;
}) {
  return {
    kind: CHAT_THINKING_ARTIFACT_KINDS.FILE,
    action: input.action,
    label: input.label,
    path: input.path,
  } satisfies ChatThinkingArtifact;
}

function createCommandArtifact(input: {
  label: string;
  command: string;
  args: string[];
  cwd: string;
}) {
  return {
    kind: CHAT_THINKING_ARTIFACT_KINDS.COMMAND,
    action: CHAT_THINKING_ARTIFACT_ACTIONS.RUN,
    label: input.label,
    value: [input.command, ...input.args].join(" "),
    path: input.cwd,
  } satisfies ChatThinkingArtifact;
}

function createNoteArtifact(input: {
  action: ChatThinkingArtifact["action"];
  label: string;
  value: string;
}) {
  return {
    kind: CHAT_THINKING_ARTIFACT_KINDS.NOTE,
    action: input.action,
    label: input.label,
    value: input.value,
  } satisfies ChatThinkingArtifact;
}
