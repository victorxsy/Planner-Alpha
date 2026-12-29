import { useState } from "react";
import { Sparkles, Trash2, Send } from "lucide-react";
import type { ReflectionRecord } from "@/lib/plannerApi";
export type RequestNote = {
  text: string;
  mood: string;
  source?: ReflectionRecord;
  weekly?: boolean;
  plain?: boolean;
};
export function JournalingView({
  notes,
  demo,
  save,
  remove,
  range,
}: {
  notes: ReflectionRecord[];
  demo: boolean;
  save: (q: RequestNote) => Promise<boolean>;
  remove: (r: ReflectionRecord) => void;
  range: string;
}) {
  const [text, set] = useState(""),
    [mood, choose] = useState("🙂"),
    [query, search] = useState("");
  const matches = new Set(
    notes
      .filter((n) =>
        (
          n.content +
          n.date +
          n.aiResponse +
          n.chatHistory.map((m) => m.content).join(" ")
        ).includes(query.trim()),
      )
      .map((n) => n.parentId ?? n.id),
  );
  const visible = notes
    .filter((n) => !n.parentId && matches.has(n.id))
    .sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="stack journal">
      <div className="compose">
        <section>
          <h2>记录当下</h2>
          <div className="moods">
            {["😄", "🙂", "🌤️", "😮‍💨", "😔"].map((m) => (
              <button
                key={m}
                aria-pressed={m === mood}
                onClick={() => choose(m)}
              >
                {m}
              </button>
            ))}
          </div>
          <textarea
            aria-label="反思内容"
            value={text}
            maxLength={3000}
            onChange={(e) => set(e.target.value)}
            placeholder="今天什么事让你有成就感？明天想试着改变什么？"
          />
          <p className="hint">
            {demo
              ? "演示模式只生成本地示例，不调用 AI。"
              : "仅保存不会调用 AI。请求 AI 会发送相关任务、日程、日志与对话给配置的模型服务。"}
          </p>
          <div className="actions">
            {[true, false].map((plain) => (
              <button
                key={String(plain)}
                className={plain ? "secondary" : "primary"}
                disabled={!text.trim()}
                onClick={async () => {
                  if (await save({ text: text.trim(), mood, plain })) set("");
                }}
              >
                {plain
                  ? "仅保存"
                  : demo
                    ? "体验示例反馈"
                    : "保存并获取 AI 建议"}
              </button>
            ))}
          </div>
        </section>
        <section>
          <h2>
            <Sparkles />
            周复盘
          </h2>
          <div className="row">
            <span className="grow">{range}</span>
            <button
              className="secondary"
              onClick={() =>
                save({ weekly: true, text: range + " 周复盘", mood: "🧭" })
              }
            >
              {demo ? "生成示例周报" : "生成 AI 周报"}
            </button>
          </div>
        </section>
      </div>
      <input
        type="search"
        placeholder="搜索日志内容或日期"
        aria-label="搜索日志"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      {!visible.length && <section>没有匹配的日志</section>}
      {visible.map((n) => {
        const latest = notes.find((c) => c.parentId === n.id) ?? n;
        return (
          <section key={n.id}>
            <h2>
              {n.emoji} {n.date} {n.reflectionType === "weekly" ? "周报" : ""}
              <button
                className="remove"
                aria-label="删除日志和追问"
                onClick={() => remove(n)}
              >
                <Trash2 />
              </button>
            </h2>
            <p className="prose">{n.content}</p>
            {latest.chatHistory
              .slice(1)
              .filter((c) => c.content)
              .map((c) => (
                <p key={c.id} className={"prose " + c.role}>
                  {c.role === "assistant"
                    ? demo
                      ? "示例 · "
                      : "AI · "
                    : "你 · "}
                  {c.content}
                </p>
              ))}
            <form
              className="actions"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = e.currentTarget;
                const q = String(new FormData(f).get("q")).trim();
                if (
                  q &&
                  (await save({ text: q, mood: n.emoji, source: latest }))
                )
                  f.reset();
              }}
            >
              <input
                name="q"
                aria-label="追问"
                placeholder={demo ? "试试示例追问" : "继续向 AI 提问"}
                required
                maxLength={1000}
              />
              <button className="primary" aria-label="发送追问">
                <Send size={17} />
              </button>
            </form>
          </section>
        );
      })}
    </div>
  );
}
