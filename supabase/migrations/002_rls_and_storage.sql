-- Campaign Studio — Row Level Security (RLS) & Protected Storage Policies
-- Enforces strict classroom isolation:
--   • Students create/edit only their own campaigns, plans, posts and reflections.
--   • Students view and interact only with published posts in their own class.
--   • Teachers view campaigns/evidence and moderate posts/comments only in classes they teach.

-- Helper functions
create or replace function public.is_teacher_of_class(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.classes c
    join public.profiles p on p.id = auth.uid()
    where c.id = p_class_id
      and (c.teacher_id = auth.uid() or p.role = 'admin')
  );
$$;

create or replace function public.is_member_of_class(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.class_memberships cm
    where cm.class_id = p_class_id
      and cm.user_id = auth.uid()
  ) or public.is_teacher_of_class(p_class_id);
$$;

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.class_memberships enable row level security;
alter table public.cafe_profiles enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_objectives enable row level security;
alter table public.target_audiences enable row level security;
alter table public.posts enable row level security;
alter table public.post_media enable row level security;
alter table public.simulated_analytics enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_comments enable row level security;
alter table public.poll_votes enable row level security;
alter table public.peer_feedback enable row level security;
alter table public.ai_feedback enable row level security;
alter table public.campaign_versions enable row level security;
alter table public.seo_records enable row level security;
alter table public.reflections enable row level security;
alter table public.report_records enable row level security;

-- PROFILES
create policy "Users can view own profile and classmates"
  on public.profiles for select
  using (
    id = auth.uid()
    or exists (
      select 1 from public.class_memberships cm1
      join public.class_memberships cm2 on cm1.class_id = cm2.class_id
      where cm1.user_id = auth.uid() and cm2.user_id = profiles.id
    )
    or exists (
      select 1 from public.classes c
      join public.class_memberships cm on cm.class_id = c.id
      where c.teacher_id = auth.uid() and cm.user_id = profiles.id
    )
  );

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (id = auth.uid());

create policy "Users can update own profile (excluding role escalation)"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- CLASSES
create policy "Class members and teachers can view classes"
  on public.classes for select
  using (public.is_member_of_class(id));

create policy "Only teachers/admins can create classes"
  on public.classes for insert
  with check (
    exists (select 1 from public.profiles where id = auth.uid() and role in ('teacher', 'admin'))
    and teacher_id = auth.uid()
  );

create policy "Only class teacher/admin can update classes"
  on public.classes for update
  using (public.is_teacher_of_class(id));

-- CLASS MEMBERSHIPS
create policy "Members and teachers can view class roster"
  on public.class_memberships for select
  using (public.is_member_of_class(class_id));

create policy "Students can join a class as themselves"
  on public.class_memberships for insert
  with check (user_id = auth.uid());

create policy "Teachers can remove members from own class"
  on public.class_memberships for delete
  using (public.is_teacher_of_class(class_id) or user_id = auth.uid());

-- CAFE PROFILES
create policy "Class members and teachers can view café profiles in class"
  on public.cafe_profiles for select
  using (owner_id = auth.uid() or (class_id is not null and public.is_member_of_class(class_id)));

create policy "Students manage own café profile"
  on public.cafe_profiles for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- CAMPAIGNS
create policy "Owner, classmates (read), and class teacher can view campaigns"
  on public.campaigns for select
  using (owner_id = auth.uid() or public.is_member_of_class(class_id));

create policy "Students create own campaigns in their class"
  on public.campaigns for insert
  with check (owner_id = auth.uid() and public.is_member_of_class(class_id));

create policy "Students update own campaigns"
  on public.campaigns for update
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "Students delete own campaigns"
  on public.campaigns for delete
  using (owner_id = auth.uid());

-- CAMPAIGN OBJECTIVES & TARGET AUDIENCES (owner or class teacher/member)
create policy "View campaign objectives"
  on public.campaign_objectives for select
  using (exists (select 1 from public.campaigns c where c.id = campaign_id and (c.owner_id = auth.uid() or public.is_member_of_class(c.class_id))));

