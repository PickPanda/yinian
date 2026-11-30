import * as React from "react";
import { ChatInput } from "@/components/ChatInput";
import {
  buildChatActionPrompt,
  ConversationThread,
  findLatestUserMessageBody,
  findMentionedPersonaIds,
  getActivePersonaSkillIds,
  getModelLabel,
  mapConversationMessage,
  type ConversationMessage,
  useStartChatRestoration,
  useStartConversationState,
} from "./conversation";
import { PROJECT_RECIPE_SECTION_ID, useStartArtifactsState } from "./artifacts";
import {
  hasRenderableSessionInsights,
  SessionInsights,
  getPendingConfirmation as getSessionInsightsPendingConfirmation,
} from "./session-insights";
import { Button, Label, Switch } from "@/uix";
import { api, type ChatMessageResponse } from "@/services/client";
import { useProjectStore } from "@/store/project";
import type { ChatStage } from "@workflow/protocol";
import { CHAT_ACTION_KINDS } from "@workflow/protocol";
import {
  buildProjectStoreSnapshot,
  isTechAlignmentStage,
} from "./utils/liveStage";
import { useStartDerivedState } from "./hooks/useStartDerivedState";
import { useStartPromptDebug } from "./hooks/useStartPromptDebug";
import { useStartProjectPreview } from "./project-preview";
import { useStartRoundtableFeature } from "./roundtable";
import { useSyncStartInspector } from "./inspector";
import { useStartViewContext } from "./hooks/useStartViewContext";

