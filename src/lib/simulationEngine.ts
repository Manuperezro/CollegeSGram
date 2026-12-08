import {
  Campaign,
  CampaignPost,
  FactorScore,
  MetricKey,
  SimulatedAnalytics,
} from '../types/campaign';
import { SIMULATED_PLATFORMS } from './constants';

/**
 * Deterministic string hash (FNV-1a 32-bit) for repeatable seeded variance.
 * Guarantees the same post & campaign state always produce consistent simulated learning data.
 */
function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Returns a repeatable pseudo-random float in [0, 1) derived strictly from seedKey.
 */
function seededUnit(seedKey: string, salt = ''): number {
  const h = hashString(`${seedKey}::${salt}`);
  return (h % 10000) / 10000;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function tokenise(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9£\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);
}

/**
 * Recommends which metric matters most for the student's stated campaign objective.
 */
export function getPrimaryMetricForObjective(objective: string): {
  metric: MetricKey;
  title: string;
  guidance: string;
} {
  const lower = objective.toLowerCase();
  if (lower.includes('website') || lower.includes('visit') || lower.includes('traffic')) {
    return {
      metric: 'website_clicks',
      title: 'Website Clicks (Primary KPI)',
      guidance:
        'Because your objective focuses on driving visitors to your Unit 15 café website, simulated website clicks are more meaningful than likes alone.',
    };
  }
  if (lower.includes('event') || lower.includes('booking')) {
    return {
      metric: 'event_signups',
      title: 'Event Sign-ups & Website Clicks',
      guidance:
        'For event bookings, track simulated sign-ups, shares and booking link clicks alongside reach to judge if posts drive real action.',
    };
  }
  if (lower.includes('offer') || lower.includes('product') || lower.includes('enquir')) {
    return {
      metric: 'offer_enquiries',
      title: 'Offer Enquiries & Clicks',
      guidance:
        'When promoting a product or offer, simulated offer enquiries and website clicks show stronger commercial intent than passive views.',
    };
  }
  if (lower.includes('feedback') || lower.includes('communit')) {
    return {
      metric: 'engagement_rate',
      title: 'Engagement Rate & Comments',
      guidance:
        'To encourage customer feedback, watch simulated comments, poll responses and engagement rate rather than just reach.',
    };
  }
  return {
    metric: 'estimated_reach',
    title: 'Estimated Reach & Engagement Rate',
    guidance:
      'For café awareness campaigns, combine simulated reach (new local people seeing your brand) with engagement rate to ensure content resonates.',
  };
}

/**
 * Transparent, repeatable educational simulation engine.
 * Evaluates 9 documented factors — zero AI-invented numbers.
 */
