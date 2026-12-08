import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  FlaskConical,
  ImagePlus,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  BusinessPurpose,
  CampaignPost,
  PostFormat,
  PostStatus,
  SimulatedPlatform,
} from '../types/campaign';
import {
  BUSINESS_PURPOSE_LABELS,
  POST_FORMAT_LABELS,
  resolveAssetUrl,
  SAMPLE_CAFE_ASSETS,
  SIMULATED_PLATFORMS,
} from '../lib/constants';
import { useApp } from '../lib/store';
import { uploadCampaignImage } from '../lib/supabaseClient';
import { simulatePostAnalytics } from '../lib/simulationEngine';
import { PostPreviewCard } from './PostPreviewCard';

interface PostFormState {
  id?: string;
  platform: SimulatedPlatform;
  format: PostFormat;
  status: PostStatus;
  caption: string;
  mediaUrl: string;
  mediaAlt: string;
  hashtagsText: string;
  keywordsText: string;
  websiteLink: string;
  callToAction: string;
  intendedAudience: string;
  plannedAt: string;
  businessPurpose: BusinessPurpose;
  pollQuestion: string;
  pollOptionsText: string;
}

export const ContentPlannerView: React.FC = () => {
  const {
    currentUser,
    activeCampaign,
    activeCampaignPosts,
    analyticsByPost,
    savePost,
    deletePost,
    reorderPost,
    showToast,
  } = useApp();

  const [filterPlatform, setFilterPlatform] = useState<'all' | SimulatedPlatform>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | PostStatus>('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [previewPost, setPreviewPost] = useState<CampaignPost | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [formError, setFormError] = useState('');

  const defaultForm = (): PostFormState => ({
    platform: activeCampaign.platforms[0]?.platform || 'snapgrid',
    format: 'image',
    status: 'scheduled',
    caption: '',
    mediaUrl: '/samples/latte-art.jpg',
    mediaAlt: 'Flat white coffee with rosetta latte art in a stoneware mug on an oak table',
    hashtagsText: activeCampaign.hashtags.slice(0, 4).join(' '),
    keywordsText: activeCampaign.keywords.slice(0, 3).join(', '),
    websiteLink: activeCampaign.cafeProfile.websiteUrl,
    callToAction: 'Visit our Unit 15 café website to view the full menu',
    intendedAudience: `${activeCampaign.targetAudience.ageRange || 'Local café customers'} in ${activeCampaign.cafeProfile.location || 'Bristol'}`,
    plannedAt: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
    businessPurpose: 'promotion',
    pollQuestion: '',
    pollOptionsText: 'Iced Oat Matcha, Caramel Cold Brew, Flat White',
  });

  const [form, setForm] = useState<PostFormState>(defaultForm);

  const filteredPosts = useMemo(
    () =>
      activeCampaignPosts.filter((p) => {
        if (filterPlatform !== 'all' && p.platform !== filterPlatform) return false;
        if (filterStatus !== 'all' && p.status !== filterStatus) return false;
        return true;
      }),
    [activeCampaignPosts, filterPlatform, filterStatus],
  );

  const openNewPost = () => {
    setForm(defaultForm());
    setFormError('');
    setEditorOpen(true);
  };

  const openEditPost = (post: CampaignPost) => {
    setForm({
      id: post.id,
      platform: post.platform,
      format: post.format,
      status: post.status,
      caption: post.caption,
      mediaUrl: post.mediaUrl,
      mediaAlt: post.mediaAlt,
      hashtagsText: post.hashtags.join(' '),
      keywordsText: post.keywords.join(', '),
      websiteLink: post.websiteLink,
      callToAction: post.callToAction,
      intendedAudience: post.intendedAudience,
      plannedAt: post.plannedAt.slice(0, 16),
      businessPurpose: post.businessPurpose,
      pollQuestion: post.pollQuestion || '',
      pollOptionsText: (post.pollOptions || []).join(', '),
    });
    setFormError('');
    setEditorOpen(true);
  };

  const buildDraftPostFromForm = (): CampaignPost => ({
    id: form.id || 'preview-draft',
    campaignId: activeCampaign.id,
    authorId: currentUser.id,
    authorName: currentUser.fullName,
    cafeName: activeCampaign.cafeProfile.cafeName,
    cafeLogoUrl: activeCampaign.cafeProfile.logoUrl,
    cafePrimaryColour: activeCampaign.cafeProfile.primaryColour,
    classId: activeCampaign.classId,
    sortOrder: activeCampaignPosts.length + 1,
    platform: form.platform,
    format: form.format,
    status: form.status,
    caption: form.caption.trim(),
    mediaUrl: form.mediaUrl,
    mediaAlt: form.mediaAlt.trim(),
    hashtags: form.hashtagsText
      .split(/[\s,]+/)
      .map((h) => h.trim())
      .filter(Boolean)
      .map((h) => (h.startsWith('#') ? h : `#${h}`)),
    keywords: form.keywordsText
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean),
    websiteLink: form.websiteLink.trim(),
    callToAction: form.callToAction.trim(),
    intendedAudience: form.intendedAudience.trim(),
    plannedAt: form.plannedAt || new Date().toISOString().slice(0, 16),
    businessPurpose: form.businessPurpose,
    pollQuestion: form.pollQuestion.trim() || undefined,
    pollOptions:
      form.format === 'poll' || form.format === 'quiz'
        ? form.pollOptionsText
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean)
        : undefined,
    likedByUserIds: [],
    comments: [],
    peerFeedback: [],
    isHiddenByTeacher: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const liveDraftPost = useMemo(() => buildDraftPostFromForm(), [form, activeCampaign, currentUser]);
  const liveDraftSim = useMemo(
    () => simulatePostAnalytics(liveDraftPost, activeCampaign, activeCampaignPosts),
    [liveDraftPost, activeCampaign, activeCampaignPosts],
  );

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingMedia(true);
    try {
      const res = await uploadCampaignImage(file, currentUser.id);
      setForm((prev) => ({ ...prev, mediaUrl: res.url }));
      showToast('Post image uploaded.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image upload failed.', 'error');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleSubmitPost = (publishNow = false) => {
    if (form.caption.trim().length < 15) {
      setFormError('Write a caption of at least 15 characters explaining your café message.');
      return;
    }
    if (form.websiteLink.trim() && !/^https?:\/\/.+/i.test(form.websiteLink.trim())) {
      setFormError('Website link must start with https:// or http://');
      return;
    }
    if ((form.format === 'poll' || form.format === 'quiz') && form.pollOptionsText.split(',').filter((o) => o.trim()).length < 2) {
      setFormError('Add at least two comma-separated options for a poll or quiz.');
      return;
    }

    const draft = buildDraftPostFromForm();
    savePost({
      id: form.id,
      campaignId: draft.campaignId,
      authorId: draft.authorId,
      authorName: draft.authorName,
      cafeName: draft.cafeName,
      cafeLogoUrl: draft.cafeLogoUrl,
      cafePrimaryColour: draft.cafePrimaryColour,
      classId: draft.classId,
      sortOrder: draft.sortOrder,
      platform: draft.platform,
      format: draft.format,
      status: publishNow ? 'published' : draft.status,
      caption: draft.caption,
      mediaUrl: draft.mediaUrl,
      mediaAlt: draft.mediaAlt,
      hashtags: draft.hashtags,
      keywords: draft.keywords,
      websiteLink: draft.websiteLink,
      callToAction: draft.callToAction,
      intendedAudience: draft.intendedAudience,
      plannedAt: draft.plannedAt,
      businessPurpose: draft.businessPurpose,
      pollQuestion: draft.pollQuestion,
      pollOptions: draft.pollOptions,
    });
    setEditorOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#2C1E18] sm:text-3xl">
            Content Planner & Calendar
          </h1>
          <p className="mt-1 text-sm text-[#5F5048]">
            Stage 5 (C.P5): Plan, preview, reorder and publish posts to your private simulated class feed.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewPost}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#B85D3B] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#9E4C2D]"
        >
          <Plus className="h-4 w-4" />
          New Planned Post
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E6DCD2] bg-white p-4 shadow-xs">
        <div className="flex items-center gap-2">
          <label htmlFor="filter-platform" className="text-xs font-semibold text-[#5F5048]">
            Platform:
          </label>
          <select
            id="filter-platform"
            value={filterPlatform}
            onChange={(e) => setFilterPlatform(e.target.value as 'all' | SimulatedPlatform)}
            className="rounded-lg border border-[#D8CBBF] bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-semibold"
          >
            <option value="all">All Platforms</option>
            {(Object.keys(SIMULATED_PLATFORMS) as SimulatedPlatform[]).map((p) => (
              <option key={p} value={p}>
                {SIMULATED_PLATFORMS[p].name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="filter-status" className="text-xs font-semibold text-[#5F5048]">
            Status:
          </label>
          <select
            id="filter-status"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as 'all' | PostStatus)}
            className="rounded-lg border border-[#D8CBBF] bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-semibold"
          >
            <option value="all">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="scheduled">Scheduled</option>
            <option value="published">Published (Simulated)</option>
          </select>
        </div>

        <span className="ml-auto text-xs font-medium text-[#5F5048]">
          Showing {filteredPosts.length} of {activeCampaignPosts.length} posts
        </span>
      </div>

      {/* Planned posts list */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D8CBBF] bg-white p-10 text-center">
          <p className="font-display text-lg font-bold text-[#2C1E18]">No matching posts in your planner</p>
          <p className="mt-1 text-sm text-[#5F5048]">
            Create a planned post to test how format, hashtags, timing and your Unit 15 website link affect simulated engagement.
          </p>
          <button
            type="button"
            onClick={openNewPost}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#B85D3B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9E4C2D]"
          >
            <Plus className="h-4 w-4" /> Create First Post
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPosts.map((post, idx) => {
            const sim = analyticsByPost[post.id];
            const plat = SIMULATED_PLATFORMS[post.platform];
            return (
              <div
                key={post.id}
                className="flex flex-col gap-4 rounded-2xl border border-[#E6DCD2] bg-white p-4 shadow-xs md:flex-row md:items-center"
              >
                {/* Reorder buttons */}
                <div className="flex flex-row gap-1 md:flex-col">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => reorderPost(post.id, 'up')}
                    aria-label="Move post earlier"
                    className="rounded-lg border border-[#E6DCD2] p-1 text-[#5F5048] hover:bg-[#FAF7F2] disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === filteredPosts.length - 1}
                    onClick={() => reorderPost(post.id, 'down')}
                    aria-label="Move post later"
                    className="rounded-lg border border-[#E6DCD2] p-1 text-[#5F5048] hover:bg-[#FAF7F2] disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Thumbnail */}
                {post.mediaUrl && (
                  <img
                    src={resolveAssetUrl(post.mediaUrl, '')}
                    alt={post.mediaAlt || 'Post thumbnail'}
                    className="h-24 w-full shrink-0 rounded-xl border border-[#E6DCD2] object-cover md:h-20 md:w-24"
                  />
                )}

                {/* Details */}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
                      style={{ backgroundColor: plat.badgeColour }}
                    >
                      {plat.name}
                    </span>
                    <span className="rounded-full bg-[#F3ECE4] px-2.5 py-0.5 text-[11px] font-semibold text-[#2C1E18]">
                      {POST_FORMAT_LABELS[post.format]}
                    </span>
                    <span className="rounded-full bg-[#FAF7F2] px-2 py-0.5 text-[11px] text-[#5F5048]">
                      {BUSINESS_PURPOSE_LABELS[post.businessPurpose]}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                        post.status === 'published'
                          ? 'bg-emerald-100 text-emerald-900'
                          : post.status === 'scheduled'
                            ? 'bg-amber-100 text-amber-950'
                            : 'bg-stone-200 text-stone-800'
                      }`}
                    >
                      {post.status}
                    </span>
                    <span className="text-xs font-medium text-[#5F5048]">
                      {new Date(post.plannedAt).toLocaleString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <p className="line-clamp-2 text-sm text-[#2C1E18]">{post.caption}</p>

                  {sim && (
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#5F5048]">
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-900">
                        <FlaskConical className="h-3 w-3" /> Sim estimate:
                      </span>
                      <span>Reach {sim.estimatedReach}</span>
                      <span>Clicks {sim.websiteClicks}</span>
                      <span>Engagement {sim.engagementRate}%</span>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 md:shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewPost(post)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#E6DCD2] bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#2C1E18] hover:border-[#B85D3B]"
                  >
                    <Eye className="h-3.5 w-3.5" /> Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditPost(post)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#E6DCD2] bg-white px-3 py-1.5 text-xs font-semibold text-[#1E2D45] hover:border-[#1E2D45]"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                  {post.status !== 'published' && (
                    <button
                      type="button"
                      onClick={() =>
                        savePost({
                          ...post,
                          status: 'published',
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-xl bg-[#3D6B52] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2F5540]"
                    >
                      <Send className="h-3.5 w-3.5" /> Publish
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deletePost(post.id)}
                    aria-label="Delete planned post"
                    className="rounded-xl p-1.5 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Post Editor + Live Preview Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="post-editor-heading"
        >
          <div className="my-6 w-full max-w-5xl overflow-hidden rounded-2xl border border-[#E6DCD2] bg-[#FAF7F2] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E6DCD2] bg-white px-6 py-4">
              <div>
                <h2 id="post-editor-heading" className="font-display text-xl font-bold text-[#2C1E18]">
                  {form.id ? 'Edit Planned Post' : 'Create Simulated Post'}
                </h2>
                <p className="text-xs text-[#5F5048]">
                  Preview how your post appears in the classroom simulator before publishing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded-lg p-1.5 text-[#5F5048] hover:bg-[#F3ECE4]"
                aria-label="Close post editor"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid max-h-[80vh] grid-cols-1 gap-6 overflow-y-auto p-6 lg:grid-cols-12">
              {/* Form side */}
              <div className="space-y-4 lg:col-span-7">
                {formError && (
                  <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-900">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-bold text-[#2C1E18]">Simulated Platform</label>
                    <select
                      value={form.platform}
                      onChange={(e) => setForm({ ...form, platform: e.target.value as SimulatedPlatform })}
                      className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-white px-3 py-2 text-xs font-semibold"
                    >
                      {(Object.keys(SIMULATED_PLATFORMS) as SimulatedPlatform[]).map((p) => (
                        <option key={p} value={p}>
                          {SIMULATED_PLATFORMS[p].name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#2C1E18]">Post Format</label>
                    <select
                      value={form.format}
                      onChange={(e) => setForm({ ...form, format: e.target.value as PostFormat })}
                      className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-white px-3 py-2 text-xs font-semibold"
                    >
                      {(Object.keys(POST_FORMAT_LABELS) as PostFormat[]).map((f) => (
                        <option key={f} value={f}>
                          {POST_FORMAT_LABELS[f]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#2C1E18]">Business Purpose</label>
                    <select
                      value={form.businessPurpose}
                      onChange={(e) => setForm({ ...form, businessPurpose: e.target.value as BusinessPurpose })}
                      className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-white px-3 py-2 text-xs font-semibold"
                    >
                      {(Object.keys(BUSINESS_PURPOSE_LABELS) as BusinessPurpose[]).map((bp) => (
                        <option key={bp} value={bp}>
                          {BUSINESS_PURPOSE_LABELS[bp]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2C1E18]">Caption / Post Text *</label>
                  <textarea
                    rows={4}
                    value={form.caption}
                    onChange={(e) => setForm({ ...form, caption: e.target.value })}
                    placeholder="Write an engaging, clear café post tailored to your target audience (use GBP £ for prices)..."
                    className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-white px-3.5 py-2.5 text-sm"
                  />
                  <span className="text-[11px] text-[#5F5048]">{form.caption.length} characters (aim for 60–280 for clarity)</span>
                </div>

                {(form.format === 'poll' || form.format === 'quiz') && (
                  <div className="space-y-2 rounded-xl border border-[#B85D3B]/25 bg-white p-3.5">
                    <label className="block text-xs font-bold text-[#8F4326]">
                      {form.format === 'quiz' ? 'Quiz Question' : 'Poll Question'}
                    </label>
                    <input
                      type="text"
                      value={form.pollQuestion}
                      onChange={(e) => setForm({ ...form, pollQuestion: e.target.value })}
                      placeholder="e.g. Which seasonal iced drink should we feature next week?"
                      className="w-full rounded-lg border border-[#D8CBBF] bg-[#FAF7F2] px-3 py-2 text-xs"
                    />
                    <label className="block text-xs font-bold text-[#2C1E18]">Options (comma-separated)</label>
                    <input
                      type="text"
                      value={form.pollOptionsText}
                      onChange={(e) => setForm({ ...form, pollOptionsText: e.target.value })}
                      className="w-full rounded-lg border border-[#D8CBBF] bg-[#FAF7F2] px-3 py-2 text-xs"
                    />
                  </div>
                )}

                {/* Safe Sample Assets + Upload */}
                <div className="rounded-xl border border-[#E6DCD2] bg-white p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#2C1E18]">Post Image (Upload or Safe Sample Assets)</span>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#D8CBBF] bg-[#FAF7F2] px-2.5 py-1 text-xs font-semibold hover:bg-[#F3ECE4]">
                      <ImagePlus className="h-3.5 w-3.5 text-[#B85D3B]" />
                      {uploadingMedia ? 'Uploading...' : 'Upload Image'}
                      <input type="file" accept="image/*" onChange={handleUploadImage} className="sr-only" />
                    </label>
                  </div>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {SAMPLE_CAFE_ASSETS.filter((a) => a.category !== 'logo').map((asset) => (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => setForm({ ...form, mediaUrl: asset.url, mediaAlt: asset.alt })}
                        className={`overflow-hidden rounded-lg border-2 text-left transition ${
                          form.mediaUrl === asset.url ? 'border-[#B85D3B]' : 'border-transparent hover:border-[#D8CBBF]'
                        }`}
                        title={asset.label}
                      >
                        <img src={resolveAssetUrl(asset.url)} alt={asset.alt} className="h-14 w-full object-cover" />
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={form.mediaAlt}
                    onChange={(e) => setForm({ ...form, mediaAlt: e.target.value })}
                    placeholder="Accessible alt text describing this image..."
                    className="w-full rounded-lg border border-[#D8CBBF] bg-[#FAF7F2] px-3 py-1.5 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-[#2C1E18]">Call to Action (CTA)</label>
                    <input
                      type="text"
                      value={form.callToAction}
                      onChange={(e) => setForm({ ...form, callToAction: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2C1E18]">Link to Unit 15 Website</label>
                    <input
                      type="url"
                      value={form.websiteLink}
                      onChange={(e) => setForm({ ...form, websiteLink: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2C1E18]">Hashtags</label>
                    <input
                      type="text"
                      value={form.hashtagsText}
                      onChange={(e) => setForm({ ...form, hashtagsText: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2C1E18]">SEO Keywords (comma-separated)</label>
                    <input
                      type="text"
                      value={form.keywordsText}
                      onChange={(e) => setForm({ ...form, keywordsText: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2C1E18]">Intended Audience</label>
                    <input
                      type="text"
                      value={form.intendedAudience}
                      onChange={(e) => setForm({ ...form, intendedAudience: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2C1E18]">Planned Date & Time</label>
                    <input
                      type="datetime-local"
                      value={form.plannedAt}
                      onChange={(e) => setForm({ ...form, plannedAt: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-[#D8CBBF] bg-white px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Live Preview + Transparent Simulation Factors */}
              <div className="space-y-4 lg:col-span-5">
                <PostPreviewCard post={liveDraftPost} analytics={liveDraftSim} interactive={false} previewMode />

                <div className="rounded-2xl border border-[#E6DCD2] bg-white p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#1E2D45]">
                    Simulation Engine Check (Educational Estimate)
                  </p>
                  <div className="mt-2.5 space-y-1.5">
                    {liveDraftSim.factors.slice(0, 5).map((f) => (
                      <div key={f.key} className="text-xs">
                        <div className="flex justify-between font-semibold text-[#2C1E18]">
                          <span>{f.label}</span>
                          <span>{f.score}/100</span>
                        </div>
                        <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-[#F3ECE4]">
                          <div
                            className="h-full rounded-full bg-[#3D6B52]"
                            style={{ width: `${f.score}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#E6DCD2] bg-white px-6 py-4">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded-xl border border-[#D8CBBF] px-4 py-2 text-sm font-semibold text-[#2C1E18] hover:bg-[#F3ECE4]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSubmitPost(false)}
                className="rounded-xl border border-[#1E2D45] bg-[#1E2D45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#152236]"
              >
                Save as Planned
              </button>
              <button
                type="button"
                onClick={() => handleSubmitPost(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#B85D3B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#9E4C2D]"
              >
                <Send className="h-4 w-4" /> Publish to Simulated Feed
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Preview Modal */}
      {previewPost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Post preview"
        >
          <div className="w-full max-w-lg space-y-3">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewPost(null)}
                className="rounded-full bg-white p-2 text-[#2C1E18] shadow-md hover:bg-[#F3ECE4]"
                aria-label="Close preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <PostPreviewCard
              post={previewPost}
              analytics={analyticsByPost[previewPost.id]}
              interactive={false}
              previewMode
            />
          </div>
        </div>
      )}
    </div>
  );
};
