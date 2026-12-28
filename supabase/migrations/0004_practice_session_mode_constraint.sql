-- Repair legacy session mode constraints without weakening unrelated checks.
-- Older schemas sometimes named the mode constraint practice_sessions_check.
do $$
declare legacy_check text;
begin
 select pg_get_constraintdef(c.oid) into legacy_check
 from pg_constraint c
 where c.conrelid='public.practice_sessions'::regclass
   and c.conname='practice_sessions_check'
   and c.contype='c';
 if legacy_check is not null and position('mode' in lower(legacy_check))>0 then
  alter table public.practice_sessions drop constraint practice_sessions_check;
 end if;
end $$;

alter table public.practice_sessions drop constraint if exists practice_sessions_mode_check;
alter table public.practice_sessions drop constraint if exists practice_sessions_end_time_check;

alter table public.practice_sessions
 add constraint practice_sessions_mode_check
 check (mode in ('conversation','placement','toeic'));

alter table public.practice_sessions
 add constraint practice_sessions_end_time_check
 check (ended_at is null or ended_at >= started_at);
