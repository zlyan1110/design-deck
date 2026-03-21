alter table public.users
  add column if not exists interview_target_level text
    check (interview_target_level in ('junior', 'mid', 'senior', 'staff'));
