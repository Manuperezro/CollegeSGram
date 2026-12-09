import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CalendarPlus,
  Clock,
  ExternalLink,
  Flame,
  FlaskConical,
  Lightbulb,
  MapPin,
  MessageCircle,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Store,
  Target,
  Users,
} from 'lucide-react';
import { AppTab, SimulatedPlatform } from '../types/campaign';
import { resolveAssetUrl, SIMULATED_PLATFORMS } from '../lib/constants';
import { computeStageProgress } from '../lib/progressUtils';
import { useApp } from '../lib/store';
import { PostPreviewCard } from './PostPreviewCard';

interface ClassFeedViewProps {
  onSelectTab: (tab: AppTab) => void;
}

const WEEKLY_TIPS = [
  {
    title: 'Match your metric to your objective',
    body: 'Likes feel encouraging, but if your goal is driving traffic to your Unit 15 café website, simulated website clicks and clear CTAs matter far more.',
  },
  {
    title: 'Write for a real local customer',
    body: 'Mention your neighbourhood, opening hours or realistic £ prices so your caption speaks directly to your stated target audience.',
  },
  {
    title: 'Ask a simple question to spark replies',
    body: 'Polls and short “Which one would you pick?” captions invite two-way interaction instead of one-way adverts.',
  },
  {
    title: 'Always check legal & ethical clarity',
    body: 'State days, times and student ID rules clearly on £ offers, note allergens honestly, and add accessible alt text to every photo.',
  },
];

const PLATFORM_FILTER_LABELS: Record<SimulatedPlatform, string> = {
  snapgrid: 'SnapGrid (Instagram-style)',
  townsquare: 'TownSquare (Facebook-style)',
  clippulse: 'ClipPulse (TikTok-style)',
  streamreel: 'StreamReel (YouTube-style)',
};

