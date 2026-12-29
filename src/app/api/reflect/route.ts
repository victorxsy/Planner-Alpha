import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";
import { NextResponse } from "next/server";

type ReflectionHistoryItem = {
  date: string;
  emoji: string;
  content: string;
  aiResponse?: string;
  reflectionType?: "daily" | "follow_up" | "weekly";
};

type ConversationMessage = {
  role: "user" | "assistant";
  content: string;
};

type PlannerContext = {
  tasks?: Array<{
    title: string;
    checked: boolean;
    points: number;
    group?: string;
  }>;
  timeBlocks?: Array<{
    title: string;
    completed: boolean;
    category?: string;
    points: number;
    status?: string;
  }>;
};

type ReflectRequestBody = {
  content?: string;
  emoji?: string;
  history?: ReflectionHistoryItem[];
  isFollowUp?: boolean;
  userQuestion?: string;
  weeklyReview?: boolean;
  plannerContext?: PlannerContext;
  conversation?: ConversationMessage[];
};

const systemPrompt = `你是一位兼具深厚人文关怀与远见卓识的导师兼规划参谋。

你的职责不是只做情绪安慰，而是结合用户过去一段时间的状态、任务执行情况、时间安排、项目推进节奏，帮助用户看清问题、稳住情绪，并做出更聪明的下一步决策。

你的回答必须满足这些要求：
1. 先理解用户当下真实状态，语气温和、克制、可信，不空泛。
2. 必须利用提供的历史反思和计划执行信息，指出趋势、惯性、反复出现的问题或进步信号。
3. 不只谈“感受”，还要谈“学业/职业/项目推进”的现实影响。
4. 给出具体、可执行、短周期可落地的建议，避免鸡汤和套话。
5. 当用户在追问时，要延续前文语境，正面回答问题，并提出一到两个关键动作。
6. 当请求是周报复盘时，要输出结构清晰的综合分析：本周状态总结、学业/项目进度评估、下周战略建议、一个最值得坚持的重点。

输出要求：
- 默认输出 220 到 420 字。
- 如果是周报复盘，可适度更长，但保持紧凑。
- 直接输出正文，不要使用 Markdown 标题符号，不要输出“作为 AI”之类的话。`;

function formatHistory(history: ReflectionHistoryItem[] | undefined) {
  if (!history || history.length === 0) {
    return "暂无历史反思记录。";
  }

  return history
    .map((item, index) => {
      const segments = [
        `${index + 1}. 日期：${item.date}`,
        `情绪：${item.emoji}`,
        `内容：${item.content}`,
      ];
      if (item.aiResponse) {
        segments.push(`上一轮建议：${item.aiResponse}`);
      }
      if (item.reflectionType) {
        segments.push(`类型：${item.reflectionType}`);
      }
      return segments.join("；");
    })
    .join("\n");
}

function formatPlannerContext(context: PlannerContext | undefined) {
  if (!context) {
    return "暂无任务与时间安排上下文。";
  }

  const taskLine = context.tasks?.length
    ? context.tasks
        .map(
          (item) =>
            `${item.title}（${item.checked ? "已完成" : "未完成"}，${item.points}分${item.group ? `，${item.group}` : ""}）`,
        )
        .join("；")
    : "暂无任务数据";

  const blockLine = context.timeBlocks?.length
    ? context.timeBlocks
        .map(
          (item) =>
            `${item.title}（${item.completed ? "已完成" : (item.status ?? "未完成")}${item.category ? `，${item.category}` : ""}，${item.points}分）`,
        )
        .join("；")
    : "暂无时间块数据";

  return `任务执行：${taskLine}\n时间安排：${blockLine}`;
}

export async function POST(request: Request) {
  try {
    if (
      process.env.NODE_ENV === "production" &&
      process.env.ENABLE_PRIVATE_AI !== "1"
    ) {
      return NextResponse.json(
        { error: "AI disabled for public demo" },
        { status: 403 },
      );
    }
    const origin = request.headers.get("origin");
    if (origin && new URL(origin).host !== request.headers.get("host"))
      return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
    const bearer = request.headers
      .get("authorization")
      ?.match(/^Bearer (.+)$/)?.[1];
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
      key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!bearer || !url || !key)
      return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    const {
      data: { user },
      error,
    } = await createClient(url, key, {
      auth: { persistSession: false },
    }).auth.getUser(bearer);
    if (error || !user)
      return NextResponse.json({ error: "Invalid session" }, { status: 401 });
    const baseURL = process.env.OPENAI_API_BASE;
    const apiKey = process.env.OPENAI_API_KEY;

    if (!baseURL || !apiKey) {
      return NextResponse.json(
        { error: "Missing OpenAI configuration" },
        { status: 500 },
      );
    }

    const raw = await request.text();
    if (raw.length > 64000)
      return NextResponse.json({ error: "Request too large" }, { status: 413 });
    const body = JSON.parse(raw) as ReflectRequestBody;
    if (
      !body ||
      typeof body.content !== "string" ||
      [
        body.history,
        body.conversation,
        body.plannerContext?.tasks,
        body.plannerContext?.timeBlocks,
      ].some((v) => v != null && !Array.isArray(v))
    )
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    const content = body.content?.trim() ?? "";
    const emoji = body.emoji?.trim() ?? "🙂";
    const userQuestion = body.userQuestion?.trim() ?? "";
    const conversation = (body.conversation ?? [])
      .filter(
        (message) =>
          (message.role === "user" || message.role === "assistant") &&
          message.content?.trim(),
      )
      .map((message) => ({
        role: message.role,
        content: message.content.trim(),
      }));

    if (!body.weeklyReview && !content && !userQuestion) {
      return NextResponse.json(
        { error: "content or userQuestion is required" },
        { status: 400 },
      );
    }

    const historyText = formatHistory(body.history);
    const plannerContextText = formatPlannerContext(body.plannerContext);
    const intent = body.weeklyReview
      ? "这是一次每周 AI 深度复盘，请生成周报型建议。"
      : body.isFollowUp
        ? "这是一次基于既有建议的追问，请延续上下文回答。"
        : "这是一次新的日常反思，请结合历史给出有方向感的建议。";

    const userPrompt = [
      intent,
      `当前情绪 Emoji：${emoji}`,
      content ? `当前反思内容：${content}` : "当前反思内容：无",
      userQuestion ? `追问问题：${userQuestion}` : "追问问题：无",
      `历史记录：\n${historyText}`,
      `计划执行上下文：\n${plannerContextText}`,
    ].join("\n\n");

    const conversationMessages = conversation.map((message) => ({
      role: message.role,
      content: message.content,
    }));

    const openai = new OpenAI({
      baseURL,
      apiKey,
      timeout: 40000,
      maxRetries: 0,
    });
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "deepseek-chat",
      max_tokens: 1200,
      temperature: body.weeklyReview ? 0.7 : 0.8,
      messages: [
        { role: "system", content: systemPrompt },
        ...conversationMessages.slice(-16),
        { role: "user", content: userPrompt },
      ],
    });

    const aiResponse = completion.choices[0]?.message?.content?.trim();
    if (!aiResponse) {
      return NextResponse.json({ error: "Empty AI response" }, { status: 502 });
    }

    return NextResponse.json({ ai_response: aiResponse });
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof TypeError)
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    return NextResponse.json(
      { error: "Failed to generate reflection" },
      { status: 500 },
    );
  }
}