export function StartPage() {
  const setCurrentProject = useProjectStore((state) => state.setCurrentProject);
  const view = useStartViewContext();
  const conversation = useStartConversationState({
    currentViewChatKey: view.currentViewChatKey,
    currentViewChatKeyRef: view.currentViewChatKeyRef,
    navigate: view.navigate,
  });
  const artifacts = useStartArtifactsState();
  const projectPreview = useStartProjectPreview({ setCurrentProject });
  const roundtable = useStartRoundtableFeature({
    workflowRoot: view.workflowRoot,
    chatId: conversation.chatId,
    setConversationState: conversation.setState,
    showPlainError: conversation.showPlainError,
  });
  const promptDebug = useStartPromptDebug(view.isDev);
  const derived = useStartDerivedState({
    state: conversation.state,
    messages: conversation.messages,
    lastResult: conversation.lastResult,
    blueprintInfo: artifacts.blueprintInfo,
    recipeInfo: artifacts.recipeInfo,
    recipeLoading: artifacts.recipeLoading,
  });
  const { loadChatById, refreshCurrentChatDerivedState } =
    useStartChatRestoration({
      workflowRoot: view.workflowRoot,
      routeChatId: view.routeChatId,
      clearPageError: conversation.clearPageError,
      showPlainError: conversation.showPlainError,
      setRestoring: conversation.setRestoring,
      setChatId: conversation.setChatId,
      setMessages: conversation.setMessages,
      setState: conversation.setState,
      setSelectedRoundtableSkillIds: roundtable.setSelectedRoundtableSkillIds,
      setLastResult: conversation.setLastResult,
      setBlueprintInfo: artifacts.setBlueprintInfo,
      setRecipeInfo: artifacts.setRecipeInfo,
      setRecipeConfirmationReply: artifacts.setRecipeConfirmationReply,
      setExpandedProjectId: projectPreview.setExpandedProjectId,
      setExpandedProjectDetail: projectPreview.setExpandedProjectDetail,
      setExpandedProjectLoading: projectPreview.setExpandedProjectLoading,
      setExpandedProjectError: projectPreview.setExpandedProjectError,
      setDraft: conversation.setDraft,
    });
  const revealRecipeDraft = React.useCallback(() => {
    const recipeSection = document.getElementById(PROJECT_RECIPE_SECTION_ID);
    recipeSection?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  React.useEffect(() => {
    if (!artifacts.recipeInfo || !artifacts.pendingRecipeFocus) {
      return;
    }

    revealRecipeDraft();
    conversation.focusChatComposer();
    artifacts.setPendingRecipeFocus(false);
  }, [
    artifacts.pendingRecipeFocus,
    artifacts.recipeInfo,
    artifacts.setPendingRecipeFocus,
    conversation.focusChatComposer,
    revealRecipeDraft,
  ]);

  const syncRecipeFromMainConversation = React.useCallback(
    async (input: string, stage: ChatStage) => {
      if (!artifacts.blueprintInfo || !isTechAlignmentStage(stage)) {
        return;
      }

      let activeRecipe = artifacts.recipeInfo;

      if (!activeRecipe) {
        const result = await api.generateProjectRecipeDraft({
          root: view.workflowRoot,
          chatId: conversation.chatId,
          blueprintId: artifacts.blueprintInfo.id,
          blueprint: artifacts.blueprintInfo.blueprint as Record<
            string,
            unknown
          >,
        });
        activeRecipe = {
          recipe: result.recipe,
          json: result.artifacts.json,
          markdown: result.artifacts.markdown,
        };
        artifacts.setRecipeInfo(activeRecipe);
      }

      const update = await api.updateProjectRecipe({
        root: view.workflowRoot,
        chatId: conversation.chatId,
        recipeId: activeRecipe.recipe.id,
        input,
      });

      activeRecipe = {
        recipe: update.recipe,
        json: update.artifacts.json,
        markdown: update.artifacts.markdown,
      };

      artifacts.setRecipeInfo(activeRecipe);
      artifacts.setRecipeConfirmationReply(update.reply_md);

      if (conversation.chatId) {
        await refreshCurrentChatDerivedState(conversation.chatId);
      }
    },
    [
      artifacts.blueprintInfo,
      artifacts.recipeInfo,
      artifacts.setRecipeConfirmationReply,
      artifacts.setRecipeInfo,
      conversation.chatId,
      refreshCurrentChatDerivedState,
      view.workflowRoot,
    ],
  );

  const applyChatResult = React.useCallback(
    async (
      result: ChatMessageResponse,
      content: string,
      requestChatKey: string,
    ) => {
      if (view.currentViewChatKeyRef.current !== requestChatKey) {
        window.dispatchEvent(new CustomEvent("yinian:chat-list-updated"));
        return;
      }

      conversation.clearPageError();
      conversation.setChatId(result.chatId);
      conversation.setLastResult(result);
      conversation.setState(result.state ?? {});
      roundtable.setSelectedRoundtableSkillIds(
        result.session_persona_skill_ids ??
          getActivePersonaSkillIds(result.state ?? {}),
      );
      if (result.blueprint) {
        artifacts.setBlueprintInfo({
          id: result.blueprint.id,
          json: result.blueprint.artifacts.json,
          markdown: result.blueprint.artifacts.markdown,
          blueprint: result.blueprint.blueprint,
        });
        if (!result.recipe) {
          artifacts.setRecipeInfo(null);
        }
      }
      if (result.recipe) {
        artifacts.setRecipeInfo({
          recipe: result.recipe.recipe,
          json: result.recipe.artifacts.json,
          markdown: result.recipe.artifacts.markdown,
        });
      }
      void view.navigate({
        to: "/start/$chatId",
        replace: true,
        params: {
          chatId: result.chatId,
        },
      });

      const replyMessages = result.messages?.length
        ? result.messages
            .map(mapConversationMessage)
            .filter((message): message is ConversationMessage =>
              Boolean(message),
            )
        : [
            result.message
              ? mapConversationMessage(result.message)
              : ({
                  id: `reply-${Date.now()}`,
                  role: result.reply_role === "skill" ? "skill" : "assistant",
                  body: result.reply_md,
                  model: getModelLabel(result.llm_source),
                  speaker: result.speaker,
                } satisfies ConversationMessage),
          ].filter((message): message is ConversationMessage =>
            Boolean(message),
          );

      if (replyMessages.length) {
        conversation.setMessages((current) => [...current, ...replyMessages]);
      }

      const createdProject =
        [...replyMessages].reverse().find((message) => message.project)
          ?.project ??
        (result.project
          ? {
              id: result.project.id,
              name: result.project.name,
              root: result.project.root,
              workflowRoot: result.project.workflowRoot,
            }
          : undefined);
      if (createdProject) {
        const projectSnapshot = buildProjectStoreSnapshot(createdProject);
        setCurrentProject(projectSnapshot);
        projectPreview.setExpandedProjectId(createdProject.id);
        projectPreview.setExpandedProjectDetail(projectSnapshot);
        projectPreview.setExpandedProjectLoading(false);
        projectPreview.setExpandedProjectError("");
      }

      console.info("[yinian-debug] chat:result", {
        input: content,
        chatId: result.chatId,
        llmSource: result.llm_source,
        stage: result.stage,
        nextAction: result.next_action,
        readiness: result.stage_meta?.readiness,
        pendingConfirmation:
          Boolean(getSessionInsightsPendingConfirmation(result.state ?? {})) ||
          Boolean(getSessionInsightsPendingConfirmation(conversation.state)),
        blueprintId: artifacts.blueprintInfo?.id ?? null,
        recipeId: artifacts.recipeInfo?.recipe.id ?? null,
      });

      if (
        !result.recipe &&
        (artifacts.recipeInfo || isTechAlignmentStage(result.stage))
      ) {
        void syncRecipeFromMainConversation(content, result.stage).catch(
          (err) => {
            const message =
              err instanceof Error
                ? err.message
                : "主对话已返回，但 Recipe 同步失败";
            conversation.showPlainError(message);
          },
        );
      }

      window.dispatchEvent(new CustomEvent("yinian:chat-list-updated"));
    },
    [
      artifacts.blueprintInfo,
      artifacts.recipeInfo,
      artifacts.setBlueprintInfo,
      artifacts.setRecipeInfo,
      conversation.clearPageError,
      conversation.setChatId,
      conversation.setLastResult,
      conversation.setMessages,
      conversation.setState,
      conversation.showPlainError,
      setCurrentProject,
      syncRecipeFromMainConversation,
      view.navigate,
      view.currentViewChatKeyRef,
      conversation.state,
      projectPreview.setExpandedProjectDetail,
      projectPreview.setExpandedProjectError,
      projectPreview.setExpandedProjectId,
      projectPreview.setExpandedProjectLoading,
      roundtable.setSelectedRoundtableSkillIds,
    ],
  );

  const refreshFailedTurn = React.useCallback(async () => {
    if (
      !conversation.retryableChatId ||
      conversation.loading ||
      conversation.restoring
    ) {
      return;
    }

    await loadChatById(conversation.retryableChatId);
  }, [
    conversation.loading,
    conversation.restoring,
    conversation.retryableChatId,
    loadChatById,
  ]);

  const retryFailedTurn = React.useCallback(async () => {
    if (
      !conversation.retryableChatId ||
      conversation.loading ||
      conversation.restoring
    ) {
      return;
    }

    const requestChatKey = view.currentViewChatKey;
    conversation.startChatLoading(requestChatKey);
    conversation.clearPageError();

    try {
      const retryInput =
        findLatestUserMessageBody(conversation.messages) ??
        conversation.draft.trim();
      const result = await api.retryChatTurn({
        workflowRoot: view.workflowRoot,
        chatId: conversation.retryableChatId,
        sessionPersonaSkillIds: roundtable.selectedRoundtableSkillIds,
      });
      await applyChatResult(result, retryInput, requestChatKey);
    } catch (err) {
      await conversation.handleChatRequestError(
        err,
        "重试失败",
        requestChatKey,
      );
    } finally {
      conversation.stopChatLoading(requestChatKey);
    }
  }, [
    applyChatResult,
    conversation,
    roundtable.selectedRoundtableSkillIds,
    view.currentViewChatKey,
    view.workflowRoot,
  ]);

  const sendMessage = React.useCallback(
    async (input: string) => {
      const content = input.trim();
      if (!content || conversation.loading) return;

      const requestChatKey = view.currentViewChatKey;
      conversation.startChatLoading(requestChatKey);
      conversation.clearPageError();

      const mentionedSkillIds = findMentionedPersonaIds(
        content,
        roundtable.selectedRoundtableSkills,
      );
      const mentionedSkills = roundtable.selectedRoundtableSkills.filter(
        (skill) => mentionedSkillIds.includes(skill.id),
      );

      const userMessage: ConversationMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        body: content,
        meta: mentionedSkills.length
          ? `You · 人物：${mentionedSkills.map((skill) => skill.name).join("、")}`
          : "You · 刚刚",
      };

      conversation.setMessages((current) => [...current, userMessage]);

      try {
        const result = await api.sendMessage({
          workflowRoot: view.workflowRoot,
          input: content,
          chatId: conversation.chatId,
          chatScope: "incubating",
          mentionSkillIds: mentionedSkillIds,
          sessionPersonaSkillIds: roundtable.selectedRoundtableSkillIds,
        });

        await applyChatResult(result, content, requestChatKey);
        if (view.currentViewChatKeyRef.current === requestChatKey) {
          conversation.setDraft("");
        }
      } catch (err) {
        await conversation.handleChatRequestError(
          err,
          "发送失败",
          requestChatKey,
        );
      } finally {
        conversation.stopChatLoading(requestChatKey);
      }
    },
    [
      applyChatResult,
      conversation,
      roundtable.selectedRoundtableSkillIds,
      roundtable.selectedRoundtableSkills,
      view.currentViewChatKey,
      view.currentViewChatKeyRef,
      view.workflowRoot,
    ],
  );

  const requestProjectCreationConfirmation = React.useCallback(async () => {
    await sendMessage(
      `请开始创建项目，项目名建议为 ${derived.suggestedProjectName}`,
    );
  }, [derived.suggestedProjectName, sendMessage]);

  const confirmPendingProjectCreation = React.useCallback(async () => {
    await sendMessage("确认创建项目");
  }, [sendMessage]);

  const cancelPendingProjectCreation = React.useCallback(async () => {
    await sendMessage("取消创建项目");
  }, [sendMessage]);

  const generateBlueprint = React.useCallback(async () => {
    if (artifacts.blueprintLoading) return;

    artifacts.setBlueprintLoading(true);
    conversation.clearPageError();

    try {
      await sendMessage("请基于当前对话整理并生成 Blueprint 草案。");
    } catch (err) {
      const message = err instanceof Error ? err.message : "生成蓝图失败";
      conversation.showPlainError(message);
    } finally {
      artifacts.setBlueprintLoading(false);
    }
  }, [artifacts, conversation, sendMessage]);

  const generateProjectRecipeDraft = React.useCallback(async () => {
    if (artifacts.recipeLoading || !artifacts.blueprintInfo) return;

    artifacts.setRecipeLoading(true);
    conversation.clearPageError();

    try {
      await sendMessage("请基于当前 Blueprint 继续生成 Project Recipe。");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "生成 Project Recipe Draft 失败";
      conversation.showPlainError(message);
    } finally {
      artifacts.setRecipeLoading(false);
    }
  }, [artifacts, conversation, sendMessage]);

  const continueBlueprintEditing = React.useCallback(() => {
    if (!conversation.draft.trim()) {
      conversation.setDraft(
        "请基于当前 Blueprint 继续调整产品定位、MVP 范围或 feature 列表。",
      );
    }
    conversation.focusChatComposer();
  }, [conversation]);

  const startTechnicalConfirmation = React.useCallback(async () => {
    if (artifacts.recipeLoading || !artifacts.blueprintInfo) {
      return;
    }

    artifacts.setPendingRecipeFocus(true);

    if (artifacts.recipeInfo) {
      revealRecipeDraft();
      if (!conversation.draft.trim()) {
        conversation.setDraft("请继续确认前端、后端、数据库、部署与目录结构。");
      }
      conversation.focusChatComposer();
      artifacts.setRecipeConfirmationReply(
        (current) =>
          current || "已进入技术选型确认，继续在主对话中确认整体方案。",
      );
      return;
    }

    await generateProjectRecipeDraft();
  }, [artifacts, conversation, generateProjectRecipeDraft, revealRecipeDraft]);

  const runInspectorActionButton = React.useCallback(
    async (action: ChatMessageResponse["action_buttons"][number]) => {
      if (action.action === CHAT_ACTION_KINDS.CONTINUE_CHAT) {
        if (!conversation.draft.trim()) {
          conversation.setDraft(
            derived.currentStageMeta.next_step ||
              `请继续推进当前方向：${action.label}`,
          );
        }
        conversation.focusChatComposer();
        return;
      }

      if (action.action === CHAT_ACTION_KINDS.GENERATE_BLUEPRINT) {
        await generateBlueprint();
        return;
      }

      if (action.action === CHAT_ACTION_KINDS.GENERATE_RECIPE) {
        await generateProjectRecipeDraft();
        return;
      }

      if (action.action === CHAT_ACTION_KINDS.CREATE_PROJECT) {
        await requestProjectCreationConfirmation();
        return;
      }

      await sendMessage(
        buildChatActionPrompt({
          kind: action.action,
          title: action.label,
        }),
      );
    },
    [
      conversation,
      derived.currentStageMeta.next_step,
      generateBlueprint,
      generateProjectRecipeDraft,
      requestProjectCreationConfirmation,
      sendMessage,
    ],
  );

  useSyncStartInspector({
    stage: derived.currentStage,
    stageMeta: derived.currentStageMeta,
    roundtableSkills: roundtable.roundtableSkills,
    selectedRoundtableSkillIds: roundtable.selectedRoundtableSkillIds,
    actionButtons: conversation.lastResult?.action_buttons ?? [],
    loading: conversation.loading,
    restoring: conversation.restoring,
    onRunActionButton: (action) => {
      void runInspectorActionButton(action);
    },
    onClearRoundtableSkill: roundtable.clearRoundtableSkill,
    onSelectRoundtableSkill: roundtable.selectRoundtableSkill,
  });

  const quickActions = [
    {
      label: "⚡ 让马斯克挑战",
      action: () =>
        sendMessage("请用第一性原理挑战这个想法，指出为什么它可能没有意义。"),
    },
    {
      label: "📋 总结当前方向",
      action: () =>
        sendMessage("请总结当前方向，输出目标用户、核心问题、MVP 假设和风险。"),
    },
    {
      label: artifacts.blueprintLoading ? "⏳ 正在生成蓝图" : "📐 生成蓝图草案",
      action: generateBlueprint,
    },
    ...(artifacts.blueprintInfo
      ? [
          {
            label: artifacts.recipeLoading
              ? "⏳ 正在生成 Recipe"
              : "🧩 生成 Project Recipe",
            action: generateProjectRecipeDraft,
          },
        ]
      : []),
  ];
  const shouldShowSessionInsights = hasRenderableSessionInsights(
    {
      state: conversation.state,
      draft: conversation.draft,
      stage: derived.currentStage,
      stageMeta: derived.currentStageMeta,
      lastResult: conversation.lastResult,
      blueprintInfo: artifacts.blueprintInfo,
      recipeInfo: artifacts.recipeInfo,
      recipeConfirmationReply: artifacts.recipeConfirmationReply,
      loading: conversation.loading,
      recipeLoading: artifacts.recipeLoading,
      restoring: conversation.restoring,
    },
    {
      showPromptDebug: view.isDev && promptDebug.promptDebugEnabled,
    },
  );

  return (
    <>
      <div
        className={`grid h-full min-h-0 gap-5 ${
          shouldShowSessionInsights
            ? "xl:grid-cols-[minmax(0,1.55fr)_minmax(340px,0.95fr)]"
            : "xl:grid-cols-1"
        }`}
      >
        <section className="min-h-0 overflow-hidden">
          <div className="flex min-h-0 h-full flex-col">
            <ConversationThread
              messages={conversation.messages}
              loading={conversation.loading}
              restoring={conversation.restoring}
              error={conversation.error}
              errorActions={
                conversation.error && conversation.retryableChatId
                  ? [
                      {
                        label: "刷新会话",
                        onClick: () => {
                          void refreshFailedTurn();
                        },
                        disabled:
                          conversation.loading || conversation.restoring,
                      },
                      {
                        label: "重试本轮",
                        onClick: () => {
                          void retryFailedTurn();
                        },
                        disabled:
                          conversation.loading || conversation.restoring,
                      },
                    ]
                  : undefined
              }
              expandedProjectId={projectPreview.expandedProjectId}
              expandedProjectDetail={projectPreview.expandedProjectDetail}
              expandedProjectLoading={projectPreview.expandedProjectLoading}
              expandedProjectError={projectPreview.expandedProjectError}
              onToggleProject={projectPreview.openProjectDetail}
            />

            <ChatInput
              ref={conversation.chatInputRef}
              value={conversation.draft}
              onValueChange={conversation.setDraft}
              onSend={() => sendMessage(conversation.draft)}
              mentionOptions={roundtable.selectedRoundtableSkills}
              disabled={conversation.loading || conversation.restoring}
              placeholder="继续输入你的想法..."
            />

            <div className="mt-3 flex flex-wrap gap-2">
              {quickActions.map((item) => (
                <Button
                  key={item.label}
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={item.action}
                  disabled={
                    conversation.loading ||
                    artifacts.blueprintLoading ||
                    conversation.restoring
                  }
                  className="rounded-full bg-bg-panel/40 text-text-secondary hover:text-text-primary"
                >
                  {item.label}
                </Button>
              ))}
            </div>

            {view.isDev ? (
              <div className="mt-3 flex items-center justify-end gap-3 text-xs text-text-secondary">
                <Label
                  htmlFor="prompt-debug-switch"
                  className="cursor-pointer text-xs font-medium text-text-secondary"
                >
                  Prompt Debug
                </Label>
                <Switch
                  id="prompt-debug-switch"
                  size="sm"
                  checked={promptDebug.promptDebugEnabled}
                  onCheckedChange={promptDebug.setPromptDebugEnabled}
                  disabled={conversation.restoring}
                />
              </div>
            ) : null}
          </div>
        </section>

        {shouldShowSessionInsights ? (
          <SessionInsights
            data={{
              state: conversation.state,
              draft: conversation.draft,
              stage: derived.currentStage,
              stageMeta: derived.currentStageMeta,
              lastResult: conversation.lastResult,
              blueprintInfo: artifacts.blueprintInfo,
              recipeInfo: artifacts.recipeInfo,
              recipeConfirmationReply: artifacts.recipeConfirmationReply,
              loading: conversation.loading,
              recipeLoading: artifacts.recipeLoading,
              restoring: conversation.restoring,
            }}
            actions={{
              onConfirmProjectCreation: () => {
                void confirmPendingProjectCreation();
              },
              onCancelProjectCreation: () => {
                void cancelPendingProjectCreation();
              },
              onContinueBlueprint: continueBlueprintEditing,
              onEnterTechnicalConfirmation: () => {
                void startTechnicalConfirmation();
              },
              onRequestProjectCreationConfirmation: () => {
                void requestProjectCreationConfirmation();
              },
            }}
            showPromptDebug={view.isDev && promptDebug.promptDebugEnabled}
          />
        ) : null}
      </div>
    </>
  );
}
