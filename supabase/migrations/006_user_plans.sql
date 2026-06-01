-- Personalized training plans. One active plan per user drives session question
-- selection (focus domains, weak-area emphasis, mastered-topic skipping,
-- interview-date pacing). See lib/session-engine/select.ts.

create table public.user_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  template text not null default 'balanced'
    check (template in ('faang_sprint', 'breadth_explore', 'weak_spots', 'balanced', 'custom')),
  target_company text,
  target_role text,
  target_level text check (target_level in ('junior', 'mid', 'senior', 'staff')),
  interview_date date,
  focus_domain_slugs text[] not null default '{}',
  weak_area_mode boolean not null default false,
  skip_mastered boolean not null default false,
  mastered_threshold integer not null default 85 check (mastered_threshold between 50 and 100),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- At most one active plan per user.
create unique index idx_user_plans_one_active on public.user_plans(user_id) where is_active = true;
create index idx_user_plans_user on public.user_plans(user_id);

alter table public.user_plans enable row level security;

create policy "plans_select_own" on public.user_plans for select using (auth.uid() = user_id);
create policy "plans_insert_own" on public.user_plans for insert with check (auth.uid() = user_id);
create policy "plans_update_own" on public.user_plans for update using (auth.uid() = user_id);
create policy "plans_delete_own" on public.user_plans for delete using (auth.uid() = user_id);
