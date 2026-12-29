import { useState } from "react";
import { auth } from "@/lib/plannerApi";

export function Auth() {
  const [register, setRegister] = useState(false);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="loading">
      <section style={{ width: "min(410px,100%)" }}>
        <h1>Planner Alpha</h1>
        <p className="hint">
          {register ? "创建个人账号" : "登录你的云端工作区"}
        </p>
        <form
          className="stack auth"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const credentials = {
              email: String(f.get("email")).trim(),
              password: String(f.get("password")),
            };
            setBusy(true);
            try {
              const { data, error } = register
                ? await auth().signUp(credentials)
                : await auth().signInWithPassword(credentials);
              if (error)
                setStatus(
                  register
                    ? "注册失败，请检查邮箱和密码或稍后重试。"
                    : "登录失败，请检查凭据或先验证邮箱。",
                );
              else if (!data.session) setStatus("请查看邮箱，完成验证后登录。");
            } catch {
              setStatus("连接失败，请稍后重试。");
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            邮箱
            <input name="email" type="email" required autoComplete="email" />
          </label>
          <label>
            密码
            <input
              name="password"
              type="password"
              required
              minLength={register ? 8 : 1}
              autoComplete={register ? "new-password" : "current-password"}
            />
          </label>
          <button className="primary" disabled={busy}>
            {register ? "注册" : "登录"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setRegister(!register);
              setStatus("");
            }}
          >
            {register ? "已有账号，去登录" : "注册新账号"}
          </button>
          <p role="status">{status}</p>
        </form>
        <form method="get">
          <input type="hidden" name="demo" value="1" />
          <button className="secondary">免登录体验演示</button>
        </form>
      </section>
    </main>
  );
}
