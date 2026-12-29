import type { RequestNote } from "@/components/planner/JournalingView";
import type { Data } from "./demo";
import * as api from "./plannerApi";
import { shift, week, stats } from "./metrics.mjs";

export async function compose(
  q: RequestNote,
  data: Data,
  day: string,
  demo: boolean,
): Promise<api.ReflectionRecord> {
  const { source, weekly, plain, text, mood } = q;
  const date = source?.date ?? day;
  const days = weekly ? week(date) : [date];
  const tasks = data.tasks.filter((t) => days.includes(t.date));
  const blocks = data.blocks.filter((t) => days.includes(t.date));
  const history = data.notes
    .filter(
      (n) =>
        n.date >= (weekly ? days[0] : shift(date, -6)) &&
        n.date <= days.at(-1)! &&
        !n.parentId,
    )
    .map(({ date, content, emoji, aiResponse }) => ({
      date,
      content,
      emoji,
      aiResponse,
    }));
  const conversation = (source?.chatHistory ?? []).filter((c) => c.content);
  let aiResponse = "";
  if (!plain) {
    if (demo) {
      const summary = stats(tasks, blocks);
      aiResponse = weekly
        ? "这一周完成了 " +
          summary.done +
          " / " +
          summary.total +
          " 项任务。下周试着把最重要的一件事放在上午。"
        : source
          ? "先留出 25 分钟，结束时记下最影响进度的因素。"
          : "把明天的第一步缩小到十分钟，完成后再决定是否继续。";
    } else {
      const response = await fetch("/api/reflect", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + (await api.token()),
        },
        body: JSON.stringify({
          content: source?.content ?? text,
          emoji: mood,
          weeklyReview: weekly,
          isFollowUp: Boolean(source),
          userQuestion: source ? text : undefined,
          history,
          conversation: conversation.map(({ role, content }) => ({
            role,
            content,
          })),
          plannerContext: {
            tasks: tasks.map((t) => ({ ...t, title: t.date + " " + t.title })),
            timeBlocks: blocks.map((b) => ({
              ...b,
              title:
                b.date + " " + b.startTime + "–" + b.endTime + " " + b.title,
            })),
          },
        }),
        signal: AbortSignal.timeout(50000),
      });
      if (!response.ok)
        throw new Error("AI 请求失败，输入已保留。可选择仅保存。");
      aiResponse = (await response.json()).ai_response;
      if (!aiResponse) throw new Error("AI 未返回内容");
    }
  }
  const createdAt = new Date().toISOString();
  const chatHistory = [
    ...conversation,
    {
      role: "user" as const,
      content: text,
      createdAt,
      id: crypto.randomUUID(),
    },
  ];
  if (aiResponse)
    chatHistory.push({
      role: "assistant",
      content: aiResponse,
      createdAt,
      id: crypto.randomUUID(),
    });
  const reflectionType: api.ReflectionRecord["reflectionType"] = weekly
    ? "weekly"
    : source
      ? "follow_up"
      : "daily";
  const input = {
    date,
    emoji: mood,
    content: source?.content ?? text,
    aiResponse,
    reflectionType,
    chatHistory,
    parentId: source?.parentId ?? source?.id ?? null,
  };
  return demo
    ? { ...input, id: crypto.randomUUID(), createdAt }
    : api.insertReflectionWithResponse(input);
}
