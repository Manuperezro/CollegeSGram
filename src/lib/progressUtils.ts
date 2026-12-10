import { Campaign, CampaignPost, StageProgressItem } from '../types/campaign';

export const MIN_REQUIRED_POSTS = 10;

export interface CriteriaEvidenceStatus {
  code: string;
  level: 'Pass' | 'Merit' | 'Distinction';
  label: string;
  percent: number;
  status: 'not_started' | 'in_progress' | 'ready';
  summary: string;
}

/**
 * Calculates guidance-only completion progress for the 8-stage student journey,
 * incorporating the minimum 10-post campaign target.
 * IMPORTANT: Progress indicators are strictly navigational guidance and NEVER imply a grade.
 */
export function computeStageProgress(campaign: Campaign, posts: CampaignPost[]): StageProgressItem[] {
  const publishedPosts = posts.filter((p) => p.status === 'published');
  const reviewedAiCount = campaign.aiFeedback.filter((f) => f.studentDecision !== 'pending').length;
  const peerFeedbackCount = posts.reduce((sum, p) => sum + p.peerFeedback.length, 0);

  // Stage 1: Create a campaign
  const s1Checks = [
    campaign.cafeProfile.cafeName.trim().length > 2,
    campaign.cafeProfile.description.trim().length > 15,
    campaign.cafeProfile.websiteUrl.trim().length > 6,
    campaign.title.trim().length > 3,
    Boolean(campaign.startDate && campaign.endDate),
  ];
  const s1Pct = Math.round((s1Checks.filter(Boolean).length / s1Checks.length) * 100);

  // Stage 2: Set business requirements and objectives
  const s2Checks = [
    campaign.businessRequirements.trim().length > 20,
    campaign.primaryObjective.trim().length > 5,
    campaign.objectiveJustification.trim().length > 20,
    campaign.targets.length >= 2,
  ];
  const s2Pct = Math.round((s2Checks.filter(Boolean).length / s2Checks.length) * 100);

  // Stage 3: Define the target audience
  const ta = campaign.targetAudience;
  const s3Checks = [
    ta.ageRange.trim().length > 2,
    ta.location.trim().length > 2,
    ta.interests.trim().length > 10,
    ta.needs.trim().length > 10,
    ta.onlineBehaviour.trim().length > 10,
    ta.justification.trim().length > 15,
  ];
  const s3Pct = Math.round((s3Checks.filter(Boolean).length / s3Checks.length) * 100);

  // Stage 4: Plan platforms and content
  const s4Checks = [
    campaign.platforms.length >= 2,
    campaign.keywords.length >= 3,
    campaign.hashtags.length >= 3,
    campaign.legalEthicalConsiderations.trim().length > 20,
    campaign.risks.length >= 2,
    posts.length >= 5,
  ];
  const s4Pct = Math.round((s4Checks.filter(Boolean).length / s4Checks.length) * 100);

  // Stage 5: Create and publish simulated posts (minimum 10 posts target)
  const s5Pct = Math.min(100, Math.round((publishedPosts.length / MIN_REQUIRED_POSTS) * 100));

  // Stage 6: Review audience feedback and analytics
  const s6Checks = [
    publishedPosts.length >= 1,
    campaign.analyticsInterpretation.trim().length > 20,
    peerFeedbackCount >= 1 || campaign.aiFeedback.length >= 1,
    campaign.seo.plannedImprovements.trim().length > 15,
  ];
  const s6Pct = Math.round((s6Checks.filter(Boolean).length / s6Checks.length) * 100);

  // Stage 7: Improve the campaign
  const s7Checks = [
    campaign.versions.length >= 2,
    reviewedAiCount >= 1,
    campaign.reflection.changesMade.trim().length > 15,
    campaign.reflection.whatWorkedAndNot.trim().length > 15,
  ];
  const s7Pct = Math.round((s7Checks.filter(Boolean).length / s7Checks.length) * 100);

  // Stage 8: Prepare an evidence report
  const reflectionFields = [
    campaign.reflection.feedbackReceived,
    campaign.reflection.changesMade,
    campaign.reflection.whatWorkedAndNot,
    campaign.reflection.targetsMetAnalysis,
    campaign.reflection.doDifferentlyNextTime,
  ].filter((v) => v.trim().length > 10).length;
  const s8Checks = [
    reflectionFields >= 4,
    campaign.versions.length >= 2,
    campaign.reports.length >= 1,
  ];
  const s8Pct = Math.round((s8Checks.filter(Boolean).length / s8Checks.length) * 100);

  const toStatus = (pct: number): 'not_started' | 'in_progress' | 'ready' =>
    pct === 0 ? 'not_started' : pct >= 100 ? 'ready' : 'in_progress';

  return [
    {
      stageNumber: 1,
      title: 'Create a campaign',
      shortLabel: 'Café Setup',
      navTab: 'setup',
      status: toStatus(s1Pct),
      percent: s1Pct,
      hint: 'Set up your café profile, branding, dates and Unit 15 website link.',
    },
    {
      stageNumber: 2,
      title: 'Set business requirements and objectives',
      shortLabel: 'Objectives & Targets',
      navTab: 'setup',
      status: toStatus(s2Pct),
      percent: s2Pct,
      hint: 'Choose a clear campaign objective and realistic measurable targets.',
    },
    {
      stageNumber: 3,
      title: 'Define the target audience',
      shortLabel: 'Target Audience',
      navTab: 'plan',
      status: toStatus(s3Pct),
      percent: s3Pct,
      hint: 'Describe age range, location, interests, needs and online habits.',
    },
    {
      stageNumber: 4,
      title: 'Plan platforms and content',
      shortLabel: 'Platforms & Risks',
      navTab: 'plan',
      status: toStatus(s4Pct),
      percent: s4Pct,
      hint: 'Justify platforms, keywords, legal/ethical rules, risks and schedule.',
    },
    {
      stageNumber: 5,
      title: `Create and publish at least ${MIN_REQUIRED_POSTS} posts`,
      shortLabel: `Posts (${publishedPosts.length}/${MIN_REQUIRED_POSTS})`,
      navTab: 'planner',
      status: toStatus(s5Pct),
      percent: s5Pct,
      hint: `Aim for at least ${MIN_REQUIRED_POSTS} varied published posts (${publishedPosts.length}/${MIN_REQUIRED_POSTS} published so far).`,
    },
    {
      stageNumber: 6,
      title: 'Review audience feedback and analytics',
      shortLabel: 'Analytics & SEO',
      navTab: 'analytics',
      status: toStatus(s6Pct),
      percent: s6Pct,
      hint: 'Check simulated metrics against targets, peer comments and SEO links.',
    },
    {
      stageNumber: 7,
      title: 'Improve the campaign',
      shortLabel: 'Coach & Versions',
      navTab: 'versions',
      status: toStatus(s7Pct),
      percent: s7Pct,
      hint: 'Decide on AI/peer suggestions, save a new version and record changes.',
    },
    {
      stageNumber: 8,
      title: 'Prepare an evidence report',
      shortLabel: 'Evidence Report',
      navTab: 'report',
      status: toStatus(s8Pct),
      percent: s8Pct,
      hint: 'Complete your reflection prompts and export .docx and .pdf reports.',
    },
  ];
}

