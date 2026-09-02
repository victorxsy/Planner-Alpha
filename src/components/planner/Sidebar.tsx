import {
  BookOpenText,
  CalendarDays,
  Check,
  Gift,
  LayoutDashboard,
  Sparkles,
  Target,
} from "lucide-react";
import type { Tab } from "./types";

const navigation = [
  { id: "dashboard" as const, label: "仪表盘", caption: "Dashboard", icon: LayoutDashboard },
  { id: "goals" as const, label: "目标规划", caption: "Goals", icon: Target },
  { id: "calendar" as const, label: "日程安排", caption: "Calendar", icon: CalendarDays },
  { id: "rewards" as const, label: "积分商城", caption: "Rewards", icon: Gift },
  { id: "journaling" as const, label: "情绪反思", caption: "Journaling", icon: BookOpenText },
];

type SidebarProps = {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  score: number;
};

export function Sidebar({ activeTab, onTabChange, score }: SidebarProps) {
  return (
    <aside className="flex min-h-screen w-full flex-col border-b border-slate-200 bg-white px-5 py-6 lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0">
      <div className="flex items-center gap-3 px-2">
        <div className="flex size-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm shadow-teal-600/20">
          <Sparkles size={20} />
        </div>
        <div>
          <p className="font-semibold tracking-tight text-slate-900">AI Planner</p>
          <p className="text-xs text-slate-400">Plan with intention</p>
        </div>
      </div>

      <nav className="mt-8 grid grid-cols-2 gap-1.5 lg:block lg:space-y-1.5" aria-label="主导航">
        {navigation.map(({ id, label, caption, icon: Icon }) => {
          const active = activeTab === id;

          return (
            <button
              key={id}
              type="button"
              onClick={() => onTabChange(id)}
              className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors ${
                active
                  ? "bg-teal-50 text-teal-700"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
              }`}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={18} strokeWidth={active ? 2.4 : 2} />
              <span className="min-w-0">
                <span className="block text-sm font-medium">{label}</span>
                <span className="hidden text-[11px] text-slate-400 sm:block">{caption}</span>
              </span>
            </button>
          );
        })}
      </nav>

      <div className="mt-auto hidden rounded-2xl bg-slate-900 p-4 text-white lg:block">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-full bg-amber-300 font-semibold text-slate-900">
            VX
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">Victor Xu</p>
            <p className="text-xs text-slate-400">专注探索者 · Lv. 12</p>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
          <span>本周积分</span>
          <span className="font-semibold text-amber-300">{score.toLocaleString()} XP</span>
        </div>
        <div className="mt-2 h-1.5 rounded-full bg-slate-700">
          <div className="h-full w-3/4 rounded-full bg-amber-300 transition-all duration-300" />
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400">
          <Check size={13} className="text-teal-300" />
          连续专注 7 天
        </div>
      </div>
    </aside>
  );
}
