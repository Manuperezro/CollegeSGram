-- Campaign Studio — Migration 005: Auto-Create Profiles Trigger & Non-Recursive Role RLS
-- Run this in Supabase SQL Editor.
-- Fixes empty public.profiles table by:
--   1) Fixing self-referencing UPDATE policy on public.profiles
--   2) Automatically creating a public.profiles row whenever any user signs up in auth.users
--   3) Backfilling all existing auth.users into public.profiles

-- 1. Safe non-recursive helper to read current user's role
create or replace function public.get_my_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() limit 1;
$$;

drop policy if exists "Users can update own profile without changing role" on public.profiles;
create policy "Users can update own profile without changing role"
  on public.profiles for update
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = coalesce(public.get_my_role(), 'student')
  );

-- 2. Trigger function: auto-create profile row for every new Supabase Auth user
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
      nullif(trim(new.raw_user_meta_data->>'username'), ''),
      split_part(new.email, '@', 1)
    ),
    'student'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 3. Backfill any existing auth.users who do not have a row in public.profiles yet
insert into public.profiles (id, full_name, role)
select
  id,
  coalesce(
    nullif(trim(raw_user_meta_data->>'full_name'), ''),
    nullif(trim(raw_user_meta_data->>'username'), ''),
    split_part(email, '@', 1)
  ),
  'student'
from auth.users
on conflict (id) do nothing;
