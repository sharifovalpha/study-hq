-- ---------------------------------------------------------------------------
-- Daily AI allowance for the rival-ai function.
-- Run this once in Supabase → SQL Editor. Safe to run again.
--
-- The table counts AI replies per person per day. Nobody can read or edit it
-- directly (Row Level Security with no policies). The only way to change it is
-- use_ai_credit(), which can only ADD one to YOUR OWN count – so the daily cap
-- can't be bypassed from the app.
-- ---------------------------------------------------------------------------

create table if not exists public.ai_usage (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  count int not null default 0,
  primary key (user_id, day)
);

alter table public.ai_usage enable row level security;

create or replace function public.use_ai_credit() returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  new_count int;
begin
  if auth.uid() is null then
    raise exception 'not logged in';
  end if;
  insert into ai_usage (user_id, day, count)
  values (auth.uid(), (now() at time zone 'Europe/London')::date, 1)
  on conflict (user_id, day) do update set count = ai_usage.count + 1
  returning count into new_count;
  return new_count;
end;
$$;

revoke all on function public.use_ai_credit() from public, anon;
grant execute on function public.use_ai_credit() to authenticated;
