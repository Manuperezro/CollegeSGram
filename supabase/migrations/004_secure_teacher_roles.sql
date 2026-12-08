-- Campaign Studio — Migration 004: Secure Teacher Role Verification & Anti-Escalation RLS
-- Run this in Supabase SQL Editor after migrations 001, 002 and 003.
-- Change the teacher access code below to any private code you prefer!

-- 1. Private server-side settings table (RLS enabled with NO public SELECT policy so students cannot read it)
create table if not exists public.app_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

alter table public.app_settings enable row level security;

-- Store your private Teacher Access Code here (change 'BRISTOL-STAFF-26' to your own secret staff code anytime)
insert into public.app_settings (key, value)
values ('teacher_signup_code', 'BRISTOL-STAFF-26')
on conflict (key) do nothing;

-- 2. Lock down profiles INSERT & UPDATE policies so students can NEVER self-assign 'teacher' or 'admin'
drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own student profile only"
  on public.profiles for insert
  with check (
    id = auth.uid()
    and role = 'student'
  );

drop policy if exists "Users can update own profile (excluding role escalation)" on public.profiles;
create policy "Users can update own profile without changing role"
  on public.profiles for update
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

-- 3. Server-side RPC to grant teacher role ONLY when the secret Teacher Access Code matches
create or replace function public.claim_teacher_role(p_teacher_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_expected text;
begin
  if v_user_id is null then
    return jsonb_build_object('ok', false, 'message', 'Please sign in first.');
  end if;

  select value into v_expected
  from public.app_settings
  where key = 'teacher_signup_code'
  limit 1;

  if v_expected is null or trim(coalesce(p_teacher_code, '')) <> trim(v_expected) then
    return jsonb_build_object('ok', false, 'message', 'Invalid Teacher Access Code. Contact your course leader.');
  end if;

  update public.profiles
  set role = 'teacher', updated_at = now()
  where id = v_user_id;

  return jsonb_build_object('ok', true, 'message', 'Teacher access verified.');
end;
$$;

grant execute on function public.claim_teacher_role(text) to authenticated;
