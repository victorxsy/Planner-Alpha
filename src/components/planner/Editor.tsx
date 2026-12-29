import { useRef, useEffect, useState } from "react";
import { X } from "lucide-react";
import { groups } from "./types";
export type Kind = "task" | "block" | "reward";
export const names = {
  task: "新建任务",
  block: "添加时间块",
  reward: "添加奖励",
};
export function Editor({
  kind,
  title,
  close,
  submit,
  busy,
}: {
  busy: boolean;
  kind: Kind;
  title: string;
  close: () => void;
  submit: (f: FormData) => Promise<string>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [error, set] = useState("");
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={names[kind]}
      onCancel={(e) => {
        if (busy) e.preventDefault();
        else close();
      }}
    >
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          const error = await submit(new FormData(e.currentTarget));
          if (error) set(error);
          else close();
        }}
      >
        <h2>
          {names[kind]}
          <button
            type="button"
            disabled={busy}
            aria-label="关闭"
            onClick={close}
          >
            <X />
          </button>
        </h2>
        <label>
          名称
          <input
            autoFocus
            name="title"
            defaultValue={title}
            required
            maxLength={100}
          />
        </label>
        {kind !== "reward" && (
          <label>
            分类
            <select name="group">
              {(kind === "task"
                ? groups
                : ["学习", "工作", "运动", "生活"].map((v) => [v, v])
              ).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
        {kind === "block" && (
          <>
            <div className="actions">
              <label>
                开始
                <input type="time" name="start" required defaultValue="09:00" />
              </label>
              <label>
                结束
                <input type="time" name="end" required defaultValue="10:00" />
              </label>
            </div>
            {title && <small>独立时间块，完成状态与原任务分开记录。</small>}
          </>
        )}
        <label>
          积分 XP
          <input
            name="points"
            type="number"
            required
            min={1}
            max={9999}
            defaultValue={kind === "reward" ? 100 : 10}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} className="primary">
          保存
        </button>
      </form>
    </dialog>
  );
}
