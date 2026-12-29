begin;
-- Quarantine the original single-user tables. No row is assigned to a new user automatically.
do $$
declare t text;
begin
  foreach t in array array['tasks','time_blocks','user_profile','reflections'] loop
    if to_regclass('public.'||t) is not null then
      execute format('alter table public.%I enable row level security', t);
      execute format('revoke all on table public.%I from public, anon, authenticated', t);
    end if;
  end loop;
end $$;

create table public.planner_profiles (
  id uuid primary key references auth.users on delete cascade default auth.uid(),
  total_points integer not null default 0 check(total_points >= 0)
);
create table public.planner_tasks (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text default gen_random_uuid()::text,
  title text not null check(length(btrim(title)) between 1 and 100),
  type text not null check(type in ('short-term','long-term','temporary')),
  date date not null, due_date date,
  status text not null default 'pending' check(status in ('completed','pending')),
  points integer not null check(points between 1 and 9999),
  primary key(user_id,id)
);
create index planner_tasks_date on public.planner_tasks(user_id,date);
create table public.planner_blocks (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text default gen_random_uuid()::text,
  title text not null check(length(btrim(title)) between 1 and 100),
  date date not null, category text, start_time time not null, end_time time not null,
  check (start_time<end_time),
  status text not null default 'pending' check(status in ('completed','pending')),
  points integer not null check(points between 1 and 9999),
  primary key(user_id,id)
);
create index planner_blocks_date on public.planner_blocks(user_id,date);
create table public.planner_notes (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text default gen_random_uuid()::text, parent_id text,
  date date not null, created_at timestamptz not null default now(),
  content text not null, emoji text not null, ai_response text,
  chat_history jsonb check(jsonb_typeof(chat_history)='array'),
  reflection_type text not null default 'daily' check(reflection_type in ('daily','weekly','follow_up')),
  primary key(user_id,id),
  foreign key(user_id,parent_id) references public.planner_notes(user_id,id) on delete cascade
);
create index planner_notes_date on public.planner_notes(user_id,date desc,created_at desc);
create table public.planner_rewards (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text default gen_random_uuid()::text, name text not null check(length(btrim(name)) between 1 and 100),
  points integer not null check(points between 1 and 9999),primary key(user_id,id)
);
create table public.planner_ledger (
  user_id uuid not null references auth.users on delete cascade,
  request_id uuid not null, kind text not null, item_id text not null,
  action text not null, delta integer not null, balance integer not null check(balance>=0),
  created_at timestamptz not null default now(), primary key(user_id,request_id)
);
do $$
declare t text;
begin
  foreach t in array array['planner_profiles','planner_tasks','planner_blocks','planner_notes','planner_rewards','planner_ledger'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on table public.%I from public, anon, authenticated',t);
    execute format('grant select on table public.%I to authenticated',t);
    execute format('create policy owned on public.%I to authenticated using (%I = (select auth.uid())) with check (%I = (select auth.uid()))',
      t,case when t='planner_profiles' then 'id' else 'user_id' end,case when t='planner_profiles' then 'id' else 'user_id' end);
  end loop;
end $$;
grant insert(title,type,date,due_date,points),update(title,type,due_date) on public.planner_tasks to authenticated;
grant insert(title,date,category,start_time,end_time,points) on public.planner_blocks to authenticated;
grant insert(date,content,emoji,ai_response,parent_id,reflection_type,chat_history),delete on public.planner_notes to authenticated;
grant insert(name,points),delete on public.planner_rewards to authenticated;

create function public.planner_init() returns void
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
  if u is null then raise exception 'sign in required'; end if;
  insert into public.planner_profiles(id) values(u) on conflict do nothing;
  if found then
    insert into public.planner_rewards(user_id,name,points) values
      (u,'看一部电影',500),(u,'买一杯喜欢的咖啡',200),(u,'给自己半小时自由时间',100);
  end if;
end $$;

-- Serialize operations per owner, then read the authoritative status and price.
create function public.planner_apply(p_kind text,p_id text,p_action text,p_request uuid)
returns integer language plpgsql security definer set search_path='' as $$
declare
  u uuid:=auth.uid(); balance_now integer; price integer; old_status text;
  change_by integer:=0; target text; prior public.planner_ledger%rowtype;
begin
  select total_points into strict balance_now from public.planner_profiles where id=u for update;
  select * into prior from public.planner_ledger where user_id=u and request_id=p_request;
  if found then
    if (prior.kind,prior.item_id,prior.action) is distinct from (p_kind,p_id,p_action) then
      raise exception 'request key reused';
    end if;
    return balance_now;
  end if;
  if p_kind='reward' and p_action='redeem' then
    select points into strict price from public.planner_rewards where user_id=u and id=p_id for update;
    change_by:=-price;
  elsif p_kind in ('task','block') and p_action in ('completed','pending','delete') then
    target:=case p_kind when 'task' then 'planner_tasks' else 'planner_blocks' end;
    execute format('select points,status from public.%I where user_id=$1 and id=$2 for update',target)
      into strict price,old_status using u,p_id;
    change_by:=case when p_action='completed' then price else 0 end -
               case when old_status='completed' then price else 0 end;
    if p_action='delete' then
      execute format('delete from public.%I where user_id=$1 and id=$2',target) using u,p_id;
    else
      execute format('update public.%I set status=$3 where user_id=$1 and id=$2',target) using u,p_id,p_action;
    end if;
  else raise exception 'invalid operation';
  end if;
  balance_now:=balance_now+change_by;
  if balance_now<0 then raise exception 'insufficient points'; end if;
  update public.planner_profiles set total_points=balance_now where id=u;
  insert into public.planner_ledger(user_id,request_id,kind,item_id,action,delta,balance)
    values(u,p_request,p_kind,p_id,p_action,change_by,balance_now);
  return balance_now;
end $$;
revoke execute on function public.planner_init(),public.planner_apply(text,text,text,uuid) from public,anon;
grant execute on function public.planner_init(),public.planner_apply(text,text,text,uuid) to authenticated;
commit;