export function simulatePostAnalytics(
  post: CampaignPost,
  campaign: Campaign,
  allCampaignPosts: CampaignPost[],
): SimulatedAnalytics {
  const seedKey = [
    campaign.id,
    post.id,
    post.platform,
    post.format,
    post.businessPurpose,
    post.plannedAt,
    post.caption.trim().length,
    post.hashtags.join(','),
    post.websiteLink.trim(),
    post.callToAction.trim(),
  ].join('|');

  const captionLower = post.caption.toLowerCase();
  const postTokens = new Set([
    ...tokenise(post.caption),
    ...tokenise(post.intendedAudience),
    ...tokenise(post.callToAction),
    ...post.hashtags.map((h) => h.replace(/^#/, '').toLowerCase()),
    ...post.keywords.map((k) => k.toLowerCase()),
  ]);

  // 1. Target audience fit
  const audienceSource = [
    campaign.targetAudience.ageRange,
    campaign.targetAudience.location,
    campaign.targetAudience.interests,
    campaign.targetAudience.needs,
    campaign.cafeProfile.location,
  ].join(' ');
  const audienceTokens = Array.from(new Set(tokenise(audienceSource)));
  const audienceMatches = audienceTokens.filter((t) => postTokens.has(t)).length;
  const hasIntendedAudience = post.intendedAudience.trim().length >= 8;
  const audienceScore = clamp(
    42 + Math.min(38, audienceMatches * 9) + (hasIntendedAudience ? 16 : 0),
    25,
    96,
  );

  // 2. Campaign objective fit
  const objLower = campaign.primaryObjective.toLowerCase();
  let objectiveScore = 52;
  if (objLower.includes('website') && post.websiteLink.trim().length > 6) objectiveScore += 28;
  if (objLower.includes('offer') && (post.businessPurpose === 'special_offer' || captionLower.includes('£') || captionLower.includes('offer') || captionLower.includes('deal'))) objectiveScore += 28;
  if (objLower.includes('event') && (captionLower.includes('event') || captionLower.includes('book') || captionLower.includes('friday') || captionLower.includes('night') || captionLower.includes('reserve'))) objectiveScore += 28;
  if (objLower.includes('feedback') && (post.format === 'poll' || post.format === 'quiz' || captionLower.includes('?'))) objectiveScore += 30;
  if (objLower.includes('awareness') && (post.hashtags.length >= 3 && post.mediaUrl)) objectiveScore += 26;
  if (objLower.includes('enquir') && (post.callToAction.toLowerCase().includes('message') || post.callToAction.toLowerCase().includes('enquir') || post.websiteLink.trim().length > 6)) objectiveScore += 26;
  if (post.callToAction.trim().length >= 10) objectiveScore += 12;
  objectiveScore = clamp(objectiveScore, 30, 97);

  // 3. Clarity & appeal of content
  const captionLen = post.caption.trim().length;
  let clarityScore = 40;
  if (captionLen >= 60 && captionLen <= 280) clarityScore += 30;
  else if (captionLen >= 30 && captionLen <= 420) clarityScore += 20;
  else if (captionLen > 0) clarityScore += 8;
  if (post.mediaUrl.trim().length > 0) clarityScore += 20;
  if (post.mediaAlt.trim().length >= 10) clarityScore += 6; // accessibility bonus
  clarityScore = clamp(clarityScore, 20, 96);

  // 4. Format-to-platform suitability
  const platformMeta = SIMULATED_PLATFORMS[post.platform];
  const isBestFormat = platformMeta.bestFormats.includes(post.format);
  const formatScore = isBestFormat
    ? platformMeta.bestFormats[0] === post.format
      ? 94
      : 84
    : 54;

  // 5. Strength of Call to Action
  const ctaLower = post.callToAction.toLowerCase();
  const actionVerbs = ['visit', 'book', 'order', 'claim', 'click', 'tap', 'vote', 'comment', 'discover', 'reserve', 'check', 'view', 'try', 'show'];
  const hasActionVerb = actionVerbs.some((v) => ctaLower.includes(v));
  const ctaScore = post.callToAction.trim().length === 0
    ? 22
    : clamp(50 + (hasActionVerb ? 30 : 10) + (post.callToAction.trim().length >= 16 ? 14 : 5), 22, 95);

  // 6. Relevant keywords & hashtags
  const tagCount = post.hashtags.length;
  const kwCount = post.keywords.length;
  const campaignKeywords = new Set(campaign.keywords.map((k) => k.toLowerCase()));
  const sharedKeywords = post.keywords.filter((k) => campaignKeywords.has(k.toLowerCase())).length;
  let keywordScore = 30;
  if (tagCount >= 3 && tagCount <= 8) keywordScore += 36;
  else if (tagCount >= 1 && tagCount <= 12) keywordScore += 20;
  else if (tagCount > 12) keywordScore += 8; // hashtag stuffing penalty
  keywordScore += Math.min(20, kwCount * 7) + Math.min(12, sharedKeywords * 6);
  keywordScore = clamp(keywordScore, 20, 96);

  // 7. Link to Unit 15 website
  const hasWebsiteLink = /^https?:\/\/.+/i.test(post.websiteLink.trim());
  const matchesCafeSite =
    hasWebsiteLink &&
    campaign.cafeProfile.websiteUrl.trim().length > 6 &&
    post.websiteLink.toLowerCase().includes(
      campaign.cafeProfile.websiteUrl.toLowerCase().replace(/^https?:\/\//, '').split('/')[0],
    );
  const linkScore = matchesCafeSite ? 95 : hasWebsiteLink ? 80 : 32;

  // 8. Timing & scheduling consistency
  const plannedDate = new Date(post.plannedAt);
  const hour = Number.isNaN(plannedDate.getTime()) ? 12 : plannedDate.getHours();
  // Peak UK café browsing windows: morning commute (7-10), lunch (12-14), evening unwind (17-20)
  const isPeakHour = (hour >= 7 && hour <= 10) || (hour >= 12 && hour <= 14) || (hour >= 17 && hour <= 20);
  const isReasonableHour = hour >= 6 && hour <= 21;
  const sameDayPosts = allCampaignPosts.filter(
    (p) => p.id !== post.id && p.plannedAt.slice(0, 10) === post.plannedAt.slice(0, 10),
  ).length;
  let timingScore = isPeakHour ? 86 : isReasonableHour ? 68 : 40;
  if (sameDayPosts >= 2) timingScore -= 14; // posting too many on the exact same day reduces spacing
  if (allCampaignPosts.length >= 3) timingScore += 8;
  timingScore = clamp(timingScore, 30, 95);

  // 9. Interaction prompt
  const asksQuestion = post.caption.includes('?') || post.callToAction.includes('?');
  const isInteractiveFormat = post.format === 'poll' || post.format === 'quiz';
  const invitesReply = /\b(tell us|comment|let us know|vote|tag|favourite|which one|what do you think)\b/i.test(
    `${post.caption} ${post.callToAction}`,
  );
  const interactionScore = clamp(
    36 + (isInteractiveFormat ? 36 : 0) + (asksQuestion ? 18 : 0) + (invitesReply ? 16 : 0),
    30,
    98,
  );

  const factors: FactorScore[] = [
    {
      key: 'audience',
      label: 'Target audience fit',
      score: audienceScore,
      explanation:
        audienceScore >= 75
          ? 'Strong match with your café’s local audience interests and description.'
          : 'Try reflecting your target audience’s location, needs or interests more clearly in the caption.',
    },
    {
      key: 'objective',
      label: 'Campaign objective fit',
      score: objectiveScore,
      explanation:
        objectiveScore >= 75
          ? 'Post purpose and messaging clearly support your stated campaign objective.'
          : 'Connect the post message more directly to your main campaign objective.',
    },
    {
      key: 'clarity',
      label: 'Content clarity & visual appeal',
      score: clarityScore,
      explanation:
        clarityScore >= 75
          ? 'Concise, readable caption paired with visual media and descriptive alt text.'
          : 'Add an image or tighten your caption to 60–280 characters for better readability.',
    },
    {
      key: 'format',
      label: 'Platform & format suitability',
      score: formatScore,
      explanation: isBestFormat
        ? `${post.format} works well on ${platformMeta.name}.`
        : `${platformMeta.name} audiences typically respond better to ${platformMeta.bestFormats.slice(0, 2).join(' or ')} formats.`,
    },
    {
      key: 'cta',
      label: 'Call to action (CTA) strength',
      score: ctaScore,
      explanation:
        ctaScore >= 75
          ? 'Clear action verb tells readers exactly what to do next.'
          : 'Add a specific call to action (e.g. “Visit our menu online” or “Vote below”).',
    },
    {
      key: 'keywords',
      label: 'Keywords & hashtags',
      score: keywordScore,
      explanation:
        tagCount >= 3 && tagCount <= 8
          ? `Well-balanced ${tagCount} hashtags and ${kwCount} keywords supporting local discovery.`
          : 'Aim for 3–8 relevant café/location hashtags aligned with your campaign keywords.',
    },
    {
      key: 'websiteLink',
      label: 'Unit 15 website link',
      score: linkScore,
      explanation: matchesCafeSite
        ? 'Links directly to your Unit 15 café website.'
        : hasWebsiteLink
          ? 'Includes a website URL (verify it matches your Unit 15 café site).'
          : 'No website URL included — add your Unit 15 link when driving visits or bookings.',
    },
    {
      key: 'timing',
      label: 'Posting time & schedule spacing',
      score: timingScore,
      explanation: isPeakHour
        ? `Scheduled during a peak UK café browsing window (${String(hour).padStart(2, '0')}:00).`
        : `Scheduled at ${String(hour).padStart(2, '0')}:00; morning (07–10), lunch (12–14) or evening (17–20) often reach more local browsers.`,
    },
    {
      key: 'interaction',
      label: 'Audience interaction prompt',
      score: interactionScore,
      explanation:
        interactionScore >= 70
          ? 'Encourages replies, questions or poll votes from the community.'
          : 'Ask a simple question or include a poll to spark two-way conversation.',
    },
  ];

  // Weighted educational quality index (0-100)
  const overallQualityIndex = Math.round(
    audienceScore * 0.14 +
      objectiveScore * 0.14 +
      clarityScore * 0.12 +
      formatScore * 0.11 +
      ctaScore * 0.12 +
      keywordScore * 0.11 +
      linkScore * 0.09 +
      timingScore * 0.08 +
      interactionScore * 0.09,
  );

  // Platform baseline reach multiplier (realistic independent UK café scale)
  const platformReachBase: Record<CampaignPost['platform'], number> = {
    snapgrid: 420,
    townsquare: 360,
    clippulse: 540,
    streamreel: 310,
  };

  // Repeatable small variance (±8%) seeded from post content
  const variance = 0.92 + seededUnit(seedKey, 'reach') * 0.16;
  const qualityMultiplier = 0.45 + (overallQualityIndex / 100) * 1.15;

  const estimatedReach = Math.round(platformReachBase[post.platform] * qualityMultiplier * variance);
  const viewsRatio = post.format === 'video' || post.format === 'story' ? 1.38 : 1.16;
  const estimatedViews = Math.round(estimatedReach * (viewsRatio + seededUnit(seedKey, 'views') * 0.14));

  // Add real classroom interactions on top of simulated baseline so classmate engagement visibly counts
  const peerLikes = post.likedByUserIds.length;
  const peerComments = post.comments.filter((c) => !c.isHiddenByTeacher).length;
  const pollVoteCount = post.pollVotes ? Object.keys(post.pollVotes).length : 0;

  const simLikes = Math.round(
    estimatedReach * (0.04 + (clarityScore + audienceScore) / 2600) * (0.9 + seededUnit(seedKey, 'likes') * 0.2),
  );
  const simComments = Math.round(
    estimatedReach * (0.004 + (interactionScore / 6500)) * (0.85 + seededUnit(seedKey, 'comments') * 0.3),
  );
  const simShares = Math.round(
    estimatedReach * (0.005 + (objectiveScore + clarityScore) / 14000) * (0.85 + seededUnit(seedKey, 'shares') * 0.3),
  );

  const likes = simLikes + peerLikes;
  const comments = simComments + peerComments;
  const shares = simShares;

  const clickRate = hasWebsiteLink
    ? 0.015 + ((ctaScore + linkScore + objectiveScore) / 300) * 0.055
    : 0.002;
  const websiteClicks = Math.round(
    estimatedReach * clickRate * (0.9 + seededUnit(seedKey, 'clicks') * 0.2),
  );

  const offerEnquiries =
    post.businessPurpose === 'special_offer' || captionLower.includes('offer') || captionLower.includes('£')
      ? Math.max(1, Math.round(websiteClicks * (0.28 + seededUnit(seedKey, 'enq') * 0.12)))
      : Math.round(websiteClicks * 0.12);

  const eventSignups =
    captionLower.includes('event') || captionLower.includes('acoustic') || captionLower.includes('book') || captionLower.includes('reserve')
      ? Math.max(1, Math.round(websiteClicks * (0.32 + seededUnit(seedKey, 'evt') * 0.14)))
      : Math.round(websiteClicks * 0.06);

  const totalEngagements = likes + comments + shares + pollVoteCount + websiteClicks;
  const engagementRate = Number(
    clamp((totalEngagements / Math.max(1, estimatedReach)) * 100, 0.5, 45).toFixed(1),
  );

  const primaryGuide = getPrimaryMetricForObjective(campaign.primaryObjective);

  return {
    postId: post.id,
    isSimulated: true,
    seedKey,
    estimatedReach,
    estimatedViews,
    likes,
    comments,
    shares,
    websiteClicks,
    offerEnquiries,
    eventSignups,
    engagementRate,
    overallQualityIndex,
    factors,
    objectiveAlignmentNote: primaryGuide.guidance,
    calculatedAt: new Date().toISOString(),
  };
}

/**
 * Computes an educational SEO Practice Estimate (explicitly NOT a real Google ranking).
 */
export function calculateSeoPracticeEstimate(campaign: Campaign, posts: CampaignPost[]): {
  score: number;
  label: string;
  checks: { label: string; passed: boolean; tip: string }[];
} {
  const publishedOrPlanned = posts.length;
  const linkedPosts = posts.filter((p) => /^https?:\/\/.+/i.test(p.websiteLink.trim())).length;
  const keywordCount = campaign.seo.targetKeywords.length;
  const usedInPosts = campaign.seo.targetKeywords.filter((kw) =>
    posts.some(
      (p) =>
        p.caption.toLowerCase().includes(kw.toLowerCase()) ||
        p.keywords.some((pk) => pk.toLowerCase() === kw.toLowerCase()) ||
        p.hashtags.some((h) => h.toLowerCase().includes(kw.toLowerCase().replace(/\s+/g, ''))),
    ),
  ).length;

  const checks = [
    {
      label: 'Unit 15 café website URL recorded in profile',
      passed: /^https?:\/\/.+/i.test(campaign.cafeProfile.websiteUrl.trim()),
      tip: 'Add your full Unit 15 café website URL in Campaign Setup.',
    },
    {
      label: 'At least 4 local & product target keywords defined',
      passed: keywordCount >= 4,
      tip: 'Include location + café product terms (e.g. "Bristol specialty coffee", "sourdough bakery Clifton").',
    },
    {
      label: 'Keywords actively reused in social captions/hashtags',
      passed: keywordCount > 0 && usedInPosts >= Math.min(3, keywordCount),
      tip: 'Weave your chosen SEO keywords naturally into captions and hashtags.',
    },
    {
      label: 'At least 60% of planned posts link back to Unit 15 website',
      passed: publishedOrPlanned > 0 && linkedPosts / publishedOrPlanned >= 0.6,
      tip: 'Add your Unit 15 website URL to promotional and informational posts.',
    },
    {
      label: 'SEO improvement plan written by student',
      passed: campaign.seo.plannedImprovements.trim().length >= 30,
      tip: 'Explain how you will improve headings, alt text, local keywords and social backlinks.',
    },
    {
      label: 'Real search evidence log started (manual observation)',
      passed: campaign.seo.realRankingEvidence.length >= 1,
      tip: 'Record at least one real search check you carried out yourself (never fabricated).',
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  const score = Math.round((passedCount / checks.length) * 100);
  const label =
    score >= 80
      ? 'Strong SEO practice habits (learning estimate)'
      : score >= 50
        ? 'Developing SEO practice (learning estimate)'
        : 'Early SEO setup (learning estimate)';

  return { score, label, checks };
}

export function aggregateCampaignMetrics(analyticsList: SimulatedAnalytics[]) {
  const count = analyticsList.length;
  if (count === 0) {
    return {
      estimatedReach: 0,
      estimatedViews: 0,
      likes: 0,
      comments: 0,
      shares: 0,
      websiteClicks: 0,
      offerEnquiries: 0,
      eventSignups: 0,
      totalInteractions: 0,
      avgEngagementRate: 0,
    };
  }
  const totals = analyticsList.reduce(
    (acc, a) => ({
      estimatedReach: acc.estimatedReach + a.estimatedReach,
      estimatedViews: acc.estimatedViews + a.estimatedViews,
      likes: acc.likes + a.likes,
      comments: acc.comments + a.comments,
      shares: acc.shares + a.shares,
      websiteClicks: acc.websiteClicks + a.websiteClicks,
      offerEnquiries: acc.offerEnquiries + a.offerEnquiries,
      eventSignups: acc.eventSignups + a.eventSignups,
      engagementSum: acc.engagementSum + a.engagementRate,
    }),
    {
      estimatedReach: 0,
      estimatedViews: 0,
      likes: 0,
      comments: 0,
      shares: 0,
      websiteClicks: 0,
      offerEnquiries: 0,
      eventSignups: 0,
      engagementSum: 0,
    },
  );
  return {
    estimatedReach: totals.estimatedReach,
    estimatedViews: totals.estimatedViews,
    likes: totals.likes,
    comments: totals.comments,
    shares: totals.shares,
    websiteClicks: totals.websiteClicks,
    offerEnquiries: totals.offerEnquiries,
    eventSignups: totals.eventSignups,
    totalInteractions: totals.likes + totals.comments + totals.shares + totals.websiteClicks,
    avgEngagementRate: Number((totals.engagementSum / count).toFixed(1)),
  };
}
