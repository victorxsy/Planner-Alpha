export type Tab = "dashboard" | "goals" | "calendar" | "rewards" | "journaling";

export type GoalGroupId = "short-term" | "temporary" | "long-term";

export type GoalItem = {
  id: string;
  title: string;
  detail: string;
  checked: boolean;
  points: number;
  progress?: number;
  tone?: string;
  carriedOver?: boolean;
  sourceDate?: string;
};

export type GoalGroup = {
  id: GoalGroupId;
  title: string;
  description: string;
  items: GoalItem[];
};

export type CalendarStatus = "已完成" | "进行中" | "未开始" | "已过期/待补完";

export type CalendarItem = {
  id: string;
  time: string;
  title: string;
  detail: string;
  status: CalendarStatus;
  color: "green" | "teal" | "slate";
  category?: string;
  completed: boolean;
  points: number;
  date: string;
};

export type JournalEntry = {
  id: string;
  date: string;
  mood: string;
  text: string;
  advice: string;
  pending?: boolean;
};

export type RewardItem = {
  id: string;
  name: string;
  points: number;
};
