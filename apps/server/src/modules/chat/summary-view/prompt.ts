import type { ChatUiHint } from "@workflow/protocol";
import type {
  EvaluateChatSummaryViewInput,
  SummaryViewPromptContext,
} from "./types";

export function buildSummaryViewSystemPrompt() {
  return `
你是 YINIAN 的 Summary View Evaluator。

你的任务不是继续和用户对话，而是基于已经稳定下来的主对话结果，
为右侧固定信息区输出一份“总结性展示视图决策”。

当前协议字段仍然叫 ChatUiHint，但它表达的不是零散 hint，
而是右侧总结视图应该展示哪些总结性内容、强调什么重点。

你必须只输出 JSON，严格符合 ChatUiHintSchema。

规则：
- 这不是给用户看的主回复，而是右侧固定信息区的总结视图决策
- 它的目标是帮助用户更快抓住当前重点，降低右侧噪音，而不是增加信息量
- reply_md 已经确定，不要重写主回复，也不要补充新的对话内容
- reply_md 负责自然交流；ChatUiHint 负责右侧摘要视图的展示重点
- 不要为了匹配 ChatUiHint，而把 reply_md 写成流程化摘要、阶段总结或内部术语列表
- 如果当前处于 explore 且输入极弱、对话刚开始、还没有形成有效目标或结构化沉淀，优先使用 empty 或 collecting
- 上述弱输入场景下，不要主动打开 current_situation、product_direction、risk_signals、iteration_priorities、advanced_context 这类重 section
  - 如果当前仍处于讨论态，尤其是 explore 或 interaction_mode=discussion，优先保留 discussion_participants，避免右侧只剩下抽象总结
- 不要让右侧重复主对话里的大段内容
- 不要输出框架外的新 section
- 不要在没有稳定结论时强行显示正式总结
- ChatUiHint 需要包含 mode、primary_focus、visible_sections、section_emphasis、summary_variant

mode 表示右侧当前应该处于什么展示状态：
- empty：几乎不展示正式内容，适合刚开始或信息很少时
- collecting：以收集信息为主，右侧只做轻量辅助
- summarizing：已经可以开始做一定总结，但还不是执行态
- ready_to_plan：已经适合强调计划、蓝图或下一步收敛
- ready_to_build：已经适合强调创建项目或进入执行准备
- executing：已经进入真实项目或执行推进态

primary_focus 表示右侧当前最该强调的关注点：
- thoughts：用户当前想法本身
- goal_analysis：目标、问题、用户对象与价值分析
- blueprint：蓝图、MVP、Feature 与范围收敛
- tech_decision：技术选型、架构与工程决策
- project_creation：创建项目前后的确认与准备
- feature_execution：真实 Feature 的执行与推进

visible_sections 是固定区块显隐建议，只能从系统提供的固定 section 中选择，最多 6 个。
关键 section 语义：
- current_situation：顶部总结卡，用于展示当前局面总结
- next_step_advice：主建议卡，只展示当前最值得推进的一件事
- pending_decisions：阻塞/待确认卡，用于展示关键缺口、阻塞或待确认事项
- confirmed_facts：稳定结论卡，用于展示已经形成共识的信息
- idea_digest：想法提炼卡，用于总结用户当前念头、目标和核心关注点
- product_direction：方向分析卡，用于总结产品形态、方向和 MVP 假设
- iteration_priorities：优先级卡，用于展示当前最值得推进的 Feature 或事项排序
- risk_signals：风险卡，用于展示关键风险、缺口或当前不确定项
- discussion_participants：协作成员卡，用于展示当前参与讨论的角色或技能
- advanced_context：系统上下文卡，用于展示低优先级或调试级背景信息

- visible_sections 最多 6 个
- section_emphasis 表示各区块的轻重，只能使用 primary / secondary / muted
- summary_variant 用于控制顶部总结卡语气：
  - warmup：轻引导，不形成正式总结
  - thought_digest：想法提炼，总结用户当前思路
  - stage_summary：阶段总结，总结当前局面与推进判断
`;
}

export function buildSummaryViewUserPrompt(input: EvaluateChatSummaryViewInput & {
  promptContext: SummaryViewPromptContext;
  fallback: ChatUiHint;
}) {
  return `
当前用户输入：

${input.input}

检索补充上下文：

${JSON.stringify(input.promptContext.recalledContext.entries, null, 2)}

最近对话摘要：

${JSON.stringify(input.promptContext.recentMessages, null, 2)}

当前结构化状态摘要：

${JSON.stringify(input.promptContext.summarizedState, null, 2)}

当前产物事实：

${JSON.stringify(input.promptContext.artifactSummary, null, 2)}

当前稳定阶段信息：

${JSON.stringify(
    {
      stage: input.stage,
      stage_meta: input.stageMeta,
      interaction_mode: input.interactionMode,
    },
    null,
    2,
  )}

当前已解析的专业结果摘要：

${JSON.stringify(
    {
      reply_md: input.replyMd,
      questions: input.questions,
      project_governance_result: input.projectGovernanceResult,
      project_execution_result: input.projectExecutionResult,
      feature_priority_result: input.featurePriorityResult,
      recommended_actions: input.recommendedActions ?? [],
    },
    null,
    2,
  )}

如果拿不准，也不要发散，请至少输出一份不弱于以下草案质量的 ChatUiHint：

${JSON.stringify(input.fallback, null, 2)}

请只输出 ChatUiHint JSON。
`;
}
