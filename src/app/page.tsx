"use client";
import { useEffect, useState, useRef } from "react";
import { Plus, LoaderCircle } from "lucide-react";
import * as api from "@/lib/plannerApi";
import { localDay, week, rangeError, stats } from "@/lib/metrics.mjs";
import { sample, demoKey, type Data } from "@/lib/demo";
import { compose } from "@/lib/journal";
import { Auth } from "@/components/planner/Auth";
import { Sidebar, tabs } from "@/components/planner/Sidebar";
import { DashboardView } from "@/components/planner/DashboardView";
import { DateSwitcher } from "@/components/planner/DateSwitcher";
import { GoalsView } from "@/components/planner/GoalsView";
import { CalendarView } from "@/components/planner/CalendarView";
import { RewardsView } from "@/components/planner/RewardsView";
import { JournalingView } from "@/components/planner/JournalingView";
import { Editor, names, type Kind } from "@/components/planner/Editor";
import {
  duration,
  type Tab,
  type RewardItem,
} from "@/components/planner/types";

const defaults = [
  { id: "film", name: "看一部电影", points: 500 },
  { id: "coffee", name: "买一杯喜欢的咖啡", points: 200 },
  { id: "rest", name: "给自己半小时自由时间", points: 100 },
];
async function load(day: string, demo: boolean): Promise<Data> {
  if (demo) {
    const raw = localStorage.getItem(demoKey);
    if (raw) return JSON.parse(raw);
    const data = sample(localDay());
    localStorage.setItem(demoKey, JSON.stringify(data));
    return data;
  }
  const days = week(day);
  const [profile, tasks, blocks, notes] = await Promise.all([
    api.fetchProfile(),
    api.fetchTasksByDate(days[0], days[6]),
    api.fetchTimeBlocksByDate(days[0], days[6]),
    api.fetchReflections(),
  ]);
  return {
    profile: profile.id,
    score: profile.totalPoints,
    tasks,
    blocks,
    notes,
  };
}
export default function Home() {
  const [mode, setMode] = useState<string>();
  const [user, setUser] = useState<import("@supabase/supabase-js").User>();
  useEffect(() => {
    if (
      !api.configured ||
      new URLSearchParams(location.search).get("demo") === "1"
    ) {
      Promise.resolve().then(() => setMode("demo"));
      return;
    }
    const { data } = api
      .auth()
      .onAuthStateChange((_, session) => {
        setUser(session?.user);
        setMode(session?.user.id ?? "guest");
      });
    return () => data.subscription.unsubscribe();
  }, []);
  if (!mode) return <div className="loading">正在确认登录状态…</div>;
  if (mode === "guest") return <Auth />;
  return <Workspace user={user} key={mode} demo={mode === "demo"} />;
}
function Workspace({ demo: local, user }: { demo: boolean; user?: import("@supabase/supabase-js").User }) {
  const [view, setView] = useState<{
    data: Data;
    day: string;
    demo: boolean;
    rewards: RewardItem[];
  }>();
  const [tab, go] = useState<Tab>("dashboard");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [message, notify] = useState("");
  const [failure, fail] = useState(false);
  const [now, tick] = useState(() => new Date());
  const [modal, edit] = useState<{
    kind: Kind;
    title: string;
    task?: api.TaskRecord;
  }>();
  useEffect(() => {
    let ignore = false;
    const demo = local;
    const day = localDay();
    load(day, demo)
      .then(async (data) => {
        const rewards = !demo
          ? await api.rewards()
          : (JSON.parse(
              localStorage.getItem("alpha.rewards." + demo) ?? "null",
            ) ?? defaults);
        if (!ignore) setView({ data, day, demo, rewards });
      })
      .catch(() => {
        if (!ignore) fail(true);
      });
    const timer = setInterval(() => tick(new Date()), 30000);
    return () => {
      ignore = true;
      clearInterval(timer);
    };
  }, [local]);
  useEffect(() => {
    if (message) {
      const id = setTimeout(() => notify(""), 4500);
      return () => clearTimeout(id);
    }
  }, [message]);
  if (!view)
    return (
      <div className="loading">
        {failure ? (
          <>
            <p>无法读取计划，请检查连接与数据库迁移。</p>
            {!local && (
              <button onClick={() => api.auth().signOut()}>退出登录</button>
            )}
            <button onClick={() => location.reload()}>重试</button>
            <form method="get">
              <input type="hidden" name="demo" value="1" />
              <button>打开独立演示</button>
            </form>
          </>
        ) : (
          <>
            <LoaderCircle />
            正在读取计划…
          </>
        )}
      </div>
    );
  const { day, data, demo, rewards } = view;
  const today = localDay(now),
    days = week(day);
  const tasks = data.tasks.filter((t) => t.date === day);
  const blocks = data.blocks
    .filter((b) => b.date === day)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  const summary = stats(tasks, blocks);
  const clock =
    day === today
      ? now.toTimeString().slice(0, 5)
      : day < today
        ? "24:00"
        : "00:00";
  const open = (kind: Kind, title = "") => edit({ kind, title });
  async function run(work: () => Promise<void>) {
    if (lock.current) return false;
    lock.current = true;
    setBusy(true);
    try {
      await work();
      return true;
    } catch (e) {
      notify(
        e instanceof Error && e.message.startsWith("AI")
          ? e.message
          : "保存或加载失败，请检查连接并重试",
      );
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function commit(changes: Partial<Data>, delta = 0) {
    const next = { ...data, ...changes, score: data.score + delta };
    if (demo) localStorage.setItem(demoKey, JSON.stringify(next));
    setView((v) => v && { ...v, data: next });
    if (delta) notify((delta > 0 ? "+" : "") + delta + " XP");
  }
  async function transact(
    kind: "task" | "block" | "reward",
    id: string,
    action: Parameters<typeof api.apply>[2],
  ) {
    await api.apply(kind, id, action);
    try {
      const fresh = await load(day, false);
      setView((v) => v && { ...v, data: fresh });
      notify("云端已更新 · " + fresh.score + " XP");
    } catch {
      fail(true);
      setView(undefined);
    }
  }
  function select(date: string) {
    if (!date || date === day || date.length !== 10) return;
    void run(async () => {
      const next = demo || days.includes(date) ? data : await load(date, false);
      setView((v) => v && { ...v, day: date, data: next });
    });
  }
  function saveRewards(items: RewardItem[]) {
    if (demo) localStorage.setItem("alpha.rewards.true", JSON.stringify(items));
    setView((v) => v && { ...v, rewards: items });
  }
  async function create(f: FormData) {
    const title = String(f.get("title")).trim(),
      points = Number(f.get("points")),
      group = String(f.get("group"));
    const startTime = String(f.get("start")),
      endTime = String(f.get("end"));
    if (!title || !Number.isInteger(points) || points < 1 || points > 9999)
      return "请输入名称和有效积分";
    const error =
      modal?.kind === "block" ? rangeError(startTime, endTime, blocks) : "";
    if (error) return error;
    const ok = await run(async () => {
      const id = crypto.randomUUID();
      if (modal?.kind === "task") {
        const dueDate = String(f.get("due") || "") || null;
        if (modal.task) {
          const updated = { ...modal.task, title, groupId: group, dueDate };
          const saved = demo ? updated : await api.editTask(updated);
          commit({
            tasks: data.tasks.map((t) => (t.id === saved.id ? saved : t)),
          });
          notify("任务已更新");
          return;
        }
        const input = {
          dueDate,
          title,
          points,
          date: day,
          groupId: group,
          checked: false,
        };
        const item = demo ? { id, ...input } : await api.insertTask(input);
        commit({ tasks: [item, ...data.tasks] });
      } else if (modal?.kind === "block") {
        const input = {
          title,
          points,
          date: day,
          category: group,
          startTime,
          endTime,
          completed: false,
        };
        const item = demo
          ? { id, ...input, status: "pending" }
          : await api.insertTimeBlock(input);
        commit({ blocks: [...data.blocks, item] });
      } else
        saveRewards([
          demo
            ? { id, name: title, points }
            : await api.addReward(title, points),
          ...rewards,
        ]);
      notify("已保存");
    });
    return ok ? "" : "保存失败，请重试";
  }
  function change(item: api.TaskRecord | api.TimeBlockRecord, remove = false) {
    if (
      remove &&
      !confirm("删除「" + item.title + "」？已完成项目会扣回积分。")
    )
      return;
    void run(async () => {
      const task = "checked" in item;
      const done = task ? item.checked : item.completed;
      const delta = done ? -item.points : remove ? 0 : item.points;
      if (!demo)
        return transact(
          task ? "task" : "block",
          item.id,
          remove ? "delete" : done ? "pending" : "completed",
        );
      if (data.score + delta < 0) {
        notify("积分已使用，余额不足以撤销这次完成");
        return;
      }
      if (task) {
        commit(
          {
            tasks: remove
              ? data.tasks.filter((t) => t.id !== item.id)
              : data.tasks.map((t) =>
                  t.id === item.id ? { ...t, checked: !done } : t,
                ),
          },
          delta,
        );
      } else {
        commit(
          {
            blocks: remove
              ? data.blocks.filter((t) => t.id !== item.id)
              : data.blocks.map((t) =>
                  t.id === item.id
                    ? {
                        ...t,
                        completed: !done,
                        status: done ? "pending" : "completed",
                      }
                    : t,
                ),
          },
          delta,
        );
      }
    });
  }
  const goals = (
    <GoalsView
      tasks={tasks}
      today={today}
      edit={(task) => edit({ kind: "task", title: task.title, task })}
      compact={tab === "dashboard"}
      toggle={change}
      remove={(t) => change(t, true)}
      schedule={(title) => open("block", title)}
    />
  );
  const calendar = (
    <CalendarView
      blocks={blocks}
      compact={tab === "dashboard"}
      toggle={change}
      remove={(t) => change(t, true)}
      now={clock}
    />
  );
  const kind =
    tab === "calendar" ? "block" : tab === "rewards" ? "reward" : "task";
  return (
    <>
      <div className="shell" inert={busy}>
        <Sidebar tab={tab} go={go} demo={demo} data={data} days={days} user={user} />
        <main>
          <div className="wrap">
            <div className="top">
              <div>
                <span className="eyebrow">
                  PLANNER　/　{tabs.find((t) => t[0] === tab)?.[1]}
                </span>
                {demo && (
                  <button
                    className="reset"
                    title="重置本机演示数据"
                    onClick={() => {
                      if (
                        confirm("清除本机演示数据并恢复示例？云端不会变更。")
                      ) {
                        localStorage.removeItem(demoKey);
                        localStorage.removeItem("alpha.demo.identity");
                        localStorage.removeItem("alpha.rewards.true");
                        location.reload();
                      }
                    }}
                  >
                    演示 · 重置
                  </button>
                )}
              </div>
              {tab !== "rewards" && (
                <DateSwitcher day={day} today={today} select={select} />
              )}
            </div>
            {tab !== "dashboard" && (
              <header>
                <div>
                  <h1>{tabs.find((t) => t[0] === tab)?.[1]}</h1>
                  <p>
                    {tab === "calendar"
                      ? "已安排 " +
                        duration(summary.planned) +
                        " · 完成 " +
                        duration(summary.finished)
                      : tab === "goals"
                        ? "已完成 " +
                          summary.done +
                          " / " +
                          summary.total +
                          " 项任务"
                        : tab === "journaling"
                          ? "新日志将保存到 " + day
                          : "用积累的积分，给自己一点奖励。"}
                  </p>
                </div>
                {tab !== "journaling" && (
                  <button className="primary" onClick={() => open(kind)}>
                    <Plus size={17} />
                    {names[kind]}
                  </button>
                )}
              </header>
            )}
            {tab === "dashboard" && (
              <DashboardView
                data={data}
                day={day}
                select={select}
                go={go}
                add={() => open("task")}
                goals={goals}
                calendar={calendar}
              />
            )}
            {tab === "goals" && goals}
            {tab === "calendar" && <section>{calendar}</section>}
            {tab === "rewards" && (
              <RewardsView
                rewards={rewards}
                score={data.score}
                buy={(r) => {
                  if (
                    data.score >= r.points &&
                    confirm("花费 " + r.points + " XP 兑换「" + r.name + "」？")
                  )
                    void run(async () => {
                      if (!demo) return transact("reward", r.id, "redeem");
                      commit({}, -r.points);
                      notify("已兑换 " + r.name);
                    });
                }}
                remove={(r) => {
                  if (confirm("删除这项奖励？"))
                    void run(async () => {
                      if (!demo) await api.removeReward(r.id);
                      saveRewards(rewards.filter((x) => x.id !== r.id));
                    });
                }}
              />
            )}
            {tab === "journaling" && (
              <JournalingView
                notes={data.notes}
                demo={demo}
                range={days[0] + " – " + days[6]}
                save={(q) =>
                  run(async () => {
                    const context =
                      !demo && q.source && !days.includes(q.source.date)
                        ? await load(q.source.date, false)
                        : data;
                    const note = await compose(q, context, day, demo);
                    commit({ notes: [note, ...data.notes] });
                    notify("日志已保存");
                  })
                }
                remove={(n) => {
                  if (confirm("删除此日志和所有追问？"))
                    void run(async () => {
                      const ids = data.notes
                        .filter((x) => x.id === n.id || x.parentId === n.id)
                        .map((x) => x.id);
                      if (!demo) await api.deleteReflection(ids);
                      commit({
                        notes: data.notes.filter((x) => !ids.includes(x.id)),
                      });
                    });
                }}
              />
            )}
          </div>
        </main>
      </div>
      {modal && (
        <Editor
          busy={busy}
          {...modal}
          close={() => edit(undefined)}
          submit={create}
        />
      )}
      {(busy || message) && (
        <div className="toast" role="status">
          {busy ? "处理中…" : message}
        </div>
      )}
    </>
  );
}
