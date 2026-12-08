import React, { useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Globe,
  Hash,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import {
  PlatformSelection,
  RiskItem,
  SimulatedPlatform,
} from '../types/campaign';
import {
  BUSINESS_PURPOSE_LABELS,
  POST_FORMAT_LABELS,
  SIMULATED_PLATFORMS,
} from '../lib/constants';
import { useApp } from '../lib/store';

type PlanSection = 'requirements' | 'audience' | 'platforms' | 'keywords' | 'governance' | 'schedule';

export const CampaignPlanView: React.FC = () => {
  const { activeCampaign, activeCampaignPosts, updateCampaign, showToast } = useApp();
  const [activeSection, setActiveSection] = useState<PlanSection>('requirements');

  const [businessRequirements, setBusinessRequirements] = useState(activeCampaign.businessRequirements);
  const [campaignPurpose, setCampaignPurpose] = useState(activeCampaign.campaignPurpose);
  const [purposeJustification, setPurposeJustification] = useState(activeCampaign.purposeJustification);
  const [unit15WebsiteLinks, setUnit15WebsiteLinks] = useState(activeCampaign.unit15WebsiteLinks);

  const [audience, setAudience] = useState(activeCampaign.targetAudience);
  const [platforms, setPlatforms] = useState<PlatformSelection[]>(activeCampaign.platforms);
  const [keywordsText, setKeywordsText] = useState(activeCampaign.keywords.join(', '));
  const [hashtagsText, setHashtagsText] = useState(activeCampaign.hashtags.join(' '));
  const [keywordJustification, setKeywordJustification] = useState(activeCampaign.keywordJustification);

  const [responsibilitiesTimescales, setResponsibilitiesTimescales] = useState(
    activeCampaign.responsibilitiesTimescales,
  );
  const [legalEthicalConsiderations, setLegalEthicalConsiderations] = useState(
    activeCampaign.legalEthicalConsiderations,
  );
  const [risks, setRisks] = useState<RiskItem[]>(activeCampaign.risks);

  const [newRiskCategory, setNewRiskCategory] = useState<RiskItem['category']>('Negative comments');
  const [newRiskDesc, setNewRiskDesc] = useState('');
  const [newRiskMitigation, setNewRiskMitigation] = useState('');

  const togglePlatform = (platform: SimulatedPlatform) => {
    const exists = platforms.find((p) => p.platform === platform);
    if (exists) {
      setPlatforms((prev) => prev.filter((p) => p.platform !== platform));
    } else {
      setPlatforms((prev) => [
        ...prev,
        {
          platform,
          reason: '',
          postingFrequency: '2 posts per week',
          contentFocus: '',
        },
      ]);
    }
  };

  const updatePlatformField = (
    platform: SimulatedPlatform,
    field: keyof PlatformSelection,
    value: string,
  ) => {
    setPlatforms((prev) =>
      prev.map((p) => (p.platform === platform ? { ...p, [field]: value } : p)),
    );
  };

  const handleAddRisk = () => {
    if (!newRiskDesc.trim() || !newRiskMitigation.trim()) {
      showToast('Please enter both a risk description and how you will reduce it.', 'error');
      return;
    }
    setRisks((prev) => [
      ...prev,
      {
        id: `risk-${Date.now()}`,
        category: newRiskCategory,
        riskDescription: newRiskDesc.trim(),
        mitigation: newRiskMitigation.trim(),
      },
    ]);
    setNewRiskDesc('');
    setNewRiskMitigation('');
  };

  const handleSavePlan = (e: React.FormEvent) => {
    e.preventDefault();
    const keywords = keywordsText
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);
    const hashtags = hashtagsText
      .split(/[\s,]+/)
      .map((h) => h.trim())
      .filter(Boolean)
      .map((h) => (h.startsWith('#') ? h : `#${h}`));

    updateCampaign((prev) => ({
      ...prev,
      businessRequirements: businessRequirements.trim(),
      campaignPurpose: campaignPurpose.trim(),
      purposeJustification: purposeJustification.trim(),
      unit15WebsiteLinks: unit15WebsiteLinks.trim(),
      targetAudience: audience,
      platforms,
      keywords,
      hashtags,
      keywordJustification: keywordJustification.trim(),
      responsibilitiesTimescales: responsibilitiesTimescales.trim(),
      legalEthicalConsiderations: legalEthicalConsiderations.trim(),
      risks,
      seo: {
        ...prev.seo,
        targetKeywords: Array.from(new Set([...prev.seo.targetKeywords, ...keywords])),
      },
    }));
    showToast('Campaign plan saved!');
  };

  const tabs: { id: PlanSection; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'requirements', label: 'Business & Unit 15 Links', icon: Globe },
    { id: 'audience', label: 'Target Audience', icon: Users },
    { id: 'platforms', label: 'Platforms', icon: Plus },
    { id: 'keywords', label: 'Keywords & Hashtags', icon: Hash },
    { id: 'governance', label: 'Legal, Ethics & Risks', icon: ShieldAlert },
    { id: 'schedule', label: 'Publishing Schedule', icon: CalendarClock },
  ];

  return (
    <form onSubmit={handleSavePlan} className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#2C1E18] sm:text-3xl">
            Guided Campaign Plan
          </h1>
          <p className="mt-1 text-sm text-[#5F5048]">
            Stages 3 & 4 (B.P3 & B.M2): Plan every detail and explain why each choice suits your café and audience.
          </p>
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#B85D3B] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#9E4C2D]"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          Save Campaign Plan
        </button>
      </div>

      {/* Section tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Campaign plan sections">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveSection(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                active
                  ? 'border-[#1E2D45] bg-[#1E2D45] text-white'
                  : 'border-[#E6DCD2] bg-white text-[#2C1E18] hover:border-[#B85D3B]'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* SECTION 1: Requirements & Unit 15 Links */}
      {activeSection === 'requirements' && (
        <section className="space-y-4 rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs">
          <h2 className="font-display text-xl font-bold text-[#2C1E18]">
            Business Requirements, Purpose & Unit 15 Website Links
          </h2>
          <div>
            <label htmlFor="biz-req" className="block text-sm font-semibold text-[#2C1E18]">
              Business Requirements
            </label>
            <p className="text-xs text-[#5F5048]">What commercial challenge or goal does your café need this social media campaign to support?</p>
            <textarea
              id="biz-req"
              rows={3}
              value={businessRequirements}
              onChange={(e) => setBusinessRequirements(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="camp-purpose" className="block text-sm font-semibold text-[#2C1E18]">
              Campaign Purpose
            </label>
            <textarea
              id="camp-purpose"
              rows={3}
              value={campaignPurpose}
              onChange={(e) => setCampaignPurpose(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="rounded-xl border border-[#B85D3B]/25 bg-[#B85D3B]/5 p-4">
            <label htmlFor="purpose-just" className="block text-sm font-bold text-[#8F4326]">
              Justification Prompt: Why does this purpose suit your café and target audience?
            </label>
            <textarea
              id="purpose-just"
              rows={3}
              value={purposeJustification}
              onChange={(e) => setPurposeJustification(e.target.value)}
              placeholder="Explain clearly why focusing on this purpose will help your café..."
              className="mt-1.5 w-full rounded-xl border border-[#D8CBBF] bg-white px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="u15-links" className="block text-sm font-semibold text-[#2C1E18]">
              Links Between Social Media Campaign & Unit 15 Café Website
            </label>
            <p className="text-xs text-[#5F5048]">
              List the exact pages on your Unit 15 website (e.g. Menu, Student Offer, Events, Contact) that your posts will link to and how your website links back to social channels.
            </p>
            <textarea
              id="u15-links"
              rows={3}
              value={unit15WebsiteLinks}
              onChange={(e) => setUnit15WebsiteLinks(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
            />
          </div>
        </section>
      )}

      {/* SECTION 2: Target Audience */}
      {activeSection === 'audience' && (
        <section className="space-y-4 rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs">
          <h2 className="font-display text-xl font-bold text-[#2C1E18]">Target Audience Profile</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="aud-age" className="block text-sm font-semibold text-[#2C1E18]">
                Age Range
              </label>
              <input
                id="aud-age"
                type="text"
                value={audience.ageRange}
                onChange={(e) => setAudience({ ...audience, ageRange: e.target.value })}
                placeholder="e.g. 17–32 years old"
                className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="aud-loc" className="block text-sm font-semibold text-[#2C1E18]">
                Location / Catchment Area
              </label>
              <input
                id="aud-loc"
                type="text"
                value={audience.location}
                onChange={(e) => setAudience({ ...audience, location: e.target.value })}
                placeholder="e.g. Bristol Harbourside, Clifton & city centre"
                className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="aud-interests" className="block text-sm font-semibold text-[#2C1E18]">
                Interests & Lifestyle
              </label>
              <textarea
                id="aud-interests"
                rows={2}
                value={audience.interests}
                onChange={(e) => setAudience({ ...audience, interests: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="aud-needs" className="block text-sm font-semibold text-[#2C1E18]">
                Customer Needs (what they want from your café)
              </label>
              <textarea
                id="aud-needs"
                rows={2}
                value={audience.needs}
                onChange={(e) => setAudience({ ...audience, needs: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="aud-behaviour" className="block text-sm font-semibold text-[#2C1E18]">
                Likely Online Behaviour (platforms, peak times, habits)
              </label>
              <textarea
                id="aud-behaviour"
                rows={2}
                value={audience.onlineBehaviour}
                onChange={(e) => setAudience({ ...audience, onlineBehaviour: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2 rounded-xl border border-[#B85D3B]/25 bg-[#B85D3B]/5 p-4">
              <label htmlFor="aud-just" className="block text-sm font-bold text-[#8F4326]">
                Justification Prompt: Why is this target audience the best fit for your café?
              </label>
              <textarea
                id="aud-just"
                rows={3}
                value={audience.justification}
                onChange={(e) => setAudience({ ...audience, justification: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-[#D8CBBF] bg-white px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        </section>
      )}

      {/* SECTION 3: Chosen Platforms */}
      {activeSection === 'platforms' && (
        <section className="space-y-4 rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs">
          <div>
            <h2 className="font-display text-xl font-bold text-[#2C1E18]">
              Chosen Simulated Social Media Platforms
            </h2>
            <p className="mt-1 text-sm text-[#5F5048]">
              Select the platforms that genuinely match your target audience — you do not need to pick all four. Explain your choice for each one.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {(Object.keys(SIMULATED_PLATFORMS) as SimulatedPlatform[]).map((platId) => {
              const meta = SIMULATED_PLATFORMS[platId];
              const selected = platforms.find((p) => p.platform === platId);
              return (
                <div
                  key={platId}
                  className={`rounded-2xl border p-4 transition ${
                    selected
                      ? 'border-[#B85D3B] bg-[#FAF7F2]'
                      : 'border-[#E6DCD2] bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
                        style={{ backgroundColor: meta.badgeColour }}
                      >
                        {meta.name}
                      </span>
                      <p className="mt-1 text-xs font-semibold text-[#2C1E18]">{meta.styleNote}</p>
                      <p className="mt-0.5 text-xs text-[#5F5048]">{meta.description}</p>
                      <p className="mt-1 text-[11px] text-[#5F5048]">
                        <strong>Typical audience:</strong> {meta.audienceFit}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(selected)}
                      onChange={() => togglePlatform(platId)}
                      aria-label={`Select ${meta.name}`}
                      className="h-5 w-5 rounded accent-[#B85D3B]"
                    />
                  </div>

                  {selected && (
                    <div className="mt-3 space-y-2.5 border-t border-[#E6DCD2] pt-3">
                      <div>
                        <label className="block text-xs font-bold text-[#8F4326]">
                          Why does {meta.name} suit your café and audience?
                        </label>
                        <textarea
                          rows={2}
                          value={selected.reason}
                          onChange={(e) => updatePlatformField(platId, 'reason', e.target.value)}
                          placeholder={`Explain why ${meta.name} fits your audience and objective...`}
                          className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-white px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-semibold text-[#2C1E18]">Posting Frequency</label>
                          <input
                            type="text"
                            value={selected.postingFrequency}
                            onChange={(e) => updatePlatformField(platId, 'postingFrequency', e.target.value)}
                            className="mt-1 w-full rounded-lg border border-[#D8CBBF] bg-white px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#2C1E18]">Content Focus</label>
                          <input
                            type="text"
                            value={selected.contentFocus}
                            onChange={(e) => updatePlatformField(platId, 'contentFocus', e.target.value)}
                            className="mt-1 w-full rounded-lg border border-[#D8CBBF] bg-white px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* SECTION 4: Keywords & Hashtags */}
      {activeSection === 'keywords' && (
        <section className="space-y-4 rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs">
          <h2 className="font-display text-xl font-bold text-[#2C1E18]">Keywords & Hashtag Strategy</h2>
          <div>
            <label htmlFor="kw-input" className="block text-sm font-semibold text-[#2C1E18]">
              Target Keywords (comma-separated)
            </label>
            <p className="text-xs text-[#5F5048]">
              Include local area names and café products so social captions match your Unit 15 website SEO.
            </p>
            <input
              id="kw-input"
              type="text"
              value={keywordsText}
              onChange={(e) => setKeywordsText(e.target.value)}
              placeholder="Bristol specialty coffee, Harbourside café, sourdough bakery Bristol"
              className="mt-1.5 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="hash-input" className="block text-sm font-semibold text-[#2C1E18]">
              Campaign Hashtags (space-separated)
            </label>
            <input
              id="hash-input"
              type="text"
              value={hashtagsText}
              onChange={(e) => setHashtagsText(e.target.value)}
              placeholder="#BristolCoffee #HarboursideBristol #StudentStudySpot #IndependentCafeUK"
              className="mt-1.5 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="rounded-xl border border-[#B85D3B]/25 bg-[#B85D3B]/5 p-4">
            <label htmlFor="kw-just" className="block text-sm font-bold text-[#8F4326]">
              Justification Prompt: Why will these keywords and hashtags help your target audience find your café?
            </label>
            <textarea
              id="kw-just"
              rows={3}
              value={keywordJustification}
              onChange={(e) => setKeywordJustification(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D8CBBF] bg-white px-3.5 py-2.5 text-sm"
            />
          </div>
        </section>
      )}

      {/* SECTION 5: Responsibilities, Legal, Ethics & Risks */}
      {activeSection === 'governance' && (
        <section className="space-y-5 rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs">
          <h2 className="font-display text-xl font-bold text-[#2C1E18]">
            Responsibilities, Timescales, Legal/Ethical Rules & Risks
          </h2>

          <div>
            <label htmlFor="resp-time" className="block text-sm font-semibold text-[#2C1E18]">
              Responsibilities & Timescales (BC.D3 Self-Management)
            </label>
            <textarea
              id="resp-time"
              rows={3}
              value={responsibilitiesTimescales}
              onChange={(e) => setResponsibilitiesTimescales(e.target.value)}
              placeholder="Outline week-by-week tasks, deadlines and who is responsible for planning, content creation, moderation and review..."
              className="mt-1.5 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="legal-eth" className="block text-sm font-semibold text-[#2C1E18]">
              Legal & Ethical Considerations
            </label>
            <p className="text-xs text-[#5F5048]">
              Consider UK GDPR (customer privacy/photo consent), copyright & image rights, ASA truth-in-advertising (clear £ pricing & terms), allergens and accessibility (alt text).
            </p>
            <textarea
              id="legal-eth"
              rows={4}
              value={legalEthicalConsiderations}
              onChange={(e) => setLegalEthicalConsiderations(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* Risk Register */}
          <div>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#B85D3B]" aria-hidden="true" />
              <h3 className="text-sm font-bold text-[#2C1E18]">Campaign Risk Register</h3>
            </div>
            <div className="mt-3 space-y-2.5">
              {risks.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-[#E6DCD2] bg-[#FAF7F2] p-3.5 sm:flex-row sm:items-start"
                >
                  <div className="space-y-1">
                    <span className="inline-block rounded-full bg-[#1E2D45] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      {r.category}
                    </span>
                    <p className="text-sm font-semibold text-[#2C1E18]">{r.riskDescription}</p>
                    <p className="text-xs text-[#5F5048]">
                      <strong>Mitigation:</strong> {r.mitigation}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRisks((prev) => prev.filter((item) => item.id !== r.id))}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              ))}
            </div>

            {/* Add Risk */}
            <div className="mt-4 rounded-xl border border-dashed border-[#D8CBBF] bg-[#FAF7F2]/60 p-4 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#5F5048]">Add a Campaign Risk</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <select
                  aria-label="Risk category"
                  value={newRiskCategory}
                  onChange={(e) => setNewRiskCategory(e.target.value as RiskItem['category'])}
                  className="rounded-xl border border-[#D8CBBF] bg-white px-3 py-2 text-sm"
                >
                  <option value="Negative comments">Negative comments</option>
                  <option value="Privacy & UK GDPR">Privacy & UK GDPR</option>
                  <option value="Image rights & copyright">Image rights & copyright</option>
                  <option value="Security">Security</option>
                  <option value="Reputation & accuracy">Reputation & accuracy</option>
                </select>
                <input
                  type="text"
                  value={newRiskDesc}
                  onChange={(e) => setNewRiskDesc(e.target.value)}
                  placeholder="Describe the risk..."
                  className="sm:col-span-2 rounded-xl border border-[#D8CBBF] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={newRiskMitigation}
                  onChange={(e) => setNewRiskMitigation(e.target.value)}
                  placeholder="How will your café prevent or handle this risk?"
                  className="flex-1 rounded-xl border border-[#D8CBBF] bg-white px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={handleAddRisk}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1E2D45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#152236]"
                >
                  <Plus className="h-4 w-4" /> Add Risk
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 6: Publishing Schedule (Synced live with Content Planner) */}
      {activeSection === 'schedule' && (
        <section className="rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs">
          <h2 className="font-display text-xl font-bold text-[#2C1E18]">Publishing Schedule Overview</h2>
          <p className="mt-1 text-sm text-[#5F5048]">
            Automatically synced with your Content Planner so your Unit 8 plan and schedule stay consistent.
          </p>

          {activeCampaignPosts.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-[#D8CBBF] bg-[#FAF7F2] p-8 text-center">
              <p className="text-sm font-semibold text-[#2C1E18]">No posts scheduled yet</p>
              <p className="mt-1 text-xs text-[#5F5048]">
                Head to the Content Planner tab to add planned dates, times, platforms and formats.
              </p>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E6DCD2] bg-[#FAF7F2] text-xs uppercase tracking-wider text-[#5F5048]">
                    <th className="px-3 py-2.5">Date & Time</th>
                    <th className="px-3 py-2.5">Platform</th>
                    <th className="px-3 py-2.5">Format</th>
                    <th className="px-3 py-2.5">Purpose</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Caption Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DCD2]">
                  {activeCampaignPosts.map((post) => (
                    <tr key={post.id} className="hover:bg-[#FAF7F2]/60">
                      <td className="whitespace-nowrap px-3 py-3 text-xs font-semibold text-[#2C1E18]">
                        {new Date(post.plannedAt).toLocaleString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
                          style={{ backgroundColor: SIMULATED_PLATFORMS[post.platform].badgeColour }}
                        >
                          {SIMULATED_PLATFORMS[post.platform].name}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-xs text-[#2C1E18]">{POST_FORMAT_LABELS[post.format]}</td>
                      <td className="px-3 py-3 text-xs text-[#5F5048]">{BUSINESS_PURPOSE_LABELS[post.businessPurpose]}</td>
                      <td className="px-3 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                            post.status === 'published'
                              ? 'bg-emerald-100 text-emerald-900'
                              : post.status === 'scheduled'
                                ? 'bg-amber-100 text-amber-950'
                                : 'bg-stone-100 text-stone-700'
                          }`}
                        >
                          {post.status}
                        </span>
                      </td>
                      <td className="max-w-xs truncate px-3 py-3 text-xs text-[#5F5048]">{post.caption}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </form>
  );
};
