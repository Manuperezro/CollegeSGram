import {
  AiDecisionStatus,
  AiFeedbackItem,
  Campaign,
  CampaignPost,
  CampaignVersion,
  CampaignVersionStage,
  Classroom,
  PeerFeedbackItem,
  PostComment,
  UserProfile,
} from '../types/campaign';
import { supabase } from './supabaseClient';

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value?: string | null): boolean {
  return Boolean(value && UUID_REGEX.test(value));
}

export interface HydratedWorkspace {
  classes: Classroom[];
  users: Record<string, UserProfile>;
  campaigns: Campaign[];
  posts: CampaignPost[];
}

function makeInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'CS'
  );
}

/**
 * Fetches all classes, profiles, campaigns, posts, and social interactions visible to the
 * authenticated user under Supabase Row Level Security (strictly scoped to their class/group).
 */
export async function fetchWorkspaceFromSupabase(
  currentUser: UserProfile,
): Promise<HydratedWorkspace | null> {
  if (!supabase) return null;

  // 1. Fetch classes visible to this user
  const { data: classRows, error: classErr } = await supabase
    .from('classes')
    .select('id, name, academic_year, unit_label, join_code, teacher_id, created_at')
    .eq('is_archived', false)
    .order('name', { ascending: true });

  if (classErr) {
    console.error('Error loading classes:', classErr.message);
    return null;
  }

  const safeClasses = classRows || [];
  const classIds = safeClasses.map((c) => c.id);

  // 2. Fetch memberships for those classes
  let memberships: { class_id: string; user_id: string }[] = [];
  if (classIds.length > 0) {
    const { data: memRows } = await supabase
      .from('class_memberships')
      .select('class_id, user_id')
      .in('class_id', classIds);
    memberships = memRows || [];
  }

  // 3. Fetch campaigns & related tables visible under RLS
  const [
    { data: cafeRows },
    { data: campRows },
    { data: objRows },
    { data: audRows },
    { data: seoRows },
    { data: refRows },
    { data: verRows },
    { data: aiRows },
    { data: repRows },
    { data: postRows },
  ] = await Promise.all([
    supabase.from('cafe_profiles').select('*'),
    supabase.from('campaigns').select('*').order('created_at', { ascending: false }),
    supabase.from('campaign_objectives').select('*'),
    supabase.from('target_audiences').select('*'),
    supabase.from('seo_records').select('*'),
    supabase.from('reflections').select('*'),
    supabase.from('campaign_versions').select('*').order('version_number', { ascending: true }),
    supabase.from('ai_feedback').select('*').order('created_at', { ascending: false }),
    supabase.from('report_records').select('*').order('generated_at', { ascending: false }),
    supabase.from('posts').select('*').order('sort_order', { ascending: true }),
  ]);

  const safePosts = postRows || [];
  const postIds = safePosts.map((p) => p.id);

  // 4. Fetch likes, comments, poll votes, and peer feedback for visible posts
  let likeRows: { post_id: string; user_id: string }[] = [];
  let commentRows: {
    id: string;
    post_id: string;
    author_id: string;
    body: string;
    is_reported: boolean;
    report_reason: string | null;
    is_hidden_by_teacher: boolean;
    created_at: string;
  }[] = [];
  let voteRows: { post_id: string; user_id: string; option_index: number }[] = [];
  let peerRows: {
    id: string;
    post_id: string;
    campaign_id: string;
    reviewer_id: string;
    suits_audience: boolean;
    suits_objective: boolean;
    strength_note: string;
    suggestion_note: string;
    is_hidden_by_teacher: boolean;
    created_at: string;
  }[] = [];

  if (postIds.length > 0) {
    const [likesRes, commentsRes, votesRes, peerRes] = await Promise.all([
      supabase.from('post_likes').select('post_id, user_id').in('post_id', postIds),
      supabase
        .from('post_comments')
        .select('id, post_id, author_id, body, is_reported, report_reason, is_hidden_by_teacher, created_at')
        .in('post_id', postIds)
        .order('created_at', { ascending: true }),
      supabase.from('poll_votes').select('post_id, user_id, option_index').in('post_id', postIds),
      supabase
        .from('peer_feedback')
        .select(
          'id, post_id, campaign_id, reviewer_id, suits_audience, suits_objective, strength_note, suggestion_note, is_hidden_by_teacher, created_at',
        )
        .in('post_id', postIds)
        .order('created_at', { ascending: false }),
    ]);
    likeRows = likesRes.data || [];
    commentRows = commentsRes.data || [];
    voteRows = votesRes.data || [];
    peerRows = peerRes.data || [];
  }

  // 5. Fetch profiles for all referenced user IDs
  const allUserIds = Array.from(
    new Set([
      currentUser.id,
      ...safeClasses.map((c) => c.teacher_id),
      ...memberships.map((m) => m.user_id),
      ...(campRows || []).map((c) => c.owner_id),
      ...safePosts.map((p) => p.author_id),
      ...commentRows.map((c) => c.author_id),
      ...peerRows.map((p) => p.reviewer_id),
    ]),
  ).filter(isUuid);

  const users: Record<string, UserProfile> = {
    [currentUser.id]: currentUser,
  };

  // Teachers & admins fetch all student profiles so unassigned students (who haven't joined a group yet) appear in Teacher Hub
  if (currentUser.role === 'teacher' || currentUser.role === 'admin') {
    const { data: allProfRows } = await supabase
      .from('profiles')
      .select('id, full_name, role')
      .order('full_name', { ascending: true });

    for (const p of allProfRows || []) {
      const role = (p.role as UserProfile['role']) || 'student';
      users[p.id] = {
        id: p.id,
        fullName: p.full_name || 'Student',
        email: '',
        role,
        avatarInitials: makeInitials(p.full_name || 'CS'),
        avatarColour: role === 'teacher' || role === 'admin' ? '#1E2D45' : '#C13584',
      };
    }
  } else if (allUserIds.length > 0) {
    const { data: profRows } = await supabase
      .from('profiles')
      .select('id, full_name, role')
      .in('id', allUserIds);

    for (const p of profRows || []) {
      const role = (p.role as UserProfile['role']) || 'student';
      users[p.id] = {
        id: p.id,
        fullName: p.full_name || 'Student',
        email: '',
        role,
        avatarInitials: makeInitials(p.full_name || 'CS'),
        avatarColour: role === 'teacher' || role === 'admin' ? '#1E2D45' : '#C13584',
      };
    }
  }

  const classes: Classroom[] = safeClasses.map((row) => ({
    id: row.id,
    name: row.name,
    academicYear: row.academic_year,
    unitLabel: row.unit_label,
    joinCode: row.join_code,
    teacherId: row.teacher_id,
    teacherName: users[row.teacher_id]?.fullName || 'Teacher',
    memberIds: memberships.filter((m) => m.class_id === row.id).map((m) => m.user_id),
    createdAt: row.created_at,
  }));

  const cafeMap = new Map<string, Record<string, unknown>>();
  for (const cf of cafeRows || []) {
    cafeMap.set(cf.id, cf);
  }

  const objMap = new Map<string, Record<string, unknown>>();
  for (const o of objRows || []) {
    objMap.set(o.campaign_id, o);
  }

  const audMap = new Map<string, Record<string, unknown>>();
  for (const a of audRows || []) {
    audMap.set(a.campaign_id, a);
  }

  const seoMap = new Map<string, Record<string, unknown>>();
  for (const s of seoRows || []) {
    seoMap.set(s.campaign_id, s);
  }

  const refMap = new Map<string, Record<string, unknown>>();
  for (const r of refRows || []) {
    refMap.set(r.campaign_id, r);
  }

  const campaigns: Campaign[] = (campRows || []).map((row) => {
    const cf = cafeMap.get(row.cafe_profile_id) || {};
    const obj = objMap.get(row.id) || {};
    const aud = audMap.get(row.id) || {};
    const seo = seoMap.get(row.id) || {};
    const ref = refMap.get(row.id) || {};

    const versions: CampaignVersion[] = (verRows || [])
      .filter((v) => v.campaign_id === row.id)
      .map((v) => ({
        id: v.id,
        campaignId: v.campaign_id,
        versionNumber: v.version_number,
        stageLabel: v.stage_label as CampaignVersionStage,
        summaryOfChanges: v.summary_of_changes || '',
        createdAt: v.created_at,
        snapshotSummary: (v.snapshot as CampaignVersion['snapshotSummary']) || {
          title: row.title,
          primaryObjective: (obj.primary_objective as string) || '',
          platforms: [],
          postCount: 0,
          publishedCount: 0,
          keywordCount: 0,
        },
        simulatedTotals: (v.simulated_totals as CampaignVersion['simulatedTotals']) || {
          estimatedReach: 0,
          estimatedViews: 0,
          totalInteractions: 0,
          websiteClicks: 0,
          avgEngagementRate: 0,
        },
      }));

    const aiFeedback: AiFeedbackItem[] = (aiRows || [])
      .filter((f) => f.campaign_id === row.id)
      .map((f) => ({
        id: f.id,
        campaignId: f.campaign_id,
        postId: f.post_id || undefined,
        sourceMode: (f.source_mode as 'gemini' | 'demo') || 'demo',
        criterionTag: f.criterion_tag,
        focusArea: f.focus_area,
        strengths: f.strengths,
        gapsOrIssues: f.gaps_or_issues,
        alignmentExplanation: f.alignment_explanation,
        improvements: Array.isArray(f.improvements) ? f.improvements : [],
        reflectiveQuestion: f.reflective_question,
        legalEthicalNote: f.legal_ethical_note || '',
        studentDecision: (f.student_decision as AiDecisionStatus) || 'pending',
        studentExplanation: f.student_explanation || '',
        createdAt: f.created_at,
        updatedAt: f.updated_at,
      }));

    const reports = (repRows || [])
      .filter((r) => r.campaign_id === row.id)
      .map((r) => ({
        id: r.id,
        campaignId: r.campaign_id,
        studentId: r.student_id,
        studentName: users[r.student_id]?.fullName || 'Student',
        format: r.format as 'docx' | 'pdf',
        versionLabel: r.version_label,
        generatedAt: r.generated_at,
      }));

    return {
      id: row.id,
      ownerId: row.owner_id,
      ownerName: users[row.owner_id]?.fullName || 'Student',
      classId: row.class_id,
      cafeProfile: {
        id: (cf.id as string) || row.cafe_profile_id,
        ownerId: row.owner_id,
        cafeName: (cf.cafe_name as string) || 'My Café',
        logoUrl: (cf.logo_url as string) || '/samples/cafe-logo.svg',
        description: (cf.description as string) || '',
        primaryColour: (cf.primary_colour as string) || '#B85D3B',
        accentColour: (cf.accent_colour as string) || '#1E2D45',
        websiteUrl: (cf.website_url as string) || '',
        location: (cf.location as string) || '',
        productsServices: Array.isArray(cf.products_services) ? (cf.products_services as string[]) : [],
      },
      title: row.title,
      startDate: row.start_date,
      endDate: row.end_date,
      primaryObjective: (obj.primary_objective as string) || 'Encourage visits to the café website',
      objectiveJustification: (obj.objective_justification as string) || '',
      targets: Array.isArray(obj.targets) ? (obj.targets as Campaign['targets']) : [],
      businessRequirements: row.business_requirements || '',
      campaignPurpose: row.campaign_purpose || '',
      purposeJustification: row.purpose_justification || '',
      targetAudience: {
        ageRange: (aud.age_range as string) || '',
        location: (aud.location as string) || '',
        interests: (aud.interests as string) || '',
        needs: (aud.needs as string) || '',
        onlineBehaviour: (aud.online_behaviour as string) || '',
        justification: (aud.audience_justification as string) || '',
      },
      platforms: Array.isArray(row.platform_strategy) ? row.platform_strategy : [],
      keywords: Array.isArray(row.keywords) ? row.keywords : [],
      hashtags: Array.isArray(row.hashtags) ? row.hashtags : [],
      keywordJustification: row.keyword_justification || '',
      responsibilitiesTimescales: row.responsibilities_timescales || '',
      legalEthicalConsiderations: row.legal_ethical_considerations || '',
      risks: Array.isArray(row.risks_and_mitigations) ? row.risks_and_mitigations : [],
      unit15WebsiteLinks: row.unit15_website_links || '',
      analyticsInterpretation: row.analytics_interpretation || '',
      currentVersionLabel: (row.current_version_label as CampaignVersionStage) || 'Initial plan',
      seo: {
        targetKeywords: Array.isArray(seo.target_keywords) ? (seo.target_keywords as string[]) : [],
        plannedImprovements: (seo.planned_improvements as string) || '',
        realRankingEvidence: Array.isArray(seo.real_ranking_evidence)
          ? (seo.real_ranking_evidence as Campaign['seo']['realRankingEvidence'])
          : [],
      },
      reflection: {
        feedbackReceived: (ref.feedback_received as string) || '',
        changesMade: (ref.changes_made as string) || '',
        notChangedAndWhy: (ref.not_changed_and_why as string) || '',
        whatWorkedAndNot: (ref.what_worked_and_not as string) || '',
        targetsMetAnalysis: (ref.targets_met_analysis as string) || '',
        audienceMatchAnalysis: (ref.audience_match_analysis as string) || '',
        doDifferentlyNextTime: (ref.do_differently_next_time as string) || '',
        responsibilityCreativitySelfMgmt: (ref.responsibility_creativity_self_mgmt as string) || '',
        updatedAt: (ref.updated_at as string) || row.updated_at,
      },
      versions,
      aiFeedback,
      reports,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  });

  const campMap = new Map<string, Campaign>();
  for (const c of campaigns) {
    campMap.set(c.id, c);
  }

  const posts: CampaignPost[] = safePosts.map((p) => {
    const camp = campMap.get(p.campaign_id);
    const likedByUserIds = likeRows.filter((l) => l.post_id === p.id).map((l) => l.user_id);

    const comments: PostComment[] = commentRows
      .filter((c) => c.post_id === p.id)
      .map((c) => ({
        id: c.id,
        postId: c.post_id,
        authorId: c.author_id,
        authorName: users[c.author_id]?.fullName || 'Classmate',
        authorRole: users[c.author_id]?.role || 'student',
        body: c.body,
        createdAt: c.created_at,
        isReported: c.is_reported,
        reportReason: c.report_reason || undefined,
        isHiddenByTeacher: c.is_hidden_by_teacher,
      }));

    const peerFeedback: PeerFeedbackItem[] = peerRows
      .filter((pf) => pf.post_id === p.id)
      .map((pf) => ({
        id: pf.id,
        postId: pf.post_id,
        campaignId: pf.campaign_id,
        reviewerId: pf.reviewer_id,
        reviewerName: users[pf.reviewer_id]?.fullName || 'Classmate',
        suitsAudience: pf.suits_audience,
        suitsObjective: pf.suits_objective,
        strengthNote: pf.strength_note,
        suggestionNote: pf.suggestion_note,
        createdAt: pf.created_at,
        isHiddenByTeacher: pf.is_hidden_by_teacher,
      }));

    const pollVotes: Record<string, number> = {};
    for (const v of voteRows.filter((vr) => vr.post_id === p.id)) {
      pollVotes[v.user_id] = v.option_index;
    }

    return {
      id: p.id,
      campaignId: p.campaign_id,
      authorId: p.author_id,
      authorName: users[p.author_id]?.fullName || camp?.ownerName || 'Student',
      cafeName: camp?.cafeProfile.cafeName || 'Student Café',
      cafeLogoUrl: camp?.cafeProfile.logoUrl || '/samples/cafe-logo.svg',
      cafePrimaryColour: camp?.cafeProfile.primaryColour || '#B85D3B',
      classId: p.class_id,
      sortOrder: p.sort_order,
      platform: p.platform,
      format: p.format,
      status: p.status,
      caption: p.caption || '',
      mediaUrl: p.media_url || '',
      mediaAlt: p.media_alt || '',
      hashtags: Array.isArray(p.hashtags) ? p.hashtags : [],
      keywords: Array.isArray(p.keywords) ? p.keywords : [],
      websiteLink: p.website_link || '',
      callToAction: p.call_to_action || '',
      intendedAudience: p.intended_audience || '',
      plannedAt: p.planned_at,
      businessPurpose: p.business_purpose,
      pollQuestion: p.poll_question || undefined,
      pollOptions: Array.isArray(p.poll_options) ? p.poll_options : undefined,
      pollVotes,
      likedByUserIds,
      comments,
      peerFeedback,
      isHiddenByTeacher: p.is_hidden_by_teacher,
      moderationNote: p.moderation_note || undefined,
      createdAt: p.created_at,
      updatedAt: p.updated_at,
    };
  });

  return { classes, users, campaigns, posts };
}

/**
 * Creates a brand-new campaign (plus café profile, objectives, target audience, SEO and reflection rows) in Supabase.
 */
export async function createCampaignInSupabase(params: {
  ownerId: string;
  ownerName: string;
  classId: string;
  cafeName: string;
  title: string;
  websiteUrl: string;
}): Promise<Campaign | null> {
  if (!supabase || !isUuid(params.ownerId) || !isUuid(params.classId)) return null;

  const startDate = new Date().toISOString().slice(0, 10);
  const endDate = new Date(Date.now() + 28 * 86400000).toISOString().slice(0, 10);

  const { data: cafeRow, error: cafeErr } = await supabase
    .from('cafe_profiles')
    .insert({
      owner_id: params.ownerId,
      class_id: params.classId,
      cafe_name: params.cafeName.trim(),
      logo_url: '/samples/cafe-logo.svg',
      description: '',
      primary_colour: '#B85D3B',
      accent_colour: '#1E2D45',
      website_url: params.websiteUrl.trim(),
      location: '',
      products_services: [],
    })
    .select('*')
    .single();

  if (cafeErr || !cafeRow) {
    console.error('Failed to create cafe_profiles row:', cafeErr?.message);
    return null;
  }

  const { data: campRow, error: campErr } = await supabase
    .from('campaigns')
    .insert({
      owner_id: params.ownerId,
      class_id: params.classId,
      cafe_profile_id: cafeRow.id,
      title: params.title.trim(),
      start_date: startDate,
      end_date: endDate,
      unit15_website_links: params.websiteUrl.trim(),
      current_version_label: 'Initial plan',
    })
    .select('*')
    .single();

  if (campErr || !campRow) {
    console.error('Failed to create campaigns row:', campErr?.message);
    return null;
  }

  const defaultTargets: Campaign['targets'] = [
    {
      id: `tgt-${Date.now()}`,
      metric: 'website_clicks',
      label: 'Simulated website clicks',
      targetValue: 80,
      unit: 'clicks',
      rationale: 'Encourages visitors to explore my Unit 15 café website.',
    },
  ];

  await Promise.all([
    supabase.from('campaign_objectives').insert({
      campaign_id: campRow.id,
      primary_objective: 'Encourage visits to the café website',
      objective_justification: '',
      targets: defaultTargets,
    }),
    supabase.from('target_audiences').insert({
      campaign_id: campRow.id,
    }),
    supabase.from('seo_records').insert({
      campaign_id: campRow.id,
      target_keywords: [],
      planned_improvements: '',
      real_ranking_evidence: [],
    }),
    supabase.from('reflections').insert({
      campaign_id: campRow.id,
    }),
  ]);

  return {
    id: campRow.id,
    ownerId: params.ownerId,
    ownerName: params.ownerName,
    classId: params.classId,
    cafeProfile: {
      id: cafeRow.id,
      ownerId: params.ownerId,
      cafeName: cafeRow.cafe_name,
      logoUrl: cafeRow.logo_url || '/samples/cafe-logo.svg',
      description: '',
      primaryColour: '#B85D3B',
      accentColour: '#1E2D45',
      websiteUrl: cafeRow.website_url || '',
      location: '',
      productsServices: [],
    },
    title: campRow.title,
    startDate,
    endDate,
    primaryObjective: 'Encourage visits to the café website',
    objectiveJustification: '',
    targets: defaultTargets,
    businessRequirements: '',
    campaignPurpose: '',
    purposeJustification: '',
    targetAudience: {
      ageRange: '',
      location: '',
      interests: '',
      needs: '',
      onlineBehaviour: '',
      justification: '',
    },
    platforms: [],
    keywords: [],
    hashtags: [],
    keywordJustification: '',
    responsibilitiesTimescales: '',
    legalEthicalConsiderations: '',
    risks: [],
    unit15WebsiteLinks: params.websiteUrl.trim(),
    analyticsInterpretation: '',
    currentVersionLabel: 'Initial plan',
    seo: { targetKeywords: [], plannedImprovements: '', realRankingEvidence: [] },
    reflection: {
      feedbackReceived: '',
      changesMade: '',
      notChangedAndWhy: '',
      whatWorkedAndNot: '',
      targetsMetAnalysis: '',
      audienceMatchAnalysis: '',
      doDifferentlyNextTime: '',
      responsibilityCreativitySelfMgmt: '',
      updatedAt: campRow.updated_at,
    },
    versions: [],
    aiFeedback: [],
    reports: [],
    createdAt: campRow.created_at,
    updatedAt: campRow.updated_at,
  };
}

/**
 * Persists campaign, café profile, objectives, target audience, SEO, and reflection changes to Supabase.
 */
export async function persistCampaignToSupabase(campaign: Campaign): Promise<void> {
  if (!supabase || !isUuid(campaign.id) || !isUuid(campaign.cafeProfile.id)) return;

  const now = new Date().toISOString();

  await Promise.all([
    supabase
      .from('cafe_profiles')
      .update({
        cafe_name: campaign.cafeProfile.cafeName,
        logo_url: campaign.cafeProfile.logoUrl,
        description: campaign.cafeProfile.description,
        primary_colour: campaign.cafeProfile.primaryColour,
        accent_colour: campaign.cafeProfile.accentColour,
        website_url: campaign.cafeProfile.websiteUrl,
        location: campaign.cafeProfile.location,
        products_services: campaign.cafeProfile.productsServices,
        updated_at: now,
      })
      .eq('id', campaign.cafeProfile.id),

    supabase
      .from('campaigns')
      .update({
        title: campaign.title,
        start_date: campaign.startDate,
        end_date: campaign.endDate,
        business_requirements: campaign.businessRequirements,
        campaign_purpose: campaign.campaignPurpose,
        purpose_justification: campaign.purposeJustification,
        platform_strategy: campaign.platforms,
        keywords: campaign.keywords,
        hashtags: campaign.hashtags,
        keyword_justification: campaign.keywordJustification,
        responsibilities_timescales: campaign.responsibilitiesTimescales,
        legal_ethical_considerations: campaign.legalEthicalConsiderations,
        risks_and_mitigations: campaign.risks,
        unit15_website_links: campaign.unit15WebsiteLinks,
        analytics_interpretation: campaign.analyticsInterpretation,
        current_version_label: campaign.currentVersionLabel,
        updated_at: now,
      })
      .eq('id', campaign.id),

    supabase
      .from('campaign_objectives')
      .update({
        primary_objective: campaign.primaryObjective,
        objective_justification: campaign.objectiveJustification,
        targets: campaign.targets,
        updated_at: now,
      })
      .eq('campaign_id', campaign.id),

    supabase
      .from('target_audiences')
      .update({
        age_range: campaign.targetAudience.ageRange,
        location: campaign.targetAudience.location,
        interests: campaign.targetAudience.interests,
        needs: campaign.targetAudience.needs,
        online_behaviour: campaign.targetAudience.onlineBehaviour,
        audience_justification: campaign.targetAudience.justification,
        updated_at: now,
      })
      .eq('campaign_id', campaign.id),

    supabase
      .from('seo_records')
      .upsert(
        {
          campaign_id: campaign.id,
          target_keywords: campaign.seo.targetKeywords,
          planned_improvements: campaign.seo.plannedImprovements,
          real_ranking_evidence: campaign.seo.realRankingEvidence,
          updated_at: now,
        },
        { onConflict: 'campaign_id' },
      ),

    supabase
      .from('reflections')
      .upsert(
        {
          campaign_id: campaign.id,
          feedback_received: campaign.reflection.feedbackReceived,
          changes_made: campaign.reflection.changesMade,
          not_changed_and_why: campaign.reflection.notChangedAndWhy,
          what_worked_and_not: campaign.reflection.whatWorkedAndNot,
          targets_met_analysis: campaign.reflection.targetsMetAnalysis,
          audience_match_analysis: campaign.reflection.audienceMatchAnalysis,
          do_differently_next_time: campaign.reflection.doDifferentlyNextTime,
          responsibility_creativity_self_mgmt: campaign.reflection.responsibilityCreativitySelfMgmt,
          updated_at: now,
        },
        { onConflict: 'campaign_id' },
      ),
  ]);
}
