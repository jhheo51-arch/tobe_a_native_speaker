-- Normalize the legacy anonymous end-time check under an explicit name.
-- The check's behavior is preserved; unknown checks remain untouched.
do $$
declare legacy_check text;
begin
 select pg_get_constraintdef(c.oid) into legacy_check
 from pg_constraint c
 where c.conrelid='public.practice_sessions'::regclass
   and c.conname='practice_sessions_check'
   and c.contype='c';
 if legacy_check is not null
   and position('ended_at IS NULL' in legacy_check)>0
   and position('ended_at >= started_at' in legacy_check)>0
   and position('mode' in lower(legacy_check))=0 then
  alter table public.practice_sessions drop constraint practice_sessions_check;
 end if;
end $$;

alter table public.practice_sessions drop constraint if exists practice_sessions_end_time_check;
alter table public.practice_sessions
 add constraint practice_sessions_end_time_check
 check (ended_at is null or ended_at >= started_at);
