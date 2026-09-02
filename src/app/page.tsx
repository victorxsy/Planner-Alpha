"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarView } from "@/components/planner/CalendarView";
import { DashboardView } from "@/components/planner/DashboardView";
import { DateSwitcher } from "@/components/planner/DateSwitcher";
import { GoalsView } from "@/components/planner/GoalsView";
import { JournalingView } from "@/components/planner/JournalingView";
import { RewardsView } from "@/components/planner/RewardsView";
import { Sidebar } from "@/components/planner/Sidebar";
import type { CalendarItem, GoalGroup, GoalGroupId, JournalEntry, RewardItem, Tab } from "@/components/planner/types";

const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  month: "numeric",
  day: "numeric",
  weekday: "long",
});

function formatDateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function getDateOffset(base: Date, offset: number) {
  const next = new Date(base);
  next.setDate(base.getDate() + offset);
  return next;
}

function getDisplayLabel(dateKey: string, todayKey: string, tomorrowKey: string) {
  const date = new Date(`${dateKey}T00:00:00`);
  const prefix = dateKey === todayKey ? "今天" : dateKey === tomorrowKey ? "明天" : "已选择";
  return `${prefix}，${dateFormatter.format(date)}`;
}

function parseRange(timeRange: string) {
  const [start, end] = timeRange.split(" - ");
  if (!start || !end) {
    return null;
  }

  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  if ([sh, sm, eh, em].some((value) => Number.isNaN(value))) {
    return null;
  }

  return {
    start: sh * 60 + sm,
    end: eh * 60 + em,
  };
}

function getMinutes(timeRange: string) {
  const range = parseRange(timeRange);
  if (!range) {
    return 0;
  }
  return Math.max(0, range.end - range.start);
}

function deriveCalendarStatus(item: CalendarItem, selectedDate: string, todayKey: string, nowMinutes: number) {
  if (item.completed) {
    return "已完成" as const;
  }

  if (selectedDate !== todayKey) {
    return "未开始" as const;
  }

  const range = parseRange(item.time);
  if (!range) {
    return "未开始" as const;
  }

  if (nowMinutes >= range.start && nowMinutes < range.end) {
    return "进行中" as const;
  }

  if (nowMinutes >= range.end) {
    return "已过期/待补完" as const;
  }

  return "未开始" as const;
}

function getInitialGoalsByDate(todayKey: string) {
  const initialGoals: GoalGroup[] = [
    {
      id: "short-term",
      title: "短期目标",
      description: "今天或本周就能推进的任务",
      items: [
        { id: "g1", title: "晨间阅读 20 分钟", detail: "先让注意力进入状态", checked: true, points: 10 },
        { id: "g2", title: "背诵 30 个英语单词", detail: "覆盖 CET-6 高频词", checked: true, points: 15 },
        { id: "g3", title: "晚间拉伸", detail: "放松肩颈和腰背", checked: false, points: 10 },
      ],
    },
    {
      id: "temporary",
      title: "临时任务",
      description: "临时插入但仍要落地的事项",
      items: [
        { id: "t1", title: "整理项目需求文档", detail: "补齐接口与页面说明", checked: false, points: 20 },
        { id: "t2", title: "复盘昨日会议记录", detail: "提炼下一步行动", checked: false, points: 15 },
      ],
    },
    {
      id: "long-term",
      title: "长期大目标",
      description: "持续推进的方向性计划",
      items: [
        { id: "l1", title: "大二通过 CET-6", detail: "距离考试还有 116 天", checked: false, points: 40, progress: 64, tone: "bg-teal-600" },
        { id: "l2", title: "完成 AI 全栈项目", detail: "已完成 6 / 10 个里程碑", checked: false, points: 60, progress: 60, tone: "bg-sky-500" },
        { id: "l3", title: "建立个人作品集", detail: "计划于 10 月开始", checked: false, points: 30, progress: 20, tone: "bg-amber-500" },
      ],
    },
  ];

  return { [todayKey]: initialGoals };
}

