import { chromium } from "playwright";
import assert from "node:assert/strict";
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
      locale: "zh-CN",
      timezoneId: "Asia/Shanghai",
    });
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => {
      if (!r.url().startsWith("http://127.0.0.1:"))
        errors.push("external request");
    });
    await page.clock.setFixedTime(new Date("2026-09-04T05:00:00Z"));
    const btn = (name) => page.getByRole("button", { name, exact: true });
    const click = async (name) => btn(name).click();
    const shot = async (name) => {
      await page.mouse.move(1, 1);
      if (process.env.SCREENSHOTS)
        await page.screenshot({
          path: "docs/" + name + ".png",
          fullPage: name !== "mobile",
        });
      console.log(
        name,
        await page.evaluate(() => [
          document.documentElement.scrollWidth,
          innerWidth,
          document.body.scrollHeight,
        ]),
      );
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    };
    await page.goto(
      "http://127.0.0.1:" +
        (process.env.PORT || 3000) +
        (process.env.STATIC_DEMO ? "/Planner-Alpha/" : "/?demo=1"),
      { waitUntil: "load", timeout: 30000 },
    );

    await btn("新建任务").waitFor();
    await shot("overview");
    await click("个人中心");
    await page.getByText("2026-08-31 至 2026-09-06").waitFor();
    await click("账号设置");
    await page.getByLabel("昵称").fill("小林");
    await click("头像 🦊");
    await click("保存资料");
    await click("关闭个人中心");
    await page.reload();
    await btn("个人中心").getByText("小林").waitFor();
    assert.match(await btn("个人中心").innerText(), /🦊/);
    await page.setViewportSize({ width: 320, height: 710 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.setViewportSize({ width: 390, height: 844 });
    await shot("mobile");
    for (const name of ["目标清单", "日程安排", "积分奖励", "反思日志"]) {
      await click(name);
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name,
      );
    }
    await page.setViewportSize({ width: 1440, height: 1000 });
    await shot("journal");

    await click("目标清单");
    await click("新建任务");
    await page.getByLabel("名称").fill("测试任务");
    await click("保存");
    await page.getByRole("checkbox", { name: "测试任务" }).click();
    await page.reload();
    await click("目标清单");
    assert(await page.getByRole("checkbox", { name: "测试任务" }).isChecked());
    await click("编辑 测试任务");
    await page.getByLabel("名称").fill("修改后的任务");
    await page.locator("[name=due]").fill("2026-09-03");
    await click("保存");
    await page.reload();
    await click("目标清单");
    assert(
      await page.getByRole("checkbox", { name: "修改后的任务" }).isChecked(),
    );
    assert.equal(await page.getByText("已逾期 · 2026-09-03").count(), 0);
    await page.getByRole("checkbox", { name: "修改后的任务" }).click();
    await page.getByText("已逾期 · 2026-09-03").waitFor();
    await page.getByRole("checkbox", { name: "修改后的任务" }).click();
    await click("安排时间 修改后的任务");
    await click("保存");
    await page.getByText(/这段时间已有安排/).waitFor();
    await page.locator("[name=start]").fill("16:00");
    await page.locator("[name=end]").fill("17:00");
    await click("保存");
    await click("日程安排");
    await page.getByRole("checkbox", { name: "修改后的任务" }).click();
    await click("积分奖励");
    page.on("dialog", (d) => d.accept());
    await click("添加奖励");
    await page.getByLabel("名称").fill("休息");
    await click("保存");
    await btn("兑换").first().click();
    await click("反思日志");
    await page.getByLabel("反思内容").fill("测试日志");
    await click("仅保存");
    await page.getByLabel("追问", { exact: true }).first().fill("如何开始");
    await btn("发送追问").first().click();
    await click("生成示例周报");
    await page.reload();
    await click("反思日志");
    await page.getByText(/先留出 25/).waitFor();
    await page.getByText(/这一周完成了/).waitFor();
    await page.getByRole("button", { name: "200 XP" }).waitFor();
    await click("后一天");
    await click("概览");
    await page.getByText("从一件小事开始").waitFor();
    assert.deepEqual(errors, []);
    console.log("PASS");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
