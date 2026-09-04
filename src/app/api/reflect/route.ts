import OpenAI from "openai";
import { NextResponse } from "next/server";

const systemPrompt =
  "你是一位温柔、睿智且有洞察力的情绪与时间管理参谋，且会对未来方向有清晰建议。请根据用户的日记内容和情绪 Emoji，给出 100-200 字极具共情力且有建设性的分析与建议。";

export async function POST(request: Request) {
  try {
    const baseURL = process.env.OPENAI_API_BASE;
    const apiKey = process.env.OPENAI_API_KEY;

    if (!baseURL || !apiKey) {
      return NextResponse.json({ error: "Missing OpenAI configuration" }, { status: 500 });
    }

    const { content, emoji } = (await request.json()) as { content?: string; emoji?: string };

    if (!content?.trim() || !emoji?.trim()) {
      return NextResponse.json({ error: "content and emoji are required" }, { status: 400 });
    }

    const openai = new OpenAI({ baseURL, apiKey });
    const completion = await openai.chat.completions.create({
      model: "deepseek-chat",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `情绪 Emoji：${emoji}\n日记内容：${content}` },
      ],
      temperature: 0.8,
    });

    const aiResponse = completion.choices[0]?.message?.content?.trim();
    if (!aiResponse) {
      return NextResponse.json({ error: "Empty AI response" }, { status: 502 });
    }

    return NextResponse.json({ ai_response: aiResponse });
  } catch (error) {
    console.error("/api/reflect error", error);
    return NextResponse.json({ error: "Failed to generate reflection" }, { status: 500 });
  }
}