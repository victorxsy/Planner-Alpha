import {
  PanelsTopLeft,
  ListChecks,
  CalendarRange,
  BookOpen,
  Gift,
  Hexagon,
} from "lucide-react";
import { Account } from "./Account";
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
  data, days, user,
  demo,
}: {
  tab: Tab;
  go: (t: Tab) => void;
  data: import("@/lib/demo").Data;
  days: string[];
  user?: import("@supabase/supabase-js").User;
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
          {data.score} XP
        </button>
        <Account data={data} days={days} demo={demo} user={user} />
      </footer>
    </aside>
  );
}
