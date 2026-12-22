"use client";

import { LoaderCircle } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarView } from "@/components/planner/CalendarView";
import { DashboardView } from "@/components/planner/DashboardView";
import { DateSwitcher } from "@/components/planner/DateSwitcher";
import { GoalsView } from "@/components/planner/GoalsView";
import { JournalingView } from "@/components/planner/JournalingView";
import { RewardsView } from "@/components/planner/RewardsView";
import { Sidebar } from "@/components/planner/Sidebar";
import type { CalendarItem, GoalGroup, GoalGroupId, JournalEntry, RewardItem, Tab } from "@/components/planner/types";
import {
  deleteReflection,
  deleteTask,
  deleteTimeBlock,
  fetchProfile,
  fetchRecentReflections,
  fetchReflections,
  fetchTasksByDate,
  fetchTimeBlocksByDate,
  insertFollowUpReflection,
  insertReflectionWithResponse,
  insertTask,
  insertTimeBlock,
  updateProfilePoints,
  updateTaskStatus,
  updateTimeBlockStatus,
  type ReflectionRecord,
  type TaskRecord,
  type TimeBlockRecord,
} from "@/lib/plannerApi";

const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  month: "numeric",
  day: "numeric",
  weekday: "long",
});

const goalGroupMeta: Array<{ id: GoalGroupId; title: string; description: string }> = [
  { id: "short-term", title: "短期目标", description: "今天或本周就能推进的任务" },
  { id: "temporary", title: "临时任务", description: "临时插入但仍要落地的事项" },
  { id: "long-term", title: "长期大目标", description: "持续推进的方向性计划" },
];

const initialRewards: RewardItem[] = [
  { id: "r1", name: "看一部电影", points: 500 },
  { id: "r2", name: "买一杯喜欢的咖啡", points: 200 },
  { id: "r3", name: "晚上提前休息 30 分钟", points: 150 },
];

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
    const [start, end] = timeRange.includes("-") ? timeRange.split("-") : timeRange.split(" - ");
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

function buildGoalGroups(tasks: TaskRecord[]): GoalGroup[] {
  return goalGroupMeta.map((group) => ({
    ...group,
    items: tasks
      .filter((item) => item.groupId === group.id)
      .map((item) => ({ id: item.id, title: item.title, checked: item.checked, points: item.points })),
  }));
}

function buildCalendarItems(records: TimeBlockRecord[], selectedDate: string, todayKey: string, nowMinutes: number): CalendarItem[] {
  return records.map((item) => {
    const time = `${item.startTime} - ${item.endTime}`;
    const color = item.category === "工作" || item.category === "运动" ? "green" : item.category === "学习" ? "teal" : "slate";
    const completed = item.completed;
    const baseItem: CalendarItem = {
      id: item.id,
      time,
      title: item.title,
      status: "未开始",
      color,
      category: item.category,
      completed,
      points: item.points,
      date: item.date,
    };

    return {
      ...baseItem,
      status: deriveCalendarStatus(baseItem, selectedDate, todayKey, nowMinutes),
    };
  });
}

function buildJournalEntries(records: ReflectionRecord[]): JournalEntry[] {
  const roots = new Map<string, ReflectionRecord>();
  const followUpsByRoot = new Map<string, ReflectionRecord[]>();

  records.forEach((item) => {
    const rootId = item.parentId ?? item.id;
    if (item.parentId) {
      followUpsByRoot.set(rootId, [...(followUpsByRoot.get(rootId) ?? []), item]);
    } else {
      roots.set(rootId, item);
    }
  });

  return Array.from(roots.values()).map((item) => {
    const rootId = item.id;
    const followUps = followUpsByRoot.get(rootId) ?? [];
    // The query returns the newest follow-up first, including the full conversation.
    const latest = followUps[0] ?? item;
    const latestConversation = latest.chatHistory;
    return {
    id: item.id,
    date: item.date,
    mood: item.emoji,
    text: item.content,
    advice: latest.aiResponse || "AI 参谋深度思考中...",
    pending: !latest.aiResponse,
    parentId: item.parentId ?? null,
    weeklyReport: item.reflectionType === "weekly",
    chatHistory:
      latestConversation.length > 0
        ? latestConversation.map((chat) => ({
            id: chat.id,
            role: chat.role,
            content: chat.content,
            createdAtLabel: chat.createdAt,
          }))
        : [
            { id: `${item.id}-user`, role: "user", content: item.content, createdAtLabel: item.createdAt },
            { id: `${item.id}-assistant`, role: "assistant", content: item.aiResponse || "AI 参谋深度思考中...", createdAtLabel: item.createdAt, pending: !item.aiResponse },
          ],
  };
  });
}

