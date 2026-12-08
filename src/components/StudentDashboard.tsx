import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  FileDown,
  FlaskConical,
  Info,
  Plus,
  Sparkles,
} from 'lucide-react';
import { AppTab } from '../types/campaign';
import { resolveAssetUrl } from '../lib/constants';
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
  const publishedPosts = activeCampaignPosts.filter((p) => p.status === 'published');
  const publishedAnalytics = publishedPosts.map((p) => analyticsByPost[p.id]).filter(Boolean);
  const totals = aggregateCampaignMetrics(publishedAnalytics);
  const primaryKpi = getPrimaryMetricForObjective(activeCampaign.primaryObjective);

  const recentPeerFeedback = activeCampaignPosts
    .flatMap((p) => p.peerFeedback.filter((pf) => !pf.isHiddenByTeacher))
    .slice(0, 3);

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
      {/* Hero Banner */}
      <section className="overflow-hidden rounded-2xl border border-[#E6DCD2] bg-white shadow-xs">
        <div
          className="h-2 w-full"
          style={{
            background: `linear-gradient(90deg, ${activeCampaign.cafeProfile.primaryColour}, ${activeCampaign.cafeProfile.accentColour})`,
          }}
        />
        <div className="flex flex-col gap-5 p-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4">
            <img
              src={resolveAssetUrl(activeCampaign.cafeProfile.logoUrl)}
              alt={`${activeCampaign.cafeProfile.cafeName} logo`}
              className="h-16 w-16 shrink-0 rounded-2xl border border-[#E6DCD2] object-cover shadow-xs"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#F3ECE4] px-2.5 py-0.5 text-xs font-semibold text-[#5F5048]">
                  {currentClass?.name || 'BTEC Level 3'}
                </span>
                <span className="rounded-full bg-[#1E2D45]/10 px-2.5 py-0.5 text-xs font-semibold text-[#1E2D45]">
                  Stage: {activeCampaign.currentVersionLabel}
                </span>
              </div>
              <h1 className="font-display mt-1.5 text-2xl font-bold text-[#2C1E18] sm:text-3xl">
                Welcome back, {currentUser.fullName.split(' ')[0]}
              </h1>
              <p className="mt-1 text-sm text-[#5F5048]">
                Active campaign: <strong className="text-[#2C1E18]">{activeCampaign.title}</strong> for{' '}
                <strong className="text-[#2C1E18]">{activeCampaign.cafeProfile.cafeName}</strong>
              </p>
              {activeCampaign.cafeProfile.websiteUrl && (
                <a
                  href={activeCampaign.cafeProfile.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#B85D3B] hover:underline"
                >
                  Unit 15 Café Website: {activeCampaign.cafeProfile.websiteUrl}
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onSelectTab('guide')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E2D45]/25 bg-[#1E2D45]/5 px-3.5 py-2.5 text-sm font-semibold text-[#1E2D45] hover:bg-[#1E2D45]/10"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              How to Use
            </button>
            {currentUser.role === 'student' && (
              <button
                type="button"
                onClick={() => setShowNewModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm font-semibold text-[#2C1E18] hover:bg-[#F3ECE4]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                New Campaign
              </button>
            )}
            <button
              type="button"
              onClick={() => onSelectTab('planner')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#B85D3B] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#9E4C2D]"
            >
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              Plan or Create Post
            </button>
          </div>
        </div>
      </section>

      {/* Simulated Snapshot KPIs */}
      <section aria-labelledby="sim-kpi-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="sim-kpi-heading" className="font-display text-lg font-bold text-[#2C1E18]">
            Campaign Snapshot
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100/90 px-3 py-1 text-xs font-semibold text-amber-950">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            Simulated learning data — not real platform analytics
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E6DCD2] bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5F5048]">Published Simulated Posts</p>
            <p className="mt-2 text-2xl font-bold text-[#2C1E18]">
              {publishedPosts.length}{' '}
              <span className="text-sm font-medium text-[#5F5048]">of {activeCampaignPosts.length} planned</span>
            </p>
            <p className="mt-1 text-xs text-[#5F5048]">Across {activeCampaign.platforms.length} chosen platform(s)</p>
          </div>

          <div className="rounded-2xl border border-[#E6DCD2] bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5F5048]">Simulated Website Clicks</p>
            <p className="mt-2 text-2xl font-bold text-[#B85D3B]">{totals.websiteClicks}</p>
            <p className="mt-1 text-xs text-[#5F5048]">Links back to your Unit 15 website</p>
          </div>

          <div className="rounded-2xl border border-[#E6DCD2] bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5F5048]">Simulated Reach</p>
            <p className="mt-2 text-2xl font-bold text-[#1E2D45]">{totals.estimatedReach.toLocaleString('en-GB')}</p>
            <p className="mt-1 text-xs text-[#5F5048]">Avg. engagement: {totals.avgEngagementRate}%</p>
          </div>

          <div className="rounded-2xl border border-[#E6DCD2] bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5F5048]">Objective Focus</p>
            <p className="mt-2 text-sm font-bold text-[#3D6B52]">{primaryKpi.title}</p>
            <p className="mt-1 line-clamp-2 text-xs text-[#5F5048]">{activeCampaign.primaryObjective}</p>
          </div>
        </div>
      </section>

      {/* 8-Stage Student Onboarding Journey */}
      <section className="rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs" aria-labelledby="journey-heading">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="journey-heading" className="font-display text-xl font-bold text-[#2C1E18]">
              Your 8-Stage Unit 8 Campaign Journey
            </h2>
            <p className="mt-1 text-sm text-[#5F5048]">
              Follow these stages to plan, test, refine and document your café social media campaign.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#5F5048]">
                Checklist Progress
              </span>
              <span className="text-lg font-bold text-[#1E2D45]">{overallPercent}%</span>
            </div>
            <div className="h-3 w-28 overflow-hidden rounded-full bg-[#F3ECE4]">
              <div
                className="h-full rounded-full bg-[#3D6B52] transition-all"
                style={{ width: `${overallPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Explicit non-grading notice */}
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#1E2D45]/15 bg-[#1E2D45]/5 px-4 py-3 text-xs text-[#1E2D45]">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            <strong>Guidance only:</strong> Stage progress helps you keep track of your evidence for Unit 8 Assignment 2. It does <strong>not</strong> calculate or imply a Pass, Merit or Distinction grade.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {stages.map((stage) => {
            const badgeStyle =
              stage.status === 'ready'
                ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                : stage.status === 'in_progress'
                  ? 'bg-amber-50 text-amber-950 border-amber-200'
                  : 'bg-stone-100 text-stone-700 border-stone-200';
            const statusText =
              stage.status === 'ready'
                ? 'Evidence ready'
                : stage.status === 'in_progress'
                  ? 'In progress'
                  : 'Not started';

            return (
              <button
                key={stage.stageNumber}
                type="button"
                onClick={() => onSelectTab(stage.navTab)}
                className="group flex flex-col justify-between rounded-xl border border-[#E6DCD2] bg-[#FAF7F2]/60 p-4 text-left transition hover:border-[#B85D3B] hover:bg-white hover:shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#1E2D45] text-xs font-bold text-white">
                      {stage.stageNumber}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-[#2C1E18] group-hover:text-[#B85D3B]">
                        {stage.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#5F5048]">{stage.hint}</p>
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeStyle}`}>
                    {statusText}
                  </span>
                </div>

                <div className="mt-3.5 flex items-center justify-between gap-3">
                  <div className="flex flex-1 items-center gap-2">
                    {stage.status === 'ready' ? (
                      <CheckCircle2 className="h-4 w-4 text-[#3D6B52]" aria-hidden="true" />
                    ) : stage.status === 'in_progress' ? (
                      <Clock className="h-4 w-4 text-amber-700" aria-hidden="true" />
                    ) : (
                      <Circle className="h-4 w-4 text-stone-400" aria-hidden="true" />
                    )}
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E6DCD2]">
                      <div
                        className="h-full rounded-full bg-[#B85D3B] transition-all"
                        style={{ width: `${stage.percent}%` }}
                      />
                    </div>
                    <span className="w-8 text-right text-xs font-semibold text-[#5F5048]">{stage.percent}%</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E2D45] group-hover:text-[#B85D3B]">
                    Open
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom 2-column quick actions & peer feedback */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#E6DCD2] bg-white p-5 shadow-xs">
          <h2 className="font-display text-lg font-bold text-[#2C1E18]">Recommended Next Steps</h2>
          <div className="mt-3 space-y-2.5">
            <button
              type="button"
              onClick={() => onSelectTab('coach')}
              className="flex w-full items-center justify-between rounded-xl border border-[#E6DCD2] bg-[#FAF7F2] p-3.5 text-left hover:border-[#B85D3B]"
            >
              <span className="flex items-center gap-3">
                <Sparkles className="h-5 w-5 text-[#B85D3B]" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-bold text-[#2C1E18]">Ask the AI Campaign Coach</span>
                  <span className="block text-xs text-[#5F5048]">
                    Get supportive formative pointers and record your own decisions.
                  </span>
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-[#5F5048]" />
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('analytics')}
              className="flex w-full items-center justify-between rounded-xl border border-[#E6DCD2] bg-[#FAF7F2] p-3.5 text-left hover:border-[#B85D3B]"
            >
              <span className="flex items-center gap-3">
                <BarChart3 className="h-5 w-5 text-[#1E2D45]" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-bold text-[#2C1E18]">Review Simulated Analytics & SEO</span>
                  <span className="block text-xs text-[#5F5048]">
                    Compare post formats, timing and Unit 15 website clicks against targets.
                  </span>
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-[#5F5048]" />
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('report')}
              className="flex w-full items-center justify-between rounded-xl border border-[#E6DCD2] bg-[#FAF7F2] p-3.5 text-left hover:border-[#B85D3B]"
            >
              <span className="flex items-center gap-3">
                <FileDown className="h-5 w-5 text-[#3D6B52]" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-bold text-[#2C1E18]">Generate Evidence Report (.docx / .pdf)</span>
                  <span className="block text-xs text-[#5F5048]">
                    Organise campaign facts with prompts for your own written evaluation.
                  </span>
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-[#5F5048]" />
            </button>
          </div>
        </section>

        <section className="rounded-2xl border border-[#E6DCD2] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#2C1E18]">Recent Classmate Feedback</h2>
            <button
              type="button"
              onClick={() => onSelectTab('feed')}
              className="text-xs font-semibold text-[#B85D3B] hover:underline"
            >
              Open Class Feed
            </button>
          </div>

          {recentPeerFeedback.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-[#D8CBBF] bg-[#FAF7F2] p-6 text-center">
              <p className="text-sm font-semibold text-[#2C1E18]">No peer feedback yet</p>
              <p className="mt-1 text-xs text-[#5F5048]">
                Publish a post to the Class Feed and ask classmates to review whether it suits your audience and objective.
              </p>
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              {recentPeerFeedback.map((pf) => (
                <div key={pf.id} className="rounded-xl border border-[#E6DCD2] bg-[#FAF7F2] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#2C1E18]">{pf.reviewerName}</span>
                    <div className="flex gap-1.5">
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-900">
                        {pf.suitsAudience ? 'Suits audience' : 'Review audience fit'}
                      </span>
                      <span className="rounded-full bg-[#1E2D45]/10 px-2 py-0.5 text-[11px] font-semibold text-[#1E2D45]">
                        {pf.suitsObjective ? 'Suits objective' : 'Review objective fit'}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-[#2C1E18]">
                    <strong>Strength:</strong> {pf.strengthNote}
                  </p>
                  <p className="mt-1 text-xs text-[#5F5048]">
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-campaign-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xl">
            <h2 id="new-campaign-title" className="font-display text-xl font-bold text-[#2C1E18]">
              Start a New Café Campaign
            </h2>
            <p className="mt-1 text-sm text-[#5F5048]">
              Connect your café from Unit 15 Website Development and build a fresh campaign plan.
            </p>
            <form onSubmit={handleCreateCampaign} className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="new-cafe-name" className="block text-sm font-semibold text-[#2C1E18]">
                  Café Name *
                </label>
                <input
                  id="new-cafe-name"
                  type="text"
                  value={newCafeName}
                  onChange={(e) => setNewCafeName(e.target.value)}
                  placeholder="e.g. Redland Espresso & Kitchen"
                  className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="new-camp-title" className="block text-sm font-semibold text-[#2C1E18]">
                  Campaign Title *
                </label>
                <input
                  id="new-camp-title"
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Winter Warmers Website Launch"
                  className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="new-unit15-url" className="block text-sm font-semibold text-[#2C1E18]">
                  Unit 15 Website URL
                </label>
                <input
                  id="new-unit15-url"
                  type="url"
                  value={newWebsite}
                  onChange={(e) => setNewWebsite(e.target.value)}
                  placeholder="https://mycafe-u15.example.co.uk"
                  className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2 text-sm"
                />
              </div>
              {formError && <p className="text-xs font-semibold text-red-700">{formError}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="rounded-xl border border-[#D8CBBF] px-4 py-2 text-sm font-semibold text-[#2C1E18] hover:bg-[#F3ECE4]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#B85D3B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9E4C2D]"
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