/**
 * Computes guidance-only evidence readiness across all 9 Unit 8 Assignment 2 criteria.
 * Strictly for tracking evidence coverage — NEVER implies or awards a BTEC grade.
 */
export function computeCriteriaEvidenceReadiness(
  campaign: Campaign,
  posts: CampaignPost[],
): CriteriaEvidenceStatus[] {
  const publishedPosts = posts.filter((p) => p.status === 'published');
  const reviewedAiCount = campaign.aiFeedback.filter((f) => f.studentDecision !== 'pending').length;
  const peerCount = posts.reduce(
    (sum, p) => sum + p.peerFeedback.filter((pf) => !pf.isHiddenByTeacher).length,
    0,
  );
  const distinctFormats = new Set(publishedPosts.map((p) => p.format)).size;
  const toStatus = (pct: number): 'not_started' | 'in_progress' | 'ready' =>
    pct === 0 ? 'not_started' : pct >= 100 ? 'ready' : 'in_progress';
  const pctOf = (checks: boolean[]) =>
    Math.round((checks.filter(Boolean).length / Math.max(1, checks.length)) * 100);

  const bp3 = pctOf([
    campaign.cafeProfile.cafeName.trim().length > 2,
    campaign.businessRequirements.trim().length > 15,
    campaign.targetAudience.ageRange.trim().length > 1,
    campaign.platforms.length >= 2,
    campaign.keywords.length >= 3,
    campaign.legalEthicalConsiderations.trim().length > 15,
    campaign.risks.length >= 2,
  ]);

  const bp4 = pctOf([
    peerCount >= 1,
    campaign.aiFeedback.length >= 1,
    reviewedAiCount >= 1,
    campaign.reflection.feedbackReceived.trim().length > 15,
  ]);

  const cp5 = Math.min(
    100,
    Math.round(
      (Math.min(publishedPosts.length, MIN_REQUIRED_POSTS) / MIN_REQUIRED_POSTS) * 80 +
        Math.min(20, distinctFormats * 7),
    ),
  );

  const cp6 = pctOf([
    publishedPosts.length >= 3,
    campaign.analyticsInterpretation.trim().length > 20,
    campaign.seo.plannedImprovements.trim().length > 15,
    campaign.seo.realRankingEvidence.length >= 1,
  ]);

  const cp7 = pctOf([
    campaign.versions.length >= 2,
    reviewedAiCount >= 1,
    campaign.reflection.changesMade.trim().length > 15,
  ]);

  const bm2 = pctOf([
    campaign.objectiveJustification.trim().length > 20,
    campaign.purposeJustification.trim().length > 20,
    campaign.targetAudience.justification.trim().length > 20,
    campaign.platforms.some((p) => p.reason.trim().length > 15),
    campaign.keywordJustification.trim().length > 15,
  ]);

  const cm3 = pctOf([
    publishedPosts.length >= MIN_REQUIRED_POSTS,
    peerCount >= 2,
    campaign.versions.length >= 3,
    campaign.reflection.audienceMatchAnalysis.trim().length > 15,
  ]);

  const bcd2 = pctOf([
    campaign.reflection.whatWorkedAndNot.trim().length > 20,
    campaign.reflection.targetsMetAnalysis.trim().length > 20,
    campaign.reflection.audienceMatchAnalysis.trim().length > 20,
    campaign.reflection.doDifferentlyNextTime.trim().length > 20,
  ]);

  const bcd3 = pctOf([
    campaign.responsibilitiesTimescales.trim().length > 20,
    campaign.reflection.notChangedAndWhy.trim().length > 15,
    campaign.reflection.responsibilityCreativitySelfMgmt.trim().length > 20,
    campaign.reports.length >= 1,
  ]);

  return [
    { code: 'B.P3', level: 'Pass', label: 'Social media plan', percent: bp3, status: toStatus(bp3), summary: 'Profile, audience, platforms, keywords, legal & risks' },
    { code: 'B.P4', level: 'Pass', label: 'Review plan with others', percent: bp4, status: toStatus(bp4), summary: `${peerCount} peer review(s), ${reviewedAiCount} AI decision(s)` },
    { code: 'C.P5', level: 'Pass', label: `Produce content (${MIN_REQUIRED_POSTS} posts min)`, percent: cp5, status: toStatus(cp5), summary: `${publishedPosts.length}/${MIN_REQUIRED_POSTS} published across ${distinctFormats} format(s)` },
    { code: 'C.P6', level: 'Pass', label: 'Review analytics & SEO', percent: cp6, status: toStatus(cp6), summary: 'Simulated data analysis + SEO plan & real check' },
    { code: 'C.P7', level: 'Pass', label: 'Optimise campaign', percent: cp7, status: toStatus(cp7), summary: `${campaign.versions.length} saved version(s) & change notes` },
    { code: 'B.M2', level: 'Merit', label: 'Justify planning choices', percent: bm2, status: toStatus(bm2), summary: 'Written reasons for objective, audience & platforms' },
    { code: 'C.M3', level: 'Merit', label: 'Optimise for audience', percent: cm3, status: toStatus(cm3), summary: 'Iterative refinement using feedback & data' },
    { code: 'BC.D2', level: 'Distinction', label: 'Evaluate campaign', percent: bcd2, status: toStatus(bcd2), summary: 'Balanced student-written evaluation in reflections' },
    { code: 'BC.D3', level: 'Distinction', label: 'Responsibility & self-mgmt', percent: bcd3, status: toStatus(bcd3), summary: 'Timescales, independent decisions & exported report' },
  ];
}
