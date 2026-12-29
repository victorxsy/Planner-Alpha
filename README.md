# Planner Alpha

**A personal planner that turns a week of tasks, time blocks and journal entries into a review you can act on.**

Next.js 16 · React 19 · TypeScript · Supabase · OpenAI-compatible API · Playwright

**[Open live demo ↗](https://victorxsy.github.io/Planner-Alpha/)** · [Run locally](#run-the-demo) · [Engineering decisions](#engineering-decisions) · [Tests](#verification) · [中文说明](#中文说明)

![Planner Alpha dashboard showing two of five tasks completed, a time-blocked schedule and a Monday–Sunday breakdown](docs/overview.png)

[![CI and demo deployment](https://github.com/victorxsy/Planner-Alpha/actions/workflows/ci.yml/badge.svg)](https://github.com/victorxsy/Planner-Alpha/actions/workflows/ci.yml)

## Run the demo

Use Node.js 24 and npm. No database, API key or sign-in is required.

~~~sh
git clone https://github.com/victorxsy/Planner-Alpha.git
cd Planner-Alpha
npm ci
npm run dev
~~~

Open [the local demo](http://localhost:3000/?demo=1). The interface is in Simplified Chinese. The sample workspace lives in this browser. **演示 · 重置** restores it without touching cloud data. Demo feedback is deterministic and makes no model requests.

### A 60-second walkthrough

1. **Plan** · In 目标清单, add a task, edit its deadline with the pencil and click its calendar icon. Choose a free interval. Overlaps are rejected, while back-to-back sessions are allowed.
2. **Execute** · Mark a task complete. The progress ring, weekday summary and XP balance update together. A scheduled block has its own completion state, so finishing one session need not finish the task.
3. **Review** · Open 反思日志, write a note, try a follow-up and generate a sample report. Switch weeks to change the reporting window. Use 积分奖励 to spend earned points.

<table>
<tr><td width="26%"><img src="docs/mobile.png" alt="Mobile overview and bottom navigation"></td><td><img src="docs/journal.png" alt="Mood selection, journal search, weekly review and threaded reply"></td></tr>
<tr><td>Mobile overview</td><td>Journal and weekly review</td></tr>
</table>

## Engineering decisions

| Problem | Implementation |
| --- | --- |
| A weekly report could miss days the user never opened. | [The page](src/app/page.tsx) loads the selected Monday–Sunday range in two bounded queries for tasks and blocks. [Review composition](src/lib/journal.ts) filters notes to the same interval. |
| UTC conversion could shift early-morning tasks to yesterday. | [Calendar helpers](src/lib/metrics.mjs) use local calendar dates. Scheduled minutes and completed block minutes are separate from the task completion rate. Neither is a stopwatch measurement. |
| Two devices could overwrite the XP balance. | [A PostgreSQL function](supabase/migrations/202612220001_planner.sql) serializes changes per account, records request IDs and updates completion, ledger and balance in one transaction. [Concurrent tests](tests/database.mjs) exercise duplicate completion and overdraft rollback. |
| Personal journals need an ownership boundary. | Supabase Auth identifies the user. Row-level policies and column grants constrain direct writes. [Legacy import](supabase/import_legacy.sql) requires an explicit owner. |
| Writing a journal entry should not require sending it to an AI provider. | **仅保存** skips inference. Explicit feedback requests pass through a [server route](src/app/api/reflect/route.ts) with a request-size check, bounded conversation history and a timeout. |
| Reviewers need a reproducible workspace. | [Seed data](src/lib/demo.ts) uses the local week. [Browser tests](tests/browser.mjs) fix the clock, exercise all five views and regenerate the screenshots. |

### Data boundaries

The demo stores changes in localStorage. Signed-in workspaces use Supabase for tasks, deadlines, time blocks, rewards, journals and XP. The public demo is exported separately without server routes or credentials. [Configuration and limitations](docs/setup.md) cover the database contract, model inputs and deployment boundaries.

## Verification

~~~sh
npm run lint
npm run typecheck
npm test
npm run build
npm start
~~~

With the server running, use a second terminal for the Chromium flow.

~~~sh
npx playwright install chromium
npm run test:browser
# Optional on macOS/Linux: regenerate the three README images
SCREENSHOTS=1 npm run test:browser
~~~

Run `npm run test:auth` with Chromium installed and no other dev server running. For PostgreSQL tests, see [the isolated test setup](docs/setup.md#local-verification).

The Node tests cover local dates, cross-year weeks, duration arithmetic, interval conflicts and the Supabase request format using a mock transport. The browser suite exercises local persistence, task scheduling, redemption and threaded reviews. These checks do not contact a live model or modify a real database.

## 中文说明

Planner Alpha 把每日目标、时间安排和反思放在一起。概览中的完成率来自当日任务，已完成时段按勾选的时间块累加。点击周进度可切换日期，周报按所选日期所在的自然周汇总。

首次使用可以直接运行上面的演示，无需密钥。演示数据保存在当前浏览器，示例回复由本地生成。真实同步与 AI 功能的配置见[个人环境说明](docs/setup.md)。
