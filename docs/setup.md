# Cloud setup · 个人云端启用步骤

The [public demo](https://victorxsy.github.io/Planner-Alpha/) runs with local fixtures. It contains no API routes. The steps below are only for the Next.js app with a Supabase project you control.

## 已有旧版数据库

1. 先备份数据库。确认这个项目的 `tasks`、`time_blocks`、`reflections` 和 `user_profile` 四张旧表只服务于旧版 Planner。迁移会撤销匿名和普通登录角色对这些旧表的直接访问，旧客户端将停用。原表和数据保留。
2. 在 Supabase Dashboard 的 SQL Editor 中以项目管理员身份运行一次 [迁移](../supabase/migrations/202612220001_planner.sql)。脚本包含事务。如遇错误先回滚并检查原因。新项目也可以直接执行这一步。不要把数据库密码或 service-role 密钥放进 Web 应用。
3. 在 Authentication 中启用 Email 登录，按实际端口配置 Site URL 和允许的回调 URL。复制 `.env.example` 到 `.env.local`（已有配置则保留）。填好项目 URL 和公开客户端密钥，执行 `npm run dev -- --hostname 127.0.0.1`。打开根路径，注册、按要求验证邮箱并登录一次。确认出现空工作区，先不要添加数据。
4. **仅旧库需要**。在 Authentication → Users 中核对本人邮箱，复制对应 UUID。打开 [导入脚本](../supabase/import_legacy.sql)，在 SQL Editor 中把 `REPLACE_WITH_VERIFIED_OWNER_UUID` 替换为该 UUID 后运行一次。不要把修改后的脚本提交到 Git。脚本要求旧积分表恰好一行、目标账号没有任务、日程、日志或流水。历史积分作为期初余额导入，不会再按已完成任务重复计分。
5. 刷新应用，对照旧库核对记录数量、日期和积分。使用第二个测试账号检查无法看到第一个账号的记录。检查未登录请求无法再查询四张旧表。历史浏览器本地的奖励清单没有自动导入。不要在未核对前删除旧表。

## 正式部署与验收

GitHub Pages 发布独立的静态演示版。Vercel 从同一仓库的 main 分支构建 Next.js 应用，使用默认的 `npm run build`。在 Production 环境设置 `NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_ANON_KEY` 和 `NEXT_PUBLIC_PRIVATE_SYNC=1`，修改后重新部署。最后一个变量是公开的功能开关，不能用来存放密钥。

- 用无痕窗口打开根路径，应看到登录页。访问 `/?demo=1` 应看到演示工作区。两个入口分别验证，避免把演示数据误认为云端数据。
- 用已有账号登录，选择有历史记录的日期，刷新核对积分和任务。点击侧栏头像可查看所选周的统计，昵称和预设头像保存在当前用户的 Auth 元数据中。
- 开放邮箱注册前，在 Supabase Auth 核对 Site URL 和允许的回调地址，实际测试一封验证邮件。正式站默认关闭付费 AI，普通保存日志不需要模型密钥。

## Configuration

- Without both Supabase settings, the application opens a local demo. Add `?demo=1` to explicitly bypass cloud sign-in. Resetting the demo never touches cloud data.
- The Next.js production build requires `NEXT_PUBLIC_PRIVATE_SYNC=1` at build time to enable sync. Keep `ENABLE_PRIVATE_AI=0` unless the deployment is access-controlled. The server checks a Supabase bearer token before calling the configured provider. Keep signup restricted or add quotas before exposing paid inference to other accounts.
- Plain saves skip inference. AI requests include the note, mood, related plan and recent root notes. Follow-ups include chat history. Configure `OPENAI_API_BASE`, `OPENAI_API_KEY` and optionally `OPENAI_MODEL` on the server. Never use public-prefixed variables for model secrets.
- Migrations belong in a dedicated Supabase project. The SQL assumes the ownership and standard roles supplied by Supabase. Check other privileged functions, views and policies separately when adapting a shared project.

## Invariants and limits

An authenticated session selects its own workspace. RLS scopes rows to the database identity. Column grants prevent clients from writing balances or completion status. A single RPC locks the owner's profile before reading the requested task, block or reward. Repeated target states produce zero delta. The same operation UUID cannot debit twice, and is reused after an ambiguous transport failure. A fresh purchase is a separate operation. Insufficient funds roll back the entire statement.

The ledger is an audit trail for personal motivation, not a payment system. A user chooses point values when creating tasks and rewards. Cross-tab updates require a refresh. Journal history is subject to the API row limit. Deadline dates do not move scheduled dates. Calendar conflicts are checked in the UI, not serialized across devices.

## Local verification

Use Node 24. Run the commands in the [README](../README.md). For database tests use an **empty disposable localhost PostgreSQL cluster only**. The script creates roles, a mock auth schema and sample records. It cannot be run against a Supabase project. Start a fresh cluster for each run.

~~~sh
TEST_DATABASE_URL=postgres://postgres:password@127.0.0.1:5432/postgres npm run test:db
~~~

The GitHub workflow provisions PostgreSQL 16, tests both web builds, and publishes only the static artifact from main. The auth browser test uses intercepted HTTP responses, not a real email or password.
