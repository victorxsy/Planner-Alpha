import { test } from "node:test";
import assert from "node:assert/strict";

// Run the real Supabase query builder against a process-local transport.
test("legacy schema: week filters, writes, threaded notes and deletion", async (t) => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:9999";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test";
  const tables = { tasks: [], time_blocks: [], reflections: [] };
  const requests = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const parsed = new URL(url);
    const name = parsed.pathname.split("/").at(-1);
    const rows = tables[name];
    const payload = options.body ? JSON.parse(options.body) : null;
    requests.push({ parsed, payload });
    if (options.method === "GET") return Response.json(rows);
    if (options.method === "DELETE") return new Response(null, { status: 204 });
    if (name === "reflections" && "parent_id" in payload)
      return Response.json(
        { code: "PGRST204", message: "missing parent_id" },
        { status: 400 },
      );
    if (options.method === "PATCH") Object.assign(rows[0], payload);
    else rows.unshift({ ...payload, id: String(rows.length + 1) });
    return Response.json(rows[0]);
  });
  const api = await import("../src/lib/plannerApi.ts");
  await api.fetchTasksByDate("2026-08-31", "2026-09-06");
  assert.deepEqual(requests.at(-1).parsed.searchParams.getAll("date"), [
    "gte.2026-08-31",
    "lte.2026-09-06",
  ]);
  const base = { title: "test", points: 10, date: "2026-09-03" };
  await api.insertTask({ ...base, groupId: "temporary", checked: false });
  await api.insertTimeBlock({
    ...base,
    startTime: "10:00",
    endTime: "11:00",
    category: "学习",
    completed: false,
  });
  assert.deepEqual(tables.tasks[0], {
    ...base,
    id: "1",
    type: "temporary",
    status: "pending",
  });
  assert.deepEqual(tables.time_blocks[0], {
    ...base,
    id: "1",
    category: "学习",
    start_time: "10:00",
    end_time: "11:00",
    status: "pending",
  });
  for (const done of [true, false]) {
    assert.equal((await api.updateTaskStatus("1", done)).checked, done);
    assert.equal((await api.updateTimeBlockStatus("1", done)).completed, done);
  }
  const input = {
    date: base.date,
    emoji: "🙂",
    content: "test",
    aiResponse: "reply",
  };
  await api.insertReflectionWithResponse(input);
  const chatHistory = ["q", "a", "q2", "a2"].map((content, i) => ({
    id: String(i),
    role: i % 2 ? "assistant" : "user",
    content,
    createdAt: base.date,
  }));
  await api.insertFollowUpReflection({ ...input, parentId: "1", chatHistory });
  const [reply, root] = await api.fetchReflections();
  assert.equal(root.aiResponse, "reply");
  assert.equal(reply.parentId, "1");
  assert.deepEqual(reply.chatHistory, chatHistory);
  await api.deleteReflection(["1", "2"]);
  assert.equal(requests.at(-1).parsed.searchParams.get("id"), "in.(1,2)");
});