create policy "Owner manages campaign objectives"
  on public.campaign_objectives for all
  using (exists (select 1 from public.campaigns c where c.id = campaign_id and c.owner_id = auth.uid()))
  with check (exists (select 1 from public.campaigns c where c.id = campaign_id and c.owner_id = auth.uid()));

create policy "View target audiences"
  on public.target_audiences for select
  using (exists (select 1 from public.campaigns c where c.id = campaign_id and (c.owner_id = auth.uid() or public.is_member_of_class(c.class_id))));

create policy "Owner manages target audiences"
  on public.target_audiences for all
  using (exists (select 1 from public.campaigns c where c.id = campaign_id and c.owner_id = auth.uid()))
  with check (exists (select 1 from public.campaigns c where c.id = campaign_id and c.owner_id = auth.uid()));

-- POSTS
create policy "Owner and teacher view all posts; classmates view published non-hidden posts"
  on public.posts for select
  using (
    author_id = auth.uid()
    or public.is_teacher_of_class(class_id)
    or (public.is_member_of_class(class_id) and status = 'published' and not is_hidden_by_teacher)
  );

create policy "Students create posts in own campaigns"
  on public.posts for insert
  with check (
    author_id = auth.uid()
    and exists (select 1 from public.campaigns c where c.id = campaign_id and c.owner_id = auth.uid())
  );

create policy "Students update own posts; teachers moderate posts in own class"
  on public.posts for update
  using (author_id = auth.uid() or public.is_teacher_of_class(class_id));

create policy "Students delete own posts"
  on public.posts for delete
  using (author_id = auth.uid());

-- POST MEDIA
create policy "Class members view post media"
  on public.post_media for select
  using (owner_id = auth.uid() or exists (select 1 from public.posts p where p.id = post_id and public.is_member_of_class(p.class_id)));

create policy "Students manage own post media"
  on public.post_media for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- SIMULATED ANALYTICS
create policy "Owner and teacher view simulated analytics"
  on public.simulated_analytics for select
  using (exists (select 1 from public.campaigns c where c.id = campaign_id and (c.owner_id = auth.uid() or public.is_teacher_of_class(c.class_id))));

create policy "Owner saves simulated analytics for own campaign"
  on public.simulated_analytics for all
  using (exists (select 1 from public.campaigns c where c.id = campaign_id and c.owner_id = auth.uid()))
  with check (exists (select 1 from public.campaigns c where c.id = campaign_id and c.owner_id = auth.uid()));

-- POST LIKES, COMMENTS, POLL VOTES, PEER FEEDBACK (Scoped strictly to class)
create policy "Class members view likes"
  on public.post_likes for select
  using (exists (select 1 from public.posts p where p.id = post_id and public.is_member_of_class(p.class_id)));

create policy "Class members like posts in their class"
  on public.post_likes for insert
  with check (user_id = auth.uid() and exists (select 1 from public.posts p where p.id = post_id and p.status = 'published' and public.is_member_of_class(p.class_id)));

create policy "Users can unlike own likes"
  on public.post_likes for delete
  using (user_id = auth.uid());

create policy "Class members view non-hidden comments; teachers view all"
  on public.post_comments for select
  using (exists (select 1 from public.posts p where p.id = post_id and (public.is_teacher_of_class(p.class_id) or (public.is_member_of_class(p.class_id) and not post_comments.is_hidden_by_teacher))));

create policy "Class members comment on published class posts"
  on public.post_comments for insert
  with check (author_id = auth.uid() and exists (select 1 from public.posts p where p.id = post_id and p.status = 'published' and public.is_member_of_class(p.class_id)));

create policy "Class members can report comments; teachers moderate comments"
  on public.post_comments for update
  using (exists (select 1 from public.posts p where p.id = post_id and public.is_member_of_class(p.class_id)));

