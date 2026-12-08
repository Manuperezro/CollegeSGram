import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Eye,
  EyeOff,
  Flag,
  FlaskConical,
  Heart,
  MessageCircle,
  MousePointerClick,
  Play,
  Share2,
  ShieldAlert,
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
  interactive?: boolean;
  previewMode?: boolean;
}

export const PostPreviewCard: React.FC<PostPreviewCardProps> = ({
  post,
  analytics,
  interactive = true,
  previewMode = false,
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
  const [showPeerForm, setShowPeerForm] = useState(false);
  const [suitsAudience, setSuitsAudience] = useState(true);
  const [suitsObjective, setSuitsObjective] = useState(true);
  const [strengthNote, setStrengthNote] = useState('');
  const [suggestionNote, setSuggestionNote] = useState('');
  const [reportingCommentId, setReportingCommentId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');

  const platformMeta = SIMULATED_PLATFORMS[post.platform];
  const isTeacher = currentUser.role === 'teacher' || currentUser.role === 'admin';
  const hasLiked = post.likedByUserIds.includes(currentUser.id);

  const visibleComments = post.comments.filter((c) => isTeacher || !c.isHiddenByTeacher);
  const visiblePeerFeedback = post.peerFeedback.filter((pf) => isTeacher || !pf.isHiddenByTeacher);

  const pollVotes = post.pollVotes || {};
  const totalPollVotes = Object.keys(pollVotes).length;
  const userVote = pollVotes[currentUser.id];

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addComment(post.id, commentText);
    setCommentText('');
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
      className={`overflow-hidden rounded-2xl border bg-white shadow-xs transition ${
        post.isHiddenByTeacher
          ? 'border-red-300 bg-red-50/30 opacity-85'
          : 'border-[#E6DCD2]'
      }`}
    >
      {/* Top platform ribbon */}
      <div
        className="flex items-center justify-between px-4 py-2 text-xs text-white"
        style={{ backgroundColor: platformMeta.badgeColour }}
      >
        <div className="flex items-center gap-2 font-semibold">
          <span>{platformMeta.name}</span>
          <span className="opacity-70">•</span>
          <span className="font-normal opacity-90">{POST_FORMAT_LABELS[post.format]}</span>
        </div>
        <span className="rounded-full bg-black/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
          {previewMode ? 'Post Preview' : 'Simulated Feed'}
        </span>
      </div>

      {/* Hidden by teacher notice */}
      {post.isHiddenByTeacher && (
        <div className="flex items-center justify-between bg-red-100 px-4 py-2 text-xs font-semibold text-red-900">
          <span className="flex items-center gap-1.5">
            <ShieldAlert className="h-4 w-4" />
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

      {/* Café header */}
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <img
            src={resolveAssetUrl(post.cafeLogoUrl)}
            alt={`${post.cafeName} profile logo`}
            className="h-10 w-10 rounded-full border border-[#E6DCD2] object-cover"
          />
          <div>
            <p className="text-sm font-bold text-[#2C1E18]">{post.cafeName}</p>
            <p className="text-xs text-[#5F5048]">
              By {post.authorName} •{' '}
              {new Date(post.plannedAt).toLocaleString('en-GB', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[#F3ECE4] px-2.5 py-1 text-[11px] font-semibold text-[#5F5048]">
            {BUSINESS_PURPOSE_LABELS[post.businessPurpose]}
          </span>
          {isTeacher && interactive && !post.isHiddenByTeacher && (
            <button
              type="button"
              onClick={() => toggleModeratePost(post.id, true, 'Requires revision before classroom sharing')}
              title="Hide post from class feed"
              className="rounded-lg border border-[#E6DCD2] p-1.5 text-[#5F5048] hover:border-red-300 hover:text-red-700"
            >
              <EyeOff className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Media container */}
      {post.mediaUrl && (
        <div className="relative bg-[#F3ECE4]">
          <img
            src={resolveAssetUrl(post.mediaUrl, '')}
            alt={post.mediaAlt || `Campaign visual for ${post.cafeName}`}
            className="max-h-96 w-full object-cover"
          />
          {post.format === 'video' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 text-[#1E2D45] shadow-md">
                <Play className="ml-1 h-6 w-6 fill-current" />
              </span>
            </div>
          )}
          {post.format === 'story' && (
            <div className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white">
              24h Story Preview
            </div>
          )}
        </div>
      )}

      {/* Caption, Poll, CTA & Website Link */}
      <div className="space-y-3 p-4">
        <p className="whitespace-pre-line text-sm leading-relaxed text-[#2C1E18]">{post.caption}</p>

        {/* Interactive Poll / Quiz widget */}
        {(post.format === 'poll' || post.format === 'quiz') &&
          post.pollOptions &&
          post.pollOptions.length >= 2 && (
            <div className="rounded-xl border border-[#E6DCD2] bg-[#FAF7F2] p-3.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#B85D3B]">
                {post.format === 'quiz' ? 'Quick Café Quiz' : 'Class Simulation Poll'}
              </p>
              <p className="mt-1 text-sm font-bold text-[#2C1E18]">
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
                      className={`relative w-full overflow-hidden rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                        isMine
                          ? 'border-[#B85D3B] bg-[#B85D3B]/10 text-[#2C1E18]'
                          : 'border-[#D8CBBF] bg-white text-[#2C1E18] hover:border-[#B85D3B]'
                      }`}
                    >
                      <div
                        className="pointer-events-none absolute inset-y-0 left-0 bg-[#B85D3B]/15 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                      <span className="relative flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          {isMine && <CheckCircle2 className="h-3.5 w-3.5 text-[#B85D3B]" />}
                          {opt}
                        </span>
                        <span className="text-[#5F5048]">
                          {count} vote{count === 1 ? '' : 's'} ({pct}%)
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
          <div className="flex flex-col justify-between gap-2 rounded-xl border border-[#E6DCD2] bg-[#FAF7F2] p-3 sm:flex-row sm:items-center">
            <div className="min-w-0">
              {post.callToAction && (
                <p className="text-xs font-bold text-[#2C1E18]">{post.callToAction}</p>
              )}
              {post.websiteLink && (
                <p className="truncate text-[11px] text-[#5F5048]">{post.websiteLink}</p>
              )}
            </div>
            {post.websiteLink && (
              <a
                href={post.websiteLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
                style={{ backgroundColor: post.cafePrimaryColour || '#B85D3B' }}
              >
                Visit Unit 15 Site
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}

        {/* Hashtags */}
        {post.hashtags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {post.hashtags.map((tag, i) => (
              <span key={`${tag}-${i}`} className="text-xs font-semibold text-[#1E2D45]">
                {tag.startsWith('#') ? tag : `#${tag}`}
              </span>
            ))}
          </div>
        )}

        {/* Simulated Learning Data Strip */}
        {analytics && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-semibold text-amber-950">
              <span className="inline-flex items-center gap-1">
                <FlaskConical className="h-3.5 w-3.5" />
                Simulated learning data
              </span>
              <span>Engagement rate: {analytics.engagementRate}%</span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-[#2C1E18] sm:grid-cols-5">
              <div className="flex items-center gap-1">
                <Eye className="h-3.5 w-3.5 text-[#5F5048]" />
                <span>
                  <strong>{analytics.estimatedReach}</strong> reach
                </span>
              </div>
              <div className="flex items-center gap-1">
                <Heart className="h-3.5 w-3.5 text-[#B85D3B]" />
                <span>
                  <strong>{analytics.likes}</strong> likes
                </span>
              </div>
              <div className="flex items-center gap-1">
                <MessageCircle className="h-3.5 w-3.5 text-[#1E2D45]" />
                <span>
                  <strong>{analytics.comments}</strong> comments
                </span>
              </div>
              <div className="flex items-center gap-1">
                <Share2 className="h-3.5 w-3.5 text-[#3D6B52]" />
                <span>
                  <strong>{analytics.shares}</strong> shares
                </span>
              </div>
              <div className="flex items-center gap-1">
                <MousePointerClick className="h-3.5 w-3.5 text-[#B85D3B]" />
                <span>
                  <strong>{analytics.websiteClicks}</strong> clicks
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Interactive Class Action Bar */}
        {interactive && !previewMode && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6DCD2] pt-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleLikePost(post.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  hasLiked
                    ? 'border-[#B85D3B] bg-[#B85D3B] text-white'
                    : 'border-[#E6DCD2] bg-[#FAF7F2] text-[#2C1E18] hover:border-[#B85D3B]'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${hasLiked ? 'fill-current' : ''}`} />
                {hasLiked ? 'Liked' : 'Like'} ({post.likedByUserIds.length} class)
              </button>

              <button
                type="button"
                onClick={() => setShowPeerForm((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E2D45]/25 bg-[#1E2D45]/8 px-3 py-1.5 text-xs font-semibold text-[#1E2D45] hover:bg-[#1E2D45]/15"
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                Give Peer Feedback ({visiblePeerFeedback.length})
              </button>
            </div>
            <span className="text-[11px] text-[#5F5048]">Private to your class</span>
          </div>
        )}

        {/* Structured Peer Feedback Form */}
        {interactive && !previewMode && showPeerForm && (
          <form
            onSubmit={handlePeerSubmit}
            className="space-y-3 rounded-xl border border-[#1E2D45]/20 bg-[#FAF7F2] p-4"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-[#1E2D45]">
              Structured Peer Feedback (Unit 8 Review Evidence)
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="flex items-center gap-2 rounded-lg border border-[#E6DCD2] bg-white px-3 py-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={suitsAudience}
                  onChange={(e) => setSuitsAudience(e.target.checked)}
                  className="accent-[#3D6B52]"
                />
                Suits the stated target audience
              </label>
              <label className="flex items-center gap-2 rounded-lg border border-[#E6DCD2] bg-white px-3 py-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={suitsObjective}
                  onChange={(e) => setSuitsObjective(e.target.checked)}
                  className="accent-[#3D6B52]"
                />
                Supports the campaign objective
              </label>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#2C1E18]">What works well?</label>
              <input
                type="text"
                required
                minLength={5}
                value={strengthNote}
                onChange={(e) => setStrengthNote(e.target.value)}
                placeholder="e.g. Clear £ price, warm photo and relevant Bristol hashtags..."
                className="mt-1 w-full rounded-lg border border-[#D8CBBF] bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#2C1E18]">
                One constructive suggestion to improve it
              </label>
              <input
                type="text"
                required
                minLength={5}
                value={suggestionNote}
                onChange={(e) => setSuggestionNote(e.target.value)}
                placeholder="e.g. Add a direct question at the end to encourage comments..."
                className="mt-1 w-full rounded-lg border border-[#D8CBBF] bg-white px-3 py-2 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPeerForm(false)}
                className="rounded-lg border border-[#D8CBBF] px-3 py-1.5 text-xs font-semibold text-[#5F5048]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#1E2D45] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#152236]"
              >
                Submit Peer Feedback
              </button>
            </div>
          </form>
        )}

        {/* Peer Feedback List */}
        {visiblePeerFeedback.length > 0 && !previewMode && (
          <div className="space-y-2 border-t border-[#E6DCD2] pt-3">
            <p className="text-xs font-bold text-[#1E2D45]">Peer Review Notes</p>
            {visiblePeerFeedback.map((pf) => (
              <div key={pf.id} className="rounded-xl bg-[#1E2D45]/5 p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="font-bold text-[#2C1E18]">{pf.reviewerName}</span>
                  <span className="text-[11px] font-semibold text-[#3D6B52]">
                    {pf.suitsAudience ? 'Audience fit ✓' : 'Check audience'} •{' '}
                    {pf.suitsObjective ? 'Objective fit ✓' : 'Check objective'}
                  </span>
                </div>
                <p className="mt-1 text-[#2C1E18]">
                  <strong>Works well:</strong> {pf.strengthNote}
                </p>
                <p className="mt-0.5 text-[#5F5048]">
                  <strong>Suggestion:</strong> {pf.suggestionNote}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Comments section */}
        {interactive && !previewMode && (
          <div className="space-y-2.5 border-t border-[#E6DCD2] pt-3">
            {visibleComments.map((cmt) => (
              <div
                key={cmt.id}
                className={`rounded-xl px-3 py-2 text-xs ${
                  cmt.isHiddenByTeacher
                    ? 'bg-red-50 text-red-900'
                    : cmt.isReported
                      ? 'border border-amber-300 bg-amber-50'
                      : 'bg-[#FAF7F2]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#2C1E18]">
                    {cmt.authorName}{' '}
                    {cmt.isReported && (
                      <span className="ml-1 rounded bg-amber-200 px-1.5 py-0.5 text-[10px] text-amber-950">
                        Reported for teacher
                      </span>
                    )}
                    {cmt.isHiddenByTeacher && (
                      <span className="ml-1 rounded bg-red-200 px-1.5 py-0.5 text-[10px] text-red-950">
                        Hidden by teacher
                      </span>
                    )}
                  </span>
                  {!cmt.isReported && !cmt.isHiddenByTeacher && cmt.authorId !== currentUser.id && (
                    <button
                      type="button"
                      onClick={() => setReportingCommentId(cmt.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5F5048] hover:text-red-700"
                    >
                      <Flag className="h-3 w-3" /> Report
                    </button>
                  )}
                </div>
                <p className="mt-1 text-[#2C1E18]">{cmt.body}</p>

                {reportingCommentId === cmt.id && (
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      placeholder="Reason for reporting to teacher..."
                      className="flex-1 rounded-lg border border-[#D8CBBF] bg-white px-2.5 py-1 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        reportComment(post.id, cmt.id, reportReason);
                        setReportingCommentId(null);
                        setReportReason('');
                      }}
                      className="rounded-lg bg-red-700 px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      Send Report
                    </button>
                  </div>
                )}
              </div>
            ))}

            <form onSubmit={handleCommentSubmit} className="flex gap-2">
              <label htmlFor={`cmt-input-${post.id}`} className="sr-only">
                Leave a constructive comment
              </label>
              <input
                id={`cmt-input-${post.id}`}
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a constructive class comment..."
                className="flex-1 rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#2C1E18] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E2D45]"
              >
                Comment
              </button>
            </form>
          </div>
        )}
      </div>
    </article>
  );
};
