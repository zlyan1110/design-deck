# Database Schema

All tables live in Supabase PostgreSQL. Auth is handled by Supabase Auth (separate `auth.users` table managed by Supabase).

## Tables

### users

Extends Supabase auth.users with app-specific fields.

```sql
create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  auth_provider text, -- 'google', 'apple', 'github'
  role text not null default 'user' check (role in ('user', 'reviewer', 'admin')),
  goal_type text, -- 'interview_prep', 'skill_up', 'exploring'
  self_assessed_level text, -- 'beginner', 'basics', 'interview_ready', 'experienced'
  daily_target text default 'casual' check (daily_target in ('casual', 'regular', 'intense')),
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  total_xp integer not null default 0,
  current_level integer not null default 1,
  streak_last_date date,
  is_pro boolean not null default false,
  pro_granted_by text, -- who granted pro access (null = self-paid later)
  pro_expires_at timestamptz, -- null = no expiry (manual grant)
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now()
);
```

### user_profiles

Natural language AI profile + radar chart scores.

```sql
create table public.user_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade unique,
  profile_md text not null default '',
  radar_scores jsonb not null default '{}', -- {"caching": 45, "databases": 72, ...}
  last_updated timestamptz not null default now()
);
```

### domains

8 content domains.

```sql
create table public.domains (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  sort_order integer not null default 0
);
```

### topics

Topics within each domain.

```sql
create table public.topics (
  id uuid primary key default gen_random_uuid(),
  domain_id uuid not null references public.domains(id) on delete cascade,
  name text not null,
  knowledge_brief jsonb, -- structured brief from content pipeline
  difficulty_level text not null default 'mid' check (difficulty_level in ('beginner', 'mid', 'advanced')),
  created_at timestamptz not null default now()
);
```

### questions

All question types in a single table. `content` JSONB shape varies by `question_type`.

```sql
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  question_type text not null check (question_type in ('concept', 'duel', 'ordering', 'matching', 'mcq', 'wireup', 'failure')),
  level_tag text not null default 'mid' check (level_tag in ('universal', 'mid', 'senior')),
  content jsonb not null, -- type-specific structure (see data/ JSONs for examples)
  hints jsonb not null default '[]', -- array of 3 hint strings
  is_active boolean not null default true,
  avg_accuracy float,
  avg_time_ms float,
  created_at timestamptz not null default now()
);
```

### sessions

Each completed practice session.

```sql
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
```

### session_answers

Individual answers within a session.

```sql
create table public.session_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  question_id uuid not null references public.questions(id),
  question_order integer not null,
  is_correct boolean not null,
  hints_used integer not null default 0,
  time_spent_ms integer,
  user_answer text, -- for free response (design lab)
  answered_at timestamptz not null default now()
);
```

### user_topic_progress

Spaced repetition state per user per topic.

```sql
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
```

### user_plans

Personalized training plans. The one active plan per user drives session question
selection (see `lib/session-engine/select.ts` + `plan.ts`). Migration `006_user_plans.sql`.

```sql
create table public.user_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  template text not null default 'balanced'
    check (template in ('faang_sprint', 'breadth_explore', 'weak_spots', 'balanced', 'custom')),
  target_company text,
  target_role text,
  target_level text check (target_level in ('junior', 'mid', 'senior', 'staff')),
  interview_date date,
  focus_domain_slugs text[] not null default '{}', -- weights selection toward these domains
  weak_area_mode boolean not null default false,   -- heavily prioritize low-mastery topics
  skip_mastered boolean not null default false,
  mastered_threshold integer not null default 85 check (mastered_threshold between 50 and 100),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- At most one active plan per user
create unique index idx_user_plans_one_active on public.user_plans(user_id) where is_active = true;
```

RLS: owner-only (select/insert/update/delete where `auth.uid() = user_id`).

### weekly_reports

AI-generated weekly learning reports.

```sql
create table public.weekly_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  week_start date not null,
  report_md text not null default '',
  stats jsonb not null default '{}',
  generated_at timestamptz not null default now()
);
```

### question_feedback

Lightweight thumbs up/down from all users (10% sampling).

```sql
create table public.question_feedback (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  feedback text not null check (feedback in ('thumbs_up', 'thumbs_down')),
  reason text check (reason in ('answer_incorrect', 'question_confusing', 'too_easy', 'too_hard', 'not_relevant')),
  created_at timestamptz not null default now()
);
```

### question_reviews

Detailed reviews from reviewer-role users.

```sql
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
```

## Row Level Security

Enable RLS on all tables. Policies:
- Users can only read/write their own data (sessions, answers, profiles, progress)
- Questions and domains/topics are readable by all authenticated users
- question_feedback: users can insert their own, read is admin-only
- question_reviews: reviewers can insert, read is admin-only
- users table: users can read/update their own row only

## Indexes

```sql
create index idx_questions_topic on questions(topic_id);
create index idx_questions_type on questions(question_type);
create index idx_questions_active on questions(is_active) where is_active = true;
create index idx_sessions_user on sessions(user_id);
create index idx_session_answers_session on session_answers(session_id);
create index idx_user_topic_progress_review on user_topic_progress(user_id, next_review_date);
create index idx_question_feedback_question on question_feedback(question_id);
```
