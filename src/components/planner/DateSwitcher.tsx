import { CalendarDays } from "lucide-react";

type DateSwitcherProps = {
  selectedDate: string;
  todayDate: string;
  tomorrowDate: string;
  label: string;
  onChange: (date: string) => void;
};

export function DateSwitcher({
  selectedDate,
  todayDate,
  tomorrowDate,
  label,
  onChange,
}: DateSwitcherProps) {
  const isToday = selectedDate === todayDate;
  const isTomorrow = selectedDate === tomorrowDate;

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className="flex items-center gap-2 text-slate-500">
        <CalendarDays size={16} className="text-teal-600" />
        <span className="text-sm font-medium text-slate-700">{label}</span>
      </div>

      <div className="flex items-center gap-2 rounded-xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => onChange(todayDate)}
          className={`rounded-lg px-3 py-1.5 text-sm transition ${
            isToday ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          今天
        </button>
        <button
          type="button"
          onClick={() => onChange(tomorrowDate)}
          className={`rounded-lg px-3 py-1.5 text-sm transition ${
            isTomorrow ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          明天
        </button>
      </div>

      <input
        type="date"
        value={selectedDate}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
      />
    </div>
  );
}
