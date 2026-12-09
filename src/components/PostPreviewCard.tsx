import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  ExternalLink,
  Eye,
  EyeOff,
  Flag,
  FlaskConical,
  Heart,
  Lightbulb,
  MessageCircle,
  MousePointerClick,
  Play,
  Share2,
  ShieldAlert,
  Target,
  Users,
} from 'lucide-react';
import { CampaignPost, SimulatedAnalytics } from '../types/campaign';
import {
  BUSINESS_PURPOSE_LABELS,
  POST_FORMAT_LABELS,
  resolveAssetUrl,
  SIMULATED_PLATFORMS,
} from '../lib/constants';
import { useApp } from '../lib/store';

interface PostPreviewCardProps {
  post: CampaignPost;
  analytics?: SimulatedAnalytics;
  campaignObjective?: string;
  interactive?: boolean;
  previewMode?: boolean;
  isSamplePreview?: boolean;
}

const PLATFORM_STYLE_SHORT: Record<CampaignPost['platform'], string> = {
  snapgrid: 'Instagram-style',
  townsquare: 'Facebook-style',
  clippulse: 'TikTok-style',
  streamreel: 'YouTube-style',
};

export const PostPreviewCard: React.FC<PostPreviewCardProps> = ({
  post,
  analytics,
  campaignObjective,
  interactive = true,
  previewMode = false,
  isSamplePreview = false,
}) => {
  const {
    currentUser,
    toggleLikePost,
    addComment,
    reportComment,
    votePoll,
    addPeerFeedback,
    toggleModeratePost,
  } = useApp();

  const [commentText, setCommentText] = useState('');
  const [showComments, setShowComments] = useState(post.comments.length > 0 && !previewMode);
  const [showLearningDrawer, setShowLearningDrawer] = useState(false);
  const [showPeerForm, setShowPeerForm] = useState(false);
  const [suitsAudience, setSuitsAudience] = useState(true);
  const [suitsObjective, setSuitsObjective] = useState(true);
  const [strengthNote, setStrengthNote] = useState('');
  const [suggestionNote, setSuggestionNote] = useState('');
  const [reportingCommentId, setReportingCommentId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');

  const platformMeta = SIMULATED_PLATFORMS[post.platform];
  const platformStyleLabel = PLATFORM_STYLE_SHORT[post.platform];
  const isTeacher = currentUser.role === 'teacher' || currentUser.role === 'admin';
  const hasLiked = post.likedByUserIds.includes(currentUser.id);

  const visibleComments = post.comments.filter((c) => isTeacher || !c.isHiddenByTeacher);
  const visiblePeerFeedback = post.peerFeedback.filter((pf) => isTeacher || !pf.isHiddenByTeacher);

  const pollVotes = post.pollVotes || {};
  const totalPollVotes = Object.keys(pollVotes).length;
  const userVote = pollVotes[currentUser.id];

  const displayedLikes = analytics ? analytics.likes : post.likedByUserIds.length;
  const displayedComments = analytics ? analytics.comments : visibleComments.length;
  const displayedShares = analytics ? analytics.shares : 0;

  const formattedDate = new Date(post.plannedAt).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addComment(post.id, commentText);
    setCommentText('');
    setShowComments(true);
  };

  const handlePeerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (strengthNote.trim().length < 5 || suggestionNote.trim().length < 5) return;
    addPeerFeedback(post.id, {
      suitsAudience,
      suitsObjective,
      strengthNote: strengthNote.trim(),
      suggestionNote: suggestionNote.trim(),
    });
    setStrengthNote('');
    setSuggestionNote('');
    setShowPeerForm(false);
  };

  return (
    <article
      className={`overflow-hidden rounded-3xl border bg-white shadow-xs transition-shadow hover:shadow-md ${
        post.isHiddenByTeacher
          ? 'border-red-300 bg-red-50/20 opacity-90'
          : 'border-[#E7DDD3]'
      }`}
    >
      {/* Moderation banner (only if hidden by teacher) */}
      {post.isHiddenByTeacher && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-red-100 px-4 py-2 text-xs font-semibold text-red-900">
          <span className="flex items-center gap-1.5">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            Hidden by teacher moderation {post.moderationNote ? `— ${post.moderationNote}` : ''}
          </span>
          {isTeacher && interactive && (
            <button
              type="button"
              onClick={() => toggleModeratePost(post.id, false)}
              className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-red-900 hover:bg-red-50"
            >
              Restore Post
            </button>
          )}
        </div>
      )}

      {/* Sample preview disclosure ribbon if showing educational sample data */}
      {isSamplePreview && (
        <div className="flex items-center justify-between border-b border-amber-200/80 bg-amber-50/80 px-4 py-1.5 text-[11px] font-semibold text-amber-950">
          <span className="inline-flex items-center gap-1.5">
            <FlaskConical className="h-3.5 w-3.5" />
            Sample classroom post preview
          </span>
          <span>Simulated learning data</span>
        </div>
      )}

      {/* Social Post Header */}
      <header className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="shrink-0 rounded-full p-[2px]"
            style={{
              background: `linear-gradient(135deg, ${post.cafePrimaryColour || '#B85D3B'}, #E5B293)`,
            }}
          >
            <img
              src={resolveAssetUrl(post.cafeLogoUrl)}
              alt={`${post.cafeName} profile image`}
              className="h-10 w-10 rounded-full border-2 border-white bg-white object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="truncate text-sm font-bold text-[#241914]">{post.cafeName}</h3>
              {previewMode && (
                <span className="rounded-full bg-[#F5EFE7] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#8F4326]">
                  Preview
                </span>
              )}
            </div>
            <p className="truncate text-xs text-[#62524A]">
              {post.authorName} · <time dateTime={post.plannedAt}>{formattedDate}</time>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white"
            style={{ backgroundColor: platformMeta.badgeColour }}
            title={platformMeta.styleNote}
          >
            <span>{platformMeta.name}</span>
            <span className="hidden opacity-85 sm:inline">· {platformStyleLabel}</span>
          </span>
          {isTeacher && interactive && !post.isHiddenByTeacher && (
            <button
              type="button"
              onClick={() => toggleModeratePost(post.id, true, 'Requires revision before classroom sharing')}
              title="Hide post from class feed"
              aria-label="Hide post from class feed"
              className="rounded-xl border border-[#E7DDD3] p-1.5 text-[#62524A] hover:border-red-300 hover:bg-red-50 hover:text-red-700"
            >
              <EyeOff className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>

      {/* Media Stage (clean, high-impact visual presentation) */}
      {post.mediaUrl && (
        <div className="group relative overflow-hidden bg-[#F3ECE4]">
          <img
            src={resolveAssetUrl(post.mediaUrl, '')}
            alt={post.mediaAlt || `Campaign visual for ${post.cafeName}`}
            className="max-h-[460px] w-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
          />
          {post.format === 'video' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/92 text-[#241914] shadow-lg">
                <Play className="ml-1 h-7 w-7 fill-current" />
              </span>
            </div>
          )}
          <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-[#241914]/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
              {POST_FORMAT_LABELS[post.format]}
            </span>
            {post.format === 'story' && (
              <span className="rounded-full bg-[#B85D3B]/90 px-2.5 py-1 text-[11px] font-semibold text-white">
                24h Story
              </span>
            )}
          </div>
        </div>
      )}

      {/* Card Body */}
      <div className="space-y-3.5 px-4 py-4 sm:px-5">
        {/* Familiar Social Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              disabled={!interactive || previewMode}
              onClick={() => toggleLikePost(post.id)}
              aria-pressed={hasLiked}
              aria-label={hasLiked ? 'Unlike post' : 'Like post'}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                hasLiked
                  ? 'bg-[#B85D3B] text-white shadow-xs'
                  : 'bg-[#F5EFE7] text-[#241914] hover:bg-[#EDE3D7]'
              } disabled:cursor-default disabled:opacity-80`}
            >
              <Heart className={`h-4 w-4 ${hasLiked ? 'fill-current' : ''}`} aria-hidden="true" />
              <span>{displayedLikes}</span>
            </button>

            <button
              type="button"
              disabled={!interactive || previewMode}
              onClick={() => setShowComments((v) => !v)}
              aria-expanded={showComments}
              aria-label="Toggle comments"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#F5EFE7] px-3 py-1.5 text-xs font-bold text-[#241914] hover:bg-[#EDE3D7] disabled:cursor-default disabled:opacity-80"
            >
              <MessageCircle className="h-4 w-4 text-[#4A3B34]" aria-hidden="true" />
              <span>{displayedComments}</span>
            </button>

            <span
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#F5EFE7] px-3 py-1.5 text-xs font-semibold text-[#62524A]"
              title="Simulated shares from classroom simulation engine"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>{displayedShares}</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowLearningDrawer((v) => !v)}
              aria-expanded={showLearningDrawer}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                showLearningDrawer
                  ? 'border-[#B85D3B] bg-[#B85D3B]/10 text-[#8F4326]'
                  : 'border-[#E7DDD3] bg-white text-[#4A3B34] hover:border-[#B85D3B]'
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5 text-[#B85D3B]" aria-hidden="true" />
              <span>Campaign learning</span>
              {showLearningDrawer ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            {interactive && !previewMode && (
              <button
                type="button"
                onClick={() => setShowPeerForm((v) => !v)}
                aria-expanded={showPeerForm}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  showPeerForm
                    ? 'border-[#38664E] bg-[#38664E] text-white'
                    : 'border-[#E7DDD3] bg-white text-[#38664E] hover:border-[#38664E]'
                }`}
              >
                <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Peer review</span>
                {visiblePeerFeedback.length > 0 && (
                  <span className="rounded-full bg-black/10 px-1.5 text-[10px]">
                    {visiblePeerFeedback.length}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Clean Objective, Purpose & Simulation Indicator Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          {campaignObjective && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F5EFE7] px-2.5 py-1 text-[11px] font-semibold text-[#4A3B34]">
              <Target className="h-3 w-3 text-[#B85D3B]" aria-hidden="true" />
              {campaignObjective}
            </span>
          )}
          <span className="rounded-full border border-[#E7DDD3] bg-white px-2.5 py-1 text-[11px] font-medium text-[#62524A]">
            {BUSINESS_PURPOSE_LABELS[post.businessPurpose]}
          </span>
          {analytics && (
            <span
              className="inline-flex items-center gap-1 rounded-full border border-amber-300/80 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-950"
              title="All reach, views, likes and clicks are simulated learning data — not real platform metrics"
            >
              <FlaskConical className="h-3 w-3" aria-hidden="true" />
              Simulated · {analytics.estimatedReach} reach · {analytics.websiteClicks} clicks
            </span>
          )}
        </div>

        {/* Caption & Hashtags */}
        <div className="space-y-2">
          <p className="whitespace-pre-line text-[14.5px] leading-relaxed text-[#241914]">
            <span className="mr-1.5 font-bold">{post.cafeName}</span>
            {post.caption}
          </p>

          {post.hashtags.length > 0 && (
            <div className="flex flex-wrap gap-x-2 gap-y-1">
              {post.hashtags.map((tag, i) => (
                <span key={`${tag}-${i}`} className="text-xs font-semibold text-[#98492B]">
                  {tag.startsWith('#') ? tag : `#${tag}`}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Interactive Poll / Quiz Widget */}
        {(post.format === 'poll' || post.format === 'quiz') &&
          post.pollOptions &&
          post.pollOptions.length >= 2 && (
            <div className="rounded-2xl border border-[#E7DDD3] bg-[#F9F6F1] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#B85D3B]">
                  {post.format === 'quiz' ? 'Quick Café Quiz' : 'Interactive Class Poll'}
                </span>
                <span className="text-[11px] font-medium text-[#62524A]">
                  {totalPollVotes} class vote{totalPollVotes === 1 ? '' : 's'}
                </span>
              </div>
              <p className="mt-1 text-sm font-bold text-[#241914]">
                {post.pollQuestion || 'Cast your vote below:'}
              </p>
              <div className="mt-2.5 space-y-2">
                {post.pollOptions.map((opt, idx) => {
                  const count = Object.values(pollVotes).filter((v) => v === idx).length;
                  const pct = totalPollVotes > 0 ? Math.round((count / totalPollVotes) * 100) : 0;
                  const isMine = userVote === idx;
                  return (
                    <button
                      key={`${opt}-${idx}`}
                      type="button"
                      disabled={!interactive || previewMode}
                      onClick={() => votePoll(post.id, idx)}
                      className={`relative w-full overflow-hidden rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                        isMine
                          ? 'border-[#B85D3B] bg-[#B85D3B]/10 text-[#241914]'
                          : 'border-[#DDD0C4] bg-white text-[#241914] hover:border-[#B85D3B]'
                      }`}
                    >
                      <div
                        className="pointer-events-none absolute inset-y-0 left-0 bg-[#B85D3B]/15 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                      <span className="relative flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5">
                          {isMine && <CheckCircle2 className="h-4 w-4 text-[#B85D3B]" />}
                          {opt}
                        </span>
                        <span className="text-[#62524A]">
                          {count} ({pct}%)
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

        {/* Call to Action & Unit 15 Website Link Card */}
        {(post.callToAction || post.websiteLink) && (
          <div className="flex flex-col justify-between gap-2.5 rounded-2xl border border-[#E7DDD3] bg-[#F9F6F1] p-3.5 sm:flex-row sm:items-center">
            <div className="min-w-0">
              {post.callToAction && (
                <p className="text-xs font-bold text-[#241914]">{post.callToAction}</p>
              )}
              {post.websiteLink && (
                <p className="mt-0.5 truncate text-[11px] text-[#62524A]">{post.websiteLink}</p>
              )}
            </div>
            {post.websiteLink && (
              <a
                href={post.websiteLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#B85D3B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#98492B]"
              >
                Visit Unit 15 Site
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        )}

        {/* Expandable Campaign Learning & Learning Insight Panel */}
        {showLearningDrawer && (
          <section
            aria-label="Campaign learning insight"
            className="space-y-3 rounded-2xl border border-[#E7DDD3] bg-[#FCF9F5] p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8F4326]">
                <Lightbulb className="h-4 w-4 text-[#B85D3B]" aria-hidden="true" />
                Learning Insight & Campaign Context
              </p>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-950">
                Simulation data — not a grade
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-[#EFE7DF] bg-white p-3">
                <span className="flex items-center gap-1 text-[11px] font-bold text-[#62524A]">
                  <Users className="h-3.5 w-3.5 text-[#B85D3B]" /> Target Audience
                </span>
                <p className="mt-1 font-medium text-[#241914]">
                  {post.intendedAudience || 'Not specified yet on this post.'}
                </p>
              </div>
              <div className="rounded-xl border border-[#EFE7DF] bg-white p-3">
                <span className="flex items-center gap-1 text-[11px] font-bold text-[#62524A]">
                  <Target className="h-3.5 w-3.5 text-[#38664E]" /> Purpose & Call to Action
                </span>
                <p className="mt-1 font-medium text-[#241914]">
                  {BUSINESS_PURPOSE_LABELS[post.businessPurpose]}
                  {post.callToAction ? ` — ${post.callToAction}` : ''}
                </p>
              </div>
            </div>

            {/* Reflective Learning Prompts */}
            <div className="rounded-xl border border-[#B85D3B]/20 bg-[#B85D3B]/6 p-3 text-xs text-[#241914]">
              <p className="font-bold text-[#8F4326]">Questions to reflect on:</p>
              <ul className="mt-1.5 space-y-1 text-[#4A3B34]">
                <li>• Does this post match its target audience?</li>
                <li>• Is the call to action clear and linked to the campaign objective?</li>
                <li>• Popularity (likes) does not automatically equal quality — check website clicks and relevance too.</li>
              </ul>
            </div>

            {/* Detailed Simulated Metrics Strip */}
            {analytics && (
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3">
                <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-bold text-amber-950">
                  <span className="inline-flex items-center gap-1">
                    <FlaskConical className="h-3.5 w-3.5" />
                    Simulated Learning Metrics
                  </span>
                  <span>Est. engagement rate: {analytics.engagementRate}%</span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-[#241914] sm:grid-cols-4">
                  <div className="flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5 text-[#62524A]" />
                    <span>
                      <strong>{analytics.estimatedReach}</strong> reach
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5 text-[#62524A]" />
                    <span>
                      <strong>{analytics.estimatedViews}</strong> views
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <MousePointerClick className="h-3.5 w-3.5 text-[#B85D3B]" />
                    <span>
                      <strong>{analytics.websiteClicks}</strong> clicks
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Share2 className="h-3.5 w-3.5 text-[#38664E]" />
                    <span>
                      <strong>{analytics.shares}</strong> shares
                    </span>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Structured Peer Feedback Form */}
        {interactive && !previewMode && showPeerForm && (
          <form
            onSubmit={handlePeerSubmit}
            className="space-y-3 rounded-2xl border border-[#38664E]/25 bg-[#F9F6F1] p-4"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-[#38664E]">
              Structured Peer Feedback
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="flex items-center gap-2 rounded-xl border border-[#E7DDD3] bg-white px-3 py-2.5 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={suitsAudience}
                  onChange={(e) => setSuitsAudience(e.target.checked)}
                  className="accent-[#38664E]"
                />
                Matches the stated target audience
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-[#E7DDD3] bg-white px-3 py-2.5 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={suitsObjective}
                  onChange={(e) => setSuitsObjective(e.target.checked)}
                  className="accent-[#38664E]"
                />
                Supports the campaign objective
              </label>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#241914]">What works well?</label>
              <input
                type="text"
                required
                minLength={5}
                value={strengthNote}
                onChange={(e) => setStrengthNote(e.target.value)}
                placeholder="e.g. Clear £ price, warm photo and relevant local hashtags..."
                className="mt-1 w-full rounded-xl border border-[#DDD0C4] bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#241914]">
                One constructive suggestion to improve it
              </label>
              <input
                type="text"
                required
                minLength={5}
                value={suggestionNote}
                onChange={(e) => setSuggestionNote(e.target.value)}
                placeholder="e.g. Add a direct question at the end to invite comments..."
                className="mt-1 w-full rounded-xl border border-[#DDD0C4] bg-white px-3 py-2 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPeerForm(false)}
                className="rounded-xl border border-[#DDD0C4] bg-white px-3.5 py-2 text-xs font-semibold text-[#62524A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#38664E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2C523E]"
              >
                Submit Feedback
              </button>
            </div>
          </form>
        )}

        {/* Peer Feedback Notes */}
        {visiblePeerFeedback.length > 0 && !previewMode && (
          <div className="space-y-2 border-t border-[#EFE7DF] pt-3">
            <p className="text-xs font-bold text-[#38664E]">Classmate Peer Reviews</p>
            {visiblePeerFeedback.map((pf) => (
              <div key={pf.id} className="rounded-2xl bg-[#F5EFE7]/75 p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="font-bold text-[#241914]">{pf.reviewerName}</span>
                  <span className="text-[11px] font-semibold text-[#38664E]">
                    {pf.suitsAudience ? 'Audience fit ✓' : 'Check audience'} ·{' '}
                    {pf.suitsObjective ? 'Objective fit ✓' : 'Check objective'}
                  </span>
                </div>
                <p className="mt-1 text-[#241914]">
                  <strong>Works well:</strong> {pf.strengthNote}
                </p>
                <p className="mt-0.5 text-[#62524A]">
                  <strong>Suggestion:</strong> {pf.suggestionNote}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Comments Drawer */}
        {interactive && !previewMode && showComments && (
          <div className="space-y-2.5 border-t border-[#EFE7DF] pt-3">
            {visibleComments.length === 0 ? (
              <p className="text-xs text-[#62524A]">No class comments yet — start a constructive discussion below.</p>
            ) : (
              visibleComments.map((cmt) => (
                <div
                  key={cmt.id}
                  className={`rounded-2xl px-3.5 py-2.5 text-xs ${
                    cmt.isHiddenByTeacher
                      ? 'bg-red-50 text-red-900'
                      : cmt.isReported
                        ? 'border border-amber-300 bg-amber-50'
                        : 'bg-[#F9F6F1]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#241914]">
                      {cmt.authorName}
                      {cmt.isReported && (
                        <span className="ml-1.5 rounded-full bg-amber-200 px-2 py-0.5 text-[10px] text-amber-950">
                          Reported for teacher
                        </span>
                      )}
                      {cmt.isHiddenByTeacher && (
                        <span className="ml-1.5 rounded-full bg-red-200 px-2 py-0.5 text-[10px] text-red-950">
                          Hidden by teacher
                        </span>
                      )}
                    </span>
                    {!cmt.isReported && !cmt.isHiddenByTeacher && cmt.authorId !== currentUser.id && (
                      <button
                        type="button"
                        onClick={() => setReportingCommentId(cmt.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#62524A] hover:text-red-700"
                      >
                        <Flag className="h-3 w-3" /> Report
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-[#241914]">{cmt.body}</p>

                  {reportingCommentId === cmt.id && (
                    <div className="mt-2 flex gap-2">
                      <input
                        type="text"
                        value={reportReason}
                        onChange={(e) => setReportReason(e.target.value)}
                        placeholder="Reason for reporting to teacher..."
                        className="flex-1 rounded-xl border border-[#DDD0C4] bg-white px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          reportComment(post.id, cmt.id, reportReason);
                          setReportingCommentId(null);
                          setReportReason('');
                        }}
                        className="rounded-xl bg-red-700 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Send
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}

            <form onSubmit={handleCommentSubmit} className="flex gap-2 pt-1">
              <label htmlFor={`cmt-input-${post.id}`} className="sr-only">
                Write a constructive comment
              </label>
              <input
                id={`cmt-input-${post.id}`}
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a constructive comment..."
                className="flex-1 rounded-full border border-[#DDD0C4] bg-[#F9F6F1] px-4 py-2 text-xs text-[#241914] placeholder:text-[#8C7B71]"
              />
              <button
                type="submit"
                className="rounded-full bg-[#241914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B85D3B]"
              >
                Post
              </button>
            </form>
          </div>
        )}
      </div>
    </article>
  );
};
