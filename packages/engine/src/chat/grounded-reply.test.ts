/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { composeGroundedReply, type GroundedReplyInput } from "./grounded-reply";

const input: GroundedReplyInput = {
  userInput: "刚才清理以后还有重复项吗？",
  executionResult: { removed_feature_ids: ["duplicate-1"], duplicate_groups: [] },
  currentFacts: { feature_snapshot: { total: 0, items: [] } },
  discussionContext: { draft: "以前有三个 Feature" },
  fallbackReply: "本次读取列表为空。",
};

describe("执行后的事实回复", () => {
  test("把原问题、真实结果与最新空状态交回模型，并隔离旧讨论", async () => {
    const result = await composeGroundedReply(input, async (params) => {
      const payload = JSON.parse(params.messages[1]!.content);
      expect(payload.original_question).toBe(input.userInput);
      expect(payload.execution_result).toEqual(input.executionResult);
      expect(payload.current_facts).toEqual(input.currentFacts);
      expect(payload.discussion_context).toEqual(input.discussionContext);
      return { content: '{"reply_md":"这次读取的列表为空。","state_patch":{"total":99}}', provider: "openai", model: "test" };
    });
    expect(result).toEqual({ replyMd: "这次读取的列表为空。", llmSource: "openai" });
    expect(input.currentFacts).toEqual({ feature_snapshot: { total: 0, items: [] } });
  });

  for (const content of ["invalid", "{}", '{"reply_md":" "}', '{"reply_md":42}']) {
    test(`无效输出回退事实文案：${content}`, async () => {
      const result = await composeGroundedReply(input, async () => ({
        content, provider: "openai", model: "test",
      }));
      expect(result.replyMd).toBe(input.fallbackReply);
      expect(result.llmSource).toBe("system/grounded-fallback");
    });
  }

  test("模型失败不向执行链抛错或重试动作", async () => {
    let calls = 0;
    const result = await composeGroundedReply(input, async () => {
      calls++;
      throw new Error("provider unavailable");
    });
    expect(calls).toBe(1);
    expect(result.replyMd).toBe(input.fallbackReply);
  });
});
