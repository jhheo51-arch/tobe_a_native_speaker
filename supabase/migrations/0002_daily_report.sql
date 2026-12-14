-- Run only in the dedicated learning project after 0001_learning_core.sql.
alter table public.practice_sessions add column if not exists daily_report jsonb;
alter table public.practice_turns alter column feedback drop not null;