function getInitialCalendarByDate(todayKey: string) {
  const initialCalendar: CalendarItem[] = [
    { id: "c1", time: "08:30 - 09:00", title: "晨间规划与阅读", detail: "整理今日重点，阅读产品设计文章", status: "已完成", color: "green", category: "学习", completed: true, points: 10, date: todayKey },
    { id: "c2", time: "09:00 - 10:30", title: "AI 全栈项目开发", detail: "完成 Planner 首页交互原型", status: "进行中", color: "teal", category: "工作", completed: false, points: 25, date: todayKey },
    { id: "c3", time: "11:00 - 12:00", title: "CET-6 英语学习", detail: "精读练习：科技与社会", status: "未开始", color: "slate", category: "学习", completed: false, points: 15, date: todayKey },
    { id: "c4", time: "14:00 - 15:30", title: "课程：机器学习", detail: "完成第三章课后习题", status: "未开始", color: "slate", category: "学习", completed: false, points: 20, date: todayKey },
    { id: "c5", time: "20:30 - 21:00", title: "晚间反思", detail: "记录今天的收获与情绪", status: "未开始", color: "slate", category: "生活", completed: false, points: 10, date: todayKey },
  ];

  return { [todayKey]: initialCalendar };
}

const initialJournalEntries: JournalEntry[] = [
  {
    id: "j1",
    date: "9月1日 · 22:14",
    mood: "🙂",
    text: "今天完成了项目首页的核心布局，虽然中间有点卡住，但拆解问题后很快找到了方向。",
    advice: "你做得很好：先拆解再行动是今天最值得保留的工作方式。明天可以为调试预留一段缓冲时间。",
  },
  {
    id: "j2",
    date: "8月31日 · 21:48",
    mood: "🌤️",
    text: "上午的学习效率很高，下午被一些临时消息打断了几次。",
    advice: "试着为消息设置固定处理时段，把完整的注意力留给深度任务。",
  },
];

const initialRewards: RewardItem[] = [
  { id: "r1", name: "看一部电影", points: 500 },
  { id: "r2", name: "买一杯喜欢的咖啡", points: 200 },
  { id: "r3", name: "晚上提前休息 30 分钟", points: 150 },
];

const aiAdviceSamples = [
  "你已经把感受说得很清楚了。下一步不要追求做很多，只选一个 20 分钟内能完成的小动作，把情绪转成推进感。",
  "这条记录说明你对自己的节奏有感知。明天先守住上午最重要的一段专注，再把杂事集中到一个时间块处理。",
  "你现在最需要的不是更满的计划，而是更稳的节奏。把最重要的任务提前，并给自己留出恢复空间。",
];

