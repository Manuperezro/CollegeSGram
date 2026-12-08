import React, { useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AiDecisionStatus } from '../types/campaign';
import { SIMULATED_PLATFORMS } from '../lib/constants';
import { CoachFocusType, requestCoachFeedback } from '../lib/aiCoachService';
import { useApp } from '../lib/store';

export const AiCoachView: React.FC = () => {
  const {
    isSupabaseMode,
    activeCampaign,
    activeCampaignPosts,
    analyticsByPost,
    addAiFeedback,
    updateAiDecision,
    showToast,
  } = useApp();

  const [focusType, setFocusType] = useState<CoachFocusType>('campaign_overview');
  const [selectedPostId, setSelectedPostId] = useState<string>(activeCampaignPosts[0]?.id || '');
  const [loading, setLoading] = useState(false);
  const [fallbackBanner, setFallbackBanner] = useState<string | null>(null);
  const [decisionDrafts, setDecisionDrafts] = useState<
    Record<string, { decision: AiDecisionStatus; explanation: string }>
  >({});

  const handleRequestFeedback = async () => {
    setLoading(true);
    setFallbackBanner(null);
    try {
      const selectedPost =
        focusType === 'content_and_post'
          ? activeCampaignPosts.find((p) => p.id === selectedPostId) || activeCampaignPosts[0]
          : undefined;
      const result = await requestCoachFeedback({
        focusType,
        campaign: activeCampaign,
        posts: activeCampaignPosts,
        analyticsByPost,
        selectedPost,
      });
      addAiFeedback(result.item);
      if (result.usedFallbackReason) {
        setFallbackBanner(result.usedFallbackReason);
      }
      showToast('New formative feedback added from AI Campaign Coach.');
    } catch {
      showToast('Unable to fetch feedback right now. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const focusOptions: { id: CoachFocusType; label: string; desc: string }[] = [
    {
      id: 'campaign_overview',
      label: 'Campaign Plan Coherence',
      desc: 'Check how your café objective, audience, platforms and targets fit together (B.P3 / B.M2).',
    },
    {
      id: 'content_and_post',
      label: 'Review a Specific Post',
      desc: 'Get targeted feedback on one planned or published post’s caption, format and CTA (C.P5 / C.M3).',
    },
    {
      id: 'analytics_review',
      label: 'Interpret Simulated Analytics',
      desc: 'Explore why certain simulated metrics happened and what matters for your objective (C.P6).',
    },
    {
      id: 'legal_ethical',
      label: 'Legal, Ethical & Reputation Check',
      desc: 'Review UK GDPR, copyright, ASA £ pricing clarity and accessibility alt text (B.P3 / B.M2).',
    },
    {
      id: 'next_post_idea',
      label: 'Next Post Optimisation',
      desc: 'Suggest one practical improvement for your next post based on previous results (C.P7).',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1E2D45] px-3 py-1 text-xs font-semibold text-white">
            <Sparkles className="h-3.5 w-3.5" />
            {isSupabaseMode ? 'Gemini Edge Function (Server-Side)' : 'Demo Feedback Mode (No API Key Configured)'}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#3D6B52]/30 bg-[#3D6B52]/10 px-3 py-1 text-xs font-semibold text-[#274B37]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Formative Feedback Only — Never Awards Grades
          </span>
        </div>
        <h1 className="font-display text-2xl font-bold text-[#2C1E18] sm:text-3xl">
          AI Campaign Coach
        </h1>
        <p className="text-sm text-[#5F5048]">
          Get supportive, specific formative pointers on your campaign. You decide whether to accept, adapt or reject every suggestion — your decision log becomes Unit 8 evidence.
        </p>
      </div>

      {fallbackBanner && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-950">
          {fallbackBanner}
        </div>
      )}

      {/* Request Feedback Panel */}
      <section className="rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs space-y-4">
        <h2 className="font-display text-lg font-bold text-[#2C1E18]">Choose a Review Focus</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {focusOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFocusType(opt.id)}
              className={`rounded-xl border p-3.5 text-left transition ${
                focusType === opt.id
                  ? 'border-[#B85D3B] bg-[#FAF7F2] ring-1 ring-[#B85D3B]'
                  : 'border-[#E6DCD2] bg-white hover:border-[#B85D3B]'
              }`}
            >
              <p className="text-sm font-bold text-[#2C1E18]">{opt.label}</p>
              <p className="mt-1 text-xs text-[#5F5048]">{opt.desc}</p>
            </button>
          ))}
        </div>

        {focusType === 'content_and_post' && (
          <div>
            <label htmlFor="coach-post-select" className="block text-xs font-bold text-[#2C1E18]">
              Select Post to Review
            </label>
            <select
              id="coach-post-select"
              value={selectedPostId}
              onChange={(e) => setSelectedPostId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2 text-sm"
            >
              {activeCampaignPosts.map((p) => (
                <option key={p.id} value={p.id}>
                  [{SIMULATED_PLATFORMS[p.platform].name} • {p.format}] {p.caption.slice(0, 70)}...
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-[#5F5048]">
            The coach never writes your assignment, invents analytics or predicts Pass/Merit/Distinction grades.
          </p>
          <button
            type="button"
            disabled={loading}
            onClick={handleRequestFeedback}
            className="inline-flex items-center gap-2 rounded-xl bg-[#B85D3B] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#9E4C2D] disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {loading ? 'Reviewing Campaign...' : 'Get Formative Feedback'}
          </button>
        </div>
      </section>

      {/* Feedback History & Student Decision Log */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#2C1E18]">
          Feedback & Decision History ({activeCampaign.aiFeedback.length})
        </h2>

        {activeCampaign.aiFeedback.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D8CBBF] bg-white p-8 text-center">
            <p className="text-sm font-semibold text-[#2C1E18]">No AI Coach feedback recorded yet</p>
            <p className="mt-1 text-xs text-[#5F5048]">
              Pick a review focus above to receive tailored, non-grading suggestions and log how you respond.
            </p>
          </div>
        ) : (
          activeCampaign.aiFeedback.map((fb) => {
            const draft = decisionDrafts[fb.id] || {
              decision: fb.studentDecision === 'pending' ? 'accepted' : fb.studentDecision,
              explanation: fb.studentExplanation,
            };

            return (
              <article
                key={fb.id}
                className="rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#1E2D45] px-3 py-1 text-xs font-bold text-white">
                      Unit 8 Criterion: {fb.criterionTag}
                    </span>
                    <span className="rounded-full bg-[#F3ECE4] px-3 py-1 text-xs font-semibold text-[#2C1E18]">
                      {fb.focusArea}
                    </span>
                    <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-950">
                      {fb.sourceMode === 'gemini' ? 'Gemini Coach' : 'Demo Feedback Mode'}
                    </span>
                  </div>
                  <span className="text-xs text-[#5F5048]">
                    {new Date(fb.createdAt).toLocaleString('en-GB', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-900">Strengths</p>
                    <p className="mt-1.5 text-sm text-[#2C1E18]">{fb.strengths}</p>
                  </div>
                  <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-amber-950">
                      Missing, Unclear or Inconsistent Areas
                    </p>
                    <p className="mt-1.5 text-sm text-[#2C1E18]">{fb.gapsOrIssues}</p>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E6DCD2] bg-[#FAF7F2] p-4 space-y-2 text-sm">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#1E2D45]">
                    How Audience, Objective, Platform & Results Connect
                  </p>
                  <p className="text-[#2C1E18]">{fb.alignmentExplanation}</p>
                  {fb.legalEthicalNote && (
                    <p className="text-xs text-[#5F5048]">
                      <strong>Legal & ethical check:</strong> {fb.legalEthicalNote}
                    </p>
                  )}
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#B85D3B]">
                    Practical Improvements to Consider (1–2 at a time)
                  </p>
                  <ul className="mt-2 space-y-1.5 text-sm text-[#2C1E18]">
                    {fb.improvements.map((imp, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#B85D3B] text-[11px] font-bold text-white">
                          {idx + 1}
                        </span>
                        <span>{imp}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border border-[#1E2D45]/20 bg-[#1E2D45]/5 p-4">
                  <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#1E2D45]" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#1E2D45]">
                      Reflective Question for You
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#2C1E18]">{fb.reflectiveQuestion}</p>
                  </div>
                </div>

                {/* Student Decision Evidence Form */}
                <div className="rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#2C1E18]">
                      Your Decision (Saved as Unit 8 Evidence)
                    </span>
                    {fb.studentDecision !== 'pending' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold capitalize text-emerald-900">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Recorded: {fb.studentDecision.replace('_', ' ')}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(['accepted', 'adapted', 'not_used'] as AiDecisionStatus[]).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() =>
                          setDecisionDrafts((prev) => ({
                            ...prev,
                            [fb.id]: { ...draft, decision: status },
                          }))
                        }
                        className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                          draft.decision === status
                            ? 'border-[#1E2D45] bg-[#1E2D45] text-white'
                            : 'border-[#D8CBBF] bg-white text-[#2C1E18] hover:border-[#B85D3B]'
                        }`}
                      >
                        {status.replace('_', ' ')}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={draft.explanation}
                      onChange={(e) =>
                        setDecisionDrafts((prev) => ({
                          ...prev,
                          [fb.id]: { ...draft, explanation: e.target.value },
                        }))
                      }
                      placeholder="Explain in your own words why you accepted, adapted or chose not to use this suggestion..."
                      className="flex-1 rounded-xl border border-[#D8CBBF] bg-white px-3.5 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => updateAiDecision(fb.id, draft.decision, draft.explanation)}
                      className="rounded-xl bg-[#3D6B52] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2F5540]"
                    >
                      Save Decision
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
};
