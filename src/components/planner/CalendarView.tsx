import { AlertTriangle, Check, Clock3, MoreHorizontal, Play, Plus, X } from "lucide-react";
import { useState } from "react";
import type { CalendarItem } from "./types";

type CalendarViewProps = {
  items: CalendarItem[];
  scheduledHours: number;
  selectedDateLabel: string;
  onAddItem: (item: Omit<CalendarItem, "id" | "status" | "date" | "completed">) => void;
  onToggleComplete: (itemId: string) => void;
};

const categories = ["学习", "工作", "生活", "运动"];

const colorMap: Record<string, CalendarItem["color"]> = {
  学习: "teal",
  工作: "green",
  生活: "slate",
  运动: "green",
};

export function CalendarView({
  items,
  scheduledHours,
  selectedDateLabel,
  onAddItem,
  onToggleComplete,
}: CalendarViewProps) {
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(categories[0]);
  const [points, setPoints] = useState("10");

  const submit = () => {
    const nextPoints = Number(points);
    if (!time.trim() || !title.trim() || !Number.isFinite(nextPoints) || nextPoints <= 0) {
      return;
    }

    onAddItem({
      time: time.replace(/\s*/g, "").replace("-", " - "),
      title: title.trim(),
      detail: `${category} · 刚刚创建的时间块`,
      color: colorMap[category] ?? "teal",
      category,
      points: nextPoints,
    });

    setTime("");
    setTitle("");
    setCategory(categories[0]);
    setPoints("10");
    setOpen(false);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-teal-600">日程安排</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">{selectedDateLabel}</h1>
          <p className="mt-2 text-sm text-slate-500">共 {items.length} 个时间块 · 预计专注 {scheduledHours} 小时</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-teal-700"
        >
          <Plus size={17} />
          添加时间块
        </button>
      </header>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="space-y-2">
          {items.map((item) => {
            const isActive = item.status === "进行中";
            const isExpired = item.status === "已过期/待补完";
            const isDone = item.status === "已完成";

            return (
              <article
                key={item.id}
                className={`flex gap-4 rounded-xl border p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-sm ${
                  isActive
                    ? "border-teal-400 bg-teal-50 shadow-sm shadow-teal-100"
                    : isExpired
                      ? "border-amber-200 bg-amber-50/70"
                      : item.color === "green"
                        ? "border-emerald-200 bg-emerald-50/50"
                        : item.color === "teal"
                          ? "border-teal-200 bg-teal-50/50"
                          : "border-slate-100"
                }`}
              >
                <div className="w-24 shrink-0 pt-1 text-xs font-medium text-slate-400 sm:w-28">{item.time}</div>
                <div className="min-w-0 flex-1 border-l border-slate-200 pl-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-medium text-slate-800">{item.title}</h2>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] text-slate-500">
                          +{item.points} XP
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-5 text-slate-400">{item.detail}</p>
                    </div>
                    <button
                      type="button"
                      title="标记完成"
                      onClick={() => onToggleComplete(item.id)}
                      className={`rounded-lg p-2 transition ${
                        isDone
                          ? "bg-emerald-100 text-emerald-700"
                          : "text-slate-400 hover:bg-white hover:text-slate-700"
                      }`}
                    >
                      <MoreHorizontal size={18} />
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-medium">
                    <span
                      className={`flex items-center gap-1 rounded-full px-2 py-1 ${
                        isDone
                          ? "bg-emerald-50 text-emerald-600"
                          : isActive
                            ? "bg-teal-100 text-teal-700"
                            : isExpired
                              ? "bg-amber-100 text-amber-700"
                              : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {isDone ? <Check size={12} /> : isActive ? <Play size={11} /> : isExpired ? <AlertTriangle size={12} /> : <Clock3 size={12} />}
                      {item.status}
                    </span>
                    {item.category ? <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-500">{item.category}</span> : null}
                    <label className="ml-auto flex items-center gap-2 text-slate-500">
                      <input
                        type="checkbox"
                        checked={item.completed}
                        onChange={() => onToggleComplete(item.id)}
                        className="size-4 accent-teal-600"
                      />
                      标记完成
                    </label>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {open ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/40 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl transition duration-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">添加时间块</h3>
                <p className="text-xs text-slate-400">输入时间段、任务、分类和完成积分</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-slate-400 transition hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <input
                value={time}
                onChange={(event) => setTime(event.target.value)}
                placeholder="10:00-11:30"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
              />
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="任务名称"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
              />
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
              >
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <input
                value={points}
                onChange={(event) => setPoints(event.target.value)}
                inputMode="numeric"
                placeholder="完成可获得积分"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
              />
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50"
              >
                取消
              </button>
              <button
                type="button"
                onClick={submit}
                className="rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-medium text-white transition duration-200 hover:scale-[1.01] hover:bg-teal-700"
              >
                确认添加
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
