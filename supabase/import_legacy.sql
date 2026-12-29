-- Optional, run as the database owner AFTER signing in once. Back up first.
-- Replace the placeholder with the verified owner's UUID from Authentication > Users.
begin;
do $$
declare
  owner_id uuid := 'REPLACE_WITH_VERIFIED_OWNER_UUID';
  opening integer;
begin
  perform 1 from public.planner_profiles where id=owner_id for update;
  if not found then raise exception 'Sign in once before importing'; end if;
  if exists(select from public.planner_ledger where user_id=owner_id)
    or exists(select from public.planner_tasks where user_id=owner_id)
    or exists(select from public.planner_blocks where user_id=owner_id)
    or exists(select from public.planner_notes where user_id=owner_id) then
    raise exception 'Target account must be empty';
  end if;
  select total_points into strict opening from public.user_profile;
  insert into public.planner_tasks(user_id,id,title,type,status,points,date)
    select owner_id,id::text,title,type::text,status::text,points,date from public.tasks;
  insert into public.planner_blocks(user_id,id,title,status,points,date,category,start_time,end_time)
    select owner_id,id::text,title,status::text,points,date,category::text,start_time::time,end_time::time from public.time_blocks;
  insert into public.planner_notes(user_id,id,date,created_at,emoji,content,ai_response,parent_id,reflection_type,chat_history)
    select owner_id,id::text,date,created_at,emoji,content,
      coalesce(meta->>'ai_response',ai_response),meta->>'parent_id',coalesce(meta->>'reflection_type','daily'),meta->'chat_history'
    from (select *,case when ai_response like 'planner:conversation:v1:%'
      then substr(ai_response,length('planner:conversation:v1:')+1)::jsonb end meta from public.reflections) legacy;
  update public.planner_profiles set total_points=opening where id=owner_id;
  insert into public.planner_ledger(user_id,request_id,kind,item_id,action,delta,balance)
    values(owner_id,gen_random_uuid(),'profile',owner_id::text,'opening',opening,opening);
end $$;
commit;
