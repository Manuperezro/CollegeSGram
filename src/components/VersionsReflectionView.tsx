import React, { useState } from 'react';
import {
  BookOpen,
  GitBranch,
  History,
  Plus,
  Save,
} from 'lucide-react';
import { CampaignVersionStage } from '../types/campaign';
import { SIMULATED_PLATFORMS, VERSION_STAGES } from '../lib/constants';
import { useApp } from '../lib/store';

export const VersionsReflectionView: React.FC = () => {
  const { activeCampaign, saveCampaignVersion, updateCampaign, showToast } = useApp();

  const [stageLabel, setStageLabel] = useState<CampaignVersionStage>('Improved content version');
  const [changeSummary, setChangeSummary] = useState('');
  const [reflection, setReflection] = useState(activeCampaign.reflection);

  const handleSaveVersion = (e: React.FormEvent) => {
    e.preventDefault();
    if (changeSummary.trim().length < 10) {
      showToast('Briefly explain what changed in this version (at least 10 characters).', 'error');
      return;
    }
    saveCampaignVersion(stageLabel, changeSummary);
    setChangeSummary('');
  };

  const handleSaveReflection = (e: React.FormEvent) => {
    e.preventDefault();
    updateCampaign((prev) => ({
      ...prev,
      reflection: {
        ...reflection,
        updatedAt: new Date().toISOString(),
      },
    }));
    showToast('Your written reflection has been saved!');
  };

  const reflectionPrompts: {
    key: keyof typeof reflection;
    label: string;
    criterion: string;
    placeholder: string;
  }[] = [
    {
      key: 'feedbackReceived',
      label: '1. What feedback did you receive (from classmates, teacher or AI Coach)?',
      criterion: 'B.P4 / C.M3',
      placeholder: 'Summarise the main suggestions you received on your plan and posts...',
    },
    {
      key: 'changesMade',
      label: '2. What changes did you make to improve the campaign?',
      criterion: 'C.P7',
      placeholder: 'Describe specific improvements to captions, timings, hashtags, formats or Unit 15 links...',
    },
    {
      key: 'notChangedAndWhy',
      label: '3. What did you choose NOT to change, and why?',
      criterion: 'B.M2 / BC.D3',
      placeholder: 'Explain any suggestion you kept as-is or rejected and justify your reasoning...',
    },
    {
      key: 'whatWorkedAndNot',
      label: '4. What worked well and what did not work as expected?',
      criterion: 'BC.D2',
      placeholder: 'Compare your strongest and weakest simulated posts using evidence...',
    },
    {
      key: 'targetsMetAnalysis',
      label: '5. Did your simulated results meet your measurable targets?',
      criterion: 'C.P6 / BC.D2',
      placeholder: 'Compare your simulated clicks, reach and engagement against your targets...',
    },
    {
      key: 'audienceMatchAnalysis',
      label: '6. How well did the audience engagement match your original target audience?',
      criterion: 'BC.D2',
      placeholder: 'Reflect on whether your tone, times and platforms suited your stated local café audience...',
    },
    {
      key: 'doDifferentlyNextTime',
      label: '7. What would you do differently in a future live café campaign?',
      criterion: 'BC.D2',
      placeholder: 'Identify realistic improvements for content, scheduling, SEO or customer interaction...',
    },
    {
      key: 'responsibilityCreativitySelfMgmt',
      label: '8. How did you demonstrate responsibility, creativity and self-management?',
      criterion: 'BC.D3',
      placeholder: 'Give examples of meeting timescales, keeping branding creative and checking UK GDPR/copyright...',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#2C1E18] sm:text-3xl">
          Campaign Versions & Student Reflection
        </h1>
        <p className="mt-1 text-sm text-[#5F5048]">
          Stage 7 (C.P7, C.M3, BC.D2 & BC.D3): Save version snapshots to compare progress over time and write your own evaluation notes.
        </p>
      </div>

      {/* Save Version Snapshot */}
      <section className="rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <GitBranch className="h-5 w-5 text-[#B85D3B]" />
          <h2 className="font-display text-lg font-bold text-[#2C1E18]">Save a New Campaign Version Snapshot</h2>
        </div>

        <form onSubmit={handleSaveVersion} className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <label htmlFor="ver-stage" className="block text-xs font-bold text-[#2C1E18]">
              Version Stage
            </label>
            <select
              id="ver-stage"
              value={stageLabel}
              onChange={(e) => setStageLabel(e.target.value as CampaignVersionStage)}
              className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3 py-2.5 text-sm font-semibold"
            >
              {VERSION_STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-6">
            <label htmlFor="ver-summary" className="block text-xs font-bold text-[#2C1E18]">
              What changed since the previous version?
            </label>
            <input
              id="ver-summary"
              type="text"
              value={changeSummary}
              onChange={(e) => setChangeSummary(e.target.value)}
              placeholder="e.g. Updated Friday event CTA, added lunchtime poll and linked Unit 15 menu..."
              className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="flex items-end md:col-span-2">
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1E2D45] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#152236]"
            >
              <Plus className="h-4 w-4" /> Save Version
            </button>
          </div>
        </form>

        {/* Version History Timeline */}
        <div className="pt-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5F5048]">
            <History className="h-4 w-4" />
            <span>Saved Version Comparison ({activeCampaign.versions.length})</span>
          </div>

          {activeCampaign.versions.length === 0 ? (
            <p className="mt-3 text-xs text-[#5F5048]">
              No snapshots saved yet. Save your “Initial plan” now so you can prove how your campaign improved over time.
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              {activeCampaign.versions.map((ver) => (
                <div key={ver.id} className="rounded-xl border border-[#E6DCD2] bg-[#FAF7F2] p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#B85D3B] px-2.5 py-0.5 text-xs font-bold text-white">
                      v{ver.versionNumber} • {ver.stageLabel}
                    </span>
                    <span className="text-[11px] text-[#5F5048]">
                      {new Date(ver.createdAt).toLocaleDateString('en-GB')}
                    </span>
                  </div>
                  <p className="text-sm text-[#2C1E18]">{ver.summaryOfChanges}</p>
                  <div className="flex flex-wrap gap-2 text-[11px] text-[#5F5048]">
                    <span>Posts: {ver.snapshotSummary.publishedCount}/{ver.snapshotSummary.postCount}</span>
                    <span>•</span>
                    <span>
                      Platforms: {ver.snapshotSummary.platforms.map((p) => SIMULATED_PLATFORMS[p].name).join(', ') || 'None'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 rounded-lg bg-white p-2.5 text-center text-xs border border-[#E6DCD2]">
                    <div>
                      <span className="block font-bold text-[#1E2D45]">{ver.simulatedTotals.estimatedReach}</span>
                      <span className="text-[10px] text-[#5F5048]">Sim Reach</span>
                    </div>
                    <div>
                      <span className="block font-bold text-[#B85D3B]">{ver.simulatedTotals.websiteClicks}</span>
                      <span className="text-[10px] text-[#5F5048]">Sim Clicks</span>
                    </div>
                    <div>
                      <span className="block font-bold text-[#3D6B52]">{ver.simulatedTotals.avgEngagementRate}%</span>
                      <span className="text-[10px] text-[#5F5048]">Sim Eng.</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Student-Authored Reflection Journal */}
      <form onSubmit={handleSaveReflection} className="rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-[#3D6B52]" />
              <h2 className="font-display text-xl font-bold text-[#2C1E18]">
                Student Reflection Journal (Write in Your Own Words)
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#5F5048]">
              Campaign Studio will never write your evaluation for you. Notes saved here appear in your own analysis section of the Evidence Report.
            </p>
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#B85D3B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#9E4C2D]"
          >
            <Save className="h-4 w-4" /> Save Reflection
          </button>
        </div>

        <div className="space-y-4">
          {reflectionPrompts.map((item) => (
            <div key={item.key} className="rounded-xl border border-[#E6DCD2] bg-[#FAF7F2]/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor={`ref-${item.key}`} className="text-sm font-bold text-[#2C1E18]">
                  {item.label}
                </label>
                <span className="rounded-full bg-[#1E2D45]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#1E2D45]">
                  Supports {item.criterion}
                </span>
              </div>
              <textarea
                id={`ref-${item.key}`}
                rows={3}
                value={reflection[item.key] as string}
                onChange={(e) =>
                  setReflection((prev) => ({
                    ...prev,
                    [item.key]: e.target.value,
                  }))
                }
                placeholder={item.placeholder}
                className="mt-2 w-full rounded-xl border border-[#D8CBBF] bg-white px-3.5 py-2.5 text-sm"
              />
            </div>
          ))}
        </div>
      </form>
    </div>
  );
};