export default function Home() {
  const today = new Date();
  const todayKey = formatDateKey(today);
  const tomorrowKey = formatDateKey(getDateOffset(today, 1));

  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [score, setScore] = useState(1280);
  const [goalsByDate, setGoalsByDate] = useState<Record<string, GoalGroup[]>>(() => getInitialGoalsByDate(todayKey));
  const [calendarByDate, setCalendarByDate] = useState<Record<string, CalendarItem[]>>(() => getInitialCalendarByDate(todayKey));
  const [journalEntries, setJournalEntries] = useState(initialJournalEntries);
  const [rewards, setRewards] = useState(initialRewards);
  const [toast, setToast] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 60000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!toast) {
      return;
    }

    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
    }

    toastTimer.current = window.setTimeout(() => {
      setToast(null);
      toastTimer.current = null;
    }, 2600);

    return () => {
      if (toastTimer.current) {
        window.clearTimeout(toastTimer.current);
      }
    };
  }, [toast]);

  useEffect(() => {
    setGoalsByDate((current) => {
      if (current[selectedDate]) {
        return current;
      }

      const previousDate = formatDateKey(getDateOffset(new Date(`${selectedDate}T00:00:00`), -1));
      const previousGoals = current[previousDate];
      const baseGroups = current[todayKey] ?? getInitialGoalsByDate(todayKey)[todayKey];

      const nextGroups = baseGroups.map((group) => {
        if (group.id !== "temporary") {
          return {
            ...group,
            items: group.items.map((item) => ({ ...item, checked: false, carriedOver: false, sourceDate: undefined })),
          };
        }

        const carriedItems =
          previousGoals
            ?.find((itemGroup) => itemGroup.id === "temporary")
            ?.items.filter((item) => !item.checked)
            .map((item) => ({
              ...item,
              id: `${item.id}-carry-${selectedDate}`,
              checked: false,
              carriedOver: true,
              sourceDate: previousDate,
              detail: `从 ${getDisplayLabel(previousDate, todayKey, tomorrowKey)} 顺延 · ${item.detail}`,
            })) ?? [];

        const currentTemplate = baseGroups.find((itemGroup) => itemGroup.id === "temporary")?.items ?? [];

        return {
          ...group,
          items: [...carriedItems, ...currentTemplate.map((item) => ({ ...item, checked: false }))],
        };
      });

      return { ...current, [selectedDate]: nextGroups };
    });

    setCalendarByDate((current) => {
      if (current[selectedDate]) {
        return current;
      }

      return { ...current, [selectedDate]: [] };
    });
  }, [selectedDate, todayKey, tomorrowKey]);

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const selectedDateLabel = getDisplayLabel(selectedDate, todayKey, tomorrowKey);
  const goals = goalsByDate[selectedDate] ?? [];
  const calendarItems = useMemo(
    () =>
      (calendarByDate[selectedDate] ?? []).map((item) => ({
        ...item,
        status: deriveCalendarStatus(item, selectedDate, todayKey, nowMinutes),
      })),
    [calendarByDate, nowMinutes, selectedDate, todayKey],
  );

  const scheduledHours = useMemo(() => {
    const totalMinutes = calendarItems.reduce((sum, item) => sum + getMinutes(item.time), 0);
    return Math.round((totalMinutes / 60) * 10) / 10;
  }, [calendarItems]);

  const addGoalItem = (groupId: string, item: { title: string; detail?: string; points: number }) => {
    const next = {
      id: `${groupId}-${Date.now()}`,
      title: item.title,
      detail: item.detail?.trim() || "由你刚刚新建的任务",
      checked: false,
      points: item.points,
      ...(groupId === "long-term" ? { progress: 10, tone: "bg-violet-500" } : {}),
    };

    setGoalsByDate((current) => ({
      ...current,
      [selectedDate]: (current[selectedDate] ?? []).map((group) =>
        group.id === groupId ? { ...group, items: [next, ...group.items] } : group,
      ),
    }));
    setToast(`已为${selectedDateLabel}添加任务，完成可得 ${item.points} 积分`);
  };

  const toggleGoalItem = (groupId: string, itemId: string) => {
    let pointsDelta = 0;

    setGoalsByDate((current) => ({
      ...current,
      [selectedDate]: (current[selectedDate] ?? []).map((group) => {
        if (group.id !== groupId) {
          return group;
        }

        return {
          ...group,
          items: group.items.map((item) => {
            if (item.id !== itemId) {
              return item;
            }

            const checked = !item.checked;
            pointsDelta = checked ? item.points : -item.points;
            return { ...item, checked };
          }),
        };
      }),
    }));

    if (pointsDelta !== 0) {
      setScore((current) => current + pointsDelta);
      setToast(pointsDelta > 0 ? `完成任务，积分 +${pointsDelta}！` : `取消完成，积分 ${pointsDelta}。`);
    }
  };

  const addCalendarItem = (item: Omit<CalendarItem, "id" | "status" | "date" | "completed">) => {
    const next: CalendarItem = {
      ...item,
      id: `c-${Date.now()}`,
      status: "未开始",
      completed: false,
      date: selectedDate,
    };

    setCalendarByDate((current) => ({
      ...current,
      [selectedDate]: [next, ...(current[selectedDate] ?? [])],
    }));
    setToast(`已为${selectedDateLabel}添加时间块，完成可得 ${item.points} 积分`);
  };

  const toggleCalendarComplete = (itemId: string) => {
    let pointsDelta = 0;

    setCalendarByDate((current) => ({
      ...current,
      [selectedDate]: (current[selectedDate] ?? []).map((item) => {
        if (item.id !== itemId) {
          return item;
        }

        const completed = !item.completed;
        pointsDelta = completed ? item.points : -item.points;
        return {
          ...item,
          completed,
          status: completed ? "已完成" : deriveCalendarStatus({ ...item, completed: false }, selectedDate, todayKey, nowMinutes),
        };
      }),
    }));

    if (pointsDelta !== 0) {
      setScore((current) => current + pointsDelta);
      setToast(pointsDelta > 0 ? `完成时间块，积分 +${pointsDelta}！` : `取消完成，积分 ${pointsDelta}。`);
    }
  };

  const addRewardItem = (item: { name: string; points: number }) => {
    setRewards((current) => [{ id: `r-${Date.now()}`, ...item }, ...current]);
    setToast(`已新增兑换项：${item.name}`);
  };

  const deleteRewardItem = (rewardId: string) => {
    const reward = rewards.find((item) => item.id === rewardId);
    if (!reward) {
      return;
    }

    setRewards((current) => current.filter((item) => item.id !== rewardId));
    setToast(`已删除兑换项：${reward.name}`);
  };

  const buyReward = (rewardId: string) => {
    const reward = rewards.find((item) => item.id === rewardId);
    if (!reward) {
      return;
    }

    if (score < reward.points) {
      setToast("积分不足，暂时无法兑换");
      return;
    }

    setScore((current) => current - reward.points);
    setToast(`兑换成功：${reward.name}`);
  };

  const addJournalEntry = async (entry: JournalEntry) => {
    setJournalEntries((current) => [entry, ...current]);
    setToast("日志已发表，AI 正在分析");

    await new Promise((resolve) => window.setTimeout(resolve, 1500));

    const advice = aiAdviceSamples[Math.floor(Math.random() * aiAdviceSamples.length)];
    setJournalEntries((current) =>
      current.map((item) =>
        item.id === entry.id ? { ...item, advice, pending: false } : item,
      ),
    );
    setToast("AI 建议已生成");
  };

  return (
    <div className="min-h-screen bg-[#f7f9f9] text-slate-900 lg:flex">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} score={score} />
      <main className="min-w-0 flex-1 px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
        <div className="mx-auto max-w-6xl space-y-6">
          <DateSwitcher
            selectedDate={selectedDate}
            todayDate={todayKey}
            tomorrowDate={tomorrowKey}
            label="日期切换"
            onChange={setSelectedDate}
          />

          {activeTab === "dashboard" ? (
            <DashboardView score={score} goals={goals} journalEntries={journalEntries} />
          ) : null}
          {activeTab === "goals" ? (
            <GoalsView
              goals={goals}
              selectedDateLabel={selectedDateLabel}
              onAddGoalItem={addGoalItem}
              onToggleItem={toggleGoalItem}
            />
          ) : null}
          {activeTab === "calendar" ? (
            <CalendarView
              items={calendarItems}
              onAddItem={addCalendarItem}
              onToggleComplete={toggleCalendarComplete}
              scheduledHours={scheduledHours}
              selectedDateLabel={selectedDateLabel}
            />
          ) : null}
          {activeTab === "rewards" ? (
            <RewardsView
              rewards={rewards}
              score={score}
              onBuyReward={buyReward}
              onAddReward={addRewardItem}
              onDeleteReward={deleteRewardItem}
            />
          ) : null}
          {activeTab === "journaling" ? (
            <JournalingView entries={journalEntries} onAddEntry={addJournalEntry} />
          ) : null}
        </div>
      </main>

      <div className="pointer-events-none fixed bottom-5 left-1/2 z-50 -translate-x-1/2">
        {toast ? (
          <div className="rounded-full bg-slate-900 px-4 py-2 text-sm text-white shadow-lg transition duration-200 animate-in fade-in slide-in-from-bottom-2">
            {toast}
          </div>
        ) : null}
      </div>
      <div className="sr-only" aria-live="polite">
        {toast ?? ""}
      </div>
    </div>
  );
}
