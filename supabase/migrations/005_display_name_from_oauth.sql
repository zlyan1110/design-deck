-- Update handle_new_user trigger to populate display_name from OAuth provider metadata.
-- Google: full_name. GitHub: name (real name, may be empty) → user_name (GitHub username).
-- Also backfills existing users who have display_name = null.

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, email, auth_provider, display_name)
  values (
    new.id,
    new.email,
    new.raw_app_meta_data->>'provider',
    coalesce(
      nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
      nullif(trim(new.raw_user_meta_data->>'name'), ''),
      nullif(trim(new.raw_user_meta_data->>'user_name'), '')
    )
  );
  insert into public.user_profiles (user_id)
  values (new.id);
  return new;
end;
$$ language plpgsql security definer;

-- Backfill existing users who have no display_name yet
update public.users u
set display_name = coalesce(
  nullif(trim(au.raw_user_meta_data->>'full_name'), ''),
  nullif(trim(au.raw_user_meta_data->>'name'), ''),
  nullif(trim(au.raw_user_meta_data->>'user_name'), '')
)
from auth.users au
where u.id = au.id
  and u.display_name is null;
