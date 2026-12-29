import {
  PanelsTopLeft,
  ListChecks,
  CalendarRange,
  BookOpen,
  Gift,
  Hexagon,
  Cloud,
  HardDrive,
} from "lucide-react";
import type { Tab } from "./types";
export const tabs = [
  ["dashboard", "概览", PanelsTopLeft],
  ["goals", "目标清单", ListChecks],
  ["calendar", "日程安排", CalendarRange],
  ["journaling", "反思日志", BookOpen],
  ["rewards", "积分奖励", Gift],
] as const;
export function Sidebar({
  tab,
  go,
  score,
  demo,
}: {
  tab: Tab;
  go: (t: Tab) => void;
  score: number;
  demo: boolean;
}) {
  return (
    <aside>
      <button className="brand" onClick={() => go("dashboard")}>
        <span>α</span>Planner Alpha
      </button>
      <nav aria-label="主导航">
        {tabs.map(([id, name, Icon]) => (
          <button
            key={id}
            aria-current={tab === id ? "page" : undefined}
            onClick={() => go(id)}
          >
            <Icon size={19} />
            {name}
          </button>
        ))}
      </nav>
      <footer>
        <button onClick={() => go("rewards")}>
          <Hexagon size={18} />
          {score} XP
        </button>
        <small>
          {demo ? <HardDrive size={15} /> : <Cloud size={15} />}
          {demo ? "演示 · 本机保存" : "Supabase · 云端"}
        </small>
      </footer>
    </aside>
  );
}
