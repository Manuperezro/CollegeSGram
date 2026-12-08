import React, { useState } from 'react';
import {
  CheckCircle2,
  FileDown,
  FileText,
  FlaskConical,
  Info,
  Loader2,
} from 'lucide-react';
import { SIMULATED_PLATFORMS, UNIT8_CRITERIA_INDEX } from '../lib/constants';
import { useApp } from '../lib/store';
import { exportEvidenceDocx, exportEvidencePdf } from '../lib/reportExporters';
import { aggregateCampaignMetrics } from '../lib/simulationEngine';

export const EvidenceReportView: React.FC = () => {
  const {
    currentClass,
    activeCampaign,
    activeCampaignPosts,
    analyticsByPost,
    logReportExport,
    showToast,
  } = useApp();

  const [exporting, setExporting] = useState<'docx' | 'pdf' | null>(null);

  const publishedPosts = activeCampaignPosts.filter((p) => p.status === 'published');
  const totals = aggregateCampaignMetrics(publishedPosts.map((p) => analyticsByPost[p.id]).filter(Boolean));

  const handleExport = async (format: 'docx' | 'pdf') => {
    setExporting(format);
    try {
      const bundle = {
        campaign: activeCampaign,
        classroom: currentClass,
        posts: activeCampaignPosts,
        analyticsByPost,
      };
      if (format === 'docx') {
        await exportEvidenceDocx(bundle);
      } else {
        await exportEvidencePdf(bundle);
      }
      logReportExport(format);
      showToast(`Downloaded Unit 8 Evidence Report (.${format}).`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : `Failed to generate .${format} report.`, 'error');
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#2C1E18] sm:text-3xl">
            Generate Unit 8 Evidence Report
          </h1>
          <p className="mt-1 text-sm text-[#5F5048]">
            Stage 8: Export an editable Word document (.docx) to complete your written analysis, or a fixed PDF snapshot (.pdf).
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => handleExport('docx')}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1E2D45] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#152236] disabled:opacity-60"
          >
            {exporting === 'docx' ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
            Download Word (.docx)
          </button>
          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => handleExport('pdf')}
            className="inline-flex items-center gap-2 rounded-xl bg-[#B85D3B] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#9E4C2D] disabled:opacity-60"
          >
            {exporting === 'pdf' ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
            Download PDF (.pdf)
          </button>
        </div>
      </div>

      {/* Academic Integrity Distinction Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#1E2D45]/20 bg-[#1E2D45]/5 p-4 text-xs text-[#1E2D45]">
        <Info className="mt-0.5 h-5 w-5 shrink-0" />
        <div className="space-y-1">
          <p className="font-bold">Automatically Collected Facts vs Student-Written Analysis</p>
          <p>
            Your exported report clearly tags every section as either <strong>[Collected Fact]</strong> (campaign setup, post snapshots, simulated learning data, peer/AI logs) or <strong>[Student Analysis]</strong>. Any incomplete reflection prompt includes a clear blank prompt so you write your own evaluation — Campaign Studio never writes a finished assignment or predicts a grade.
          </p>
        </div>
      </div>

      {/* Report Contents Checklist Preview */}
      <section className="rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-[#2C1E18]">Report Evidence Preview</h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-950">
            <FlaskConical className="h-3.5 w-3.5" />
            Simulated Analytics Prominently Labelled
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-[#E6DCD2] bg-[#FAF7F2] p-4 text-xs space-y-1">
            <p className="font-bold uppercase tracking-wider text-[#5F5048]">Café & Campaign</p>
            <p className="text-sm font-bold text-[#2C1E18]">{activeCampaign.cafeProfile.cafeName}</p>
            <p className="text-[#5F5048]">Student: {activeCampaign.ownerName}</p>
            <p className="text-[#5F5048]">Class: {currentClass?.name || 'BTEC Level 3'}</p>
            <p className="truncate text-[#B85D3B]">{activeCampaign.cafeProfile.websiteUrl || 'No Unit 15 URL set'}</p>
          </div>

          <div className="rounded-xl border border-[#E6DCD2] bg-[#FAF7F2] p-4 text-xs space-y-1">
            <p className="font-bold uppercase tracking-wider text-[#5F5048]">Collected Evidence Counts</p>
            <p className="text-[#2C1E18]"><strong>{activeCampaignPosts.length}</strong> planned/published posts with visual snapshots</p>
            <p className="text-[#2C1E18]"><strong>{activeCampaign.versions.length}</strong> saved campaign version(s)</p>
            <p className="text-[#2C1E18]"><strong>{activeCampaign.aiFeedback.length}</strong> AI Coach review(s) & decision log</p>
            <p className="text-[#2C1E18]"><strong>{activeCampaign.seo.realRankingEvidence.length}</strong> manual real search check(s)</p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs space-y-1">
            <p className="font-bold uppercase tracking-wider text-amber-950">Simulated Totals Included</p>
            <p className="text-[#2C1E18]">Reach: <strong>{totals.estimatedReach}</strong> (simulated)</p>
            <p className="text-[#2C1E18]">Website Clicks: <strong>{totals.websiteClicks}</strong> (simulated)</p>
            <p className="text-[#2C1E18]">Avg. Engagement: <strong>{totals.avgEngagementRate}%</strong> (simulated)</p>
            <p className="text-[#5F5048]">Platforms: {activeCampaign.platforms.map((p) => SIMULATED_PLATFORMS[p.platform].name).join(', ') || 'None'}</p>
          </div>
        </div>

        {/* Criteria Evidence Index */}
        <div>
          <h3 className="font-display text-lg font-bold text-[#2C1E18]">
            Unit 8 Assignment 2 Criteria Evidence Index (Included in Report)
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E6DCD2] bg-[#FAF7F2] uppercase tracking-wider text-[#5F5048]">
                  <th className="px-3 py-2.5">Criterion</th>
                  <th className="px-3 py-2.5">Assessment Focus</th>
                  <th className="px-3 py-2.5">Mapped Evidence in Your Report</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DCD2]">
                {UNIT8_CRITERIA_INDEX.map((item) => (
                  <tr key={item.code}>
                    <td className="px-3 py-2.5 font-bold text-[#1E2D45]">{item.code}</td>
                    <td className="px-3 py-2.5 font-medium text-[#2C1E18]">{item.area}</td>
                    <td className="px-3 py-2.5 text-[#5F5048]">{item.evidenceSources}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Export History */}
      <section className="rounded-2xl border border-[#E6DCD2] bg-white p-5 shadow-xs">
        <h2 className="font-display text-base font-bold text-[#2C1E18]">
          Report Generation History ({activeCampaign.reports.length})
        </h2>
        {activeCampaign.reports.length === 0 ? (
          <p className="mt-2 text-xs text-[#5F5048]">
            No reports downloaded yet. Click Download Word (.docx) or Download PDF (.pdf) above to generate your first evidence pack.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {activeCampaign.reports.map((rep) => (
              <div
                key={rep.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6DCD2] bg-[#FAF7F2] px-3.5 py-2.5 text-xs"
              >
                <span className="inline-flex items-center gap-2 font-semibold text-[#2C1E18]">
                  <CheckCircle2 className="h-4 w-4 text-[#3D6B52]" />
                  Exported .{rep.format.toUpperCase()} — Stage: {rep.versionLabel}
                </span>
                <span className="text-[#5F5048]">
                  {new Date(rep.generatedAt).toLocaleString('en-GB')}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
