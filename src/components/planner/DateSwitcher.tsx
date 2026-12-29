import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { shift } from "@/lib/metrics.mjs";
export function DateSwitcher({
  day,
  today,
  select,
}: {
  day: string;
  today: string;
  select: (v: string) => void;
}) {
  return (
    <div className="datebar">
      <button aria-label="前一天" onClick={() => select(shift(day, -1))}>
        <ChevronLeft />
      </button>
      <label>
        <CalendarDays size={17} />
        <span>
          {day.slice(0, 4)}年{Number(day.slice(5, 7))}月{Number(day.slice(8))}日
          · 周{"日一二三四五六"[new Date(day + "T12:00:00").getDay()]}
        </span>
        <input
          type="date"
          min="1000-01-01"
          max="9999-12-31"
          aria-label="选择日期"
          value={day}
          onChange={(e) => {
            if (e.target.validity.valid && e.target.value)
              select(e.target.value);
          }}
        />
      </label>
      <button aria-label="后一天" onClick={() => select(shift(day, 1))}>
        <ChevronRight />
      </button>
      <button onClick={() => select(today)}>今天</button>
    </div>
  );
}
