import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  Eye,
  ExternalLink,
  FileDown,
  FlaskConical,
  Info,
  MousePointerClick,
  Plus,
  Send,
  Sparkles,
  Target,
} from 'lucide-react';
import { AppTab } from '../types/campaign';
import { resolveAssetUrl, SIMULATED_PLATFORMS } from '../lib/constants';
import { useApp } from '../lib/store';
import { computeStageProgress } from '../lib/progressUtils';
import { aggregateCampaignMetrics, getPrimaryMetricForObjective } from '../lib/simulationEngine';

interface StudentDashboardProps {
  onSelectTab: (tab: AppTab) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({ onSelectTab }) => {
  const {
    currentUser,
    currentClass,
    activeCampaign,
    activeCampaignPosts,
    classFeedPosts,
    analyticsByPost,
    createNewCampaign,
  } = useApp();

  const [showNewModal, setShowNewModal] = useState(false);
  const [newCafeName, setNewCafeName] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newWebsite, setNewWebsite] = useState('https://');
  const [formError, setFormError] = useState('');

  const stages = computeStageProgress(activeCampaign, activeCampaignPosts);
  const overallPercent = Math.round(stages.reduce((s, st) => s + st.percent, 0) / stages.length);
  const readyCount = stages.filter((s) => s.status === 'ready').length;
  const nextStage = stages.find((s) => s.status !== 'ready') || stages[stages.length - 1];

  const publishedPosts = activeCampaignPosts.filter((p) => p.status === 'published');
  const publishedAnalytics = publishedPosts.map((p) => analyticsByPost[p.id]).filter(Boolean);
  const totals = aggregateCampaignMetrics(publishedAnalytics);
  const primaryKpi = getPrimaryMetricForObjective(activeCampaign.primaryObjective);

  const recentPeerFeedback = activeCampaignPosts
    .flatMap((p) => p.peerFeedback.filter((pf) => !pf.isHiddenByTeacher))
    .slice(0, 3);

  const feedPreviewPosts = classFeedPosts.slice(0, 3);