export const ClassFeedView: React.FC<ClassFeedViewProps> = ({ onSelectTab }) => {
  const {
    isSupabaseMode,
    isSyncingData,
    currentClass,
    campaigns,
    activeCampaign,
    activeCampaignPosts,
    classFeedPosts,
    analyticsByPost,
    refreshClasses,
  } = useApp();

  const [viewMode, setViewMode] = useState<'class_feed' | 'cafe_profile'>('class_feed');
  const [sortBy, setSortBy] = useState<'latest' | 'most_liked'>('latest');
  const [platformFilter, setPlatformFilter] = useState<'all' | SimulatedPlatform>('all');
  const [objectiveFilter, setObjectiveFilter] = useState<string>('all');
  const [selectedCafeId, setSelectedCafeId] = useState<string>('all');
  const [tipIndex, setTipIndex] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);

  // Map campaignId -> campaign objective for post cards and objective filter
  const objectiveByCampaignId = useMemo(() => {
    const map: Record<string, string> = {};
    for (const camp of campaigns) {
      map[camp.id] = camp.primaryObjective;
    }
    return map;
  }, [campaigns]);

  // Unique cafés currently represented in this class feed (for the top circular story/highlight strip)
  const classCafes = useMemo(() => {
    const seen = new Map<
      string,
      { campaignId: string; cafeName: string; authorName: string; logoUrl: string; primaryColour: string; postCount: number }
    >();
    for (const post of classFeedPosts) {
      const existing = seen.get(post.campaignId);
      if (existing) {
        existing.postCount += 1;
      } else {
        seen.set(post.campaignId, {
          campaignId: post.campaignId,
          cafeName: post.cafeName,
          authorName: post.authorName,
          logoUrl: post.cafeLogoUrl,
          primaryColour: post.cafePrimaryColour || '#B85D3B',
          postCount: 1,
        });
      }
    }
    return Array.from(seen.values());
  }, [classFeedPosts]);

  // Available campaign objectives present in this class feed
  const availableObjectives = useMemo(() => {
    const set = new Set<string>();
    for (const post of classFeedPosts) {
      const obj = objectiveByCampaignId[post.campaignId];
      if (obj) set.add(obj);
    }
    return Array.from(set);
  }, [classFeedPosts, objectiveByCampaignId]);

  // Filtered & sorted posts strictly within currentClass
  const visiblePosts = useMemo(() => {
    const filtered = classFeedPosts.filter((p) => {
      if (viewMode === 'cafe_profile' && p.campaignId !== activeCampaign.id) return false;
      if (viewMode === 'class_feed' && selectedCafeId !== 'all' && p.campaignId !== selectedCafeId) return false;
      if (platformFilter !== 'all' && p.platform !== platformFilter) return false;
      if (objectiveFilter !== 'all' && objectiveByCampaignId[p.campaignId] !== objectiveFilter) return false;
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'most_liked') {
        const likesA = analyticsByPost[a.id]?.likes ?? a.likedByUserIds.length;
        const likesB = analyticsByPost[b.id]?.likes ?? b.likedByUserIds.length;
        return likesB - likesA;
      }
      return b.plannedAt.localeCompare(a.plannedAt);
    });
  }, [
    classFeedPosts,
    viewMode,
    selectedCafeId,
    platformFilter,
    objectiveFilter,
    sortBy,
    activeCampaign.id,
    objectiveByCampaignId,
    analyticsByPost,
  ]);

  // Active campaign progress for right-hand context panel
  const stages = useMemo(
    () => computeStageProgress(activeCampaign, activeCampaignPosts),
    [activeCampaign, activeCampaignPosts],
  );
  const overallPercent = Math.round(stages.reduce((s, st) => s + st.percent, 0) / stages.length);

  // Recent classmate activity derived strictly from classFeedPosts (no fabricated live events)
  const recentActivity = useMemo(() => {
    const items: { id: string; actor: string; summary: string; time: string }[] = [];
    for (const post of classFeedPosts.slice(0, 6)) {
      items.push({
        id: `act-post-${post.id}`,
        actor: post.cafeName,
        summary: `Published a ${SIMULATED_PLATFORMS[post.platform].name} post`,
        time: post.plannedAt,
      });
      for (const pf of post.peerFeedback.filter((x) => !x.isHiddenByTeacher).slice(0, 2)) {
        items.push({
          id: `act-pf-${pf.id}`,
          actor: pf.reviewerName,
          summary: `Shared peer feedback on ${post.cafeName}`,
          time: pf.createdAt,
        });
      }
      for (const c of post.comments.filter((x) => !x.isHiddenByTeacher).slice(0, 2)) {
        items.push({
          id: `act-cmt-${c.id}`,
          actor: c.authorName,
          summary: `Commented on ${post.cafeName}`,
          time: c.createdAt,
        });
      }
    }
    return items.sort((a, b) => b.time.localeCompare(a.time)).slice(0, 5);
  }, [classFeedPosts]);

  const hasActiveFilters =
    platformFilter !== 'all' || objectiveFilter !== 'all' || selectedCafeId !== 'all';

  const resetFilters = () => {
    setPlatformFilter('all');
    setObjectiveFilter('all');
    setSelectedCafeId('all');
    setSortBy('latest');
  };

  const handleRefreshFeed = async () => {
    setFeedError(null);
    setIsRefreshing(true);
    try {
      await refreshClasses();
    } catch {
      setFeedError('Could not refresh class feed right now. Please try again.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const currentTip = WEEKLY_TIPS[tipIndex % WEEKLY_TIPS.length];

  return (
    <div className="space-y-6">
      {/* Top Feed Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#B85D3B]/25 bg-[#B85D3B]/10 px-3 py-1 text-xs font-semibold text-[#8F4326]">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            Private to {currentClass?.name || 'Your Class'} · Simulated Classroom Feed
          </div>
          <h1 className="font-display mt-2 text-2xl font-bold text-[#241914] sm:text-3xl">
            Class Feed
          </h1>
          <p className="mt-1 text-sm text-[#62524A]">
            Explore classmates’ café campaigns, test audience engagement and leave constructive peer feedback.
          </p>
        </div>

        {/* Feed vs Profile View Toggle */}
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-2xl border border-[#E7DDD3] bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setViewMode('class_feed')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                viewMode === 'class_feed'
                  ? 'bg-[#241914] text-white'
                  : 'text-[#62524A] hover:text-[#241914]'
              }`}
            >
              <Users className="h-3.5 w-3.5" /> Class Feed
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cafe_profile')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                viewMode === 'cafe_profile'
                  ? 'bg-[#B85D3B] text-white'
                  : 'text-[#62524A] hover:text-[#241914]'
              }`}
            >
              <Store className="h-3.5 w-3.5" /> My Café
            </button>
          </div>
          <button
            type="button"
            onClick={handleRefreshFeed}
            aria-label="Refresh class feed"
            className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[#E7DDD3] bg-white text-[#62524A] hover:border-[#B85D3B] hover:text-[#B85D3B]"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main 2-Column Composition: Central Visual Feed + Right Context Rail */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* CENTRAL FEED COLUMN */}
        <div className="space-y-5 xl:col-span-8">
          {/* Classmate Café Highlights Strip (Instagram-inspired circular avatars) */}
          {viewMode === 'class_feed' && classCafes.length > 0 && (
            <section
              aria-label="Classmate cafés in your class"
              className="rounded-3xl border border-[#E7DDD3] bg-white px-4 py-3.5 shadow-xs"
            >
              <div className="no-scrollbar flex items-center gap-4 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCafeId('all')}
                  className="flex shrink-0 flex-col items-center gap-1.5 text-center"
                >
                  <span
                    className={`flex h-14 w-14 items-center justify-center rounded-full border-2 text-xs font-bold transition ${
                      selectedCafeId === 'all'
                        ? 'border-[#B85D3B] bg-[#B85D3B] text-white shadow-xs'
                        : 'border-[#E7DDD3] bg-[#F5EFE7] text-[#4A3B34] hover:border-[#B85D3B]'
                    }`}
                  >
                    All ({classFeedPosts.length})
                  </span>
                  <span className="max-w-[72px] truncate text-[11px] font-semibold text-[#241914]">
                    All Class
                  </span>
                </button>

                {classCafes.map((cafe) => {
                  const active = selectedCafeId === cafe.campaignId;
                  return (
                    <button
                      key={cafe.campaignId}
                      type="button"
                      onClick={() =>
                        setSelectedCafeId(active ? 'all' : cafe.campaignId)
                      }
                      className="flex shrink-0 flex-col items-center gap-1.5 text-center"
                    >
                      <span
                        className={`rounded-full p-[2.5px] transition ${
                          active ? 'scale-105 shadow-sm' : 'opacity-90 hover:opacity-100'
                        }`}
                        style={{
                          background: active
                            ? `linear-gradient(135deg, ${cafe.primaryColour}, #B85D3B)`
                            : 'linear-gradient(135deg, #E7DDD3, #D5C4B4)',
                        }}
                      >
                        <img
                          src={resolveAssetUrl(cafe.logoUrl)}
                          alt={cafe.cafeName}
                          className="h-[52px] w-[52px] rounded-full border-2 border-white bg-white object-cover"
                        />
                      </span>
                      <span
                        className={`max-w-[78px] truncate text-[11px] ${
                          active ? 'font-bold text-[#B85D3B]' : 'font-medium text-[#4A3B34]'
                        }`}
                      >
                        {cafe.cafeName.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Café Profile Banner when "My Café" mode is active */}
          {viewMode === 'cafe_profile' && (
            <section className="overflow-hidden rounded-3xl border border-[#E7DDD3] bg-white shadow-xs">
              <div
                className="h-28"
                style={{
                  background: `linear-gradient(135deg, ${activeCampaign.cafeProfile.primaryColour}, ${activeCampaign.cafeProfile.accentColour})`,
                }}
              />
              <div className="flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex items-end gap-4">
                  <img
                    src={resolveAssetUrl(activeCampaign.cafeProfile.logoUrl)}
                    alt={`${activeCampaign.cafeProfile.cafeName} logo`}
                    className="-mt-12 h-22 w-22 rounded-full border-4 border-white bg-white object-cover shadow-md"
                  />
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#241914]">
                      {activeCampaign.cafeProfile.cafeName}
                    </h2>
                    <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-[#62524A]">
                      <MapPin className="h-3.5 w-3.5 text-[#B85D3B]" />
                      {activeCampaign.cafeProfile.location || 'Local UK Café'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeCampaign.cafeProfile.websiteUrl && (
                    <a
                      href={activeCampaign.cafeProfile.websiteUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#B85D3B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#98492B]"
                    >
                      Unit 15 Website <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectTab('setup')}
                    className="rounded-xl border border-[#E7DDD3] bg-[#F9F6F1] px-3.5 py-2 text-xs font-semibold text-[#241914] hover:border-[#B85D3B]"
                  >
                    Edit Profile
                  </button>
                </div>
              </div>
              {activeCampaign.cafeProfile.description && (
                <div className="border-t border-[#EFE7DF] px-5 py-3.5 text-sm leading-relaxed text-[#62524A]">
                  {activeCampaign.cafeProfile.description}
                </div>
              )}
            </section>
          )}

          {/* Clean Feed Sort & Filter Bar */}
          <section
            aria-label="Filter class feed"
            className="rounded-3xl border border-[#E7DDD3] bg-white p-3.5 shadow-xs space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {/* Sort pills */}
              <div className="inline-flex rounded-full bg-[#F5EFE7] p-1">
                <button
                  type="button"
                  onClick={() => setSortBy('latest')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                    sortBy === 'latest'
                      ? 'bg-white text-[#241914] shadow-xs'
                      : 'text-[#62524A] hover:text-[#241914]'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" /> Latest
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy('most_liked')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                    sortBy === 'most_liked'
                      ? 'bg-white text-[#B85D3B] shadow-xs'
                      : 'text-[#62524A] hover:text-[#241914]'
                  }`}
                >
                  <Flame className="h-3.5 w-3.5" /> Most liked (sim)
                </button>
              </div>

              {/* Objective & Platform selectors */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex items-center">
                  <SlidersHorizontal className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#8C7B71]" />
                  <label htmlFor="feed-platform-filter" className="sr-only">
                    Filter by platform
                  </label>
                  <select
                    id="feed-platform-filter"
                    value={platformFilter}
                    onChange={(e) => setPlatformFilter(e.target.value as 'all' | SimulatedPlatform)}
                    className="rounded-full border border-[#E7DDD3] bg-[#F9F6F1] py-1.5 pl-8 pr-3 text-xs font-semibold text-[#241914]"
                  >
                    <option value="all">All platforms</option>
                    {(Object.keys(SIMULATED_PLATFORMS) as SimulatedPlatform[]).map((p) => (
                      <option key={p} value={p}>
                        {PLATFORM_FILTER_LABELS[p]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="relative flex items-center">
                  <Target className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#8C7B71]" />
                  <label htmlFor="feed-objective-filter" className="sr-only">
                    Filter by campaign objective
                  </label>
                  <select
                    id="feed-objective-filter"
                    value={objectiveFilter}
                    onChange={(e) => setObjectiveFilter(e.target.value)}
                    className="max-w-[200px] rounded-full border border-[#E7DDD3] bg-[#F9F6F1] py-1.5 pl-8 pr-3 text-xs font-semibold text-[#241914]"
                  >
                    <option value="all">All objectives</option>
                    {availableObjectives.map((obj) => (
                      <option key={obj} value={obj}>
                        {obj}
                      </option>
                    ))}
                  </select>
                </div>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="rounded-full px-2.5 py-1 text-xs font-semibold text-[#B85D3B] hover:bg-[#B85D3B]/10"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Error State */}
          {feedError && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-900"
            >
              <span className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {feedError}
              </span>
              <button
                type="button"
                onClick={handleRefreshFeed}
                className="rounded-lg bg-white px-3 py-1 text-xs font-bold text-red-900 hover:bg-red-100"
              >
                Retry
              </button>
            </div>
          )}

          {/* Loading Skeleton State */}
          {isRefreshing || isSyncingData ? (
            <div className="space-y-5" aria-busy="true" aria-label="Refreshing class feed">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="animate-pulse overflow-hidden rounded-3xl border border-[#E7DDD3] bg-white p-5 space-y-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-[#EFE7DF]" />
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-36 rounded bg-[#EFE7DF]" />
                      <div className="h-2.5 w-24 rounded bg-[#F5EFE7]" />
                    </div>
                  </div>
                  <div className="h-64 w-full rounded-2xl bg-[#F5EFE7]" />
                  <div className="h-3 w-3/4 rounded bg-[#EFE7DF]" />
                </div>
              ))}
            </div>
          ) : visiblePosts.length === 0 ? (
            /* Friendly Empty State */
            <div className="rounded-3xl border border-dashed border-[#D8C9BC] bg-white px-6 py-12 text-center shadow-xs">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5EFE7] text-[#B85D3B]">
                <CalendarPlus className="h-7 w-7" aria-hidden="true" />
              </div>
              <h2 className="font-display mt-4 text-xl font-bold text-[#241914]">
                {hasActiveFilters
                  ? 'No posts match your current filters'
                  : 'No classmate posts published in this group yet'}
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-[#62524A]">
                {hasActiveFilters
                  ? 'Try clearing your platform or objective filters to view all published posts in your class.'
                  : `Be the first in ${currentClass?.name || 'your class'} to share a café campaign post so classmates can explore it and leave helpful peer feedback.`}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="rounded-xl border border-[#DDD0C4] bg-[#F9F6F1] px-4 py-2.5 text-sm font-semibold text-[#241914] hover:border-[#B85D3B]"
                  >
                    Reset Filters
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSelectTab('planner')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#B85D3B] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#98492B]"
                >
                  Create Your First Post
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            /* Main Post Cards Stream */
            <div className="space-y-6">
              {visiblePosts.map((post) => (
                <PostPreviewCard
                  key={post.id}
                  post={post}
                  analytics={analyticsByPost[post.id]}
                  campaignObjective={objectiveByCampaignId[post.campaignId]}
                  interactive
                  isSamplePreview={!isSupabaseMode && post.id.startsWith('post-')}
                />
              ))}
            </div>
          )}
        </div>

        {/* RIGHT-HAND CONTEXT RAIL */}
        <aside className="space-y-5 xl:col-span-4">
          <div className="space-y-5 xl:sticky xl:top-20">
            {/* 1. Student's Active Campaign Context Card */}
            <section className="rounded-3xl border border-[#E7DDD3] bg-white p-5 shadow-xs">
              <div className="flex items-center gap-3">
                <img
                  src={resolveAssetUrl(activeCampaign.cafeProfile.logoUrl)}
                  alt={`${activeCampaign.cafeProfile.cafeName} logo`}
                  className="h-12 w-12 shrink-0 rounded-2xl border border-[#E7DDD3] object-cover"
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#8F4326]">
                    Your Active Campaign
                  </p>
                  <h2 className="truncate text-sm font-bold text-[#241914]">
                    {activeCampaign.cafeProfile.cafeName}
                  </h2>
                  <p className="truncate text-xs text-[#62524A]">{activeCampaign.title}</p>
                </div>
              </div>

              <div className="mt-4 rounded-2xl bg-[#F9F6F1] p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#62524A]">Checklist guidance</span>
                  <span className="font-bold text-[#241914]">{overallPercent}%</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#E7DDD3]">
                  <div
                    className="h-full rounded-full bg-[#B85D3B] transition-all"
                    style={{ width: `${overallPercent}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-[#62524A]">
                  Objective: <strong className="text-[#241914]">{activeCampaign.primaryObjective}</strong>
                </p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onSelectTab('planner')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#B85D3B] px-3 py-2 text-xs font-semibold text-white hover:bg-[#98492B]"
                >
                  <CalendarPlus className="h-3.5 w-3.5" /> New Post
                </button>
                <button
                  type="button"
                  onClick={() => onSelectTab('plan')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E7DDD3] bg-white px-3 py-2 text-xs font-semibold text-[#241914] hover:border-[#B85D3B]"
                >
                  My Campaign
                </button>
              </div>
            </section>

            {/* 2. Weekly Campaign Tip Card */}
            <section className="rounded-3xl border border-[#E7DDD3] bg-gradient-to-br from-white to-[#FAF3EB] p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B85D3B]">
                  <Lightbulb className="h-4 w-4" aria-hidden="true" />
                  Weekly Campaign Tip
                </span>
                <button
                  type="button"
                  onClick={() => setTipIndex((i) => i + 1)}
                  className="text-[11px] font-semibold text-[#62524A] hover:text-[#B85D3B]"
                >
                  Next tip →
                </button>
              </div>
              <h3 className="mt-2.5 text-sm font-bold text-[#241914]">{currentTip.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#62524A]">{currentTip.body}</p>
              <button
                type="button"
                onClick={() => onSelectTab('coach')}
                className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-bold text-[#B85D3B] hover:underline"
              >
                <Sparkles className="h-3.5 w-3.5" /> Ask AI Campaign Coach
              </button>
            </section>

            {/* 3. Classmates' Recent Activity */}
            <section className="rounded-3xl border border-[#E7DDD3] bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#62524A]">
                  Class Recent Activity
                </h2>
                <span className="text-[11px] font-medium text-[#8C7B71]">
                  {currentClass?.joinCode || 'Class'}
                </span>
              </div>

              {recentActivity.length === 0 ? (
                <p className="mt-3 text-xs text-[#62524A]">
                  Recent posts, comments and peer reviews from your class will appear here.
                </p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {recentActivity.map((item) => (
                    <li key={item.id} className="flex items-start gap-2.5 text-xs">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F5EFE7] text-[#B85D3B]">
                        <MessageCircle className="h-3 w-3" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[#241914]">
                          <strong className="font-semibold">{item.actor}</strong>{' '}
                          <span className="text-[#62524A]">{item.summary}</span>
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#8C7B71]">
                          {new Date(item.time).toLocaleString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </aside>
      </div>
    </div>
  );
};
