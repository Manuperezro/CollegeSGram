-- Campaign Studio — Initial Database Schema (UK Level 3 BTEC Unit 8 Simulator)
-- Run via Supabase SQL Editor or `supabase db push`

create extension if not exists "pgcrypto";

-- 1. User Profiles & Roles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('student', 'teacher', 'admin')) default 'student',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Classes & Class Join Codes
create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  academic_year text not null default '2026/27',
  unit_label text not null default 'Unit 8: Social Media in Business (Assignment 2)',
  join_code text not null unique,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3. Class Memberships
create table if not exists public.class_memberships (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  unique (class_id, user_id)
);

-- 4. Café Profiles (linked to Unit 15 Website Development)
create table if not exists public.cafe_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  class_id uuid references public.classes(id) on delete set null,
  cafe_name text not null,
  logo_url text,
  description text not null default '',
  primary_colour text not null default '#B85D3B',
  accent_colour text not null default '#1E2D45',
  website_url text not null default '',
  location text not null default '',
  products_services jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Campaigns
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  cafe_profile_id uuid not null references public.cafe_profiles(id) on delete cascade,
  title text not null,
  start_date date not null,
  end_date date not null,
  business_requirements text not null default '',
  campaign_purpose text not null default '',
  purpose_justification text not null default '',
  platform_strategy jsonb not null default '[]'::jsonb,
  keywords jsonb not null default '[]'::jsonb,
  hashtags jsonb not null default '[]'::jsonb,
  keyword_justification text not null default '',
  responsibilities_timescales text not null default '',
  legal_ethical_considerations text not null default '',
  risks_and_mitigations jsonb not null default '[]'::jsonb,
  unit15_website_links text not null default '',
  analytics_interpretation text not null default '',
  current_version_label text not null default 'Initial plan',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Campaign Objectives & Measurable Targets
create table if not exists public.campaign_objectives (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  primary_objective text not null,
  objective_justification text not null default '',
  targets jsonb not null default '[]'::jsonb, -- [{ metric, label, targetValue, rationale }]
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. Target Audiences
create table if not exists public.target_audiences (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  age_range text not null default '',
  location text not null default '',
  interests text not null default '',
  needs text not null default '',
  online_behaviour text not null default '',
  audience_justification text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. Content Calendar Entries & Posts
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  sort_order integer not null default 0,
  platform text not null check (platform in ('snapgrid', 'townsquare', 'clippulse', 'streamreel')),
  format text not null check (format in ('text', 'image', 'video', 'story', 'poll', 'quiz', 'link')),
  status text not null check (status in ('draft', 'scheduled', 'published')) default 'draft',
  caption text not null default '',
  media_url text,
  media_alt text default '',
  hashtags jsonb not null default '[]'::jsonb,
  keywords jsonb not null default '[]'::jsonb,
  website_link text default '',
  call_to_action text default '',
  intended_audience text default '',
  planned_at timestamptz not null default now(),
  business_purpose text not null check (business_purpose in ('information', 'promotion', 'humour', 'special_offer', 'customer_service')) default 'promotion',
  poll_question text,
  poll_options jsonb default '[]'::jsonb,
  is_hidden_by_teacher boolean not null default false,
  moderation_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 9. Post Media Assets (uploaded to protected Supabase Storage bucket)
create table if not exists public.post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.posts(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null,
  mime_type text not null,
  alt_text text not null default '',
  created_at timestamptz not null default now()
);

-- 10. Simulated Analytics (deterministic engine outputs, clearly marked as simulated)
create table if not exists public.simulated_analytics (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null unique references public.posts(id) on delete cascade,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  is_simulated boolean not null default true,
  seed_key text not null,
  estimated_reach integer not null default 0,
  estimated_views integer not null default 0,
  likes integer not null default 0,
  comments integer not null default 0,
  shares integer not null default 0,
  website_clicks integer not null default 0,
  engagement_rate numeric(5,2) not null default 0,
  factor_breakdown jsonb not null default '{}'::jsonb,
  calculated_at timestamptz not null default now()
);

-- 11. Classmate Likes
create table if not exists public.post_likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

-- 12. Classmate Comments & Moderation
create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  is_reported boolean not null default false,
  report_reason text,
  is_hidden_by_teacher boolean not null default false,
  created_at timestamptz not null default now()
);

-- 13. Poll Votes (Classmate interaction)
create table if not exists public.poll_votes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  option_index integer not null,
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

-- 14. Structured Peer Feedback
create table if not exists public.peer_feedback (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  suits_audience boolean not null,
  suits_objective boolean not null,
  strength_note text not null,
  suggestion_note text not null,
  is_hidden_by_teacher boolean not null default false,
  created_at timestamptz not null default now()
);

-- 15. AI Campaign Coach Feedback & Student Decision History
create table if not exists public.ai_feedback (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  post_id uuid references public.posts(id) on delete set null,
  source_mode text not null check (source_mode in ('gemini', 'demo')) default 'demo',
  criterion_tag text not null,
  focus_area text not null,
  strengths text not null,
  gaps_or_issues text not null,
  alignment_explanation text not null,
  improvements jsonb not null default '[]'::jsonb,
  reflective_question text not null,
  legal_ethical_note text not null default '',
  student_decision text not null check (student_decision in ('pending', 'accepted', 'adapted', 'not_used')) default 'pending',
  student_explanation text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 16. Campaign Versions (Snapshots over time)
create table if not exists public.campaign_versions (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  version_number integer not null,
  stage_label text not null check (stage_label in (
    'Initial plan',
    'Reviewed plan',
    'First content version',
    'Improved content version',
    'Final campaign'
  )),
  summary_of_changes text not null default '',
  snapshot jsonb not null default '{}'::jsonb,
  simulated_totals jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 17. SEO Planning & Real Ranking Evidence
create table if not exists public.seo_records (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null unique references public.campaigns(id) on delete cascade,
  target_keywords jsonb not null default '[]'::jsonb,
  planned_improvements text not null default '',
  real_ranking_evidence jsonb not null default '[]'::jsonb, -- [{ dateChecked, query, searchEngine, observedPosition, notes }]
  updated_at timestamptz not null default now()
);

-- 18. Student Reflections (Student-authored only)
create table if not exists public.reflections (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null unique references public.campaigns(id) on delete cascade,
  feedback_received text not null default '',
  changes_made text not null default '',
  not_changed_and_why text not null default '',
  what_worked_and_not text not null default '',
  targets_met_analysis text not null default '',
  audience_match_analysis text not null default '',
  do_differently_next_time text not null default '',
  responsibility_creativity_self_mgmt text not null default '',
  updated_at timestamptz not null default now()
);

-- 19. Report Generation Records
create table if not exists public.report_records (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  format text not null check (format in ('docx', 'pdf')),
  version_label text not null,
  generated_at timestamptz not null default now()
);

-- Helpful indexes
create index if not exists idx_class_memberships_user on public.class_memberships(user_id);
create index if not exists idx_class_memberships_class on public.class_memberships(class_id);
create index if not exists idx_campaigns_owner on public.campaigns(owner_id);
create index if not exists idx_campaigns_class on public.campaigns(class_id);
create index if not exists idx_posts_campaign on public.posts(campaign_id);
create index if not exists idx_posts_class on public.posts(class_id);
create index if not exists idx_ai_feedback_campaign on public.ai_feedback(campaign_id);
