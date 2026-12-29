import { Check, Trash2 } from "lucide-react";
import type { TimeBlockRecord } from "@/lib/plannerApi";
export function CalendarView({
  blocks,
  toggle,
  remove,
  now,
  compact = false,
}: {
  blocks: TimeBlockRecord[];
  toggle: (t: TimeBlockRecord) => void;
  remove: (t: TimeBlockRecord) => void;
  now: string;
  compact?: boolean;
}) {
  return blocks.length ? (
    blocks.map((b) => {
      const state = b.completed
        ? "已完成"
        : now >= b.endTime
          ? "待补完"
          : now >= b.startTime
            ? "进行中"
            : "未开始";
      return (
        <div className="row block" key={b.id}>
          <time>
            {b.startTime}
            <small>{b.endTime}</small>
          </time>
          <div className="grow" data-cat={b.category}>
            {b.title}
            <small>
              {b.category} · {state}
              {!compact && " · " + b.points + " XP"}
            </small>
          </div>
          <button
            role="checkbox"
            className="check"
            aria-checked={b.completed}
            aria-label={b.title}
            onClick={() => toggle(b)}
          >
            {b.completed && <Check size={14} />}
          </button>
          {!compact && (
            <button
              className="icon remove"
              aria-label={"删除 " + b.title}
              onClick={() => remove(b)}
            >
              <Trash2 />
            </button>
          )}
        </div>
      );
    })
  ) : (
    <p className="empty">日程留白中。可以从目标清单安排时间。</p>
  );
}
