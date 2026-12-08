-- Campaign Studio — Migration 003: Group Management (Add/Delete Groups & Join by Code)
-- Run this in Supabase SQL Editor after 001_initial_schema.sql and 002_rls_and_storage.sql

-- 1. Allow teachers/admins to delete their own classes/groups
drop policy if exists "Only class teacher/admin can delete classes" on public.classes;
create policy "Only class teacher/admin can delete classes"
  on public.classes for delete
  using (public.is_teacher_of_class(id));

-- 2. Allow teachers/admins to add students directly into classes they teach (e.g. moving between Group A & Group B)
drop policy if exists "Teachers can add members to own class" on public.class_memberships;
create policy "Teachers can add members to own class"
  on public.class_memberships for insert
  with check (
    user_id = auth.uid()
    or public.is_teacher_of_class(class_id)
  );

-- 3. Secure RPC allowing students to join a group strictly by its exact Join Code
--    (Students never need broad SELECT access to all classes in the school.)
create or replace function public.join_class_by_code(p_join_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_class record;
begin
  if v_user_id is null then
    return jsonb_build_object('ok', false, 'message', 'Please sign in first.');
  end if;

  select id, name, join_code
  into v_class
  from public.classes
  where upper(trim(join_code)) = upper(trim(p_join_code))
    and is_archived = false
  limit 1;

  if v_class.id is null then
    return jsonb_build_object('ok', false, 'message', 'No group found with that join code.');
  end if;

  insert into public.class_memberships (class_id, user_id)
  values (v_class.id, v_user_id)
  on conflict (class_id, user_id) do nothing;

  return jsonb_build_object(
    'ok', true,
    'classId', v_class.id,
    'className', v_class.name,
    'joinCode', v_class.join_code,
    'message', 'Joined ' || v_class.name || ' successfully.'
  );
end;
$$;

grant execute on function public.join_class_by_code(text) to authenticated;
