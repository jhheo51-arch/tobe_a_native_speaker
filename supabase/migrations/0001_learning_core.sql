-- Apply to a new, dedicated Supabase project. No raw audio is stored.
create table if not exists public.learner_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default '',
 level text not null default 'B1' check (level in ('A1','A2','B1','B2')),
 goal text not null default 'daily' check (goal in ('daily','work','travel','social','academic')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.practice_sessions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 topic_id text not null,
 mode text not null default 'conversation' check (mode in ('conversation','placement')),
 status text not null default 'started' check (status in ('started','completed','interrupted','failed')),
 started_at timestamptz not null default now(),
 ended_at timestamptz,
 check (ended_at is null or ended_at >= started_at)
);
create index if not exists practice_sessions_user_started on public.practice_sessions(user_id,started_at desc);
create table if not exists public.practice_turns (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 session_id uuid not null references public.practice_sessions(id) on delete cascade,
 client_event_id text not null check (char_length(client_event_id) between 1 and 100),
 user_transcript text not null,
 assistant_transcript text not null default '',
 timing jsonb not null default '{}'::jsonb,
 feedback jsonb,
 created_at timestamptz not null default now(),
 unique(user_id,client_event_id)
);
create index if not exists practice_turns_session_created on public.practice_turns(session_id,created_at);
create table if not exists public.review_targets (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 source_turn_id uuid references public.practice_turns(id) on delete set null,
 topic_id text not null,
 practice_text text not null,
 due_at timestamptz not null default now(),
 completed_at timestamptz,
 created_at timestamptz not null default now()
);
create index if not exists review_targets_due on public.review_targets(user_id,due_at) where completed_at is null;

alter table public.learner_profiles enable row level security;
alter table public.practice_sessions enable row level security;
alter table public.practice_turns enable row level security;
alter table public.review_targets enable row level security;

do $$ begin
 if not exists (select 1 from pg_policies where schemaname='public' and tablename='learner_profiles' and policyname='profiles_select') then create policy profiles_select on public.learner_profiles for select to authenticated using ((select auth.uid())=user_id); end if;
 if not exists (select 1 from pg_policies where schemaname='public' and tablename='learner_profiles' and policyname='profiles_insert') then create policy profiles_insert on public.learner_profiles for insert to authenticated with check ((select auth.uid())=user_id); end if;
 if not exists (select 1 from pg_policies where schemaname='public' and tablename='learner_profiles' and policyname='profiles_update') then create policy profiles_update on public.learner_profiles for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id); end if;
 if not exists (select 1 from pg_policies where schemaname='public' and tablename='practice_sessions' and policyname='sessions_select') then create policy sessions_select on public.practice_sessions for select to authenticated using ((select auth.uid())=user_id); end if;
 if not exists (select 1 from pg_policies where schemaname='public' and tablename='practice_sessions' and policyname='sessions_insert') then create policy sessions_insert on public.practice_sessions for insert to authenticated with check ((select auth.uid())=user_id); end if;
 if not exists (select 1 from pg_policies where schemaname='public' and tablename='practice_sessions' and policyname='sessions_update') then create policy sessions_update on public.practice_sessions for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id); end if;
 if not exists (select 1 from pg_policies where schemaname='public' and tablename='practice_turns' and policyname='turns_select') then create policy turns_select on public.practice_turns for select to authenticated using ((select auth.uid())=user_id); end if;
 if not exists (select 1 from pg_policies where schemaname='public' and tablename='review_targets' and policyname='targets_select') then create policy targets_select on public.review_targets for select to authenticated using ((select auth.uid())=user_id); end if;
 if not exists (select 1 from pg_policies where schemaname='public' and tablename='review_targets' and policyname='targets_insert') then create policy targets_insert on public.review_targets for insert to authenticated with check ((select auth.uid())=user_id); end if;
 if not exists (select 1 from pg_policies where schemaname='public' and tablename='review_targets' and policyname='targets_update') then create policy targets_update on public.review_targets for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id); end if;
 if not exists (select 1 from pg_policies where schemaname='public' and tablename='review_targets' and policyname='targets_delete') then create policy targets_delete on public.review_targets for delete to authenticated using ((select auth.uid())=user_id); end if;
end $$;

grant select,insert,update on public.learner_profiles to authenticated;
grant select,insert,update on public.practice_sessions to authenticated;
grant select on public.practice_turns to authenticated;
grant select,insert,update,delete on public.review_targets to authenticated;
