import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Info,
  Plus,
  Save,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { MetricKey } from '../types/campaign';
import { POST_FORMAT_LABELS, SIMULATED_PLATFORMS } from '../lib/constants';
import { useApp } from '../lib/store';
import {
  aggregateCampaignMetrics,
  calculateSeoPracticeEstimate,
  getPrimaryMetricForObjective,
} from '../lib/simulationEngine';

export const AnalyticsSeoView: React.FC = () => {
  const { activeCampaign, activeCampaignPosts, analyticsByPost, updateCampaign, showToast } = useApp();

  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [interpretation, setInterpretation] = useState(activeCampaign.analyticsInterpretation);
  const [seoKeywordsText, setSeoKeywordsText] = useState(activeCampaign.seo.targetKeywords.join(', '));
  const [seoImprovements, setSeoImprovements] = useState(activeCampaign.seo.plannedImprovements);

  // New real ranking evidence entry
  const [rankDate, setRankDate] = useState(new Date().toISOString().slice(0, 10));
  const [rankQuery, setRankQuery] = useState('');
  const [rankEngine, setRankEngine] = useState('Google UK (manual check)');
  const [rankPos, setRankPos] = useState('');
  const [rankNotes, setRankNotes] = useState('');

  const publishedPosts = useMemo(
    () => activeCampaignPosts.filter((p) => p.status === 'published'),
    [activeCampaignPosts],
  );

  const publishedAnalytics = useMemo(
    () => publishedPosts.map((p) => analyticsByPost[p.id]).filter(Boolean),
    [publishedPosts, analyticsByPost],
  );

  const totals = useMemo(() => aggregateCampaignMetrics(publishedAnalytics), [publishedAnalytics]);
  const primaryGuide = useMemo(
    () => getPrimaryMetricForObjective(activeCampaign.primaryObjective),
    [activeCampaign.primaryObjective],
  );
  const seoEstimate = useMemo(
    () => calculateSeoPracticeEstimate(activeCampaign, activeCampaignPosts),
    [activeCampaign, activeCampaignPosts],
  );

  const getActualForMetric = (metric: MetricKey): number => {
    switch (metric) {
      case 'website_clicks':
        return totals.websiteClicks;
      case 'engagement_rate':
        return totals.avgEngagementRate;
      case 'estimated_reach':
        return totals.estimatedReach;
      case 'total_interactions':
        return totals.totalInteractions;
      case 'offer_enquiries':
        return totals.offerEnquiries;
      case 'event_signups':
        return totals.eventSignups;
    }
  };

  // Format comparison data
  const formatChartData = useMemo(() => {
    const groups: Record<string, { format: string; clicks: number; interactions: number; count: number }> = {};
    for (const post of publishedPosts) {
      const a = analyticsByPost[post.id];
      if (!a) continue;
      const key = POST_FORMAT_LABELS[post.format];
      if (!groups[key]) groups[key] = { format: key, clicks: 0, interactions: 0, count: 0 };
      groups[key].clicks += a.websiteClicks;
      groups[key].interactions += a.likes + a.comments + a.shares;
      groups[key].count += 1;
    }
    return Object.values(groups).map((g) => ({
      format: g.format,
      'Avg Sim Clicks': Math.round(g.clicks / g.count),
      'Avg Sim Interactions': Math.round(g.interactions / g.count),
    }));
  }, [publishedPosts, analyticsByPost]);

  // Timing comparison data
  const timingChartData = useMemo(() => {
    const slots: Record<string, { slot: string; reach: number; clicks: number; count: number }> = {
      'Morning (06–11)': { slot: 'Morning (06–11)', reach: 0, clicks: 0, count: 0 },
      'Lunch (12–14)': { slot: 'Lunch (12–14)', reach: 0, clicks: 0, count: 0 },
      'Afternoon (15–16)': { slot: 'Afternoon (15–16)', reach: 0, clicks: 0, count: 0 },
      'Evening (17–21)': { slot: 'Evening (17–21)', reach: 0, clicks: 0, count: 0 },
    };
    for (const post of publishedPosts) {
      const a = analyticsByPost[post.id];
      if (!a) continue;
      const hr = new Date(post.plannedAt).getHours();
      const bucket =
        hr < 12
          ? 'Morning (06–11)'
          : hr <= 14
            ? 'Lunch (12–14)'
            : hr <= 16
              ? 'Afternoon (15–16)'
              : 'Evening (17–21)';
      slots[bucket].reach += a.estimatedReach;
      slots[bucket].clicks += a.websiteClicks;
      slots[bucket].count += 1;
    }
    return Object.values(slots)
      .filter((s) => s.count > 0)
      .map((s) => ({
        slot: s.slot,
        'Avg Sim Reach': Math.round(s.reach / s.count),
        'Avg Sim Clicks': Math.round(s.clicks / s.count),
      }));
  }, [publishedPosts, analyticsByPost]);

  // Version comparison chart
  const versionChartData = useMemo(() => {
    const list = activeCampaign.versions.map((v) => ({
      name: `v${v.versionNumber} (${v.stageLabel.split(' ')[0]})`,
      'Sim Clicks': v.simulatedTotals.websiteClicks,
      'Sim Interactions': v.simulatedTotals.totalInteractions,
    }));
    list.push({
      name: 'Current Live',
      'Sim Clicks': totals.websiteClicks,
      'Sim Interactions': totals.totalInteractions,
    });
    return list;
  }, [activeCampaign.versions, totals]);

  const topInteractivePost = useMemo(() => {
    return [...publishedPosts].sort((a, b) => {
      const ma = analyticsByPost[a.id];
      const mb = analyticsByPost[b.id];
      const scoreA = (ma?.likes || 0) + (ma?.comments || 0) + (ma?.shares || 0);
      const scoreB = (mb?.likes || 0) + (mb?.comments || 0) + (mb?.shares || 0);
      return scoreB - scoreA;
    })[0];
  }, [publishedPosts, analyticsByPost]);

  const handleSaveNotesAndSeo = () => {
    const kws = seoKeywordsText
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);
    updateCampaign((prev) => ({
      ...prev,
      analyticsInterpretation: interpretation.trim(),
      seo: {
        ...prev.seo,
        targetKeywords: kws,
        plannedImprovements: seoImprovements.trim(),
      },
    }));
    showToast('Analytics interpretation and SEO notes saved.');
  };

  const handleAddRankingEvidence = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rankQuery.trim() || !rankPos.trim()) {
      showToast('Enter the search query you tested and the observed position.', 'error');
      return;
    }
    updateCampaign((prev) => ({
      ...prev,
      seo: {
        ...prev.seo,
        realRankingEvidence: [
          {
            id: `rank-${Date.now()}`,
            dateChecked: rankDate,
            searchQuery: rankQuery.trim(),
            searchEngine: rankEngine.trim(),
            observedPosition: rankPos.trim(),
            evidenceNotes: rankNotes.trim(),
          },
          ...prev.seo.realRankingEvidence,
        ],
      },
    }));
    setRankQuery('');
    setRankPos('');
    setRankNotes('');
    showToast('Real search evidence entry logged.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-950">
            <FlaskConical className="h-3.5 w-3.5" />
            Simulated Learning Data — Transparent Deterministic Engine (Not Real Platform Analytics)
          </span>
          <h1 className="font-display mt-2 text-2xl font-bold text-[#2C1E18] sm:text-3xl">
            Analytics Dashboard & SEO Tracker
          </h1>
          <p className="mt-1 text-sm text-[#5F5048]">
            Stage 6 (C.P6): Compare simulated results against your measurable targets and document real SEO evidence.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSaveNotesAndSeo}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#B85D3B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#9E4C2D]"
        >
          <Save className="h-4 w-4" /> Save Interpretation & SEO
        </button>
      </div>

      {/* Objective & Metric Guidance Banner */}
      <section className="rounded-2xl border border-[#3D6B52]/25 bg-[#3D6B52]/8 p-5">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#3D6B52]" />
          <div className="space-y-1 text-sm text-[#203D2E]">
            <p className="font-bold">
              Campaign Objective: {activeCampaign.primaryObjective} ({primaryGuide.title})
            </p>
            <p className="text-xs leading-relaxed">
              {primaryGuide.guidance} Likes alone never tell the whole story — always evaluate the metric that best reflects your café’s business goal.
            </p>
          </div>
        </div>
      </section>

      {/* Targets vs Simulated Results */}
      <section className="rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs">
        <h2 className="font-display text-lg font-bold text-[#2C1E18]">
          Simulated Results vs Measurable Targets
        </h2>
        <p className="mt-1 text-xs text-[#5F5048]">
          Based on {publishedPosts.length} published simulated post(s). All figures are deterministic educational estimates.
        </p>

        {activeCampaign.targets.length === 0 ? (
          <p className="mt-4 text-sm text-[#5F5048]">No targets set yet — add measurable targets in Café & Objectives.</p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {activeCampaign.targets.map((tgt) => {
              const actual = getActualForMetric(tgt.metric);
              const pct = Math.min(100, Math.round((actual / Math.max(1, tgt.targetValue)) * 100));
              const met = actual >= tgt.targetValue;
              return (
                <div key={tgt.id} className="rounded-xl border border-[#E6DCD2] bg-[#FAF7F2] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#5F5048]">{tgt.label}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        met ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-950'
                      }`}
                    >
                      {met ? 'Target reached (sim)' : `${pct}% of target`}
                    </span>
                  </div>
                  <p className="mt-2 text-2xl font-bold text-[#2C1E18]">
                    {actual} <span className="text-sm font-medium text-[#5F5048]">/ {tgt.targetValue} {tgt.unit}</span>
                  </p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#E6DCD2]">
                    <div
                      className={`h-full rounded-full ${met ? 'bg-[#3D6B52]' : 'bg-[#B85D3B]'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-2 text-[11px] text-[#5F5048]">{tgt.rationale}</p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#E6DCD2] bg-white p-5 shadow-xs">
          <h2 className="font-display text-base font-bold text-[#2C1E18]">
            Comparison by Post Format (Simulated Learning Data)
          </h2>
          <p className="text-xs text-[#5F5048]">Average simulated website clicks and interactions per format</p>
          <div className="mt-4 h-64">
            {formatChartData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-[#5F5048]">
                Publish posts to view format comparisons.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={formatChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6DCD2" />
                  <XAxis dataKey="format" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Avg Sim Clicks" fill="#B85D3B" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Avg Sim Interactions" fill="#1E2D45" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-[#E6DCD2] bg-white p-5 shadow-xs">
          <h2 className="font-display text-base font-bold text-[#2C1E18]">
            Comparison by Posting Time (Simulated Learning Data)
          </h2>
          <p className="text-xs text-[#5F5048]">Average simulated reach and website clicks by time of day</p>
          <div className="mt-4 h-64">
            {timingChartData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-[#5F5048]">
                Publish posts across different times to compare timing effectiveness.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={timingChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6DCD2" />
                  <XAxis dataKey="slot" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Avg Sim Reach" fill="#3D6B52" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Avg Sim Clicks" fill="#B85D3B" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      {/* Campaign Version Comparison + Top Post Callout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-[#E6DCD2] bg-white p-5 shadow-xs lg:col-span-7">
          <h2 className="font-display text-base font-bold text-[#2C1E18]">
            Progress Across Campaign Versions (Simulated Learning Data)
          </h2>
          <p className="text-xs text-[#5F5048]">How simulated website clicks and interactions evolved as you refined the campaign</p>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={versionChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6DCD2" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Sim Clicks" fill="#B85D3B" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Sim Interactions" fill="#1E2D45" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-[#E6DCD2] bg-white p-5 shadow-xs lg:col-span-5">
          <h2 className="font-display text-base font-bold text-[#2C1E18]">Highest Interaction Post (Simulated)</h2>
          {topInteractivePost ? (
            <div className="mt-3 space-y-2.5">
              <div className="flex items-center gap-2">
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
                  style={{ backgroundColor: SIMULATED_PLATFORMS[topInteractivePost.platform].badgeColour }}
                >
                  {SIMULATED_PLATFORMS[topInteractivePost.platform].name}
                </span>
                <span className="text-xs font-semibold text-[#5F5048]">
                  {POST_FORMAT_LABELS[topInteractivePost.format]}
                </span>
              </div>
              <p className="line-clamp-3 text-xs text-[#2C1E18]">{topInteractivePost.caption}</p>
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#FAF7F2] p-3 text-center text-xs">
                <div>
                  <span className="block font-bold text-[#B85D3B]">
                    {analyticsByPost[topInteractivePost.id]?.websiteClicks}
                  </span>
                  <span className="text-[11px] text-[#5F5048]">Sim Clicks</span>
                </div>
                <div>
                  <span className="block font-bold text-[#1E2D45]">
                    {analyticsByPost[topInteractivePost.id]?.engagementRate}%
                  </span>
                  <span className="text-[11px] text-[#5F5048]">Sim Eng.</span>
                </div>
                <div>
                  <span className="block font-bold text-[#3D6B52]">
                    {analyticsByPost[topInteractivePost.id]?.estimatedReach}
                  </span>
                  <span className="text-[11px] text-[#5F5048]">Sim Reach</span>
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-xs text-[#5F5048]">No published posts yet.</p>
          )}
        </section>
      </div>

      {/* Per-Post Results Table with Expandable Transparent Simulation Breakdown */}
      <section className="rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs">
        <h2 className="font-display text-lg font-bold text-[#2C1E18]">
          Results Per Post — Inspect Why Each Score Happened
        </h2>
        <p className="mt-1 text-xs text-[#5F5048]">
          Click “Inspect Factors” on any row to see all 9 transparent educational rules used by the simulation engine.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E6DCD2] bg-[#FAF7F2] uppercase tracking-wider text-[#5F5048]">
                <th className="px-3 py-2.5">Post</th>
                <th className="px-3 py-2.5">Platform / Format</th>
                <th className="px-3 py-2.5">Sim Reach</th>
                <th className="px-3 py-2.5">Sim Views</th>
                <th className="px-3 py-2.5">Likes / Cmts / Shares</th>
                <th className="px-3 py-2.5">Website Clicks</th>
                <th className="px-3 py-2.5">Eng. Rate</th>
                <th className="px-3 py-2.5">Breakdown</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DCD2]">
              {publishedPosts.map((post) => {
                const a = analyticsByPost[post.id];
                const isOpen = expandedPostId === post.id;
                if (!a) return null;
                return (
                  <React.Fragment key={post.id}>
                    <tr className="hover:bg-[#FAF7F2]/60">
                      <td className="max-w-[220px] truncate px-3 py-3 font-medium text-[#2C1E18]">{post.caption}</td>
                      <td className="px-3 py-3">
                        <span className="font-semibold">{SIMULATED_PLATFORMS[post.platform].name}</span> •{' '}
                        {POST_FORMAT_LABELS[post.format]}
                      </td>
                      <td className="px-3 py-3 font-semibold">{a.estimatedReach}</td>
                      <td className="px-3 py-3">{a.estimatedViews}</td>
                      <td className="px-3 py-3">
                        {a.likes} / {a.comments} / {a.shares}
                      </td>
                      <td className="px-3 py-3 font-bold text-[#B85D3B]">{a.websiteClicks}</td>
                      <td className="px-3 py-3 font-semibold text-[#3D6B52]">{a.engagementRate}%</td>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => setExpandedPostId(isOpen ? null : post.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E6DCD2] bg-white px-2.5 py-1 font-semibold text-[#1E2D45] hover:border-[#B85D3B]"
                        >
                          {isOpen ? 'Hide' : 'Inspect Factors'}
                          {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        </button>
                      </td>
                    </tr>
                    {isOpen && (
                      <tr>
                        <td colSpan={8} className="bg-[#FAF7F2] p-4">
                          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                            {a.factors.map((f) => (
                              <div key={f.key} className="rounded-xl border border-[#E6DCD2] bg-white p-3">
                                <div className="flex items-center justify-between font-bold text-[#2C1E18]">
                                  <span>{f.label}</span>
                                  <span className="text-[#B85D3B]">{f.score}/100</span>
                                </div>
                                <p className="mt-1 text-[11px] text-[#5F5048]">{f.explanation}</p>
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Student Analysis Prompt */}
      <section className="rounded-2xl border border-[#B85D3B]/30 bg-[#B85D3B]/5 p-6">
        <label htmlFor="analytics-interp" className="font-display block text-lg font-bold text-[#8F4326]">
          Student Analysis: Why do you think these simulated results happened?
        </label>
        <p className="mt-1 text-xs text-[#5F5048]">
          Write your own explanation comparing formats, posting times, calls to action and website links. This feeds directly into your Unit 8 evidence report.
        </p>
        <textarea
          id="analytics-interp"
          rows={4}
          value={interpretation}
          onChange={(e) => setInterpretation(e.target.value)}
          placeholder="Explain which posts generated the most website clicks or interactions and why..."
          className="mt-3 w-full rounded-xl border border-[#D8CBBF] bg-white px-4 py-3 text-sm"
        />
      </section>

      {/* SEO Planning & Real Ranking Evidence */}
      <section className="rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-[#2C1E18]">
              SEO Practice & Real Search Evidence (Unit 15 Website Link)
            </h2>
            <p className="text-xs text-[#5F5048]">
              Campaign Studio never invents real Google rankings. Use this section to plan SEO habits and log real search checks you carry out yourself.
            </p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-right">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-amber-950">
              SEO Practice Estimate (Not a real search rank)
            </span>
            <span className="text-lg font-bold text-[#1E2D45]">{seoEstimate.score}%</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {seoEstimate.checks.map((chk, idx) => (
            <div key={idx} className="flex items-start gap-2.5 rounded-xl border border-[#E6DCD2] bg-[#FAF7F2] p-3 text-xs">
              {chk.passed ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3D6B52]" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              )}
              <div>
                <p className="font-semibold text-[#2C1E18]">{chk.label}</p>
                {!chk.passed && <p className="mt-0.5 text-[#5F5048]">{chk.tip}</p>}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="seo-kw" className="block text-sm font-semibold text-[#2C1E18]">
              Keywords Used Across Social Posts & Unit 15 Website
            </label>
            <input
              id="seo-kw"
              type="text"
              value={seoKeywordsText}
              onChange={(e) => setSeoKeywordsText(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="seo-plan" className="block text-sm font-semibold text-[#2C1E18]">
              Planned SEO Improvements
            </label>
            <textarea
              id="seo-plan"
              rows={2}
              value={seoImprovements}
              onChange={(e) => setSeoImprovements(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        {/* Real Search Ranking Evidence Log */}
        <div className="border-t border-[#E6DCD2] pt-4">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-[#1E2D45]" />
            <h3 className="text-sm font-bold text-[#2C1E18]">
              Real Search Ranking Evidence (Manually Collected by Student)
            </h3>
          </div>

          <div className="mt-3 space-y-2">
            {activeCampaign.seo.realRankingEvidence.length === 0 ? (
              <p className="text-xs text-[#5F5048]">
                No real search observations logged yet. Record a manual search check you ran in a real browser below.
              </p>
            ) : (
              activeCampaign.seo.realRankingEvidence.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-[#E6DCD2] bg-[#FAF7F2] p-3 text-xs sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-bold text-[#2C1E18]">
                      “{item.searchQuery}” — <span className="text-[#3D6B52]">{item.observedPosition}</span>
                    </p>
                    <p className="text-[#5F5048]">
                      {item.dateChecked} • {item.searchEngine}
                      {item.evidenceNotes ? ` — ${item.evidenceNotes}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateCampaign((prev) => ({
                        ...prev,
                        seo: {
                          ...prev.seo,
                          realRankingEvidence: prev.seo.realRankingEvidence.filter((r) => r.id !== item.id),
                        },
                      }))
                    }
                    className="self-end text-red-700 hover:underline sm:self-center"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddRankingEvidence} className="mt-4 grid grid-cols-1 gap-2.5 rounded-xl border border-dashed border-[#D8CBBF] bg-[#FAF7F2]/60 p-4 sm:grid-cols-4">
            <input
              type="date"
              value={rankDate}
              onChange={(e) => setRankDate(e.target.value)}
              aria-label="Date checked"
              className="rounded-lg border border-[#D8CBBF] bg-white px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={rankQuery}
              onChange={(e) => setRankQuery(e.target.value)}
              placeholder="Search query checked..."
              className="rounded-lg border border-[#D8CBBF] bg-white px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={rankPos}
              onChange={(e) => setRankPos(e.target.value)}
              placeholder="Observed rank or notes..."
              className="rounded-lg border border-[#D8CBBF] bg-white px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#1E2D45] px-3 py-2 text-xs font-semibold text-white hover:bg-[#152236]"
            >
              <Plus className="h-3.5 w-3.5" /> Log Real Check
            </button>
            <input
              type="text"
              value={rankEngine}
              onChange={(e) => setRankEngine(e.target.value)}
              placeholder="Search engine (e.g. Google UK)"
              className="rounded-lg border border-[#D8CBBF] bg-white px-3 py-2 text-xs sm:col-span-2"
            />
            <input
              type="text"
              value={rankNotes}
              onChange={(e) => setRankNotes(e.target.value)}
              placeholder="What did you observe about competitors or your Unit 15 site?"
              className="rounded-lg border border-[#D8CBBF] bg-white px-3 py-2 text-xs sm:col-span-2"
            />
          </form>
        </div>
      </section>
    </div>
  );
};
