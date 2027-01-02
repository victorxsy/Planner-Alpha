import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const user = {
    id: "e68681b5-882a-4a43-9f36-7d53ce271180",
    email: "demo@example.invalid",
    aud: "authenticated",
    app_metadata: {},
    user_metadata: {},
  };
  const calls = [];
  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.hostname === "127.0.0.1") return route.continue();
    if (url.hostname !== "planner-test.invalid") return route.abort();
    calls.push(url.pathname);
    const respond = (json, status = 200) => route.fulfill({ status, json });
    if (url.pathname === "/auth/v1/signup") return respond(user);
    if (url.pathname === "/auth/v1/token")
      return respond({
        access_token: "test-session",
        refresh_token: "test-refresh",
        expires_in: 3600,
        token_type: "bearer",
        user,
      });
    if (url.pathname === "/auth/v1/user") {
      if (req.method() === "PUT") user.user_metadata = req.postDataJSON().data;
      return respond(user);
    }
    if (url.pathname === "/auth/v1/logout")
      return route.fulfill({ status: 204 });
    if (url.pathname.endsWith("/planner_profiles"))
      return respond({ id: user.id, total_points: 77 });
    if (url.pathname.startsWith("/rest/v1/")) return respond([]);
    return route.abort();
  });
  const root = "http://127.0.0.1:" + (process.env.PORT || 3125);
  await page.goto(root);
  const button = (name) => page.getByRole("button", { name, exact: true });
  await button("注册新账号").click();
  assert.equal(calls.length, 0);
  await page.getByLabel("邮箱").fill(user.email);
  await page.getByLabel("密码").fill("fictional-password");
  await button("注册").click();
  await page.getByText(/请查看邮箱/).waitFor();
  await button("已有账号，去登录").click();
  await button("登录").click();
  await button("77 XP").waitFor();
  await page.reload();
  await button("77 XP").waitFor();
  await button("个人中心").click();
  await button("账号设置").click();
  await page.getByLabel("昵称").fill("云端昵称");
  await button("保存资料").click();
  await page.getByRole("dialog").getByText("云端昵称").waitFor();
  assert.equal(user.user_metadata.planner_name, "云端昵称");
  await button("账号设置").click();
  await button("退出登录").click();
  await button("登录").waitFor();
  assert.equal(await button("77 XP").count(), 0);
  assert(calls.includes("/auth/v1/logout"));
  assert.equal(
    (
      await page.request.post(root + "/api/reflect", {
        data: { content: "test" },
      })
    ).status(),
    401,
  );
  console.log(
    "PASS: mock registration, sign-in, refresh, sign-out and unauthenticated API rejection",
  );
} finally {
  await browser.close();
}
