-- Campaign Studio — Migration 006: Fix Infinite Recursion in profiles SELECT RLS
-- Run this in Supabase SQL Editor.
-- Eliminates recursive RLS between profiles <-> classes <-> class_memberships
-- and adds a clean get_my_profile() RPC.

-- 1. Non-recursive SECURITY DEFINER helper to check if current user shares a class or teaches target user
create or replace function public.can_view_profile(p_target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    p_target_user_id = auth.uid()
    or exists (
      select 1
      from public.class_memberships cm1
      join public.class_memberships cm2 on cm1.class_id = cm2.class_id
      where cm1.user_id = auth.uid()
        and cm2.user_id = p_target_user_id
    )
    or exists (
      select 1
      from public.classes c
      join public.class_memberships cm on cm.class_id = c.id
      where c.teacher_id = auth.uid()
        and cm.user_id = p_target_user_id
    )
    or exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.role = 'admin'
    );
$$;

-- 2. Replace the recursive SELECT policy on public.profiles
drop policy if exists "Users can view own profile and classmates" on public.profiles;
drop policy if exists "Users can view own and class profiles" on public.profiles;

create policy "Users can view own and class profiles"
  on public.profiles for select
  using (public.can_view_profile(id));

-- 3. Direct RPC to fetch the signed-in user's authoritative profile row
create or replace function public.get_my_profile()
returns table (id uuid, full_name text, role text)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.full_name, p.role
  from public.profiles p
  where p.id = auth.uid()
  limit 1;
$$;

grant execute on function public.get_my_profile() to authenticated;
