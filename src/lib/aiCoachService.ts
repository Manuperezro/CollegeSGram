import {
  AiFeedbackItem,
  Campaign,
  CampaignPost,
  SimulatedAnalytics,
} from '../types/campaign';
import { SIMULATED_PLATFORMS } from './constants';
import { isSupabaseConfigured, supabase } from './supabaseClient';
import { aggregateCampaignMetrics, getPrimaryMetricForObjective } from './simulationEngine';

export type CoachFocusType =
  | 'campaign_overview'
  | 'content_and_post'
  | 'analytics_review'
  | 'legal_ethical'
  | 'next_post_idea';

export interface CoachRequestInput {
  focusType: CoachFocusType;
  campaign: Campaign;
  posts: CampaignPost[];
  analyticsByPost: Record<string, SimulatedAnalytics>;
  selectedPost?: CampaignPost;
}

/**
 * Generates supportive, non-grading formative feedback.
 * Uses the authenticated Supabase Edge Function (`ai-campaign-coach` backed by Gemini API)
 * when Supabase is connected; falls back gracefully to a clearly labelled Demo Feedback Mode.
 */
export async function requestCoachFeedback(input: CoachRequestInput): Promise<{
  item: AiFeedbackItem;
  usedFallbackReason?: string;
}> {
  const { focusType, campaign, posts, analyticsByPost, selectedPost } = input;
  const totals = aggregateCampaignMetrics(Object.values(analyticsByPost));

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.functions.invoke('ai-campaign-coach', {
        body: {
          focusType,
          campaignSummary: {
            cafeName: campaign.cafeProfile.cafeName,
            location: campaign.cafeProfile.location,
            websiteUrl: campaign.cafeProfile.websiteUrl,
            title: campaign.title,
            primaryObjective: campaign.primaryObjective,
            targets: campaign.targets,
            targetAudience: campaign.targetAudience,
            platforms: campaign.platforms,
            keywords: campaign.keywords,
            hashtags: campaign.hashtags,
            legalEthicalConsiderations: campaign.legalEthicalConsiderations,
            risksCount: campaign.risks.length,
            versionStage: campaign.currentVersionLabel,
          },
          postSummary: selectedPost
            ? {
                platform: selectedPost.platform,
                format: selectedPost.format,
                businessPurpose: selectedPost.businessPurpose,
                caption: selectedPost.caption,
                hashtags: selectedPost.hashtags,
                websiteLink: selectedPost.websiteLink,
                callToAction: selectedPost.callToAction,
                plannedAt: selectedPost.plannedAt,
              }
            : { totalPosts: posts.length, publishedCount: posts.filter((p) => p.status === 'published').length },
          simulatedMetrics: {
            note: 'Simulated learning data from deterministic engine',
            totals,
            selectedPostMetrics: selectedPost ? analyticsByPost[selectedPost.id] : undefined,
          },
        },
      });

      if (!error && data?.feedback) {
        const fb = data.feedback;
        const now = new Date().toISOString();
        return {
          item: {
            id: `ai-${Date.now()}`,
            campaignId: campaign.id,
            postId: selectedPost?.id,
            sourceMode: 'gemini',
            criterionTag: fb.criterionTag || 'B.P4 / C.P6',
            focusArea: fb.focusArea || 'Campaign Formative Review',
            strengths: fb.strengths || 'Your campaign shows clear planning effort.',
            gapsOrIssues: fb.gapsOrIssues || 'Review whether all sections link clearly to your café audience.',
            alignmentExplanation: fb.alignmentExplanation || 'Check how your objective, platform and post format support one another.',
            improvements: Array.isArray(fb.improvements) ? fb.improvements.slice(0, 2) : ['Refine one call to action to link directly to your Unit 15 website.'],
            reflectiveQuestion: fb.reflectiveQuestion || 'Which single change would make your next post clearer for your target audience?',
            legalEthicalNote: fb.legalEthicalNote || 'Ensure all images have clear usage rights and promotional prices (£) state any terms honestly.',
            studentDecision: 'pending',
            studentExplanation: '',
            createdAt: now,
            updatedAt: now,
          },
        };
      }
      return {
        item: buildDemoFormativeFeedback(input),
        usedFallbackReason:
          'Gemini Edge Function was unavailable or GEMINI_API_KEY is not configured yet — showing Demo Feedback Mode.',
      };
    } catch {
      return {
        item: buildDemoFormativeFeedback(input),
        usedFallbackReason: 'Could not reach the AI Edge Function — switched to Demo Feedback Mode.',
      };
    }
  }

  // Brief natural delay in Demo Mode so loading feedback feels responsive and deliberate
  await new Promise((resolve) => setTimeout(resolve, 450));
  return {
    item: buildDemoFormativeFeedback(input),
    usedFallbackReason: 'Demo Feedback Mode active (no Supabase / GEMINI_API_KEY configured).',
  };
}

