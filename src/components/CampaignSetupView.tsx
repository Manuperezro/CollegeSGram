import React, { useState } from 'react';
import {
  Check,
  ExternalLink,
  ImagePlus,
  Info,
  MapPin,
  Plus,
  Save,
  Target,
  Trash2,
} from 'lucide-react';
import { MeasurableTarget, MetricKey } from '../types/campaign';
import {
  BRAND_COLOUR_PRESETS,
  EXAMPLE_OBJECTIVES,
  resolveAssetUrl,
  SAMPLE_CAFE_ASSETS,
  TARGET_METRICS,
} from '../lib/constants';
import { useApp } from '../lib/store';
import { uploadCampaignImage } from '../lib/supabaseClient';
import { getPrimaryMetricForObjective } from '../lib/simulationEngine';

export const CampaignSetupView: React.FC = () => {
  const { activeCampaign, currentUser, updateCampaign, showToast } = useApp();

  const [cafeName, setCafeName] = useState(activeCampaign.cafeProfile.cafeName);
  const [logoUrl, setLogoUrl] = useState(activeCampaign.cafeProfile.logoUrl);
  const [description, setDescription] = useState(activeCampaign.cafeProfile.description);
  const [primaryColour, setPrimaryColour] = useState(activeCampaign.cafeProfile.primaryColour);
  const [accentColour, setAccentColour] = useState(activeCampaign.cafeProfile.accentColour);
  const [websiteUrl, setWebsiteUrl] = useState(activeCampaign.cafeProfile.websiteUrl);
  const [location, setLocation] = useState(activeCampaign.cafeProfile.location);
  const [products, setProducts] = useState<string[]>(activeCampaign.cafeProfile.productsServices);
  const [newProduct, setNewProduct] = useState('');

  const [title, setTitle] = useState(activeCampaign.title);
  const [startDate, setStartDate] = useState(activeCampaign.startDate);
  const [endDate, setEndDate] = useState(activeCampaign.endDate);
  const [primaryObjective, setPrimaryObjective] = useState(activeCampaign.primaryObjective);
  const [objectiveJustification, setObjectiveJustification] = useState(activeCampaign.objectiveJustification);
  const [targets, setTargets] = useState<MeasurableTarget[]>(activeCampaign.targets);

  const [newMetric, setNewMetric] = useState<MetricKey>('website_clicks');
  const [newTargetVal, setNewTargetVal] = useState<string>('100');
  const [newTargetRationale, setNewTargetRationale] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [validationError, setValidationError] = useState('');

  const primaryGuide = getPrimaryMetricForObjective(primaryObjective);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const uploaded = await uploadCampaignImage(file, currentUser.id);
      setLogoUrl(uploaded.url);
      showToast('Café logo updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Logo upload failed.', 'error');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleAddProduct = () => {
    const trimmed = newProduct.trim();
    if (!trimmed) return;
    setProducts((prev) => [...prev, trimmed]);
    setNewProduct('');
  };

  const handleAddTarget = () => {
    const num = Number(newTargetVal);
    if (!Number.isFinite(num) || num <= 0) {
      setValidationError('Enter a realistic positive number for your measurable target.');
      return;
    }
    const meta = TARGET_METRICS[newMetric];
    setTargets((prev) => [
      ...prev,
      {
        id: `tgt-${Date.now()}`,
        metric: newMetric,
        label: meta.label,
        targetValue: num,
        unit: meta.unit,
        rationale: newTargetRationale.trim() || meta.helper,
      },
    ]);
    setNewTargetRationale('');
    setValidationError('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (cafeName.trim().length < 2) {
      setValidationError('Please enter your café name.');
      return;
    }
    if (title.trim().length < 3) {
      setValidationError('Please enter a campaign title.');
      return;
    }
    if (startDate && endDate && endDate < startDate) {
      setValidationError('Campaign end date must be after the start date.');
      return;
    }
    if (websiteUrl.trim() && !/^https?:\/\/.+/i.test(websiteUrl.trim())) {
      setValidationError('Your Unit 15 website URL should start with https:// or http://');
      return;
    }
    setValidationError('');

    updateCampaign((prev) => ({
      ...prev,
      title: title.trim(),
      startDate,
      endDate,
      primaryObjective: primaryObjective.trim(),
      objectiveJustification: objectiveJustification.trim(),
      targets,
      cafeProfile: {
        ...prev.cafeProfile,
        cafeName: cafeName.trim(),
        logoUrl,
        description: description.trim(),
        primaryColour,
        accentColour,
        websiteUrl: websiteUrl.trim(),
        location: location.trim(),
        productsServices: products,
      },
    }));
    showToast('Café profile, objective and measurable targets saved!');
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#2C1E18] sm:text-3xl">
            Café Profile & Campaign Objectives
          </h1>
          <p className="mt-1 text-sm text-[#5F5048]">
            Stages 1 & 2: Connect the café website you created in Unit 15 and define realistic campaign targets.
          </p>
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#B85D3B] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#9E4C2D]"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          Save Changes
        </button>
      </div>

      {validationError && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-900">
          {validationError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Left 2 columns: Café Profile Form */}
        <div className="space-y-6 xl:col-span-2">
          <section className="rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs">
            <h2 className="font-display text-lg font-bold text-[#2C1E18]">Café Business Profile</h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="cafe-name" className="block text-sm font-semibold text-[#2C1E18]">
                  Café Name *
                </label>
                <input
                  id="cafe-name"
                  type="text"
                  value={cafeName}
                  onChange={(e) => setCafeName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
                  required
                />
              </div>

              <div>
                <label htmlFor="cafe-location" className="block text-sm font-semibold text-[#2C1E18]">
                  Location
                </label>
                <input
                  id="cafe-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Clifton Village, Bristol (BS8)"
                  className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="cafe-website" className="block text-sm font-semibold text-[#2C1E18]">
                  Unit 15 Website URL *
                </label>
                <input
                  id="cafe-website"
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://mycafe-u15.example.co.uk"
                  className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="cafe-desc" className="block text-sm font-semibold text-[#2C1E18]">
                  Short Business Description
                </label>
                <textarea
                  id="cafe-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your café’s atmosphere, speciality coffee/food and what makes it distinctive..."
                  className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
                />
              </div>

              {/* Brand colours */}
              <div className="sm:col-span-2">
                <span className="block text-sm font-semibold text-[#2C1E18]">Brand Colours</span>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 rounded-xl border border-[#E6DCD2] bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold">
                    <span>Primary</span>
                    <input
                      type="color"
                      value={primaryColour}
                      onChange={(e) => setPrimaryColour(e.target.value)}
                      className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                    />
                  </label>
                  <label className="flex items-center gap-2 rounded-xl border border-[#E6DCD2] bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold">
                    <span>Accent</span>
                    <input
                      type="color"
                      value={accentColour}
                      onChange={(e) => setAccentColour(e.target.value)}
                      className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                    />
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {BRAND_COLOUR_PRESETS.map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => {
                          setPrimaryColour(preset.primary);
                          setAccentColour(preset.accent);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DCD2] bg-white px-2.5 py-1 text-xs font-medium hover:border-[#B85D3B]"
                      >
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: preset.primary }} />
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: preset.accent }} />
                        <span>{preset.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Logo upload / picker */}
              <div className="sm:col-span-2">
                <span className="block text-sm font-semibold text-[#2C1E18]">Logo or Profile Image</span>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-[#2C1E18] hover:bg-[#F3ECE4]">
                    <ImagePlus className="h-4 w-4 text-[#B85D3B]" />
                    <span>{uploadingLogo ? 'Uploading...' : 'Upload Logo Image'}</span>
                    <input type="file" accept="image/*" onChange={handleLogoUpload} className="sr-only" />
                  </label>
                  {SAMPLE_CAFE_ASSETS.slice(0, 4).map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => setLogoUrl(asset.url)}
                      className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-medium ${
                        logoUrl === asset.url
                          ? 'border-[#B85D3B] bg-[#B85D3B]/10 text-[#2C1E18]'
                          : 'border-[#E6DCD2] bg-white text-[#5F5048]'
                      }`}
                    >
                      <img src={resolveAssetUrl(asset.url)} alt="" className="h-6 w-6 rounded object-cover" />
                      <span>{asset.label.split(' ')[0]}</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setLogoUrl('/samples/cafe-logo.svg')}
                    className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-medium ${
                      logoUrl === '/samples/cafe-logo.svg'
                        ? 'border-[#B85D3B] bg-[#B85D3B]/10 text-[#2C1E18]'
                        : 'border-[#E6DCD2] bg-white text-[#5F5048]'
                    }`}
                  >
                    <img src={resolveAssetUrl('/samples/cafe-logo.svg')} alt="" className="h-6 w-6 rounded object-cover" />
                    <span>Roastery Logo</span>
                  </button>
                </div>
              </div>

              {/* Products / services list */}
              <div className="sm:col-span-2">
                <label htmlFor="add-product" className="block text-sm font-semibold text-[#2C1E18]">
                  Products or Services (use GBP £ for prices)
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="add-product"
                    type="text"
                    value={newProduct}
                    onChange={(e) => setNewProduct(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddProduct();
                      }
                    }}
                    placeholder="e.g. Homemade Sourdough Toasties (£5.20)"
                    className="flex-1 rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleAddProduct}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#1E2D45] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#152236]"
                  >
                    <Plus className="h-4 w-4" /> Add
                  </button>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {products.map((prod, idx) => (
                    <span
                      key={`${prod}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DCD2] bg-[#FAF7F2] px-3 py-1 text-xs font-medium text-[#2C1E18]"
                    >
                      {prod}
                      <button
                        type="button"
                        onClick={() => setProducts((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-[#5F5048] hover:text-red-700"
                        aria-label={`Remove ${prod}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Campaign Title, Dates & Objectives */}
          <section className="rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs">
            <h2 className="font-display text-lg font-bold text-[#2C1E18]">Campaign Dates & Objective</h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="camp-title" className="block text-sm font-semibold text-[#2C1E18]">
                  Campaign Title *
                </label>
                <input
                  id="camp-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
                  required
                />
              </div>

              <div>
                <label htmlFor="start-date" className="block text-sm font-semibold text-[#2C1E18]">
                  Campaign Start Date
                </label>
                <input
                  id="start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="end-date" className="block text-sm font-semibold text-[#2C1E18]">
                  Campaign End Date
                </label>
                <input
                  id="end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="primary-objective" className="block text-sm font-semibold text-[#2C1E18]">
                  Campaign Objective (choose an example or write your own)
                </label>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {EXAMPLE_OBJECTIVES.map((obj) => (
                    <button
                      key={obj}
                      type="button"
                      onClick={() => setPrimaryObjective(obj)}
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                        primaryObjective === obj
                          ? 'border-[#B85D3B] bg-[#B85D3B] text-white'
                          : 'border-[#E6DCD2] bg-[#FAF7F2] text-[#2C1E18] hover:border-[#B85D3B]'
                      }`}
                    >
                      {primaryObjective === obj && <Check className="h-3 w-3" />}
                      {obj}
                    </button>
                  ))}
                </div>
                <input
                  id="primary-objective"
                  type="text"
                  value={primaryObjective}
                  onChange={(e) => setPrimaryObjective(e.target.value)}
                  className="mt-2.5 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="obj-just" className="block text-sm font-semibold text-[#2C1E18]">
                  Why does this objective suit your café and target audience? (B.M2)
                </label>
                <textarea
                  id="obj-just"
                  rows={3}
                  value={objectiveJustification}
                  onChange={(e) => setObjectiveJustification(e.target.value)}
                  placeholder="Explain how this objective solves a real need for your café and links to your Unit 15 website..."
                  className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          </section>

          {/* Measurable Targets */}
          <section className="rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#2C1E18]">Measurable Campaign Targets</h2>
                <p className="mt-1 text-xs text-[#5F5048]">
                  Targets should be realistic for a local café and linked directly to your objective — likes are not the only measure of success.
                </p>
              </div>
              <Target className="h-5 w-5 shrink-0 text-[#B85D3B]" aria-hidden="true" />
            </div>

            <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#3D6B52]/20 bg-[#3D6B52]/8 px-3.5 py-2.5 text-xs text-[#264735]">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>
                <strong>Recommended metric for your objective:</strong> {primaryGuide.guidance}
              </p>
            </div>

            <div className="mt-4 space-y-2.5">
              {targets.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-[#E6DCD2] bg-[#FAF7F2] p-3.5 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-bold text-[#2C1E18]">
                      {t.label}: <span className="text-[#B85D3B]">{t.targetValue} {t.unit}</span>
                    </p>
                    <p className="text-xs text-[#5F5048]">{t.rationale}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTargets((prev) => prev.filter((item) => item.id !== t.id))}
                    className="inline-flex items-center gap-1 self-end rounded-lg px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 sm:self-center"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              ))}
            </div>

            {/* Add new target */}
            <div className="mt-4 rounded-xl border border-dashed border-[#D8CBBF] bg-[#FAF7F2]/60 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#5F5048]">Add a Measurable Target</p>
              <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <select
                  aria-label="Target metric type"
                  value={newMetric}
                  onChange={(e) => setNewMetric(e.target.value as MetricKey)}
                  className="rounded-xl border border-[#D8CBBF] bg-white px-3 py-2 text-sm"
                >
                  {(Object.keys(TARGET_METRICS) as MetricKey[]).map((key) => (
                    <option key={key} value={key}>
                      {TARGET_METRICS[key].label}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  aria-label="Target number"
                  value={newTargetVal}
                  onChange={(e) => setNewTargetVal(e.target.value)}
                  placeholder="Target value"
                  className="rounded-xl border border-[#D8CBBF] bg-white px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={handleAddTarget}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1E2D45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#152236]"
                >
                  <Plus className="h-4 w-4" /> Add Target
                </button>
              </div>
              <input
                type="text"
                value={newTargetRationale}
                onChange={(e) => setNewTargetRationale(e.target.value)}
                placeholder="Why is this target realistic and linked to your objective?"
                className="mt-2.5 w-full rounded-xl border border-[#D8CBBF] bg-white px-3 py-2 text-xs"
              />
            </div>
          </section>
        </div>

        {/* Right column: Live Café Brand Profile Preview */}
        <aside className="space-y-4">
          <div className="sticky top-20 overflow-hidden rounded-2xl border border-[#E6DCD2] bg-white shadow-xs">
            <div
              className="h-24 p-4"
              style={{ background: `linear-gradient(135deg, ${primaryColour}, ${accentColour})` }}
            >
              <span className="rounded-full bg-black/25 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                Simulated Café Profile Preview
              </span>
            </div>
            <div className="px-5 pb-5">
              <img
                src={resolveAssetUrl(logoUrl)}
                alt={`${cafeName} logo preview`}
                className="-mt-10 h-20 w-20 rounded-2xl border-4 border-white bg-white object-cover shadow-md"
              />
              <h3 className="font-display mt-3 text-xl font-bold text-[#2C1E18]">
                {cafeName || 'Your Café Name'}
              </h3>
              {location && (
                <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[#5F5048]">
                  <MapPin className="h-3.5 w-3.5 text-[#B85D3B]" /> {location}
                </p>
              )}
              <p className="mt-2.5 text-sm leading-relaxed text-[#5F5048]">
                {description || 'Add a short, welcoming description so classmates and simulated customers understand your café.'}
              </p>

              {websiteUrl && (
                <a
                  href={websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
                  style={{ backgroundColor: primaryColour }}
                >
                  Visit Unit 15 Website <ExternalLink className="h-3 w-3" />
                </a>
              )}

              {products.length > 0 && (
                <div className="mt-4 border-t border-[#E6DCD2] pt-3.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#5F5048]">Menu & Highlights</p>
                  <ul className="mt-2 space-y-1 text-xs text-[#2C1E18]">
                    {products.slice(0, 5).map((p, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: primaryColour }} />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </form>
  );
};
