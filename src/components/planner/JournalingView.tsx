import { Bot, Check, LoaderCircle, Send, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import type { JournalEntry } from "./types";

type JournalingViewProps = {
  entries: JournalEntry[];
  onAddEntry: (entry: JournalEntry) => Promise<void> | void;
  onDeleteEntry: (entryId: string) => Promise<void> | void;
};

const moods = ["😄", "🙂", "🌤️", "😮‍💨", "😔"];

export function JournalingView({ entries, onAddEntry, onDeleteEntry }: JournalingViewProps) {
  const [text, setText] = useState("");
  const [mood, setMood] = useState("🙂");
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    const trimmedText = text.trim();
    if (!trimmedText || submitting) {
      return;
    }

    setSubmitting(true);
    const createdAt = new Date();

    await onAddEntry({
      id: `j-${Date.now()}`,
      date: createdAt.toLocaleString("zh-CN", {
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).replace(" ", " · "),
      mood,
      text: trimmedText,
      advice: "AI 参谋深度思考中...",
      pending: true,
    });

    setText("");
    setMood("🙂");
    setSubmitting(false);
  };

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-teal-600">情绪反思</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">留一点时间，听听自己</h1>
        <p className="mt-2 text-sm text-slate-500">记录不只是回忆，也是下一次更好规划的依据。</p>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Sparkles size={18} className="text-teal-600" />
          <h2 className="font-semibold text-slate-900">今日反思</h2>
        </div>

        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="今天过得怎么样？有什么值得记下来的事……"
          className="mt-5 min-h-36 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700 outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">此刻的心情</span>
            {moods.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setMood(item)}
                className={`flex size-8 items-center justify-center rounded-full text-lg transition duration-200 ${
                  mood === item ? "scale-110 bg-amber-100 ring-2 ring-amber-300" : "hover:bg-slate-100"
                }`}
                aria-label={`选择心情 ${item}`}
              >
                {item}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={submit}
            disabled={submitting || !text.trim()}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white transition duration-200 ${
              submitting || !text.trim()
                ? "cursor-not-allowed bg-slate-300"
                : "bg-slate-900 hover:-translate-y-0.5 hover:bg-slate-700"
            }`}
          >
            <Bot size={17} />
            发表 / AI 分析
            {submitting ? <LoaderCircle size={14} className="animate-spin" /> : <Send size={14} />}
          </button>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">历史反思</h2>
            <p className="mt-1 text-xs text-slate-400">你的每一次记录都会留下来</p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-500">{entries.length} 篇记录</span>
        </div>

        <div className="space-y-4">
          {entries.map((entry) => (
            <article
              key={entry.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-sm"
            >
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span className="text-xl">{entry.mood}</span>
                <span>{entry.date}</span>
                <span className={`ml-auto flex items-center gap-1 ${entry.pending ? "text-amber-600" : "text-emerald-600"}`}>
                  {entry.pending ? <LoaderCircle size={13} className="animate-spin" /> : <Check size={13} />}
                  {entry.pending ? "AI 参谋深度思考中..." : "已保存"}
                </span>
                <button type="button" onClick={() => onDeleteEntry(entry.id)} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-rose-500" title="删除反思">
                  <Trash2 size={14} />
                </button>
              </div>
              <p className="mt-4 text-sm leading-7 text-slate-700">{entry.text}</p>
              <div className="mt-4 flex gap-2 border-t border-slate-100 pt-4 text-sm leading-6 text-slate-500">
                <Bot size={17} className="mt-1 shrink-0 text-teal-600" />
                <p>
                  <span className="font-medium text-slate-700">AI 参谋：</span>
                  {entry.advice}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
