/**
 * session 子域公开入口：
 * 面向主编排层暴露会话明细读取与 state fact 同步能力。
 */
export {
  mergeClientContext,
  readProjectPresenceFromState,
  syncPendingActionState,
  withProjectPresenceFact,
} from "./chat-state-facts";
export {
  ensureChatProjectBindingConsistency,
  getChatSessionDetail,
} from "./session-management";
