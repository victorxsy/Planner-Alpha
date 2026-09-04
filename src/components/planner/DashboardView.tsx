import { ArrowUpRight, Flame, Gift, Trophy } from "lucide-react";
import type { GoalGroup, JournalEntry } from "./types";

type DashboardViewProps = {
  score: number;
  goals: GoalGroup[];
  journalEntries: JournalEntry[];
};

const stats = [
  { label: "总完成率", value: "86%", note: "+12% 较上周", color: "text-teal-600" },
  { label: "本周完成", value: "5 天", note: "连续坚持中", color: "text-sky-600" },
  { label: "今日专注", value: "2h 40m", note: "目标 4 小时", color: "text-amber-600" },
];

const trendDays = ["四", "五", "六", "日", "一", "二", "今"];
const trendHeights = [45, 62, 52, 78, 68, 88, 96];

export function DashboardView({ score, goals, journalEntries }: DashboardViewProps) {
  const latestGoals = goals.flatMap((group) => group.items).slice(0, 3);
  const reflections = journalEntries.slice(0, 3);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-teal-600">星期三，9 月 2 日</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">早上好，Victor <span aria-hidden>👋</span></h1>
        <p className="mt-2 text-sm text-slate-500">今天也为重要的事情，留出一点专注。</p>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        {stats.map((item) => (
          <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-sm">
            <p className="text-sm text-slate-500">{item.label}</p>
            <p className={`mt-3 text-3xl font-semibold ${item.color}`}>{item.value}</p>
            <p className="mt-2 text-xs text-slate-400">{item.note}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.15fr_.85fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-900">完成趋势</p>
              <p className="mt-1 text-xs text-slate-400">过去 7 天的任务完成情况</p>
            </div>
            <button className="text-slate-400 transition hover:text-slate-700" title="查看详细趋势" type="button">
              <ArrowUpRight size={18} />
            </button>
          </div>
          <div className="mt-8 flex h-36 items-end justify-between gap-3 px-2">
            {trendHeights.map((height, index) => (
              <div key={trendDays[index]} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <div className={`w-full max-w-10 rounded-t-md transition-all duration-500 ${index === 6 ? "bg-teal-600" : "bg-teal-100"}`} style={{ height: `${height}%` }} />
                <span className="text-[11px] text-slate-400">{trendDays[index]}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-amber-50 p-5 transition hover:-translate-y-0.5 hover:shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-900">成长积分</p>
              <p className="mt-1 text-xs text-slate-500">用坚持兑换小奖励</p>
            </div>
            <Trophy className="text-amber-500" size={22} />
          </div>
          <p className="mt-7 text-4xl font-semibold text-slate-900">{score} <span className="text-sm font-medium text-amber-600">XP</span></p>
          <div className="mt-5 space-y-2">
            {latestGoals.map((goal) => (
              <div key={goal.id} className="flex items-center justify-between rounded-xl bg-white/80 px-3 py-2.5 transition hover:bg-white">
                <div className="flex items-center gap-2 text-sm text-slate-700">
                  <Gift size={15} className="text-amber-500" />
                  {goal.title}
                </div>
                <span className="text-xs text-slate-400">{goal.points} XP</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-900">近期反思</p>
            <p className="mt-1 text-xs text-slate-400">回看你的节奏与状态</p>
          </div>
          <Flame className="text-orange-400" size={19} />
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {reflections.map((item) => (
            <article key={item.id} className="rounded-xl bg-slate-50 p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{item.date}</span>
                <span className="text-lg">{item.mood}</span>
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-700">{item.text}</p>
              <span className="mt-4 inline-block rounded-full bg-white px-2.5 py-1 text-[11px] text-slate-500">
                {item.pending ? "AI 建议生成中" : "AI 建议已保存"}
              </span>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