function toHistoryPayload(records: ReflectionRecord[]) {
  return records.map((item) => ({
    date: item.date,
    emoji: item.emoji,
    content: item.content,
    aiResponse: item.aiResponse,
    reflectionType: item.reflectionType,
  }));
}

function splitTimeRange(timeRange: string) {
  const [startTime, endTime] = timeRange.replace(/\s*/g, "").split("-");
  if (!startTime || !endTime) {
    return null;
  }
  return { startTime, endTime };
}

export default function Home() {
  const today = new Date();
  const todayKey = formatDateKey(today);
  const tomorrowKey = formatDateKey(getDateOffset(today, 1));

  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [goalsByDate, setGoalsByDate] = useState<Record<string, GoalGroup[]>>({});
  const [calendarByDate, setCalendarByDate] = useState<Record<string, TimeBlockRecord[]>>({});
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  const [rewards, setRewards] = useState(initialRewards);
  const [toast, setToast] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [initializing, setInitializing] = useState(true);
  const [dateLoading, setDateLoading] = useState(false);
  const [loadedDates, setLoadedDates] = useState<Record<string, boolean>>({});
  const [recentReflections, setRecentReflections] = useState<ReflectionRecord[]>([]);
  const toastTimer = useRef<number | null>(null);
  const skipScoreSyncRef = useRef(true);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 60000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      try {
        const [profile, tasks, timeBlocks, reflections, recent] = await Promise.all([
          fetchProfile(),
          fetchTasksByDate(todayKey),
          fetchTimeBlocksByDate(todayKey),
          fetchReflections(),
          fetchRecentReflections(7),
        ]);

        if (cancelled) {
          return;
        }

        setProfileId(profile.id);
        setScore(profile.totalPoints);
        setGoalsByDate({ [todayKey]: buildGoalGroups(tasks) });
        setCalendarByDate({ [todayKey]: timeBlocks });
        setJournalEntries(buildJournalEntries(reflections));
        setRecentReflections(recent);
        setLoadedDates({ [todayKey]: true });
      } catch {
        if (!cancelled) {
          setToast("加载 Supabase 数据失败，请检查配置或表结构");
        }
      } finally {
        if (!cancelled) {
          setInitializing(false);
        }
      }
    }

    bootstrap();

    return () => {
      cancelled = true;
    };
  }, [todayKey]);

  useEffect(() => {
    if (initializing || loadedDates[selectedDate]) {
      return;
    }

    let cancelled = false;

    async function loadForDate() {
      setDateLoading(true);
      try {
        const [tasks, timeBlocks] = await Promise.all([fetchTasksByDate(selectedDate), fetchTimeBlocksByDate(selectedDate)]);
        if (cancelled) {
          return;
        }

        setGoalsByDate((current) => ({ ...current, [selectedDate]: buildGoalGroups(tasks) }));
        setCalendarByDate((current) => ({ ...current, [selectedDate]: timeBlocks }));
        setLoadedDates((current) => ({ ...current, [selectedDate]: true }));
      } catch {
        if (!cancelled) {
          setToast("切换日期时加载数据失败");
        }
      } finally {
        if (!cancelled) {
          setDateLoading(false);
        }
      }
    }

    loadForDate();

    return () => {
      cancelled = true;
    };
  }, [initializing, loadedDates, selectedDate]);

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
    if (!profileId) {
      return;
    }

    if (skipScoreSyncRef.current) {
      skipScoreSyncRef.current = false;
      return;
    }

    void updateProfilePoints(score).catch(() => {
      setToast("积分同步失败，稍后会再次以当前状态为准");
    });
  }, [profileId, score]);

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const selectedDateLabel = getDisplayLabel(selectedDate, todayKey, tomorrowKey);
  const goals = goalsByDate[selectedDate] ?? buildGoalGroups([]);
  const calendarItems = useMemo(
    () => buildCalendarItems(calendarByDate[selectedDate] ?? [], selectedDate, todayKey, nowMinutes),
    [calendarByDate, nowMinutes, selectedDate, todayKey],
  );

  const scheduledHours = useMemo(() => {
    const totalMinutes = calendarItems.reduce((sum, item) => sum + getMinutes(item.time), 0);
    return Math.round((totalMinutes / 60) * 10) / 10;
  }, [calendarItems]);

  const handleDateChange = (nextDate: string) => {
    if (!nextDate || nextDate === selectedDate) {
      return;
    }
    setSelectedDate(nextDate);
  };

  const addGoalItem = async (groupId: string, item: { title: string; detail?: string; points: number }) => {
    try {
      const created = await insertTask({ groupId, title: item.title, points: item.points, date: selectedDate, checked: false });
      setGoalsByDate((current) => {
        const currentGroups = current[selectedDate] ?? buildGoalGroups([]);
        return {
          ...current,
          [selectedDate]: currentGroups.map((group) =>
            group.id === groupId ? { ...group, items: [{ id: created.id, title: created.title, checked: created.checked, points: created.points }, ...group.items] } : group,
          ),
        };
      });
      setToast(`已为${selectedDateLabel}添加任务，完成可得 ${item.points} 积分`);
    } catch {
      setToast("任务创建失败");
    }
  };

  const toggleGoalItem = async (groupId: string, itemId: string) => {
    const targetGroup = goals.find((group) => group.id === groupId);
    const targetItem = targetGroup?.items.find((item) => item.id === itemId);
    if (!targetItem) {
      return;
    }

    const nextChecked = !targetItem.checked;
    const pointsDelta = nextChecked ? targetItem.points : -targetItem.points;

    setGoalsByDate((current) => ({
      ...current,
      [selectedDate]: (current[selectedDate] ?? []).map((group) =>
        group.id === groupId
          ? { ...group, items: group.items.map((item) => (item.id === itemId ? { ...item, checked: nextChecked } : item)) }
          : group,
      ),
    }));
    setScore((current) => current + pointsDelta);

    try {
      await updateTaskStatus(itemId, nextChecked);
      setToast(pointsDelta > 0 ? `完成任务，积分 +${pointsDelta}！` : `取消完成，积分 ${pointsDelta}。`);
    } catch {
      setGoalsByDate((current) => ({
        ...current,
        [selectedDate]: (current[selectedDate] ?? []).map((group) =>
          group.id === groupId
            ? { ...group, items: group.items.map((item) => (item.id === itemId ? { ...item, checked: targetItem.checked } : item)) }
            : group,
        ),
      }));
      setScore((current) => current - pointsDelta);
      setToast("任务状态同步失败");
    }
  };

  const deleteGoalItem = async (groupId: string, itemId: string) => {
    const targetGroup = goals.find((group) => group.id === groupId);
    const targetItem = targetGroup?.items.find((item) => item.id === itemId);
    if (!targetItem) {
      return;
    }

    const scoreDelta = targetItem.checked ? -targetItem.points : 0;
    setGoalsByDate((current) => ({
      ...current,
      [selectedDate]: (current[selectedDate] ?? []).map((group) =>
        group.id === groupId ? { ...group, items: group.items.filter((item) => item.id !== itemId) } : group,
      ),
    }));
    if (scoreDelta !== 0) {
      setScore((current) => current + scoreDelta);
    }

    try {
      await deleteTask(itemId);
      setToast(`已删除任务：${targetItem.title}`);
    } catch {
      setGoalsByDate((current) => ({
        ...current,
        [selectedDate]: (current[selectedDate] ?? []).map((group) =>
          group.id === groupId ? { ...group, items: [targetItem, ...group.items] } : group,
        ),
      }));
      if (scoreDelta !== 0) {
        setScore((current) => current - scoreDelta);
      }
      setToast("删除任务失败");
    }
  };

    const addCalendarItem = async (item: Omit<CalendarItem, "id" | "status" | "date" | "completed">) => {
    const range = splitTimeRange(item.time);
    if (!range) {
      setToast("请输入正确的时间段，例如 10:00-11:30");
      return;
    }

    try {
      const created = await insertTimeBlock({
        title: item.title,
        startTime: range.startTime,
        endTime: range.endTime,
        category: item.category ?? "学习",
        completed: false,
        points: item.points,
        date: selectedDate,
      });
      setCalendarByDate((current) => ({
        ...current,
        [selectedDate]: [created, ...(current[selectedDate] ?? [])],
      }));
      setToast(`已为${selectedDateLabel}添加时间块，完成可得 ${item.points} 积分`);
    } catch {
      setToast("时间块创建失败");
    }
  };

  const toggleCalendarComplete = async (itemId: string) => {
    const source = (calendarByDate[selectedDate] ?? []).find((item) => item.id === itemId);
    if (!source) {
      return;
    }

    const completed = !source.completed;
    const nextStatus = completed ? "completed" : "pending";
    const pointsDelta = completed ? source.points : -source.points;

    setCalendarByDate((current) => ({
      ...current,
      [selectedDate]: (current[selectedDate] ?? []).map((item) => (item.id === itemId ? { ...item, completed, status: nextStatus } : item)),
    }));
    setScore((current) => current + pointsDelta);

    try {
      await updateTimeBlockStatus(itemId, completed);
      setToast(pointsDelta > 0 ? `完成时间块，积分 +${pointsDelta}！` : `取消完成，积分 ${pointsDelta}。`);
    } catch {
      setCalendarByDate((current) => ({
        ...current,
        [selectedDate]: (current[selectedDate] ?? []).map((item) => (item.id === itemId ? source : item)),
      }));
      setScore((current) => current - pointsDelta);
      setToast("时间块状态同步失败");
    }
  };

  const deleteCalendarItem = async (itemId: string) => {
    const source = (calendarByDate[selectedDate] ?? []).find((item) => item.id === itemId);
    if (!source) {
      return;
    }

    const scoreDelta = source.completed ? -source.points : 0;
    setCalendarByDate((current) => ({
      ...current,
      [selectedDate]: (current[selectedDate] ?? []).filter((item) => item.id !== itemId),
    }));
    if (scoreDelta !== 0) {
      setScore((current) => current + scoreDelta);
    }

    try {
      await deleteTimeBlock(itemId);
      setToast(`已删除时间块：${source.title}`);
    } catch {
      setCalendarByDate((current) => ({
        ...current,
        [selectedDate]: [source, ...(current[selectedDate] ?? [])],
      }));
      if (scoreDelta !== 0) {
        setScore((current) => current - scoreDelta);
      }
      setToast("删除时间块失败");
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
    const optimisticId = `pending-${Date.now()}`;
    const optimisticChatCreatedAt = new Date().toISOString();
    const optimisticEntry: JournalEntry = {
      id: optimisticId,
      date: selectedDate,
      mood: entry.mood,
      text: entry.text,
      advice: "AI 参谋深度思考中...",
      pending: true,
      chatHistory: [
        { id: `${optimisticId}-user`, role: "user", content: entry.text, createdAtLabel: optimisticChatCreatedAt },
        { id: `${optimisticId}-assistant`, role: "assistant", content: "AI 参谋深度思考中...", createdAtLabel: optimisticChatCreatedAt, pending: true },
      ],
    };

    setJournalEntries((current) => [optimisticEntry, ...current]);
    setToast("日志已发表，AI 参谋正在深度思考");

    try {
      const selectedTasks = (goalsByDate[selectedDate] ?? []).flatMap((group) =>
        group.items.map((item) => ({ title: item.title, checked: item.checked, points: item.points, group: group.title })),
      );
      const selectedTimeBlocks = (calendarByDate[selectedDate] ?? []).map((item) => ({
        title: item.title,
        completed: item.completed,
        category: item.category,
        points: item.points,
        status: item.status,
      }));

      const response = await fetch("/api/reflect", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content: entry.text,
          emoji: entry.mood,
          history: toHistoryPayload(recentReflections),
          conversation: [],
          plannerContext: {
            tasks: selectedTasks,
            timeBlocks: selectedTimeBlocks,
          },
        }),
      });

      const payload = (await response.json()) as { ai_response?: string; error?: string };
      if (!response.ok || !payload.ai_response) {
        throw new Error(payload.error || "Failed to generate AI reflection");
      }

      const createdAt = new Date().toISOString();
      const chatHistory = [
        { id: `${optimisticId}-user`, role: "user" as const, content: entry.text, createdAt: createdAt },
        { id: `${optimisticId}-assistant`, role: "assistant" as const, content: payload.ai_response, createdAt: createdAt },
      ];

      const created = await insertReflectionWithResponse({
        content: entry.text,
        emoji: entry.mood,
        aiResponse: payload.ai_response,
        date: selectedDate,
        reflectionType: "daily",
        chatHistory,
      });

      setJournalEntries((current) =>
        current.map((item) =>
          item.id === optimisticId
            ? {
                id: created.id,
                date: created.date,
                mood: created.emoji,
                text: created.content,
                advice: created.aiResponse,
                pending: false,
                parentId: created.parentId ?? null,
                weeklyReport: created.reflectionType === "weekly",
                chatHistory: created.chatHistory.map((chat) => ({
                  id: chat.id,
                  role: chat.role,
                  content: chat.content,
                  createdAtLabel: chat.createdAt,
                })),
              }
            : item,
        ),
      );
      setRecentReflections((current) => [created, ...current].slice(0, 7));
      setToast("AI 建议已生成");
    } catch {
      setJournalEntries((current) => current.filter((item) => item.id !== optimisticId));
      setToast("AI 反思生成失败，请稍后重试");
    }
  };

  const deleteJournalEntry = async (entryId: string) => {
    const source = journalEntries.find((item) => item.id === entryId);
    if (!source) {
      return;
    }

    setJournalEntries((current) => current.filter((item) => item.id !== entryId));
    try {
      await deleteReflection(entryId);
      setToast("反思日志已删除");
    } catch {
      setJournalEntries((current) => [source, ...current]);
      setToast("删除反思日志失败");
    }
  };

  const addJournalFollowUp = async (entryId: string, userQuestion: string) => {
    const source = journalEntries.find((item) => item.id === entryId);
    if (!source || !userQuestion.trim()) {
      return;
    }

    const stamp = new Date().toISOString();
    const pendingUserId = `${entryId}-followup-user-${Date.now()}`;
    const pendingAssistantId = `${entryId}-followup-assistant-${Date.now()}`;

    setJournalEntries((current) =>
      current.map((item) =>
        item.id === entryId
          ? {
              ...item,
              pending: true,
              chatHistory: [
                ...(item.chatHistory ?? []),
                { id: pendingUserId, role: "user", content: userQuestion, createdAtLabel: stamp },
                { id: pendingAssistantId, role: "assistant", content: "AI 参谋深度思考中...", createdAtLabel: stamp, pending: true },
              ],
            }
          : item,
      ),
    );
    setToast("你的追问已发送给 AI 参谋");

    try {
      const selectedTasks = (goalsByDate[source.date] ?? []).flatMap((group) =>
        group.items.map((item) => ({ title: item.title, checked: item.checked, points: item.points, group: group.title })),
      );
      const selectedTimeBlocks = (calendarByDate[source.date] ?? []).map((item) => ({
        title: item.title,
        completed: item.completed,
        category: item.category,
        points: item.points,
        status: item.status,
      }));

      const response = await fetch("/api/reflect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: source.text,
          emoji: source.mood,
          history: toHistoryPayload(recentReflections),
          conversation: (source.chatHistory ?? []).map((chat) => ({ role: chat.role, content: chat.content })),
          isFollowUp: true,
          userQuestion,
          plannerContext: { tasks: selectedTasks, timeBlocks: selectedTimeBlocks },
        }),
      });

      const payload = (await response.json()) as { ai_response?: string; error?: string };
      if (!response.ok || !payload.ai_response) {
        throw new Error(payload.error || "Failed to generate AI follow-up");
      }

      const chatHistory = [
        ...((source.chatHistory ?? []).map((chat) => ({
          id: chat.id,
          role: chat.role,
          content: chat.content,
          createdAt: chat.createdAtLabel,
        })) ?? []),
        { id: pendingUserId, role: "user" as const, content: userQuestion, createdAt: stamp },
        { id: pendingAssistantId, role: "assistant" as const, content: payload.ai_response, createdAt: stamp },
      ];

      const created = await insertFollowUpReflection({
        parentId: source.parentId ?? source.id,
        content: source.text,
        emoji: source.mood,
        aiResponse: payload.ai_response,
        date: source.date,
        chatHistory,
      });

      setJournalEntries((current) =>
        current.map((item) =>
          item.id === entryId
            ? {
                ...item,
                  advice: payload.ai_response ?? "AI 参谋已给出建议",
                pending: false,
                parentId: created.parentId ?? source.id,
                chatHistory: chatHistory.map((chat) => ({
                  id: chat.id,
                  role: chat.role,
                  content: chat.content,
                  createdAtLabel: chat.createdAt,
                })),
              }
            : item,
        ),
      );
      setRecentReflections((current) => [created, ...current].slice(0, 7));
      setToast("AI 参谋已回复你的追问");
    } catch {
      setJournalEntries((current) =>
        current.map((item) =>
          item.id === entryId
            ? {
                ...item,
                pending: false,
                chatHistory: (item.chatHistory ?? []).filter((chat) => chat.id !== pendingUserId && chat.id !== pendingAssistantId),
              }
            : item,
        ),
      );
      setToast("追问失败，请稍后再试");
    }
  };

  const generateWeeklyReview = async () => {
    const optimisticId = `weekly-${Date.now()}`;
    const todayStamp = new Date().toISOString();
    const optimisticEntry: JournalEntry = {
      id: optimisticId,
      date: selectedDate,
      mood: "🧭",
      text: "请基于本周所有任务、时间安排与反思记录，为我生成一份综合复盘。",
      advice: "AI 参谋正在整合你本周的行动轨迹与状态变化...",
      pending: true,
      weeklyReport: true,
      chatHistory: [
        { id: `${optimisticId}-user`, role: "user", content: "请基于本周所有任务、时间安排与反思记录，为我生成一份综合复盘。", createdAtLabel: todayStamp },
        { id: `${optimisticId}-assistant`, role: "assistant", content: "AI 参谋正在整合你本周的行动轨迹与状态变化...", createdAtLabel: todayStamp, pending: true },
      ],
    };

    setJournalEntries((current) => [optimisticEntry, ...current]);
    setToast("AI 正在生成本周综合复盘");

    try {
      const allTasks = Object.values(goalsByDate).flatMap((groups) =>
        groups.flatMap((group) => group.items.map((item) => ({ title: item.title, checked: item.checked, points: item.points, group: group.title }))),
      );
      const allTimeBlocks = Object.values(calendarByDate).flatMap((items) =>
        items.map((item) => ({ title: item.title, completed: item.completed, category: item.category, points: item.points, status: item.status })),
      );

      const response = await fetch("/api/reflect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: "请综合本周的反思与执行数据，生成一份导师级周报。",
          emoji: "🧭",
          history: toHistoryPayload(recentReflections),
          weeklyReview: true,
          plannerContext: { tasks: allTasks, timeBlocks: allTimeBlocks },
        }),
      });

      const payload = (await response.json()) as { ai_response?: string; error?: string };
      if (!response.ok || !payload.ai_response) {
        throw new Error(payload.error || "Failed to generate weekly review");
      }

      const createdAt = new Date().toISOString();
      const chatHistory = [
        { id: `${optimisticId}-user`, role: "user" as const, content: "请基于本周所有任务、时间安排与反思记录，为我生成一份综合复盘。", createdAt },
        { id: `${optimisticId}-assistant`, role: "assistant" as const, content: payload.ai_response, createdAt },
      ];

      const created = await insertReflectionWithResponse({
        content: "请基于本周所有任务、时间安排与反思记录，为我生成一份综合复盘。",
        emoji: "🧭",
        aiResponse: payload.ai_response,
        date: selectedDate,
        reflectionType: "weekly",
        chatHistory,
      });

      setJournalEntries((current) =>
        current.map((item) =>
          item.id === optimisticId
            ? {
                id: created.id,
                date: created.date,
                mood: created.emoji,
                text: created.content,
                advice: created.aiResponse,
                pending: false,
                weeklyReport: true,
                parentId: created.parentId ?? null,
                chatHistory: created.chatHistory.map((chat) => ({
                  id: chat.id,
                  role: chat.role,
                  content: chat.content,
                  createdAtLabel: chat.createdAt,
                })),
              }
            : item,
        ),
      );
      setRecentReflections((current) => [created, ...current].slice(0, 7));
      setToast("本周 AI 深度复盘已生成");
    } catch {
      setJournalEntries((current) => current.filter((item) => item.id !== optimisticId));
      setToast("生成周报失败，请稍后再试");
    }
  };

  if (initializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f9f9] text-slate-600">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
          <LoaderCircle size={20} className="animate-spin text-teal-600" />
          <span className="text-sm font-medium">正在从 Supabase 同步你的计划...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f9f9] text-slate-900 lg:flex">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} score={score} />
      <main className="min-w-0 flex-1 px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <DateSwitcher selectedDate={selectedDate} todayDate={todayKey} tomorrowDate={tomorrowKey} label="日期切换" onChange={handleDateChange} />
            </div>
            <div className={`flex items-center gap-2 rounded-full bg-white px-3 py-2 text-xs text-slate-500 shadow-sm transition-opacity ${dateLoading ? "opacity-100" : "opacity-0"}`}>
              <LoaderCircle size={14} className="animate-spin text-teal-600" />
              正在切换日期
            </div>
          </div>

          <div className={`relative transition duration-200 ${dateLoading ? "opacity-70" : "opacity-100"}`}>
            {activeTab === "dashboard" ? <DashboardView score={score} goals={goals} journalEntries={journalEntries} /> : null}
            {activeTab === "goals" ? (
              <GoalsView goals={goals} selectedDateLabel={selectedDateLabel} onAddGoalItem={addGoalItem} onToggleItem={toggleGoalItem} onDeleteItem={deleteGoalItem} />
            ) : null}
            {activeTab === "calendar" ? (
              <CalendarView items={calendarItems} onAddItem={addCalendarItem} onToggleComplete={toggleCalendarComplete} onDeleteItem={deleteCalendarItem} scheduledHours={scheduledHours} selectedDateLabel={selectedDateLabel} />
            ) : null}
            {activeTab === "rewards" ? (
              <RewardsView rewards={rewards} score={score} onBuyReward={buyReward} onAddReward={addRewardItem} onDeleteReward={deleteRewardItem} />
            ) : null}
            {activeTab === "journaling" ? (
              <JournalingView
                entries={journalEntries}
                onAddEntry={addJournalEntry}
                onDeleteEntry={deleteJournalEntry}
                onAskFollowUp={addJournalFollowUp}
                onGenerateWeeklyReview={generateWeeklyReview}
              />
            ) : null}

            {dateLoading ? <div className="pointer-events-none absolute inset-0 rounded-3xl bg-white/30 backdrop-blur-[1px]" /> : null}
          </div>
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