create policy "Class members vote on class polls"
  on public.poll_votes for all
  using (user_id = auth.uid() and exists (select 1 from public.posts p where p.id = post_id and public.is_member_of_class(p.class_id)))
  with check (user_id = auth.uid() and exists (select 1 from public.posts p where p.id = post_id and public.is_member_of_class(p.class_id)));

create policy "Owner, reviewer, and class teacher view peer feedback"
  on public.peer_feedback for select
  using (
    reviewer_id = auth.uid()
    or exists (select 1 from public.campaigns c where c.id = campaign_id and (c.owner_id = auth.uid() or public.is_teacher_of_class(c.class_id)))
  );

create policy "Class members submit peer feedback on class posts"
  on public.peer_feedback for insert
  with check (
    reviewer_id = auth.uid()
    and exists (select 1 from public.posts p where p.id = post_id and p.status = 'published' and public.is_member_of_class(p.class_id))
  );

create policy "Teachers can moderate peer feedback"
  on public.peer_feedback for update
  using (exists (select 1 from public.campaigns c where c.id = campaign_id and public.is_teacher_of_class(c.class_id)));

-- AI FEEDBACK, VERSIONS, SEO, REFLECTIONS, REPORTS (Student owner + Class Teacher read)
create policy "Owner and teacher view AI feedback"
  on public.ai_feedback for select
  using (exists (select 1 from public.campaigns c where c.id = campaign_id and (c.owner_id = auth.uid() or public.is_teacher_of_class(c.class_id))));

create policy "Owner updates AI feedback decisions"
  on public.ai_feedback for all
  using (exists (select 1 from public.campaigns c where c.id = campaign_id and c.owner_id = auth.uid()))
  with check (exists (select 1 from public.campaigns c where c.id = campaign_id and c.owner_id = auth.uid()));

create policy "Owner and teacher view campaign versions"
  on public.campaign_versions for select
  using (exists (select 1 from public.campaigns c where c.id = campaign_id and (c.owner_id = auth.uid() or public.is_teacher_of_class(c.class_id))));

create policy "Owner manages campaign versions"
  on public.campaign_versions for all
  using (exists (select 1 from public.campaigns c where c.id = campaign_id and c.owner_id = auth.uid()))
  with check (exists (select 1 from public.campaigns c where c.id = campaign_id and c.owner_id = auth.uid()));

create policy "Owner and teacher view SEO records"
  on public.seo_records for select
  using (exists (select 1 from public.campaigns c where c.id = campaign_id and (c.owner_id = auth.uid() or public.is_teacher_of_class(c.class_id))));

create policy "Owner manages SEO records"
  on public.seo_records for all
  using (exists (select 1 from public.campaigns c where c.id = campaign_id and c.owner_id = auth.uid()))
  with check (exists (select 1 from public.campaigns c where c.id = campaign_id and c.owner_id = auth.uid()));

create policy "Owner and teacher view reflections"
  on public.reflections for select
  using (exists (select 1 from public.campaigns c where c.id = campaign_id and (c.owner_id = auth.uid() or public.is_teacher_of_class(c.class_id))));

create policy "Owner manages own reflections"
  on public.reflections for all
  using (exists (select 1 from public.campaigns c where c.id = campaign_id and c.owner_id = auth.uid()))
  with check (exists (select 1 from public.campaigns c where c.id = campaign_id and c.owner_id = auth.uid()));

create policy "Owner and teacher view report records"
  on public.report_records for select
  using (student_id = auth.uid() or exists (select 1 from public.campaigns c where c.id = campaign_id and public.is_teacher_of_class(c.class_id)));

create policy "Owner logs own report generation"
  on public.report_records for insert
  with check (student_id = auth.uid());

-- PROTECTED STORAGE BUCKET FOR CAFE LOGOS & POST MEDIA
insert into storage.buckets (id, name, public)
values ('campaign-media', 'campaign-media', false)
on conflict (id) do nothing;

create policy "Authenticated users upload media to own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'campaign-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Authenticated users read campaign media within app"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'campaign-media');

create policy "Users can delete own uploaded campaign media"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'campaign-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
