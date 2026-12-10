import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Eye,
  EyeOff,
  FileDown,
  FileText,
  FlaskConical,
  Info,
  Loader2,
  MousePointerClick,
  Sparkles,
  Target,
} from 'lucide-react';
import { Campaign, CampaignPost, Classroom, SimulatedAnalytics } from '../types/campaign';
import {
  BUSINESS_PURPOSE_LABELS,
  POST_FORMAT_LABELS,
  resolveAssetUrl,
  SIMULATED_PLATFORMS,
} from '../lib/constants';
import {
  computeCriteriaEvidenceReadiness,
  computeStageProgress,
  MIN_REQUIRED_POSTS,
} from '../lib/progressUtils';
import { aggregateCampaignMetrics } from '../lib/simulationEngine';
import { exportEvidenceDocx, exportEvidencePdf } from '../lib/reportExporters';

interface StudentWorkInspectorProps {
  campaign: Campaign;
  classroom?: Classroom;
  posts: CampaignPost[];
  analyticsByPost: Record<string, SimulatedAnalytics>;
  onClose: () => void;
  onToggleModeratePost: (postId: string, hide: boolean, note?: string) => void;
}

type InspectorTab = 'overview' | 'plan' | 'posts' | 'evidence';

export const StudentWorkInspector: React.FC<StudentWorkInspectorProps> = ({
  campaign,
  classroom,
  posts,
  analyticsByPost,
  onClose,
  onToggleModeratePost,
}) => {
  const [tab, setTab] = useState<InspectorTab>('overview');
  const [exporting, setExporting] = useState<'docx' | 'pdf' | null>(null);

  const publishedPosts = useMemo(() => posts.filter((p) => p.status === 'published'), [posts]);
  const totals = useMemo(
    () => aggregateCampaignMetrics(publishedPosts.map((p) => analyticsByPost[p.id]).filter(Boolean)),
    [publishedPosts, analyticsByPost],
  );
  const stages = useMemo(() => computeStageProgress(campaign, posts), [campaign, posts]);
  const criteria = useMemo(() => computeCriteriaEvidenceReadiness(campaign, posts), [campaign, posts]);

  const overallCriteriaPct = Math.round(
    criteria.reduce((sum, c) => sum + c.percent, 0) / Math.max(1, criteria.length),
  );
  const postGoalPct = Math.min(100, Math.round((publishedPosts.length / MIN_REQUIRED_POSTS) * 100));

  const handleDownload = async (format: 'docx' | 'pdf') => {
    setExporting(format);
    try {
      const bundle = { campaign, classroom, posts, analyticsByPost };
      if (format === 'docx') await exportEvidenceDocx(bundle);
      else await exportEvidencePdf(bundle);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#EFE2D9] bg-white px-3.5 py-2 text-xs font-semibold text-[#262626] hover:border-[#C13584]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Teacher Hub
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => handleDownload('docx')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EFE2D9] bg-white px-3.5 py-2 text-xs font-semibold text-[#262626] hover:border-[#C13584] disabled:opacity-60"
          >
            {exporting === 'docx' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />}
            Download Student Word (.docx)
          </button>
          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => handleDownload('pdf')}
            className="btn-brand-gradient inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-60"
          >
            {exporting === 'pdf' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileDown className="h-3.5 w-3.5" />}
            Download Student PDF (.pdf)
          </button>
        </div>
      </div>

      {/* Student Header Card + Dual Progress Bars */}
      <section className="overflow-hidden rounded-3xl border border-[#EFE2D9] bg-white shadow-xs">
        <div className="bg-brand-gradient h-1.5 w-full" />
        <div className="p-6 space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="ring-brand-gradient shrink-0 rounded-full">
                <img
                  src={resolveAssetUrl(campaign.cafeProfile.logoUrl)}
                  alt={`${campaign.cafeProfile.cafeName} logo`}
                  className="h-14 w-14 rounded-full border-2 border-white bg-white object-cover"
                />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#FDEBF3] px-2.5 py-0.5 text-xs font-bold text-[#C13584]">
                    Inspecting Student Work
                  </span>
                  {classroom && (
                    <span className="rounded-full bg-[#FFF2EA] px-2.5 py-0.5 text-xs font-semibold text-[#665D58]">
                      {classroom.name}
                    </span>
                  )}
                  <span className="rounded-full bg-[#F5EFE7] px-2.5 py-0.5 text-xs font-semibold text-[#262626]">
                    {campaign.currentVersionLabel}
                  </span>
                </div>
                <h1 className="font-display mt-1 text-2xl font-bold text-[#262626]">
                  {campaign.ownerName} — {campaign.cafeProfile.cafeName}
                </h1>
                <p className="text-xs text-[#665D58]">
                  Campaign: <strong className="text-[#262626]">{campaign.title}</strong> ({campaign.startDate} to {campaign.endDate})
                </p>
                {campaign.cafeProfile.websiteUrl && (
                  <a
                    href={campaign.cafeProfile.websiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#C13584] hover:underline"
                  >
                    Unit 15 Website: {campaign.cafeProfile.websiteUrl}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Two Key Teacher Progress Bars: Minimum 10 Posts + All Criteria Evidence */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[#EFE2D9] bg-[#FFF9F5] p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#262626]">
                  Minimum Campaign Posts Aim ({MIN_REQUIRED_POSTS} posts)
                </span>
                <span className="font-bold text-[#C13584]">
                  {publishedPosts.length} / {MIN_REQUIRED_POSTS} published ({posts.length} total)
                </span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#EFE2D9]">
                <div
                  className={`h-full rounded-full transition-all ${
                    publishedPosts.length >= MIN_REQUIRED_POSTS ? 'bg-[#38664E]' : 'bg-brand-gradient'
                  }`}
                  style={{ width: `${postGoalPct}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-[#665D58]">
                {publishedPosts.length >= MIN_REQUIRED_POSTS
                  ? 'Minimum 10 published posts aim reached.'
                  : `${MIN_REQUIRED_POSTS - publishedPosts.length} more published post(s) needed to reach the 10-post campaign aim.`}
              </p>
            </div>

            <div className="rounded-2xl border border-[#EFE2D9] bg-[#FFF9F5] p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#262626]">
                  Unit 8 Criteria Evidence Coverage (B.P3 – BC.D3)
                </span>
                <span className="font-bold text-[#262626]">{overallCriteriaPct}%</span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#EFE2D9]">
                <div
                  className="bg-brand-gradient h-full rounded-full transition-all"
                  style={{ width: `${overallCriteriaPct}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-[#665D58]">
                Guidance indicator only — formal Pass / Merit / Distinction assessment remains with the teacher.
              </p>
            </div>
          </div>

          {/* Inspector Section Tabs */}
          <div className="flex flex-wrap gap-2 border-t border-[#EFE2D9] pt-4" role="tablist">
            {(
              [
                { id: 'overview', label: 'Overview, Stats & Criteria', icon: BarChart3 },
                { id: 'plan', label: 'Campaign Plan & Audience', icon: ClipboardList },
                { id: 'posts', label: `All Posts (${posts.length})`, icon: CalendarDays },
                { id: 'evidence', label: 'AI Coach, Versions, SEO & Reflection', icon: BookOpen },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? 'btn-brand-gradient'
                      : 'border border-[#EFE2D9] bg-white text-[#262626] hover:border-[#C13584]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* TAB 1: Overview, Stats & Unit 8 Criteria Grid */}
      {tab === 'overview' && (
        <div className="space-y-6">
          {/* Simulated Stats Strip */}
          <section className="rounded-3xl border border-[#EFE2D9] bg-white p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#262626]">
                Simulated Campaign Performance
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-950">
                <FlaskConical className="h-3.5 w-3.5" />
                Simulated learning data
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div className="rounded-2xl bg-[#FFF9F5] p-3.5 text-center">
                <p className="text-[11px] font-bold uppercase text-[#665D58]">Sim Reach</p>
                <p className="mt-1 text-xl font-bold text-[#262626]">{totals.estimatedReach}</p>
              </div>
              <div className="rounded-2xl bg-[#FFF9F5] p-3.5 text-center">
                <p className="text-[11px] font-bold uppercase text-[#665D58]">Sim Views</p>
                <p className="mt-1 text-xl font-bold text-[#262626]">{totals.estimatedViews}</p>
              </div>
              <div className="rounded-2xl bg-[#FFF9F5] p-3.5 text-center">
                <p className="text-[11px] font-bold uppercase text-[#665D58]">Website Clicks</p>
                <p className="mt-1 text-xl font-bold text-[#C13584]">{totals.websiteClicks}</p>
              </div>
              <div className="rounded-2xl bg-[#FFF9F5] p-3.5 text-center">
                <p className="text-[11px] font-bold uppercase text-[#665D58]">Interactions</p>
                <p className="mt-1 text-xl font-bold text-[#262626]">{totals.totalInteractions}</p>
              </div>
              <div className="rounded-2xl bg-[#FFF9F5] p-3.5 text-center">
                <p className="text-[11px] font-bold uppercase text-[#665D58]">Avg Eng. Rate</p>
                <p className="mt-1 text-xl font-bold text-[#38664E]">{totals.avgEngagementRate}%</p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#EFE2D9] bg-[#FFF9F5] p-4 text-xs space-y-1.5">
              <p className="font-bold text-[#262626]">
                Primary Objective: <span className="text-[#C13584]">{campaign.primaryObjective}</span>
              </p>
              <p className="text-[#665D58]">
                <strong>Student Analytics Interpretation:</strong>{' '}
                {campaign.analyticsInterpretation || 'Not written yet.'}
              </p>
            </div>
          </section>

          {/* Criteria-by-Criteria Evidence Checklist */}
          <section className="rounded-3xl border border-[#EFE2D9] bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[#262626]">
                  Unit 8 Criteria Evidence Checklist (Guidance Only)
                </h2>
                <p className="text-xs text-[#665D58]">
                  Quickly see which evidence areas the student has populated vs left incomplete.
                </p>
              </div>
              <Info className="h-5 w-5 shrink-0 text-[#C13584]" />
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {criteria.map((c) => (
                <div key={c.code} className="rounded-2xl border border-[#EFE2D9] bg-[#FFF9F5] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#262626] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      {c.code}
                    </span>
                    <span className="text-[11px] font-bold text-[#C13584]">{c.percent}%</span>
                  </div>
                  <p className="text-xs font-bold text-[#262626]">{c.label}</p>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#EFE2D9]">
                    <div
                      className={`h-full rounded-full ${c.percent >= 100 ? 'bg-[#38664E]' : 'bg-brand-gradient'}`}
                      style={{ width: `${c.percent}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-[#665D58]">{c.summary}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 8 Stages Summary */}
          <section className="rounded-3xl border border-[#EFE2D9] bg-white p-6 shadow-xs space-y-3">
            <h2 className="font-display text-lg font-bold text-[#262626]">8-Stage Journey Progress</h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {stages.map((st) => (
                <div key={st.stageNumber} className="flex items-center justify-between gap-3 rounded-xl border border-[#EFE2D9] bg-[#FFF9F5] px-3.5 py-2.5 text-xs">
                  <span className="font-semibold text-[#262626]">
                    {st.stageNumber}. {st.title}
                  </span>
                  <span className={`font-bold ${st.percent >= 100 ? 'text-[#38664E]' : 'text-[#C13584]'}`}>
                    {st.percent}%
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Full Campaign Plan & Audience */}
      {tab === 'plan' && (
        <section className="rounded-3xl border border-[#EFE2D9] bg-white p-6 shadow-xs space-y-5 text-xs">
          <h2 className="font-display text-lg font-bold text-[#262626]">
            Café Profile, Plan, Audience, Legal & Risk Register
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl bg-[#FFF9F5] p-4 space-y-1.5">
              <p className="font-bold uppercase tracking-wider text-[#C13584]">Café & Unit 15 Details</p>
              <p><strong>Location:</strong> {campaign.cafeProfile.location || 'Not set'}</p>
              <p><strong>Description:</strong> {campaign.cafeProfile.description || 'Not written'}</p>
              <p><strong>Products (£):</strong> {campaign.cafeProfile.productsServices.join(', ') || 'None added'}</p>
              <p><strong>Unit 15 Website Links:</strong> {campaign.unit15WebsiteLinks || 'Not written'}</p>
            </div>

            <div className="rounded-2xl bg-[#FFF9F5] p-4 space-y-1.5">
              <p className="font-bold uppercase tracking-wider text-[#C13584]">Business Requirements & Objective</p>
              <p><strong>Requirements:</strong> {campaign.businessRequirements || 'Not written'}</p>
              <p><strong>Purpose:</strong> {campaign.campaignPurpose || 'Not written'}</p>
              <p><strong>Purpose Justification:</strong> {campaign.purposeJustification || 'Not written'}</p>
              <p><strong>Objective Justification:</strong> {campaign.objectiveJustification || 'Not written'}</p>
            </div>

            <div className="rounded-2xl bg-[#FFF9F5] p-4 space-y-1.5">
              <p className="font-bold uppercase tracking-wider text-[#C13584]">Target Audience</p>
              <p><strong>Age:</strong> {campaign.targetAudience.ageRange || 'Not set'}</p>
              <p><strong>Location:</strong> {campaign.targetAudience.location || 'Not set'}</p>
              <p><strong>Interests:</strong> {campaign.targetAudience.interests || 'Not set'}</p>
              <p><strong>Needs:</strong> {campaign.targetAudience.needs || 'Not set'}</p>
              <p><strong>Online Behaviour:</strong> {campaign.targetAudience.onlineBehaviour || 'Not set'}</p>
              <p><strong>Audience Justification:</strong> {campaign.targetAudience.justification || 'Not written'}</p>
            </div>

            <div className="rounded-2xl bg-[#FFF9F5] p-4 space-y-1.5">
              <p className="font-bold uppercase tracking-wider text-[#C13584]">Keywords, Timescales & Legal/Ethics</p>
              <p><strong>Keywords:</strong> {campaign.keywords.join(', ') || 'None'}</p>
              <p><strong>Hashtags:</strong> {campaign.hashtags.join(' ') || 'None'}</p>
              <p><strong>Keyword Justification:</strong> {campaign.keywordJustification || 'Not written'}</p>
              <p><strong>Responsibilities & Timescales:</strong> {campaign.responsibilitiesTimescales || 'Not written'}</p>
              <p><strong>Legal & Ethical:</strong> {campaign.legalEthicalConsiderations || 'Not written'}</p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-bold uppercase tracking-wider text-[#262626]">
              Chosen Platforms ({campaign.platforms.length}) & Risk Register ({campaign.risks.length})
            </p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {campaign.platforms.map((pl) => (
                <div key={pl.platform} className="rounded-xl border border-[#EFE2D9] p-3">
                  <p className="font-bold text-[#262626]">
                    {SIMULATED_PLATFORMS[pl.platform].name} ({pl.postingFrequency})
                  </p>
                  <p className="mt-1 text-[#665D58]">{pl.reason || 'No justification written yet.'}</p>
                </div>
              ))}
              {campaign.risks.map((r) => (
                <div key={r.id} className="rounded-xl border border-[#EFE2D9] p-3">
                  <p className="font-bold text-[#C13584]">{r.category}</p>
                  <p className="mt-0.5 text-[#262626]">{r.riskDescription}</p>
                  <p className="mt-0.5 text-[#665D58]"><strong>Mitigation:</strong> {r.mitigation}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: All Student Posts (Draft, Scheduled, Published) */}
      {tab === 'posts' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#262626]">
              All Posts Produced by {campaign.ownerName} ({publishedPosts.length}/{MIN_REQUIRED_POSTS} published aim)
            </h2>
          </div>

          {posts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#DFCFC3] bg-white p-8 text-center text-xs text-[#665D58]">
              This student has not created any posts yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {posts.map((post, idx) => {
                const sim = analyticsByPost[post.id];
                return (
                  <article key={post.id} className="overflow-hidden rounded-3xl border border-[#EFE2D9] bg-white shadow-xs">
                    {post.mediaUrl && (
                      <img
                        src={resolveAssetUrl(post.mediaUrl, '')}
                        alt={post.mediaAlt || `Post ${idx + 1}`}
                        className="h-44 w-full object-cover"
                      />
                    )}
                    <div className="space-y-2.5 p-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-[#262626] px-2 py-0.5 text-[10px] font-bold text-white">
                            #{idx + 1} · {SIMULATED_PLATFORMS[post.platform].name}
                          </span>
                          <span className="rounded-full bg-[#FFF2EA] px-2 py-0.5 text-[10px] font-semibold text-[#665D58]">
                            {POST_FORMAT_LABELS[post.format]}
                          </span>
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold capitalize text-emerald-900">
                            {post.status}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleModeratePost(post.id, !post.isHiddenByTeacher, 'Reviewed by teacher')}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#EFE2D9] px-2 py-1 text-[11px] font-semibold text-[#665D58] hover:border-red-300 hover:text-red-700"
                        >
                          {post.isHiddenByTeacher ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                          {post.isHiddenByTeacher ? 'Restore' : 'Hide'}
                        </button>
                      </div>

                      <p className="text-[#262626] leading-relaxed">{post.caption}</p>
                      <p className="text-[#665D58]">
                        <strong>Purpose:</strong> {BUSINESS_PURPOSE_LABELS[post.businessPurpose]} ·{' '}
                        <strong>CTA:</strong> {post.callToAction || 'None'}
                      </p>
                      {post.websiteLink && (
                        <p className="truncate text-[#C13584]">{post.websiteLink}</p>
                      )}
                      {sim && (
                        <div className="flex flex-wrap gap-3 rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-950">
                          <span className="inline-flex items-center gap-1"><Eye className="h-3 w-3" /> {sim.estimatedReach} reach</span>
                          <span className="inline-flex items-center gap-1"><MousePointerClick className="h-3 w-3" /> {sim.websiteClicks} clicks</span>
                          <span>Eng. {sim.engagementRate}%</span>
                          <span>Peer reviews: {post.peerFeedback.length}</span>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: AI Coach Decisions, Campaign Versions, SEO & Student Reflection */}
      {tab === 'evidence' && (
        <div className="space-y-5 text-xs">
          {/* AI Coach Decisions */}
          <section className="rounded-3xl border border-[#EFE2D9] bg-white p-6 shadow-xs space-y-3">
            <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[#262626]">
              <Sparkles className="h-5 w-5 text-[#C13584]" />
              AI Coach Feedback & Student Decisions ({campaign.aiFeedback.length})
            </h2>
            {campaign.aiFeedback.length === 0 ? (
              <p className="text-[#665D58]">No AI Campaign Coach sessions recorded yet.</p>
            ) : (
              campaign.aiFeedback.map((fb) => (
                <div key={fb.id} className="rounded-2xl border border-[#EFE2D9] bg-[#FFF9F5] p-4 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#262626]">
                      {fb.criterionTag} — {fb.focusArea}
                    </span>
                    <span className="rounded-full bg-[#262626] px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                      Decision: {fb.studentDecision.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-[#665D58]"><strong>Suggestions:</strong> {fb.improvements.join(' | ')}</p>
                  <p className="text-[#262626]">
                    <strong>Student’s Own Explanation:</strong>{' '}
                    {fb.studentExplanation || 'Not explained yet.'}
                  </p>
                </div>
              ))
            )}
          </section>

          {/* Versions & SEO */}
          <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="rounded-3xl border border-[#EFE2D9] bg-white p-6 shadow-xs space-y-3">
              <h2 className="font-display text-lg font-bold text-[#262626]">
                Campaign Versions ({campaign.versions.length})
              </h2>
              {campaign.versions.length === 0 ? (
                <p className="text-[#665D58]">No version snapshots saved yet.</p>
              ) : (
                campaign.versions.map((v) => (
                  <div key={v.id} className="rounded-xl border border-[#EFE2D9] bg-[#FFF9F5] p-3">
                    <p className="font-bold text-[#C13584]">
                      v{v.versionNumber} · {v.stageLabel}
                    </p>
                    <p className="mt-0.5 text-[#262626]">{v.summaryOfChanges}</p>
                    <p className="mt-1 text-[11px] text-[#665D58]">
                      Sim Reach {v.simulatedTotals.estimatedReach} · Clicks {v.simulatedTotals.websiteClicks} · Eng. {v.simulatedTotals.avgEngagementRate}%
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="rounded-3xl border border-[#EFE2D9] bg-white p-6 shadow-xs space-y-3">
              <h2 className="font-display text-lg font-bold text-[#262626]">SEO Plan & Real Search Checks</h2>
              <p><strong>Planned SEO Improvements:</strong> {campaign.seo.plannedImprovements || 'Not written yet.'}</p>
              <p className="font-bold text-[#262626]">Manual Real Ranking Checks ({campaign.seo.realRankingEvidence.length}):</p>
              {campaign.seo.realRankingEvidence.length === 0 ? (
                <p className="text-[#665D58]">No manual search checks recorded yet.</p>
              ) : (
                campaign.seo.realRankingEvidence.map((r) => (
                  <div key={r.id} className="rounded-xl border border-[#EFE2D9] bg-[#FFF9F5] p-3">
                    <p className="font-bold text-[#262626]">“{r.searchQuery}” — {r.observedPosition}</p>
                    <p className="text-[#665D58]">{r.dateChecked} · {r.searchEngine} {r.evidenceNotes && `— ${r.evidenceNotes}`}</p>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Student Reflections */}
          <section className="rounded-3xl border border-[#EFE2D9] bg-white p-6 shadow-xs space-y-3">
            <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[#262626]">
              <Target className="h-5 w-5 text-[#38664E]" />
              Student-Written Reflection & Evaluation (BC.D2 / BC.D3)
            </h2>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {[
                ['1. Feedback received', campaign.reflection.feedbackReceived],
                ['2. Changes made', campaign.reflection.changesMade],
                ['3. What I chose not to change & why', campaign.reflection.notChangedAndWhy],
                ['4. What worked and what did not', campaign.reflection.whatWorkedAndNot],
                ['5. Whether targets were met', campaign.reflection.targetsMetAnalysis],
                ['6. Audience match reflection', campaign.reflection.audienceMatchAnalysis],
                ['7. Do differently next time', campaign.reflection.doDifferentlyNextTime],
                ['8. Responsibility, creativity & self-management', campaign.reflection.responsibilityCreativitySelfMgmt],
              ].map(([title, value]) => (
                <div key={title} className="rounded-2xl border border-[#EFE2D9] bg-[#FFF9F5] p-3.5">
                  <p className="flex items-center justify-between font-bold text-[#262626]">
                    <span>{title}</span>
                    {value && value.trim().length > 15 && <CheckCircle2 className="h-4 w-4 text-[#38664E]" />}
                  </p>
                  <p className="mt-1.5 text-[#665D58] whitespace-pre-line">
                    {value && value.trim().length > 0 ? value : 'Not completed by student yet.'}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
