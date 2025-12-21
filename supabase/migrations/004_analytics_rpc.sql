-- Migration: 004_analytics_rpc
-- Description: RPC functions for analytics aggregation.

-- Function: get_class_progress
-- Returns: Top level stats for each student in a class.
create or replace function get_class_progress(p_class_id uuid)
returns table (
  user_id uuid,
  username text,
  avatar_url text,
  xp_total bigint,
  streak_current int,
  cards_due_count bigint
)
language plpgsql
security definer -- Needed to access data based on RLS but strictly controlled logic? 
-- Actually, let's use security invoker to respect RLS of the caller (Teacher).
-- If Teacher calls this, they should only see students they are allowed to see.
security invoker
as $$
begin
  return query
  select 
    p.id as user_id,
    p.username,
    p.avatar_url,
    p.xp_total,
    p.streak_current,
    (
      select count(*) 
      from study_progress sp 
      where sp.user_id = cm.user_id 
      and sp.next_review_at <= now()
    ) as cards_due_count
  from class_members cm
  join profiles p on p.id = cm.user_id
  where cm.class_id = p_class_id;
end;
$$;
