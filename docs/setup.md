# Personal sync and AI feedback

The default workspace works without credentials. Use this guide only for a private installation with an existing Supabase database. The application assumes one owner and has no sign-in screen.

## Local development

1. Copy `.env.example` to `.env.local`. Supply the Supabase project URL and browser-safe anonymous key. Never put a service-role key in the browser.
2. Check the table contract below. Configure database permissions for your private environment. Do not open anonymous read or write access to private journals just to try the app.
3. Optionally configure `OPENAI_API_BASE`, `OPENAI_API_KEY` and `OPENAI_MODEL` for an OpenAI-compatible chat completions endpoint. Restart the server after changing environment variables.
4. Run `npm run dev -- --hostname 127.0.0.1`. The root page selects cloud mode when both Supabase settings are present. Append `?demo=1` to force local sample data. A failed cloud load offers a retry or an explicit switch to the demo.

## Table contract

| Table | Required columns |
| --- | --- |
| tasks | id, title, type, status, points, date |
| time_blocks | id, title, start_time, end_time, category, status, points, date |
| reflections | id, date, created_at, content, emoji, ai_response |
| user_profile | id, total_points |

Use automatically generated IDs for tasks, blocks and reflections, a default creation timestamp for reflections, and one existing profile row. Dates are local calendar days. Task types are `short-term`, `temporary` and `long-term`. Status values are `pending` and `completed`. Optional reflection columns are `parent_id` (same type as the primary key), `chat_history` (JSONB) and `reflection_type` (daily, follow_up or weekly). Older schemas require a text response column long enough for a complete thread.

## Privacy and limits

- **仅保存** stores the note without inference. In cloud mode the note still goes to Supabase. AI feedback sends the note, mood, relevant plan and recent root reflections to the configured provider. Follow-ups include conversation history. Weekly reports use the selected Monday through Sunday.
- Production defaults to the demo. Use a clean environment without Supabase or AI credentials for a public showcase. Public-prefixed environment values can be bundled into browser code.
- For an access-controlled private production instance only, set `NEXT_PUBLIC_PRIVATE_SYNC=1` before building and `ENABLE_PRIVATE_AI=1` at runtime to opt in. These switches do not provide authentication. Before supporting multiple users, add identity checks, owner-scoped database policies and per-user API limits.
- The app reads journal history in one query, subject to the database response limit. Task and XP updates are separate writes. Avoid concurrent edits across tabs. If a balance update fails, verify the stored balance before retrying. A transactional database function would remove this failure window.
- Demo storage is browser-local and unencrypted. Clearing site data removes it. Custom rewards are local even with cloud sync. Scheduled blocks do not span midnight.
