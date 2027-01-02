import { useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { ChevronRight, X, LogOut } from "lucide-react";
import type { Data } from "@/lib/demo";
import { stats } from "@/lib/metrics.mjs";
import { auth } from "@/lib/plannerApi";
import { duration } from "./types";

const icons = ["🌿", "🦊", "🐋", "🌙", "🏔️", "🪐"];
const key = "alpha.demo.identity";

function demoIdentity() {
  try {
    return JSON.parse(localStorage.getItem(key) || "{}");
  } catch {
    return {};
  }
}

export function Account({ data, days, user, demo }: {
  data: Data;
  days: string[];
  user?: User;
  demo: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [local, setLocal] = useState(() => demo ? demoIdentity() : {});
  const meta = demo ? local : user?.user_metadata;
  const name = typeof meta?.planner_name === "string" && meta.planner_name.trim()
    ? meta.planner_name.trim().slice(0, 24)
    : demo ? "体验用户" : user?.email?.split("@")[0] || "我的账号";
  const icon = icons.find(i => i === meta?.planner_icon) ?? icons[0];
  const [settings, setSettings] = useState(false);
  const [draft, setDraft] = useState(name);
  const [avatar, setAvatar] = useState(icon);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const tasks = data.tasks.filter(t => days.includes(t.date));
  const blocks = data.blocks.filter(b => days.includes(b.date));
  const summary = stats(tasks, blocks);
  const notes = data.notes.filter(n => !n.parentId && days.includes(n.date));
  async function submit(logout = false) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (logout) {
        const result = await auth().signOut();
        if (result.error) throw result.error;
        return;
      }
      const identity = { planner_name: draft.trim(), planner_icon: avatar };
      if (demo) {
        localStorage.setItem(key, JSON.stringify(identity));
        setLocal(identity);
      } else {
        const result = await auth().updateUser({ data: identity });
        if (result.error) throw result.error;
      }
      setSettings(false);
    } catch {
      setError(logout ? "退出失败，请重试。" : "资料未保存，请检查网络或浏览器存储后重试。");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <button className="accountLink" aria-label="个人中心" aria-haspopup="dialog"
      onClick={() => {
        setError("");
        setSettings(false);
        setDraft(name);
        setAvatar(icon);
        dialog.current?.showModal();
      }}>
      <span className="portrait">{icon}</span>
      <span className="accountName">{name}</span>
      <ChevronRight size={16} />
    </button>
    <dialog ref={dialog} className="accountPanel" aria-label="个人中心">
      <div className="row">
        <span className="portrait">{settings ? avatar : icon}</span>
        <strong className="accountName">{name}</strong>
        <button aria-label="关闭个人中心" onClick={() => dialog.current?.close()}><X size={18}/></button>
      </div>
      <div className="accountTabs">
        {["个人统计", "账号设置"].map((text, i) =>
          <button key={text} disabled={busy} aria-pressed={settings === Boolean(i)}
            onClick={() => { setSettings(Boolean(i)); setError(""); }}>{text}</button>)}
      </div>
      {settings ? <form onSubmit={e => { e.preventDefault(); if (draft.trim()) void submit(); }}>
        <p>{demo ? "演示账号 · 仅保存在此浏览器" : user?.email + " · 云端保存"}</p>
        <label>昵称<input value={draft} maxLength={24} required onChange={e => setDraft(e.target.value)} /></label>
        <div className="avatars" role="group" aria-label="选择头像">
          {icons.map(i => <button key={i} type="button" aria-label={"头像 " + i}
            aria-pressed={avatar === i} onClick={() => setAvatar(i)}>{i}</button>)}
        </div>
        <button className="primary" disabled={busy || !draft.trim() || draft.length > 24}>保存资料</button>
        {!demo && <button type="button" disabled={busy} onClick={() => submit(true)}><LogOut size={16}/>退出登录</button>}
      </form> : <>
        <p>{days[0]} 至 {days[6]}</p>
        <div className="weeklyStats">
          <div>完成任务<b>{summary.done} / {summary.total}</b></div>
          <div>完成日程<b>{blocks.filter(b => b.completed).length} / {blocks.length}</b></div>
          <div>已完成时长<b>{duration(summary.finished)}</b></div>
          <div>反思日志<b>{notes.length} 篇</b></div>
        </div>
        <p>当前余额 · {data.score} XP</p>
      </>}
      {error && <p role="alert">{error}</p>}
    </dialog>
  </>;
}
