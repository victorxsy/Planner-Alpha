import { Check, ChevronRight, Pencil, Plus, Repeat2, Sparkles, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { GoalGroup } from "./types";

type GoalsViewProps = {
  goals: GoalGroup[];
  selectedDateLabel: string;
  onAddGoalItem: (groupId: string, item: { title: string; detail?: string; points: number }) => void;
  onToggleItem: (groupId: string, itemId: string) => void;
};

export function GoalsView({ goals, selectedDateLabel, onAddGoalItem, onToggleItem }: GoalsViewProps) {
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [points, setPoints] = useState("10");

  const activeGroup = useMemo(
    () => goals.find((group) => group.id === openGroup) ?? null,
    [goals, openGroup],
  );

  const submit = () => {
    const nextPoints = Number(points);
    if (!activeGroup || !title.trim() || !Number.isFinite(nextPoints) || nextPoints <= 0) {
      return;
    }

    onAddGoalItem(activeGroup.id, {
      title: title.trim(),
      detail: detail.trim(),
      points: nextPoints,
    });
    setTitle("");
    setDetail("");
    setPoints("10");
    setOpenGroup(null);
  };

  const temporaryGroup = goals.find((group) => group.id === "temporary");
  const longTermGroup = goals.find((group) => group.id === "long-term");

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-teal-600">目标规划</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">让每一步都靠近长期目标</h1>
          <p className="mt-2 text-sm text-slate-500">正在为 {selectedDateLabel} 安排待办和推进目标。</p>
        </div>
        <div className="rounded-2xl bg-teal-50 px-4 py-3 text-sm text-teal-800 shadow-sm">
          <div className="flex items-center gap-2">
            <Sparkles size={16} />
            切换日期后，这里的任务会按天独立保存
          </div>
        </div>
      </header>

      <div className="grid gap-5 xl:grid-cols-[.9fr_1.1fr]">
        <section className="space-y-5">
          {goals.filter((group) => group.id !== "long-term").map((group) => (
            <div
              key={group.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-slate-900">{group.title}</h2>
                  <p className="mt-1 text-xs text-slate-400">{group.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpenGroup(group.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition duration-200 hover:border-teal-300 hover:text-teal-700"
                >
                  <Plus size={15} />
                  新建任务
                </button>
              </div>
              <div className="mt-4 space-y-2">
                {group.items.map((item) => (
                  <label
                    key={item.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-3 transition duration-200 hover:translate-x-1 hover:bg-slate-50 ${
                      item.carriedOver ? "border border-orange-200 bg-orange-50/70" : ""
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={() => onToggleItem(group.id, item.id)}
                      className="size-4 accent-teal-600"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-sm transition ${item.checked ? "text-slate-400 line-through" : "text-slate-700"}`}>
                          {item.title}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">
                          +{item.points} XP
                        </span>
                        {item.carriedOver ? (
                          <span className="flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-[11px] text-orange-700">
                            <Repeat2 size={11} />
                            从昨日顺延
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs text-slate-400">{item.detail}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          ))}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-slate-900">临时任务追踪</h2>
                <p className="mt-1 text-xs text-slate-400">未完成事项会自动顺延到下一天</p>
              </div>
              <button
                type="button"
                onClick={() => setOpenGroup(temporaryGroup?.id ?? null)}
                title="添加临时任务"
                className="rounded-lg p-2 text-slate-400 transition duration-200 hover:bg-slate-50 hover:text-teal-600"
              >
                <Plus size={18} />
              </button>
            </div>
            <div className="mt-4 space-y-2">
              {temporaryGroup?.items.map((task) => (
                <div
                  key={`${task.id}-summary`}
                  className="flex items-center justify-between gap-3 rounded-xl bg-orange-50 px-3 py-3 transition duration-200 hover:translate-x-1 hover:bg-orange-100/70"
                >
                  <div className="min-w-0">
                    <span className="text-sm text-slate-700">{task.title}</span>
                    <p className="mt-1 text-xs text-slate-400">{task.carriedOver ? "从昨日顺延，建议优先补完" : task.detail}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-white px-2 py-1 text-[11px] text-orange-700">
                    +{task.points} XP
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 transition duration-200 hover:shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">长期大目标</h2>
              <p className="mt-1 text-xs text-slate-400">你的方向，由你亲手定义</p>
            </div>
            <button
              type="button"
              onClick={() => setOpenGroup(longTermGroup?.id ?? null)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition duration-200 hover:border-teal-300 hover:text-teal-700"
            >
              <Plus size={15} />
              添加目标
            </button>
          </div>

          <div className="mt-6 space-y-4">
            {longTermGroup?.items.map((goal) => (
              <div
                key={goal.id}
                className="rounded-xl border border-slate-100 p-4 transition duration-200 hover:-translate-y-0.5 hover:border-slate-200 hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-medium text-slate-800">{goal.title}</h3>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">
                        +{goal.points} XP
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{goal.detail}</p>
                  </div>
                  <button
                    type="button"
                    title={`编辑${goal.title}`}
                    className="text-slate-400 transition hover:text-slate-800"
                  >
                    <Pencil size={16} />
                  </button>
                </div>
                <div className="mt-4 flex items-center gap-3">
                  <div className="h-2 flex-1 rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${goal.tone ?? "bg-teal-600"}`}
                      style={{ width: `${goal.progress ?? 0}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-500">{goal.progress ?? 0}%</span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-400">
            <Check size={15} className="text-teal-500" />
            每周日回顾一次目标进度
            <ChevronRight size={14} />
          </div>
        </section>
      </div>

      {openGroup ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/40 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md scale-100 rounded-2xl bg-white p-5 shadow-xl transition duration-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">新建任务</h3>
                <p className="text-xs text-slate-400">添加到 {activeGroup?.title ?? "当前分组"}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpenGroup(null)}
                className="text-slate-400 transition hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="任务名称"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
              />
              <input
                value={detail}
                onChange={(event) => setDetail(event.target.value)}
                placeholder="补充说明（可选）"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
              />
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
                onClick={() => setOpenGroup(null)}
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
