-- DesignDeck MVP Schema
-- Run this in Supabase SQL Editor or via CLI: supabase db push

-- ============================================================
-- TABLES
-- ============================================================

create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  auth_provider text,
  role text not null default 'user' check (role in ('user', 'reviewer', 'admin')),
  goal_type text,
  self_assessed_level text,
  daily_target text default 'casual' check (daily_target in ('casual', 'regular', 'intense')),
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  total_xp integer not null default 0,
  current_level integer not null default 1,
  streak_last_date date,
  is_pro boolean not null default false,
  pro_granted_by text,
  pro_expires_at timestamptz,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.user_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade unique,
  profile_md text not null default '',
  radar_scores jsonb not null default '{}',
  last_updated timestamptz not null default now()
);

create table public.domains (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  sort_order integer not null default 0
);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  domain_id uuid not null references public.domains(id) on delete cascade,
  name text not null,
  knowledge_brief jsonb,
  difficulty_level text not null default 'mid' check (difficulty_level in ('beginner', 'mid', 'advanced')),
  created_at timestamptz not null default now()
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  question_type text not null check (question_type in ('concept', 'duel', 'ordering', 'matching', 'mcq')),
  level_tag text not null default 'mid' check (level_tag in ('universal', 'mid', 'senior')),
  content jsonb not null,
  hints jsonb not null default '[]',
  is_active boolean not null default true,
  avg_accuracy float,
  avg_time_ms float,
  created_at timestamptz not null default now()
);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  questions_total integer not null default 8,
  questions_correct integer not null default 0,
  xp_earned integer not null default 0,
  session_type text not null default 'daily' check (session_type in ('daily', 'diagnostic', 'design_lab')),
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

create table public.session_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  question_id uuid not null references public.questions(id),
  question_order integer not null,
  is_correct boolean not null,
  hints_used integer not null default 0,
  time_spent_ms integer,
  user_answer text,
  answered_at timestamptz not null default now()
);

create table public.user_topic_progress (
  user_id uuid not null references public.users(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  mastery_score integer not null default 0 check (mastery_score >= 0 and mastery_score <= 100),
  interval_days float not null default 1.0,
  next_review_date date not null default current_date + 1,
  times_reviewed integer not null default 0,
  last_reviewed_at timestamptz,
  primary key (user_id, topic_id)
);

create table public.weekly_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  week_start date not null,
  report_md text not null default '',
  stats jsonb not null default '{}',
  generated_at timestamptz not null default now()
);

create table public.question_feedback (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  feedback text not null check (feedback in ('thumbs_up', 'thumbs_down')),
  reason text check (reason in ('answer_incorrect', 'question_confusing', 'too_easy', 'too_hard', 'not_relevant')),
  created_at timestamptz not null default now()
);

create table public.question_reviews (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  reviewer_id uuid not null references public.users(id) on delete cascade,
  clarity_score integer not null check (clarity_score between 1 and 5),
  answer_correct text not null check (answer_correct in ('yes', 'no', 'unsure')),
  difficulty_rating text not null check (difficulty_rating in ('too_easy', 'about_right', 'too_hard')),
  explanation_score integer not null check (explanation_score between 1 and 5),
  comment text,
  flagged boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================
-- INDEXES
-- ============================================================

create index idx_questions_topic on questions(topic_id);
create index idx_questions_type on questions(question_type);
create index idx_questions_active on questions(is_active) where is_active = true;
create index idx_sessions_user on sessions(user_id);
create index idx_session_answers_session on session_answers(session_id);
create index idx_user_topic_progress_review on user_topic_progress(user_id, next_review_date);
create index idx_question_feedback_question on question_feedback(question_id);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.users enable row level security;
alter table public.user_profiles enable row level security;
alter table public.domains enable row level security;
alter table public.topics enable row level security;
alter table public.questions enable row level security;
alter table public.sessions enable row level security;
alter table public.session_answers enable row level security;
alter table public.user_topic_progress enable row level security;
alter table public.weekly_reports enable row level security;
alter table public.question_feedback enable row level security;
alter table public.question_reviews enable row level security;

-- Users: read/update own row
create policy "users_select_own" on public.users for select using (auth.uid() = id);
create policy "users_update_own" on public.users for update using (auth.uid() = id);
create policy "users_insert_own" on public.users for insert with check (auth.uid() = id);

-- User profiles: own data only
create policy "profiles_select_own" on public.user_profiles for select using (auth.uid() = user_id);
create policy "profiles_upsert_own" on public.user_profiles for insert with check (auth.uid() = user_id);
create policy "profiles_update_own" on public.user_profiles for update using (auth.uid() = user_id);

-- Domains & topics: readable by all authenticated users
create policy "domains_select_all" on public.domains for select using (auth.role() = 'authenticated');
create policy "topics_select_all" on public.topics for select using (auth.role() = 'authenticated');

-- Questions: readable by all authenticated users
create policy "questions_select_all" on public.questions for select using (auth.role() = 'authenticated');

-- Sessions: own data only
create policy "sessions_select_own" on public.sessions for select using (auth.uid() = user_id);
create policy "sessions_insert_own" on public.sessions for insert with check (auth.uid() = user_id);
create policy "sessions_update_own" on public.sessions for update using (auth.uid() = user_id);

-- Session answers: own data only
create policy "answers_select_own" on public.session_answers for select
  using (session_id in (select id from public.sessions where user_id = auth.uid()));
create policy "answers_insert_own" on public.session_answers for insert
  with check (session_id in (select id from public.sessions where user_id = auth.uid()));

-- User topic progress: own data only
create policy "progress_select_own" on public.user_topic_progress for select using (auth.uid() = user_id);
create policy "progress_upsert_own" on public.user_topic_progress for insert with check (auth.uid() = user_id);
create policy "progress_update_own" on public.user_topic_progress for update using (auth.uid() = user_id);

-- Weekly reports: own data only
create policy "reports_select_own" on public.weekly_reports for select using (auth.uid() = user_id);

-- Question feedback: users insert own, no read (admin uses dashboard)
create policy "feedback_insert_own" on public.question_feedback for insert with check (auth.uid() = user_id);

-- Question reviews: reviewers insert own
create policy "reviews_insert_own" on public.question_reviews for insert
  with check (
    auth.uid() = reviewer_id
    and exists (select 1 from public.users where id = auth.uid() and role in ('reviewer', 'admin'))
  );

-- ============================================================
-- AUTO-CREATE USER PROFILE ON SIGNUP
-- ============================================================

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, email, auth_provider)
  values (
    new.id,
    new.email,
    new.raw_app_meta_data->>'provider'
  );
  insert into public.user_profiles (user_id)
  values (new.id);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
