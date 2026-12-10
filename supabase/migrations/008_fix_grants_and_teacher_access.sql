-- Campaign Studio — Migration 008: Fix Table Grants & Teacher Access (Run as `postgres` in SQL Editor)
-- Fixes "permission denied for table ..." errors and ensures teachers can:
--   1) Create & delete groups (Group A / Group B)
--   2) See ALL registered students (including unassigned students not yet in a group)
--   3) Assign/move students across groups

-- 1. Ensure `authenticated` role has table-level SQL permissions (Row Level Security still enforces every rule)
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- 2. Clean SECURITY DEFINER helper to check teacher/admin status without RLS friction
create or replace function public.is_teacher_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role in ('teacher', 'admin')
  );
$$;

grant execute on function public.is_teacher_or_admin() to authenticated;

-- 3. Fix classes INSERT / SELECT / UPDATE / DELETE policies using non-recursive helpers
drop policy if exists "Only teachers/admins can create classes" on public.classes;
create policy "Only teachers/admins can create classes"
  on public.classes for insert
  with check (
    public.is_teacher_or_admin()
    and teacher_id = auth.uid()
  );

drop policy if exists "Class members and teachers can view classes" on public.classes;
create policy "Class members and teachers can view classes"
  on public.classes for select
  using (
    teacher_id = auth.uid()
    or public.is_teacher_or_admin()
    or public.is_member_of_class(id)
  );

-- 4. Allow teachers/admins to view ALL profiles (so newly registered students appear immediately in Teacher Hub)
create or replace function public.can_view_profile(p_target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    p_target_user_id = auth.uid()
    or public.is_teacher_or_admin()
    or exists (
      select 1
      from public.class_memberships cm1
      join public.class_memberships cm2 on cm1.class_id = cm2.class_id
      where cm1.user_id = auth.uid()
        and cm2.user_id = p_target_user_id
    );
$$;

grant execute on function public.can_view_profile(uuid) to authenticated;

drop policy if exists "Users can view own profile and classmates" on public.profiles;
drop policy if exists "Users can view own and class profiles" on public.profiles;
create policy "Users can view own and class profiles"
  on public.profiles for select
  using (public.can_view_profile(id));

-- 5. Backfill any auth.users missing from public.profiles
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

-- 6. Diagnostic check: shows all registered users & roles so you can verify your teacher + 2 students immediately
select id, full_name, role, created_at
from public.profiles
order by role desc, full_name asc;
