-- Campaign Studio — Migration 007: Allow Teachers to View Unassigned Student Profiles
-- Run this in Supabase SQL Editor.
-- Allows teachers to see newly registered students who have not entered a Group Join Code yet,
-- so teachers can assign them directly into Group A or Group B from the Teacher Hub.
-- Students remain strictly isolated to their own class.

create or replace function public.can_view_profile(p_target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    p_target_user_id = auth.uid()
    -- Students can view classmates in the same class
    or exists (
      select 1
      from public.class_memberships cm1
      join public.class_memberships cm2 on cm1.class_id = cm2.class_id
      where cm1.user_id = auth.uid()
        and cm2.user_id = p_target_user_id
    )
    -- Teachers and admins can view all registered student profiles (including unassigned students)
    or exists (
      select 1
      from public.profiles viewer
      where viewer.id = auth.uid()
        and viewer.role in ('teacher', 'admin')
    );
$$;
