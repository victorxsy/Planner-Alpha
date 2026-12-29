export type Tab = "dashboard" | "goals" | "calendar" | "journaling" | "rewards";
export type RewardItem = { id: string; name: string; points: number };
export const groups = [
  ["short-term", "短期目标"],
  ["temporary", "临时任务"],
  ["long-term", "长期目标"],
];
export function duration(n: number) {
  return (
    [
      Math.floor(n / 60) ? Math.floor(n / 60) + " 小时" : "",
      n % 60 ? (n % 60) + " 分钟" : "",
    ]
      .join(" ")
      .trim() || "0 分钟"
  );
}
