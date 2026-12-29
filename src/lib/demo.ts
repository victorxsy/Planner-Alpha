import type {
  TaskRecord,
  TimeBlockRecord,
  ReflectionRecord,
} from "./plannerApi";
import { week, shift } from "./metrics.mjs";
export type Data = {
  tasks: TaskRecord[];
  blocks: TimeBlockRecord[];
  notes: ReflectionRecord[];
  score: number;
  profile: string;
};
export const demoKey = "alpha.demo.v2";
export function sample(today: string): Data {
  const tasks: TaskRecord[] = [];
  const labels = [
    "整理访谈笔记",
    "完善搜索原型",
    "复习概率论",
    "预约自习室",
    "阅读论文并批注",
  ];
  for (const [i, date] of week(today).entries()) {
    if (date > today) continue;
    const titles =
      date === today
        ? [
            "完成机器学习实验报告",
            "整理用户访谈笔记",
            "复习线性代数第三章",
            "预约周五的讨论室",
            "阅读推荐系统论文",
          ]
        : labels;
    titles.forEach((title, j) =>
      tasks.push({
        id: date + j,
        title,
        groupId: j === 3 ? "temporary" : j === 4 ? "long-term" : "short-term",
        date,
        checked: j < (date === today ? 2 : [4, 3, 5, 2, 4, 3, 2][i]),
        points: [30, 15, 20, 5, 20][j],
      }),
    );
  }
  const blocks: TimeBlockRecord[] = [
    ["09:00", "10:30", "实验报告 · 模型评估", "学习"],
    ["11:00", "11:45", "项目组访谈复盘", "工作"],
    ["14:00", "15:30", "图书馆 · 线性代数", "学习"],
    ["18:00", "18:45", "沿海散步", "运动"],
  ].map(([startTime, endTime, title, category], i) => ({
    id: "b" + i,
    date: today,
    startTime,
    endTime,
    title,
    category,
    completed: i < 2,
    status: i < 2 ? "completed" : "pending",
    points: 10,
  }));
  const text = "上午关掉通知后，终于完成了实验。下午想给阅读多留一点时间。";
  const reply =
    "把最需要专注的工作留在上午。明天打开电脑前，先写下实验要回答的一个问题。";
  return {
    tasks,
    blocks,
    score: 280,
    profile: "demo",
    notes: [
      {
        id: "sample",
        content: text,
        aiResponse: reply,
        emoji: "🌤️",
        date: shift(today, -1),
        reflectionType: "daily",
        createdAt: today,
        chatHistory: [
          { id: "q", role: "user", content: text, createdAt: today },
          { id: "a", role: "assistant", content: reply, createdAt: today },
        ],
      },
    ],
  };
}