  const handleCreateCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCafeName.trim().length < 2 || newTitle.trim().length < 3) {
      setFormError('Please enter both a café name and a campaign title.');
      return;
    }
    createNewCampaign(newCafeName, newTitle, newWebsite);
    setShowNewModal(false);
    setNewCafeName('');
    setNewTitle('');
    setNewWebsite('https://');
    setFormError('');
    onSelectTab('setup');
  };

  return (
    <div className="space-y-6">
      {/* Polished Café Hero Card */}
      <section className="overflow-hidden rounded-3xl border border-[#E7DDD3] bg-white shadow-xs">
        <div
          className="h-2.5 w-full"
          style={{
            background: `linear-gradient(90deg, ${activeCampaign.cafeProfile.primaryColour}, #E09B78)`,
          }}
        />
        <div className="flex flex-col gap-5 p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div
              className="shrink-0 rounded-full p-[2.5px]"
              style={{
                background: `linear-gradient(135deg, ${activeCampaign.cafeProfile.primaryColour}, #E09B78)`,
              }}
            >
              <img
                src={resolveAssetUrl(activeCampaign.cafeProfile.logoUrl)}
                alt={`${activeCampaign.cafeProfile.cafeName} logo`}
                className="h-16 w-16 rounded-full border-2 border-white bg-white object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#F5EFE7] px-2.5 py-0.5 text-xs font-semibold text-[#62524A]">
                  {currentClass?.name || 'BTEC Level 3'}
                </span>
                <span className="rounded-full bg-[#B85D3B]/10 px-2.5 py-0.5 text-xs font-semibold text-[#8F4326]">
                  {activeCampaign.currentVersionLabel}
                </span>
              </div>
              <h1 className="font-display mt-1.5 text-2xl font-bold text-[#241914] sm:text-3xl">
                Welcome back, {currentUser.fullName.split(' ')[0]}
              </h1>
              <p className="mt-1 text-sm text-[#62524A]">
                <strong className="text-[#241914]">{activeCampaign.cafeProfile.cafeName}</strong> ·{' '}
                {activeCampaign.title}
              </p>
              {activeCampaign.cafeProfile.websiteUrl && (
                <a
                  href={activeCampaign.cafeProfile.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#B85D3B] hover:underline"
                >
                  Unit 15 Website: {activeCampaign.cafeProfile.websiteUrl}
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onSelectTab('feed')}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-[#E7DDD3] bg-[#F9F6F1] px-4 py-2.5 text-sm font-semibold text-[#241914] hover:border-[#B85D3B]"
            >
              <Compass className="h-4 w-4 text-[#B85D3B]" aria-hidden="true" />
              Class Feed
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('guide')}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-[#E7DDD3] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#4A3B34] hover:border-[#B85D3B]"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              How to Use
            </button>
            {currentUser.role === 'student' && (
              <button
                type="button"
                onClick={() => setShowNewModal(true)}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-[#E7DDD3] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#4A3B34] hover:border-[#B85D3B]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                New Campaign
              </button>
            )}
            <button
              type="button"
              onClick={() => onSelectTab('planner')}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-[#B85D3B] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#98492B]"
            >
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              Create Post
            </button>
          </div>
        </div>
      </section>

      {/* Simulated Snapshot Strip */}
      <section aria-labelledby="sim-kpi-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="sim-kpi-heading" className="font-display text-lg font-bold text-[#241914]">
            Campaign Snapshot
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-950">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            Simulated learning data — not real platform analytics
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-3xl border border-[#E7DDD3] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-[#62524A]">Published Posts</p>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F5EFE7] text-[#B85D3B]">
                <Send className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#241914]">
              {publishedPosts.length}{' '}
              <span className="text-sm font-medium text-[#62524A]">of {activeCampaignPosts.length} planned</span>
            </p>
            <p className="mt-1 text-xs text-[#62524A]">Across {activeCampaign.platforms.length} chosen platform(s)</p>
          </div>

          <div className="rounded-3xl border border-[#E7DDD3] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-[#62524A]">Sim Website Clicks</p>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#B85D3B]/10 text-[#B85D3B]">
                <MousePointerClick className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#B85D3B]">{totals.websiteClicks}</p>
            <p className="mt-1 text-xs text-[#62524A]">Links to your Unit 15 website</p>
          </div>

          <div className="rounded-3xl border border-[#E7DDD3] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-[#62524A]">Simulated Reach</p>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F5EFE7] text-[#241914]">
                <Eye className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#241914]">{totals.estimatedReach.toLocaleString('en-GB')}</p>
            <p className="mt-1 text-xs text-[#62524A]">Avg. engagement: {totals.avgEngagementRate}%</p>
          </div>

          <div className="rounded-3xl border border-[#E7DDD3] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-[#62524A]">Objective Focus</p>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#38664E]/10 text-[#38664E]">
                <Target className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-sm font-bold text-[#38664E]">{primaryKpi.title}</p>
            <p className="mt-1 line-clamp-2 text-xs text-[#62524A]">{activeCampaign.primaryObjective}</p>
          </div>
        </div>
      </section>

      {/* Visually Clear 8-Stage Campaign Roadmap */}
      <section
        className="rounded-3xl border border-[#E7DDD3] bg-white p-6 shadow-xs"
        aria-labelledby="journey-heading"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="journey-heading" className="font-display text-xl font-bold text-[#241914]">
              Your Campaign Journey
            </h2>
            <p className="mt-1 text-sm text-[#62524A]">
              {readyCount} of {stages.length} stages ready · Next recommended:{' '}
              <button
                type="button"
                onClick={() => onSelectTab(nextStage.navTab)}
                className="font-bold text-[#B85D3B] hover:underline"
              >
                {nextStage.title} →
              </button>
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl bg-[#F9F6F1] px-4 py-2.5">
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-wider text-[#62524A]">
                Checklist Guidance
              </span>
              <span className="text-lg font-bold text-[#241914]">{overallPercent}%</span>
            </div>
            <div className="h-3 w-28 overflow-hidden rounded-full bg-[#E7DDD3]">
              <div
                className="h-full rounded-full bg-[#B85D3B] transition-all"
                style={{ width: `${overallPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Explicit non-grading notice */}
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#E7DDD3] bg-[#F9F6F1] px-4 py-3 text-xs text-[#4A3B34]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#B85D3B]" aria-hidden="true" />
          <p>
            <strong>Guidance only:</strong> Stage progress helps you organise your work for Unit 8 Assignment 2. It does{' '}
            <strong>not</strong> calculate or imply a Pass, Merit or Distinction grade.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {stages.map((stage) => {
            const badgeStyle =
              stage.status === 'ready'
                ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                : stage.status === 'in_progress'
                  ? 'bg-amber-50 text-amber-950 border-amber-200'
                  : 'bg-[#F5EFE7] text-[#62524A] border-[#E7DDD3]';
            const statusText =
              stage.status === 'ready'
                ? 'Ready'
                : stage.status === 'in_progress'
                  ? 'In progress'
                  : 'Not started';

            return (
              <button
                key={stage.stageNumber}
                type="button"
                onClick={() => onSelectTab(stage.navTab)}
                className="group flex flex-col justify-between rounded-2xl border border-[#E7DDD3] bg-[#FCF9F5] p-4 text-left transition hover:-translate-y-0.5 hover:border-[#B85D3B] hover:bg-white hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                        stage.status === 'ready'
                          ? 'bg-[#38664E] text-white'
                          : stage.status === 'in_progress'
                            ? 'bg-[#B85D3B] text-white'
                            : 'bg-[#EFE7DF] text-[#4A3B34]'
                      }`}
                    >
                      {stage.stageNumber}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-[#241914] group-hover:text-[#B85D3B]">
                        {stage.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#62524A]">{stage.hint}</p>
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeStyle}`}>
                    {statusText}
                  </span>
                </div>

                <div className="mt-3.5 flex items-center justify-between gap-3">
                  <div className="flex flex-1 items-center gap-2">
                    {stage.status === 'ready' ? (
                      <CheckCircle2 className="h-4 w-4 text-[#38664E]" aria-hidden="true" />
                    ) : stage.status === 'in_progress' ? (
                      <Clock className="h-4 w-4 text-[#B85D3B]" aria-hidden="true" />
                    ) : (
                      <Circle className="h-4 w-4 text-[#B8A89B]" aria-hidden="true" />
                    )}
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E7DDD3]">
                      <div
                        className={`h-full rounded-full transition-all ${
                          stage.status === 'ready' ? 'bg-[#38664E]' : 'bg-[#B85D3B]'
                        }`}
                        style={{ width: `${stage.percent}%` }}
                      />
                    </div>
                    <span className="w-8 text-right text-xs font-semibold text-[#62524A]">{stage.percent}%</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#241914] group-hover:text-[#B85D3B]">
                    Open
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Latest in Class Feed Visual Preview Strip */}
      <section className="rounded-3xl border border-[#E7DDD3] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#241914]">Latest in Your Class Feed</h2>
            <p className="text-xs text-[#62524A]">
              Explore classmates’ published café posts and share constructive peer feedback.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab('feed')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5EFE7] px-3.5 py-2 text-xs font-bold text-[#8F4326] hover:bg-[#B85D3B] hover:text-white"
          >
            Open Class Feed
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {feedPreviewPosts.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-[#D8C9BC] bg-[#F9F6F1] p-6 text-center">
            <p className="text-sm font-bold text-[#241914]">No class posts yet</p>
            <p className="mt-1 text-xs text-[#62524A]">
              Publish your first simulated café post from the Content Planner to start the Class Feed.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {feedPreviewPosts.map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() => onSelectTab('feed')}
                className="group overflow-hidden rounded-2xl border border-[#E7DDD3] bg-[#FCF9F5] text-left transition hover:-translate-y-0.5 hover:border-[#B85D3B] hover:shadow-sm"
              >
                {post.mediaUrl && (
                  <div className="relative h-36 overflow-hidden bg-[#EFE7DF]">
                    <img
                      src={resolveAssetUrl(post.mediaUrl, '')}
                      alt={post.mediaAlt || post.cafeName}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span
                      className="absolute left-2.5 top-2.5 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                      style={{ backgroundColor: SIMULATED_PLATFORMS[post.platform].badgeColour }}
                    >
                      {SIMULATED_PLATFORMS[post.platform].name}
                    </span>
                  </div>
                )}
                <div className="p-3.5">
                  <p className="truncate text-xs font-bold text-[#241914]">{post.cafeName}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-[#62524A]">{post.caption}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Bottom 2-column Quick Actions & Recent Peer Feedback */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-[#E7DDD3] bg-white p-5 shadow-xs">
          <h2 className="font-display text-lg font-bold text-[#241914]">Recommended Next Steps</h2>
          <div className="mt-3 space-y-2.5">
            <button
              type="button"
              onClick={() => onSelectTab('coach')}
              className="flex w-full items-center justify-between rounded-2xl border border-[#E7DDD3] bg-[#FCF9F5] p-3.5 text-left hover:border-[#B85D3B] hover:bg-white"
            >
              <span className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#B85D3B]/12 text-[#B85D3B]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-bold text-[#241914]">Ask the AI Campaign Coach</span>
                  <span className="block text-xs text-[#62524A]">
                    Get supportive formative pointers and record your own decisions.
                  </span>
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-[#62524A]" />
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('analytics')}
              className="flex w-full items-center justify-between rounded-2xl border border-[#E7DDD3] bg-[#FCF9F5] p-3.5 text-left hover:border-[#B85D3B] hover:bg-white"
            >
              <span className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F5EFE7] text-[#241914]">
                  <BarChart3 className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-bold text-[#241914]">Review Simulated Analytics & SEO</span>
                  <span className="block text-xs text-[#62524A]">
                    Compare post formats, timing and Unit 15 website clicks against targets.
                  </span>
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-[#62524A]" />
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('report')}
              className="flex w-full items-center justify-between rounded-2xl border border-[#E7DDD3] bg-[#FCF9F5] p-3.5 text-left hover:border-[#B85D3B] hover:bg-white"
            >
              <span className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#38664E]/12 text-[#38664E]">
                  <FileDown className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-bold text-[#241914]">Generate Evidence Report (.docx / .pdf)</span>
                  <span className="block text-xs text-[#62524A]">
                    Organise campaign facts with prompts for your own written evaluation.
                  </span>
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-[#62524A]" />
            </button>
          </div>
        </section>

        <section className="rounded-3xl border border-[#E7DDD3] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#241914]">Recent Classmate Feedback</h2>
            <button
              type="button"
              onClick={() => onSelectTab('feed')}
              className="text-xs font-bold text-[#B85D3B] hover:underline"
            >
              View all
            </button>
          </div>

          {recentPeerFeedback.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-[#D8C9BC] bg-[#F9F6F1] p-6 text-center">
              <p className="text-sm font-bold text-[#241914]">No peer feedback yet</p>
              <p className="mt-1 text-xs text-[#62524A]">
                Publish a post to the Class Feed and ask classmates to review whether it suits your audience and objective.
              </p>
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              {recentPeerFeedback.map((pf) => (
                <div key={pf.id} className="rounded-2xl border border-[#E7DDD3] bg-[#FCF9F5] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#241914]">{pf.reviewerName}</span>
                    <div className="flex gap-1.5">
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-900">
                        {pf.suitsAudience ? 'Suits audience' : 'Review audience fit'}
                      </span>
                      <span className="rounded-full bg-[#F5EFE7] px-2 py-0.5 text-[11px] font-semibold text-[#4A3B34]">
                        {pf.suitsObjective ? 'Suits objective' : 'Review objective fit'}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-[#241914]">
                    <strong>Strength:</strong> {pf.strengthNote}
                  </p>
                  <p className="mt-1 text-xs text-[#62524A]">
                    <strong>Suggestion:</strong> {pf.suggestionNote}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Create New Campaign Modal */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#241914]/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-campaign-title"
        >
          <div className="w-full max-w-md rounded-3xl border border-[#E7DDD3] bg-white p-6 shadow-xl">
            <h2 id="new-campaign-title" className="font-display text-xl font-bold text-[#241914]">
              Start a New Café Campaign
            </h2>
            <p className="mt-1 text-sm text-[#62524A]">
              Connect your café from Unit 15 Website Development and build a fresh campaign plan.
            </p>
            <form onSubmit={handleCreateCampaign} className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="new-cafe-name" className="block text-sm font-semibold text-[#241914]">
                  Café Name *
                </label>
                <input
                  id="new-cafe-name"
                  type="text"
                  value={newCafeName}
                  onChange={(e) => setNewCafeName(e.target.value)}
                  placeholder="e.g. Redland Espresso & Kitchen"
                  className="mt-1 w-full rounded-xl border border-[#DDD0C4] bg-[#F9F6F1] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="new-camp-title" className="block text-sm font-semibold text-[#241914]">
                  Campaign Title *
                </label>
                <input
                  id="new-camp-title"
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Winter Warmers Website Launch"
                  className="mt-1 w-full rounded-xl border border-[#DDD0C4] bg-[#F9F6F1] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="new-unit15-url" className="block text-sm font-semibold text-[#241914]">
                  Unit 15 Website URL
                </label>
                <input
                  id="new-unit15-url"
                  type="url"
                  value={newWebsite}
                  onChange={(e) => setNewWebsite(e.target.value)}
                  placeholder="https://mycafe-u15.example.co.uk"
                  className="mt-1 w-full rounded-xl border border-[#DDD0C4] bg-[#F9F6F1] px-3.5 py-2 text-sm"
                />
              </div>
              {formError && <p className="text-xs font-semibold text-red-700">{formError}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="rounded-xl border border-[#DDD0C4] px-4 py-2 text-sm font-semibold text-[#241914] hover:bg-[#F5EFE7]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#B85D3B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#98492B]"
                >
                  Create Campaign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
