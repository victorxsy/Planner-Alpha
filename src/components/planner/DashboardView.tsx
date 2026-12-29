import {
  ArrowUpRight,
  CalendarRange,
  ListChecks,
  Plus,
  ChartNoAxesColumn,
  BookOpen,
} from "lucide-react";
import { stats, week } from "@/lib/metrics.mjs";
import type { Data } from "@/lib/demo";
import { duration, type Tab } from "./types";
export function DashboardView({
  data,
  day,
  select,
  go,
  add,
  goals,
  calendar,
}: {
  data: Data;
  day: string;
  select: (d: string) => void;
  go: (t: Tab) => void;
  add: () => void;
  goals: React.ReactNode;
  calendar: React.ReactNode;
}) {
  const days = week(day);
  const daily = days.map((d) =>
    stats(
      data.tasks.filter((t) => t.date === d),
      data.blocks.filter((b) => b.date === d),
    ),
  );
  const current = daily[days.indexOf(day)];
  const total = stats(
    data.tasks.filter((t) => days.includes(t.date)),
    data.blocks.filter((t) => days.includes(t.date)),
  );
  const note = data.notes.find((n) => !n.parentId && n.date <= day);
  return (
    <>
      <div className="hero">
        <div>
          <div className="eyebrow">
            DAILY PLAN　/　{day.slice(5).replace("-", ".")}
          </div>
          <h1>
            {current.total
              ? current.done === current.total
                ? "当日目标都完成了"
                : "还有 " + (current.total - current.done) + " 项任务"
              : "从一件小事开始"}
          </h1>
          <p>
            <span>计划 {duration(current.planned)}</span>
            <span>已完成时段 {duration(current.finished)}</span>
          </p>
          <button onClick={add}>
            <Plus size={17} />
            新建任务
          </button>
        </div>
        <div
          className="ring"
          style={{
            background:
              "conic-gradient(#c3f6ca " + current.percent + "%,#ffffff38 0)",
          }}
        >
          <div>
            <strong>{current.percent}%</strong>任务进度
          </div>
        </div>
      </div>
      <div className="columns">
        <div className="stack">
          <section>
            <h2>
              <ListChecks />
              任务清单{" "}
              <small>
                {current.done} / {current.total}
              </small>
              <button onClick={() => go("goals")}>
                全部任务
                <ArrowUpRight />
              </button>
            </h2>
            {goals}
          </section>
          <section>
            <h2>
              <BookOpen />
              最近反思
              <button onClick={() => go("journaling")}>
                写日志
                <ArrowUpRight />
              </button>
            </h2>
            {note ? (
              <p className="snippet">
                {note.emoji}　{note.content}
              </p>
            ) : (
              <p className="empty">今天有什么值得记住？</p>
            )}
          </section>
        </div>
        <div className="stack">
          <section>
            <h2>
              <CalendarRange />
              时间安排
              <button onClick={() => go("calendar")}>
                管理日程
                <ArrowUpRight />
              </button>
            </h2>
            {calendar}
          </section>
        </div>
      </div>
      <section className="weekly">
        <h2>
          <ChartNoAxesColumn />
          本周任务{" "}
          <small>
            已完成 {total.done} / {total.total}
          </small>
          <button onClick={() => go("journaling")}>
            周复盘
            <ArrowUpRight />
          </button>
        </h2>
        <div className="week">
          {days.map((d, i) => (
            <button
              key={d}
              onClick={() => select(d)}
              aria-pressed={d === day}
              title={d + " · " + daily[i].done + "/" + daily[i].total}
            >
              <span>
                {"一二三四五六日"[i]}
                <em>{Number(d.slice(-2))}</em>
              </span>
              <i>
                <b style={{ width: daily[i].percent + "%" }} />
              </i>
              <small>{daily[i].total ? daily[i].percent + "%" : "—"}</small>
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
