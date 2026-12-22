import { Bot, Check, Compass, LoaderCircle, Send, Sparkles, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import type { JournalEntry } from "./types";

type JournalingViewProps = {
  entries: JournalEntry[];
  onAddEntry: (entry: JournalEntry) => Promise<void> | void;
  onDeleteEntry: (entryId: string) => Promise<void> | void;
  onAskFollowUp: (entryId: string, userQuestion: string) => Promise<void> | void;
  onGenerateWeeklyReview: () => Promise<void> | void;
};

const moods = ["😄", "🙂", "🌤️", "😮‍💨", "😔"];

export function JournalingView({ entries, onAddEntry, onDeleteEntry, onAskFollowUp, onGenerateWeeklyReview }: JournalingViewProps) {
  const [text, setText] = useState("");
  const [mood, setMood] = useState("🙂");
  const [submitting, setSubmitting] = useState(false);
  const [weeklyLoading, setWeeklyLoading] = useState(false);
  const [followUps, setFollowUps] = useState<Record<string, string>>({});
  const [activeFollowUpId, setActiveFollowUpId] = useState<string | null>(null);

  const sortedEntries = useMemo(() => entries, [entries]);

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
      chatHistory: [],
    });

    setText("");
    setMood("🙂");
    setSubmitting(false);
  };

  const submitFollowUp = async (entryId: string) => {
    const question = (followUps[entryId] ?? "").trim();
    if (!question || activeFollowUpId === entryId) {
      return;
    }

    setActiveFollowUpId(entryId);
    await onAskFollowUp(entryId, question);
    setFollowUps((current) => ({ ...current, [entryId]: "" }));
    setActiveFollowUpId(null);
  };

  const generateWeekly = async () => {
    if (weeklyLoading) {
      return;
    }
    setWeeklyLoading(true);
    await onGenerateWeeklyReview();
    setWeeklyLoading(false);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <p className="text-sm font-medium text-teal-600">情绪反思</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">留一点时间，听听自己</h1>
          <p className="mt-2 text-sm text-slate-500">现在的 AI 不只安慰你，它也会参考近期轨迹，给你更像导师和参谋的建议。</p>
        </div>
        <button
          type="button"
          onClick={generateWeekly}
          disabled={weeklyLoading}
          className={`inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium transition ${
            weeklyLoading ? "cursor-not-allowed bg-slate-200 text-slate-500" : "bg-teal-600 text-white hover:bg-teal-500"
          }`}
        >
          <Compass size={16} />
          生成本周综合复盘
          {weeklyLoading ? <LoaderCircle size={14} className="animate-spin" /> : null}
        </button>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Sparkles size={18} className="text-teal-600" />
          <h2 className="font-semibold text-slate-900">今日反思</h2>
        </div>

        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="今天过得怎么样？你在学习、项目、节奏或情绪上遇到了什么事？"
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
              submitting || !text.trim() ? "cursor-not-allowed bg-slate-300" : "bg-slate-900 hover:-translate-y-0.5 hover:bg-slate-700"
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
            <p className="mt-1 text-xs text-slate-400">每一条记录都可以继续追问，让 AI 像导师一样陪你推演下一步</p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-500">{sortedEntries.length} 篇记录</span>
        </div>

        <div className="space-y-4">
          {sortedEntries.map((entry) => (
            <article key={entry.id} className="rounded-2xl border border-slate-200 bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-sm">
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span className="text-xl">{entry.mood}</span>
                <span>{entry.date}</span>
                {entry.weeklyReport ? <span className="rounded-full bg-teal-50 px-2 py-1 text-[11px] font-medium text-teal-700">周复盘</span> : null}
                <span className={`ml-auto flex items-center gap-1 ${entry.pending ? "text-amber-600" : "text-emerald-600"}`}>
                  {entry.pending ? <LoaderCircle size={13} className="animate-spin" /> : <Check size={13} />}
                  {entry.pending ? "AI 参谋深度思考中..." : "已保存"}
                </span>
                <button type="button" onClick={() => onDeleteEntry(entry.id)} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-rose-500" title="删除反思">
                  <Trash2 size={14} />
                </button>
              </div>

              <div className="mt-4 rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">你的输入</p>
                <p className="mt-2 text-sm leading-7 text-slate-700">{entry.text}</p>
              </div>

              <div className="mt-4 space-y-3">
                {(entry.chatHistory ?? []).map((message) => (
                  <div
                    key={message.id}
                    className={`flex gap-3 rounded-2xl px-4 py-3 text-sm leading-6 ${
                      message.role === "assistant" ? "bg-teal-50 text-slate-700" : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {message.role === "assistant" ? <Bot size={17} className="mt-1 shrink-0 text-teal-600" /> : <Send size={15} className="mt-1 shrink-0 text-slate-500" />}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span>{message.role === "assistant" ? "AI 参谋" : "你"}</span>
                        <span>{message.createdAtLabel}</span>
                        {message.pending ? <LoaderCircle size={12} className="animate-spin" /> : null}
                      </div>
                      <p className="mt-1 whitespace-pre-wrap">{message.content}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 border-t border-slate-100 pt-4">
                <label className="text-sm font-medium text-slate-700">向参谋追问</label>
                <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                  <input
                    type="text"
                    value={followUps[entry.id] ?? ""}
                    onChange={(event) => setFollowUps((current) => ({ ...current, [entry.id]: event.target.value }))}
                    placeholder="比如：那我下周应该先保 GPA 还是先赶项目？"
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
                  />
                  <button
                    type="button"
                    onClick={() => submitFollowUp(entry.id)}
                    disabled={activeFollowUpId === entry.id || !(followUps[entry.id] ?? "").trim()}
                    className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition ${
                      activeFollowUpId === entry.id || !(followUps[entry.id] ?? "").trim()
                        ? "cursor-not-allowed bg-slate-200 text-slate-500"
                        : "bg-slate-900 text-white hover:bg-slate-700"
                    }`}
                  >
                    <Send size={14} />
                    发送追问
                    {activeFollowUpId === entry.id ? <LoaderCircle size={14} className="animate-spin" /> : null}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}