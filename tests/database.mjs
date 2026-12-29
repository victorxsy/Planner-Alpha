import pg from "pg";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
const url = new URL(process.env.TEST_DATABASE_URL);
assert(
  ["localhost", "127.0.0.1"].includes(url.hostname),
  "Use a disposable local Postgres cluster",
);
const pool = new pg.Pool({ connectionString: url.href, max: 16 });
const a = randomUUID(),
  b = randomUUID();
async function query(user, sql, args = []) {
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query("set local role authenticated");
    await client.query("select set_config('request.jwt.claim.sub',$1,true)", [
      user,
    ]);
    const result = await client.query(sql, args);
    await client.query("commit");
    return result.rows;
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
  }
}
const apply = (user, kind, id, action, request = randomUUID()) =>
  query(user, "select public.planner_apply($1,$2,$3,$4)", [
    kind,
    id,
    action,
    request,
  ]);
try {
  await pool.query(`create role anon; create role authenticated; create schema auth;
 create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$ select current_setting('request.jwt.claim.sub',true)::uuid $$;
 grant usage on schema auth to authenticated;
 create table public.tasks(id int,title text,type text,status text,points int,date date);
 create table public.time_blocks(id int,title text,status text,points int,date date,category text,start_time time,end_time time);
 create table public.reflections(id text,date date,created_at timestamptz,emoji text,content text,ai_response text);
 create table public.user_profile(total_points int);
 insert into public.user_profile values(23);
 insert into public.tasks values(1,'legacy','temporary','pending',5,current_date);
 insert into public.reflections values('old',current_date,now(),'ok','first','plain'),
 ('follow',current_date,now(),'ok','next','planner:conversation:v1:{"parent_id":"old","reflection_type":"follow_up","chat_history":[],"ai_response":"reply"}'); grant select on public.tasks to anon,authenticated;`);
  await pool.query("insert into auth.users values($1),($2)", [a, b]);
  await pool.query(
    readFileSync("supabase/migrations/202612220001_planner.sql", "utf8"),
  );
  await Promise.all([a, b, a].map((u) => query(u, "select planner_init()")));
  assert.equal((await query(a, "select * from planner_rewards")).length, 3);
  await assert.rejects(query(a, "select * from tasks"), /permission denied/);
  const [item] = await query(
    a,
    "insert into planner_tasks(title,type,date,points) values('test','temporary',current_date,100) returning id",
  );
  assert.equal((await query(b, "select * from planner_tasks")).length, 0);
  await assert.rejects(apply(b, "task", item.id, "completed"), /no rows/);
  await assert.rejects(
    query(a, "update planner_profiles set total_points=900"),
    /permission denied/,
  );
  await assert.rejects(
    query(a, "update planner_tasks set status='completed'"),
    /permission denied/,
  );
  const key = randomUUID();
  await Promise.all(
    Array.from({ length: 20 }, (_, i) =>
      apply(a, "task", item.id, "completed", i < 10 ? key : randomUUID()),
    ),
  );
  const balance = async () =>
    (await query(a, "select total_points from planner_profiles"))[0]
      .total_points;
  assert.equal(await balance(), 100);
  assert.equal((await query(a, "select * from planner_ledger")).length, 11);
  await assert.rejects(apply(a, "task", item.id, "pending", key), /key reused/);
  const [r] = await query(a, "select id from planner_rewards where points=100");
  const attempts = await Promise.allSettled(
    Array.from({ length: 10 }, () => apply(a, "reward", r.id, "redeem")),
  );
  assert.equal(attempts.filter((x) => x.status === "fulfilled").length, 1);
  assert.equal(await balance(), 0);
  await assert.rejects(
    apply(a, "task", item.id, "delete"),
    /insufficient points/,
  );
  assert.equal(
    (await query(a, "select status from planner_tasks"))[0].status,
    "completed",
  );
  const [block] = await query(
    a,
    "insert into planner_blocks(title,date,start_time,end_time,points) values('test',current_date,'10:00','11:00',120) returning id",
  );
  await apply(a, "block", block.id, "completed");
  await apply(a, "task", item.id, "pending");
  assert.equal(await balance(), 20);
  assert.equal(
    Number(
      (await query(a, "select sum(delta) as total from planner_ledger"))[0]
        .total,
    ),
    20,
  );
  const migration = readFileSync("supabase/import_legacy.sql", "utf8").replace(
    "REPLACE_WITH_VERIFIED_OWNER_UUID",
    b,
  );
  await pool.query(migration);
  assert.equal(
    (await query(b, "select total_points from planner_profiles"))[0]
      .total_points,
    23,
  );
  assert.equal(
    (await query(b, "select parent_id from planner_notes where id='follow'"))[0]
      .parent_id,
    "old",
  );
  assert.equal((await query(a, "select * from planner_notes")).length, 0);
  await assert.rejects(
    query(
      a,
      "insert into planner_notes(content,date,emoji,parent_id) values('cross',current_date,'x','old')",
    ),
    /foreign key/,
  );
  console.log(
    "PASS: owner isolation, permissions, concurrent initialization, 20 completions, 10 redemptions, rollback and ledger reconciliation",
  );
} finally {
  await pool.end();
}