/**
 * Deterministic, live-data-inspecting Demo Feedback Mode.
 * Analyses the student's actual campaign & posts so feedback is genuinely specific and educational.
 */
function buildDemoFormativeFeedback(input: CoachRequestInput): AiFeedbackItem {
  const { focusType, campaign, posts, analyticsByPost, selectedPost } = input;
  const now = new Date().toISOString();
  const primaryGuide = getPrimaryMetricForObjective(campaign.primaryObjective);
  const publishedPosts = posts.filter((p) => p.status === 'published');
  const totals = aggregateCampaignMetrics(Object.values(analyticsByPost));

  if (focusType === 'legal_ethical') {
    const hasGdpr = /gdpr|privacy|consent|data/i.test(campaign.legalEthicalConsiderations);
    const hasCopyright = /copyright|image|photo|credit|rights/i.test(campaign.legalEthicalConsiderations);
    const hasPriceOffer = posts.some((p) => p.caption.includes('£') || p.businessPurpose === 'special_offer');

    return {
      id: `ai-${Date.now()}`,
      campaignId: campaign.id,
      postId: selectedPost?.id,
      sourceMode: 'demo',
      criterionTag: 'B.P3 / B.M2',
      focusArea: 'Legal, Ethical & Reputation Check',
      strengths:
        campaign.risks.length >= 3
          ? `You have logged ${campaign.risks.length} practical campaign risks for ${campaign.cafeProfile.cafeName}, showing awareness of how social posts affect a local business reputation.`
          : `You have started considering safe business practices for ${campaign.cafeProfile.cafeName} within a controlled classroom campaign.`,
      gapsOrIssues: !hasGdpr || !hasCopyright
        ? `Your legal and ethical notes could be more specific about ${!hasGdpr ? 'UK GDPR / customer photo consent' : ''}${!hasGdpr && !hasCopyright ? ' and ' : ''}${!hasCopyright ? 'image copyright & ownership' : ''}.`
        : 'Check whether every promotional post states clear terms (such as days, times or student ID rules) under UK ASA advertising guidelines.',
      alignmentExplanation:
        'A trustworthy independent café builds customer confidence when promotions are honest, allergen/dietary mentions are accurate, and customer faces or personal details are never shared without consent.',
      improvements: [
        hasPriceOffer
          ? 'Review any posts mentioning £ prices or deals to make sure availability times and conditions are stated clearly so customers are not misled.'
          : 'Add a short note in your Campaign Plan explaining how you would respond calmly to a negative customer comment without sharing private details.',
        'Confirm every post image includes descriptive alt text for accessibility and uses either original café photography or approved sample assets.',
      ],
      reflectiveQuestion:
        'If a real customer complained publicly under one of your posts about a sold-out pastry, how would you reply to protect your café’s reputation?',
      legalEthicalNote:
        'Covers UK GDPR (customer privacy), Copyright, Designs and Patents Act (images/music), ASA CAP Code (truthful £ offers), and Equality Act accessibility (alt text).',
      studentDecision: 'pending',
      studentExplanation: '',
      createdAt: now,
      updatedAt: now,
    };
  }

  if (focusType === 'content_and_post' && selectedPost) {
    const metrics = analyticsByPost[selectedPost.id];
    const weakest = metrics?.factors.slice().sort((a, b) => a.score - b.score)[0];
    const strongest = metrics?.factors.slice().sort((a, b) => b.score - a.score)[0];
    const platformName = SIMULATED_PLATFORMS[selectedPost.platform].name;

    return {
      id: `ai-${Date.now()}`,
      campaignId: campaign.id,
      postId: selectedPost.id,
      sourceMode: 'demo',
      criterionTag: 'C.P5 / C.M3',
      focusArea: `Post Review (${platformName} • ${selectedPost.format})`,
      strengths: strongest
        ? `This ${platformName} post scores strongly on "${strongest.label}" in the classroom simulation. ${strongest.explanation}`
        : `Your post on ${platformName} clearly reflects ${campaign.cafeProfile.cafeName}’s brand tone.`,
      gapsOrIssues: weakest
        ? `The biggest opportunity to strengthen this post is "${weakest.label}". ${weakest.explanation}`
        : 'Double-check that your call to action tells your target audience clearly what to do next.',
      alignmentExplanation: `Your campaign objective is "${campaign.primaryObjective}". On ${platformName}, pairing a suitable format (${SIMULATED_PLATFORMS[selectedPost.platform].bestFormats.slice(0, 2).join(' / ')}) with a direct link to ${campaign.cafeProfile.websiteUrl || 'your Unit 15 website'} helps turn viewers into website visitors.`,
      improvements: [
        !selectedPost.websiteLink
          ? `Add your Unit 15 café website URL (${campaign.cafeProfile.websiteUrl || 'from Campaign Setup'}) so interested readers can click through.`
          : `Test a sharper call to action that highlights a clear benefit for ${campaign.targetAudience.ageRange || 'your audience'} (for example, booking or viewing today’s menu).`,
        selectedPost.hashtags.length < 3
          ? 'Add 3–6 local and café-specific hashtags (such as your Bristol neighbourhood and signature products) to support local discovery.'
          : 'Add a quick question at the end of the caption to invite comments or poll participation from local customers.',
      ],
      reflectiveQuestion: `Does this ${platformName} post give your stated audience (${campaign.targetAudience.ageRange || 'local customers'}) a clear reason to act right now?`,
      legalEthicalNote:
        'Check that your image alt text describes the visual accurately and that any offer details or prices (£) match your Unit 15 café website.',
      studentDecision: 'pending',
      studentExplanation: '',
      createdAt: now,
      updatedAt: now,
    };
  }

  if (focusType === 'analytics_review') {
    const sortedByClicks = [...publishedPosts].sort(
      (a, b) => (analyticsByPost[b.id]?.websiteClicks || 0) - (analyticsByPost[a.id]?.websiteClicks || 0),
    );
    const topPost = sortedByClicks[0];
    const bottomPost = sortedByClicks[sortedByClicks.length - 1];

    return {
      id: `ai-${Date.now()}`,
      campaignId: campaign.id,
      sourceMode: 'demo',
      criterionTag: 'C.P6 / C.P7',
      focusArea: 'Interpreting Simulated Campaign Data',
      strengths: topPost
        ? `Across ${publishedPosts.length} published simulated posts, your campaign generated ${totals.websiteClicks} simulated website clicks and an average ${totals.avgEngagementRate}% simulated engagement rate. Your strongest website-click post was on ${SIMULATED_PLATFORMS[topPost.platform].name}.`
        : 'Your analytics dashboard is ready to track simulated reach, engagement and website clicks against your measurable targets.',
      gapsOrIssues:
        bottomPost && topPost && bottomPost.id !== topPost.id
          ? `Notice the contrast between your highest-performing post (${analyticsByPost[topPost.id]?.websiteClicks || 0} simulated clicks) and lowest-performing post (${analyticsByPost[bottomPost.id]?.websiteClicks || 0} simulated clicks). Look at differences in CTA, website link and posting time.`
          : 'Publish at least 3 varied posts across different times or formats so you have meaningful simulated comparisons to analyse.',
      alignmentExplanation: `${primaryGuide.guidance} Avoid judging success by likes alone — always link the simulated numbers back to your campaign objective ("${campaign.primaryObjective}").`,
      improvements: [
        'Compare the factor breakdowns of your top and bottom simulated posts, then write your own explanation in the Analytics reflection box.',
        'Save a new Campaign Version after making 1–2 targeted edits (such as posting during 08:00–09:30 or strengthening the CTA) so you can compare before-and-after results.',
      ],
      reflectiveQuestion:
        'Looking at your simulated results so far, which single metric best shows whether you are meeting your café’s business objective — and why?',
      legalEthicalNote:
        'Remember to state clearly in your Unit 8 report that Campaign Studio metrics are simulated learning data rather than real platform analytics.',
      studentDecision: 'pending',
      studentExplanation: '',
      createdAt: now,
      updatedAt: now,
    };
  }

  if (focusType === 'next_post_idea') {
    const usedFormats = new Set(posts.map((p) => p.format));
    const suggestedFormat = !usedFormats.has('poll')
      ? 'Interactive Poll'
      : !usedFormats.has('video')
        ? 'Short Video Clip'
        : 'Website Link Card';
    const chosenPlatform = campaign.platforms[0]?.platform || 'snapgrid';

    return {
      id: `ai-${Date.now()}`,
      campaignId: campaign.id,
      sourceMode: 'demo',
      criterionTag: 'C.P7 / C.M3',
      focusArea: 'Optimising Your Next Simulated Post',
      strengths: `Your existing ${posts.length} planned/published posts establish a clear voice for ${campaign.cafeProfile.cafeName} in ${campaign.cafeProfile.location || 'your local area'}.`,
      gapsOrIssues: `You haven't yet tested a ${suggestedFormat} to see whether interactive or varied formats lift simulated engagement and website clicks.`,
      alignmentExplanation: `Testing a ${suggestedFormat} on ${SIMULATED_PLATFORMS[chosenPlatform].name} directly connects audience participation with your objective ("${campaign.primaryObjective}") and gives you concrete A/B comparison evidence for Unit 8.`,
      improvements: [
        `Plan a ${suggestedFormat} scheduled during a peak UK café window (08:30 morning coffee or 12:30 lunch) asking customers to choose between two signature menu items.`,
        `Include your Unit 15 website link (${campaign.cafeProfile.websiteUrl || 'café site'}) with a specific CTA inviting voters to check the full menu or reserve a table.`,
      ],
      reflectiveQuestion:
        'What specific audience insight from your earlier simulated posts or classmate feedback will you test in this next post?',
      legalEthicalNote:
        'Keep poll questions inclusive (for example, including plant-based or caffeine-free café choices) and ensure promotional claims remain accurate.',
      studentDecision: 'pending',
      studentExplanation: '',
      createdAt: now,
      updatedAt: now,
    };
  }

  // Default: campaign_overview
  const missingPieces: string[] = [];
  if (!campaign.cafeProfile.websiteUrl.trim()) missingPieces.push('Unit 15 website URL');
  if (campaign.targets.length < 2) missingPieces.push('at least 2 measurable targets');
  if (campaign.platforms.length < 2) missingPieces.push('platform justifications');
  if (campaign.keywords.length < 4) missingPieces.push('local SEO keywords');
  if (campaign.purposeJustification.trim().length < 25) missingPieces.push('justification linking your plan to the business');

  return {
    id: `ai-${Date.now()}`,
    campaignId: campaign.id,
    sourceMode: 'demo',
    criterionTag: 'B.P3 / B.M2',
    focusArea: 'Campaign Plan Coherence Check',
    strengths: `Your campaign "${campaign.title}" for ${campaign.cafeProfile.cafeName} has a focused objective ("${campaign.primaryObjective}") and defines ${campaign.platforms.length} simulated platform(s) alongside ${posts.length} planned/published post(s).`,
    gapsOrIssues:
      missingPieces.length > 0
        ? `To strengthen your planning evidence, review and complete: ${missingPieces.join(', ')}.`
        : 'Your core plan fields are populated. Check that every "Why does this suit your café and audience?" justification explains the reasoning rather than just describing the feature.',
    alignmentExplanation: `Strong Unit 8 campaigns show a clear thread: ${campaign.cafeProfile.cafeName}’s business need → objective ("${campaign.primaryObjective}") → target audience (${campaign.targetAudience.ageRange || 'local customers'}) → platform choice → measurable simulated targets.`,
    improvements: [
      campaign.targets.length > 0
        ? `Double-check that your target values (${campaign.targets.map((t) => `${t.label}: ${t.targetValue} ${t.unit}`).join('; ')}) are realistic for a short local café campaign and explain why in each rationale.`
        : 'Add 2–3 realistic measurable targets linked directly to your objective (for example, simulated website clicks and engagement rate).',
      'Ask at least one classmate to leave structured peer feedback on your published posts, then log how you responded in Campaign Versions.',
    ],
    reflectiveQuestion:
      'If a café owner asked why you chose these specific platforms instead of all four, what is your strongest single reason?',
    legalEthicalNote:
      'Ensure your Campaign Plan clearly documents UK GDPR privacy, image copyright permissions, and honest pricing (£) for any café promotions.',
    studentDecision: 'pending',
    studentExplanation: '',
    createdAt: now,
    updatedAt: now,
  };
}
