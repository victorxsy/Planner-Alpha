import { Pencil, CalendarPlus, Trash2, Check } from "lucide-react";
import type { TaskRecord } from "@/lib/plannerApi";
import { groups } from "./types";
export function GoalsView({
  today,
  edit,
  tasks,
  toggle,
  remove,
  schedule,
  compact = false,
}: {
  today: string;
  edit: (task: TaskRecord) => void;
  tasks: TaskRecord[];
  toggle: (t: TaskRecord) => void;
  remove: (t: TaskRecord) => void;
  schedule: (title: string) => void;
  compact?: boolean;
}) {
  function row(t: TaskRecord) {
    return (
      <div className="row" key={t.id}>
        <button
          className="check"
          role="checkbox"
          aria-checked={t.checked}
          aria-label={t.title}
          onClick={() => toggle(t)}
        >
          {t.checked && <Check size={14} />}
        </button>
        <button
          className={"grow " + (t.checked ? "done" : "")}
          onClick={() => toggle(t)}
        >
          {t.title}
          {t.dueDate && (
            <small className={!t.checked && t.dueDate < today ? "late" : ""}>
              {!t.checked && t.dueDate < today ? "已逾期 · " : "截止 "}
              {t.dueDate}
            </small>
          )}
        </button>
        {!compact && (
          <button
            className="icon"
            aria-label={"安排时间 " + t.title}
            title="复制标题到独立时间块"
            onClick={() => schedule(t.title)}
          >
            <CalendarPlus />
          </button>
        )}
        {!compact && (
          <button
            className="icon"
            aria-label={"编辑 " + t.title}
            title="编辑任务"
            onClick={() => edit(t)}
          >
            <Pencil />
          </button>
        )}
        <small>+{t.points} XP</small>
        {!compact && (
          <button
            className="icon remove"
            aria-label={"删除 " + t.title}
            onClick={() => remove(t)}
          >
            <Trash2 />
          </button>
        )}
      </div>
    );
  }
  if (compact)
    return tasks.length ? (
      tasks.slice(0, 5).map(row)
    ) : (
      <p className="empty">还没有任务。添加一件今天想完成的事。</p>
    );
  return (
    <div className="stack">
      {groups.map(([id, name]) => {
        const items = tasks.filter((t) => t.groupId === id);
        return (
          <section key={id}>
            <h2>
              {name}
              <small>
                {items.filter((t) => t.checked).length} / {items.length}
              </small>
            </h2>
            {items.length ? (
              items.map(row)
            ) : (
              <p className="empty">暂无{name}</p>
            )}
          </section>
        );
      })}
    </div>
  );
}
