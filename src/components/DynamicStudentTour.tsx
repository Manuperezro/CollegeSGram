import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Circle,
  ClipboardList,
  Compass,
  FileDown,
  GitBranch,
  KeyRound,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { AppTab } from '../types/campaign';
import {
  computeCriteriaEvidenceReadiness,
  computeStageProgress,
  MIN_REQUIRED_POSTS,
} from '../lib/progressUtils';
import { useApp } from '../lib/store';

interface DynamicStudentTourProps {
  open: boolean;
  onClose: () => void;
  onSelectTab: (tab: AppTab) => void;
}

interface TourChecklistItem {
  label: string;
  done: boolean;
}

interface TourStep {
  id: string;
  stepNumber: number;
  title: string;
  subtitle: string;
  description: string;
  tip: string;
  criteriaTags: string[];
  targetTab: AppTab;
  ctaLabel: string;
  icon: React.FC<{ className?: string }>;
  checklist: TourChecklistItem[];
}

export const DynamicStudentTour: React.FC<DynamicStudentTourProps> = ({
  open,
  onClose,
  onSelectTab,
}) => {
  const { currentClass, activeCampaign, activeCampaignPosts, classFeedPosts, currentUser } = useApp();

  const publishedPosts = useMemo(
    () => activeCampaignPosts.filter((p) => p.status === 'published'),
    [activeCampaignPosts],
  );
  const distinctFormats = useMemo(
    () => new Set(publishedPosts.map((p) => p.format)).size,
    [publishedPosts],
  );
  const reviewedAiCount = useMemo(
    () => activeCampaign.aiFeedback.filter((f) => f.studentDecision !== 'pending').length,
    [activeCampaign.aiFeedback],
  );
  const peerFeedbackGivenCount = useMemo(
    () =>
      classFeedPosts.reduce(
        (sum, p) =>
          sum + p.peerFeedback.filter((pf) => pf.reviewerId === currentUser.id).length,
        0,
      ),
    [classFeedPosts, currentUser.id],
  );
  const peerFeedbackReceivedCount = useMemo(
    () => activeCampaignPosts.reduce((sum, p) => sum + p.peerFeedback.length, 0),
    [activeCampaignPosts],
  );

  const stages = useMemo(
    () => computeStageProgress(activeCampaign, activeCampaignPosts),
    [activeCampaign, activeCampaignPosts],
  );
  const criteria = useMemo(
    () => computeCriteriaEvidenceReadiness(activeCampaign, activeCampaignPosts),
    [activeCampaign, activeCampaignPosts],
  );

  const steps: TourStep[] = useMemo(
    () => [
      {
        id: 'join-group',
        stepNumber: 1,
        title: 'Join Your Class Group',
        subtitle: 'Connect to Group A or Group B so your teacher and classmates can see your work',
        description:
          'Your campaign stays private inside your college class group. Check the bottom-left sidebar to confirm you are in the right group, or click “Join Group with Code” and enter your teacher’s code (for example GROUP-A-26 or GROUP-B-26).',
        tip: 'Only students in your group can see and interact with your posts.',
        criteriaTags: ['Setup'],
        targetTab: 'dashboard',
        ctaLabel: 'Check My Dashboard',
        icon: KeyRound,
        checklist: [
          { label: `Joined a class group (${currentClass?.name || 'Not joined yet'})`, done: Boolean(currentClass) },
          { label: `Active campaign created (${activeCampaign.cafeProfile.cafeName})`, done: activeCampaign.cafeProfile.cafeName.trim().length > 2 },
        ],
      },
      {
        id: 'cafe-setup',
        stepNumber: 2,
        title: 'Set Up Your Café Profile & Objectives',
        subtitle: 'Connect your Unit 15 café website and set measurable targets',
        description:
          'Add your café name, logo, location, brand colours, and the URL for the café website you built in Unit 15. Then choose a clear campaign objective and at least two realistic targets (such as website clicks or enquiries).',
        tip: 'Your chosen objective decides which simulated metric matters most later.',
        criteriaTags: ['B.P3', 'B.M2'],
        targetTab: 'setup',
        ctaLabel: 'Open Café & Objectives',
        icon: Store,
        checklist: [
          { label: 'Café name, description and Unit 15 website URL entered', done: stages[0]?.percent >= 80 },
          { label: 'Campaign objective and at least 2 measurable targets set', done: stages[1]?.percent >= 75 },
          { label: 'Written justification explaining why the objective fits your café', done: activeCampaign.objectiveJustification.trim().length > 20 },
        ],
      },
      {
        id: 'campaign-plan',
        stepNumber: 3,
        title: 'Build Your Guided Campaign Plan',
        subtitle: 'Define your target audience, platforms, keywords, legal rules and risks',
        description:
          'Complete the guided forms in My Campaign. Explain who your customers are, why you picked each social media platform, which keywords and hashtags link back to your Unit 15 website, and how you will handle legal, ethical and reputation risks.',
        tip: 'Strong “why” explanations directly build evidence for B.M2 (justifying choices).',
        criteriaTags: ['B.P3', 'B.M2'],
        targetTab: 'plan',
        ctaLabel: 'Open Campaign Plan',
        icon: ClipboardList,
        checklist: [
          { label: 'Target audience profile and justification completed', done: stages[2]?.percent >= 80 },
          { label: 'At least 2 platforms justified + 3 keywords & 3 hashtags added', done: activeCampaign.platforms.length >= 2 && activeCampaign.keywords.length >= 3 && activeCampaign.hashtags.length >= 3 },
          { label: 'Legal/ethical considerations and at least 2 campaign risks logged', done: activeCampaign.legalEthicalConsiderations.trim().length > 20 && activeCampaign.risks.length >= 2 },
        ],
      },
      {
        id: 'content-planner',
        stepNumber: 4,
        title: `Create & Publish at Least ${MIN_REQUIRED_POSTS} Posts`,
        subtitle: `Currently ${publishedPosts.length} of ${MIN_REQUIRED_POSTS} published — mix formats, times and calls to action`,
        description:
          `Use the Content Planner to schedule and publish at least ${MIN_REQUIRED_POSTS} varied simulated posts across your chosen platforms. Mix formats (image, poll, story, video, link), include relevant hashtags, write a clear call to action, and link back to your Unit 15 website.`,
        tip: 'Always preview each post before clicking Publish so you can check readability and alt text.',
        criteriaTags: ['C.P5'],
        targetTab: 'planner',
        ctaLabel: 'Open Content Planner',
        icon: CalendarDays,
        checklist: [
          { label: `At least 5 posts planned (${activeCampaignPosts.length} total created)`, done: activeCampaignPosts.length >= 5 },
          { label: `At least ${MIN_REQUIRED_POSTS} posts published (${publishedPosts.length}/${MIN_REQUIRED_POSTS})`, done: publishedPosts.length >= MIN_REQUIRED_POSTS },
          { label: `Use at least 3 different post formats (${distinctFormats} used so far)`, done: distinctFormats >= 3 },
        ],
      },
      {
        id: 'class-feed',
        stepNumber: 5,
        title: 'Scroll & Review Classmates’ Work in Class Feed',
        subtitle: 'Your Instagram-style private classroom social space',
        description:
          'Open Class Feed to scroll other students’ posts in your group (“Classmates’ Feed”) or browse visually in “Explore Grid”. Like posts, vote in polls, write constructive comments and submit structured Peer Feedback checking whether each post suits its audience and objective.',
        tip: 'Peer feedback you receive and give is saved automatically for your Unit 8 evidence report.',
        criteriaTags: ['B.P4', 'C.M3'],
        targetTab: 'feed',
        ctaLabel: 'Open Class Feed',
        icon: Compass,
        checklist: [
          { label: `Give peer feedback on a classmate’s post (${peerFeedbackGivenCount} given)`, done: peerFeedbackGivenCount >= 1 },
          { label: `Receive peer feedback on your own posts (${peerFeedbackReceivedCount} received)`, done: peerFeedbackReceivedCount >= 1 },
          { label: 'Explore classmates’ cafés in Classmates’ Feed or Explore Grid', done: classFeedPosts.length > 0 && publishedPosts.length >= 1 },
        ],
      },
      {
        id: 'analytics-seo',
        stepNumber: 6,
        title: 'Analyse Simulated Results & Record SEO Evidence',
        subtitle: 'Compare formats, timings and Unit 15 website clicks against your targets',
        description:
          'Open Analytics to inspect your simulated reach, likes, shares and website clicks. Look at which post formats and posting times performed best, write your own explanation of why, and record your SEO improvements plus any real search check evidence.',
        tip: 'All analytics in Campaign Studio are simulated learning data — explain what they suggest rather than treating them as real platform stats.',
        criteriaTags: ['C.P6'],
        targetTab: 'analytics',
        ctaLabel: 'Open Analytics & SEO',
        icon: BarChart3,
        checklist: [
          { label: 'Written your own analytics interpretation explaining why results happened', done: activeCampaign.analyticsInterpretation.trim().length > 20 },
          { label: 'Recorded planned SEO improvements linking posts to your Unit 15 site', done: activeCampaign.seo.plannedImprovements.trim().length > 15 },
          { label: 'Logged at least 1 real search ranking check you carried out separately', done: activeCampaign.seo.realRankingEvidence.length >= 1 },
        ],
      },
      {
        id: 'coach-versions',
        stepNumber: 7,
        title: 'Use AI Campaign Coach & Save Improved Versions',
        subtitle: 'Show how you reviewed feedback and improved your campaign over time',
        description:
          'Request formative feedback from the AI Campaign Coach. For each suggestion, decide whether to Accept, Adapt or Not Use it and explain why in your own words. Then improve your posts/plan and save a new Campaign Version (e.g. Improved content version → Final campaign).',
        tip: 'Deciding NOT to use a suggestion with a clear reason is great evidence of independent judgement!',
        criteriaTags: ['B.P4', 'C.P7', 'C.M3'],
        targetTab: 'coach',
        ctaLabel: 'Open AI Campaign Coach',
        icon: Sparkles,
        checklist: [
          { label: `Recorded at least 1 AI Coach decision (${reviewedAiCount} recorded)`, done: reviewedAiCount >= 1 },
          { label: `Saved at least 2 campaign versions (${activeCampaign.versions.length} saved)`, done: activeCampaign.versions.length >= 2 },
          { label: 'Documented what you changed based on feedback', done: activeCampaign.reflection.changesMade.trim().length > 15 },
        ],
      },
      {
        id: 'report-export',
        stepNumber: 8,
        title: 'Complete Reflections & Export Evidence Report',
        subtitle: 'Download your editable Word (.docx) and fixed PDF evidence pack',
        description:
          'Fill in your student reflection prompts in Versions & Reflection (what worked, targets met, audience match, responsibility and self-management). Then open Evidence Report to export both a .docx (to add your final written analysis) and a fixed .pdf copy.',
        tip: 'Campaign Studio organises your campaign facts — your own written evaluation completes the assignment.',
        criteriaTags: ['BC.D2', 'BC.D3'],
        targetTab: 'report',
        ctaLabel: 'Open Evidence Report',
        icon: FileDown,
        checklist: [
          { label: 'Completed at least 4 reflection prompts in Versions & Reflection', done: stages[7]?.percent >= 33 },
          { label: 'Reviewed the Unit 8 criteria index (B.P3 – BC.D3)', done: criteria.filter((c) => c.status === 'ready').length >= 4 },
          { label: `Exported an Evidence Report (${activeCampaign.reports.length} exported)`, done: activeCampaign.reports.length >= 1 },
        ],
      },
    ],
    [
      currentClass,
      activeCampaign,
      activeCampaignPosts,
      publishedPosts,
      distinctFormats,
      reviewedAiCount,
      peerFeedbackGivenCount,
      peerFeedbackReceivedCount,
      classFeedPosts.length,
      stages,
      criteria,
    ],
  );

  // Start on the first step that still has unchecked items so returning students jump straight to what's next
  const firstIncompleteIndex = useMemo(() => {
    const idx = steps.findIndex((st) => st.checklist.some((c) => !c.done));
    return idx === -1 ? 0 : idx;
  }, [steps]);

  const [currentIdx, setCurrentIdx] = useState(0);

  useEffect(() => {
    if (open) {
      setCurrentIdx(firstIncompleteIndex);
    }
  }, [open, firstIncompleteIndex]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeStep = steps[currentIdx];
  const StepIcon = activeStep.icon;
  const stepDoneCount = activeStep.checklist.filter((c) => c.done).length;
  const isStepComplete = stepDoneCount === activeStep.checklist.length;
  const totalCompletedSteps = steps.filter((s) => s.checklist.every((c) => c.done)).length;
  const overallTourPct = Math.round((totalCompletedSteps / steps.length) * 100);

  const handleGoToStep = () => {
    onSelectTab(activeStep.targetTab);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#262626]/60 p-3 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dynamic-tour-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#EFE2D9] bg-white shadow-2xl">
        {/* Top thin brand gradient accent */}
        <div className="bg-brand-gradient h-1.5 w-full shrink-0" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#EFE2D9] px-5 py-4 sm:px-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#FDEBF3] px-2.5 py-0.5 text-[11px] font-bold text-[#C13584]">
                Interactive Student Walkthrough
              </span>
              <span className="text-xs font-semibold text-[#665D58]">
                Step {activeStep.stepNumber} of {steps.length} · {totalCompletedSteps}/{steps.length} complete
              </span>
            </div>
            <h2 id="dynamic-tour-title" className="font-display mt-1 text-xl font-bold text-[#262626]">
              How to Complete Your Unit 8 Campaign
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close interactive tutorial"
            className="rounded-xl p-1.5 text-[#665D58] hover:bg-[#FFF2EA] hover:text-[#262626]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Live Stepper Strip */}
        <div className="border-b border-[#EFE2D9] bg-[#FFF9F5] px-5 py-3 sm:px-6">
          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[#665D58]">
            <span>Live walkthrough progress (guidance only — not a grade)</span>
            <span className="font-bold text-[#262626]">{overallTourPct}%</span>
          </div>
          <div className="grid grid-cols-8 gap-1.5">
            {steps.map((st, idx) => {
              const allDone = st.checklist.every((c) => c.done);
              const active = idx === currentIdx;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  aria-label={`Jump to step ${st.stepNumber}: ${st.title}`}
                  className={`flex h-8 items-center justify-center rounded-xl text-xs font-bold transition ${
                    active
                      ? 'btn-brand-gradient shadow-xs'
                      : allDone
                        ? 'bg-[#38664E] text-white hover:opacity-90'
                        : 'border border-[#EFE2D9] bg-white text-[#665D58] hover:border-[#C13584]'
                  }`}
                >
                  {allDone && !active ? (
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    st.stepNumber
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-4">
          <div className="flex items-start gap-3.5">
            <div className="bg-brand-gradient flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-xs">
              <StepIcon className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-lg font-bold text-[#262626]">
                  {activeStep.stepNumber}. {activeStep.title}
                </h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    isStepComplete
                      ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                      : stepDoneCount > 0
                        ? 'bg-amber-50 text-amber-950 border border-amber-200'
                        : 'bg-[#FFF2EA] text-[#665D58] border border-[#EFE2D9]'
                  }`}
                >
                  {isStepComplete
                    ? 'Ready'
                    : stepDoneCount > 0
                      ? `${stepDoneCount}/${activeStep.checklist.length} done`
                      : 'Next up'}
                </span>
              </div>
              <p className="mt-0.5 text-xs font-semibold text-[#C13584]">{activeStep.subtitle}</p>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-[#262626]">{activeStep.description}</p>

          {/* Dynamic Live Checklist */}
          <div className="rounded-2xl border border-[#EFE2D9] bg-[#FFF9F5] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#665D58]">
                Your live checklist for this step
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeStep.criteriaTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-[#EFE2D9] bg-white px-2 py-0.5 text-[10px] font-bold text-[#262626]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            <ul className="space-y-2">
              {activeStep.checklist.map((item) => (
                <li
                  key={item.label}
                  className={`flex items-start gap-2.5 rounded-xl px-3 py-2 text-xs ${
                    item.done
                      ? 'bg-emerald-50/80 text-emerald-950 font-semibold'
                      : 'bg-white text-[#262626] border border-[#EFE2D9]'
                  }`}
                >
                  {item.done ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#38664E]" aria-hidden="true" />
                  ) : (
                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#C13584]/60" aria-hidden="true" />
                  )}
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Practical tip */}
          <div className="flex items-start gap-2.5 rounded-2xl border border-[#E1306C]/20 bg-[#FDEBF3]/50 px-4 py-3 text-xs text-[#262626]">
            <GitBranch className="mt-0.5 h-4 w-4 shrink-0 text-[#C13584]" aria-hidden="true" />
            <p>
              <strong className="text-[#9E245B]">Tip:</strong> {activeStep.tip}
            </p>
          </div>
        </div>

        {/* Footer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFE2D9] bg-[#FFF9F5] px-5 py-3.5 sm:px-6">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EFE2D9] bg-white px-3.5 py-2 text-xs font-semibold text-[#262626] hover:border-[#C13584] disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Previous
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleGoToStep}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C13584]/35 bg-[#FDEBF3] px-3.5 py-2 text-xs font-bold text-[#9E245B] hover:bg-[#FDEBF3]/80"
            >
              {activeStep.ctaLabel} <ArrowRight className="h-3.5 w-3.5" />
            </button>

            {currentIdx < steps.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.min(steps.length - 1, i + 1))}
                className="btn-brand-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
              >
                Next Step <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="btn-brand-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
              >
                Finish Tour
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
