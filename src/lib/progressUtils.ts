import { Campaign, CampaignPost, StageProgressItem } from '../types/campaign';

/**
 * Calculates guidance-only completion progress for the 8-stage student journey.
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
    posts.length >= 3,
  ];
  const s4Pct = Math.round((s4Checks.filter(Boolean).length / s4Checks.length) * 100);

  // Stage 5: Create and publish simulated posts
  const s5Pct = Math.min(100, Math.round((publishedPosts.length / 4) * 100));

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
    reflectionFields >= 3,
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
      title: 'Create and publish simulated posts',
      shortLabel: 'Content & Feed',
      navTab: 'planner',
      status: toStatus(s5Pct),
      percent: s5Pct,
      hint: `Publish varied posts to the simulated class feed (${publishedPosts.length}/4 suggested).`,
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
