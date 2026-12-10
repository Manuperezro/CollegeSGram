import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CalendarPlus,
  Clock,
  ExternalLink,
  Flame,
  FlaskConical,
  Grid3X3,
  Heart,
  LayoutList,
  Lightbulb,
  MapPin,
  MessageCircle,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Store,
  Target,
  Users,
  X,
} from 'lucide-react';
import { AppTab, CampaignPost, SimulatedPlatform } from '../types/campaign';
import { resolveAssetUrl, SIMULATED_PLATFORMS } from '../lib/constants';
import { computeStageProgress, MIN_REQUIRED_POSTS } from '../lib/progressUtils';
import { aggregateCampaignMetrics } from '../lib/simulationEngine';
import { useApp } from '../lib/store';
import { PostPreviewCard } from './PostPreviewCard';

interface ClassFeedViewProps {
  onSelectTab: (tab: AppTab) => void;
}

type FeedViewMode = 'classmates' | 'explore_grid' | 'all_class' | 'cafe_profile';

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
    currentUser,
    currentClass,
    campaigns,
    activeCampaign,
    activeCampaignPosts,
    classFeedPosts,
    analyticsByPost,
    refreshClasses,
  } = useApp();

  const isTeacher = currentUser.role === 'teacher' || currentUser.role === 'admin';

  // Students land directly in "Classmates' Posts" so they immediately scroll & explore others' work
  const [viewMode, setViewMode] = useState<FeedViewMode>(isTeacher ? 'all_class' : 'classmates');
  const [profileLayout, setProfileLayout] = useState<'grid' | 'feed'>('grid');
  const [sortBy, setSortBy] = useState<'latest' | 'most_liked'>('latest');
  const [platformFilter, setPlatformFilter] = useState<'all' | SimulatedPlatform>('all');
  const [objectiveFilter, setObjectiveFilter] = useState<string>('all');
  const [selectedCafeId, setSelectedCafeId] = useState<string>('all');
  const [tipIndex, setTipIndex] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [modalPostId, setModalPostId] = useState<string | null>(null);

  // Map campaignId -> campaign objective for post cards and objective filter
  const objectiveByCampaignId = useMemo(() => {
    const map: Record<string, string> = {};
    for (const camp of campaigns) {
      map[camp.id] = camp.primaryObjective;
    }
    return map;
  }, [campaigns]);

  // Strictly OTHER students' published posts in the same class
  const classmatesOnlyPosts = useMemo(() => {
    if (isTeacher) return classFeedPosts;
    return classFeedPosts.filter(
      (p) => p.authorId !== currentUser.id && p.campaignId !== activeCampaign.id,
    );
  }, [classFeedPosts, currentUser.id, activeCampaign.id, isTeacher]);

  // Own published posts for My Café profile
  const myPublishedPosts = useMemo(
    () => activeCampaignPosts.filter((p) => p.status === 'published'),
    [activeCampaignPosts],
  );

  const myTotals = useMemo(() => {
    const metrics = myPublishedPosts.map((p) => analyticsByPost[p.id]).filter(Boolean);
    return aggregateCampaignMetrics(metrics);
  }, [myPublishedPosts, analyticsByPost]);

  // Base list depending on selected mode (strictly scoped to currentClass)
  const basePostsForMode = useMemo(() => {
    if (viewMode === 'classmates' || viewMode === 'explore_grid') return classmatesOnlyPosts;
    if (viewMode === 'cafe_profile') return myPublishedPosts;
    return classFeedPosts;
  }, [viewMode, classmatesOnlyPosts, myPublishedPosts, classFeedPosts]);

  // Unique cafés represented in the current mode (for the top Instagram-style story ring strip)
  const visibleCafes = useMemo(() => {
    const seen = new Map<
      string,
      {
        campaignId: string;
        cafeName: string;
        authorName: string;
        logoUrl: string;
        primaryColour: string;
        postCount: number;
      }
    >();
    for (const post of basePostsForMode) {
      const existing = seen.get(post.campaignId);
      if (existing) {
        existing.postCount += 1;
      } else {
        seen.set(post.campaignId, {
          campaignId: post.campaignId,
          cafeName: post.cafeName,
          authorName: post.authorName,
          logoUrl: post.cafeLogoUrl,
          primaryColour: post.cafePrimaryColour || '#C13584',
          postCount: 1,
        });
      }
    }
    return Array.from(seen.values());
  }, [basePostsForMode]);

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
    const filtered = basePostsForMode.filter((p) => {
      if (viewMode !== 'cafe_profile' && selectedCafeId !== 'all' && p.campaignId !== selectedCafeId) {
        return false;
      }
      if (platformFilter !== 'all' && p.platform !== platformFilter) return false;
      if (objectiveFilter !== 'all' && objectiveByCampaignId[p.campaignId] !== objectiveFilter) {
        return false;
      }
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
    basePostsForMode,
    viewMode,
    selectedCafeId,
    platformFilter,
    objectiveFilter,
    sortBy,
    objectiveByCampaignId,
    analyticsByPost,
  ]);

  // Resolve live post object for the Explore/Profile lightbox modal so likes & comments update live
  const modalPost: CampaignPost | null = useMemo(() => {
    if (!modalPostId) return null;
    return (
      classFeedPosts.find((p) => p.id === modalPostId) ||
      myPublishedPosts.find((p) => p.id === modalPostId) ||
      null
    );
  }, [modalPostId, classFeedPosts, myPublishedPosts]);

  // Active campaign progress for right-hand context panel
  const stages = useMemo(
    () => computeStageProgress(activeCampaign, activeCampaignPosts),
    [activeCampaign, activeCampaignPosts],
  );
  const overallPercent = Math.round(stages.reduce((s, st) => s + st.percent, 0) / stages.length);
  const postAimPercent = Math.min(100, Math.round((myPublishedPosts.length / MIN_REQUIRED_POSTS) * 100));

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

  const handleModeChange = (mode: FeedViewMode) => {
    setViewMode(mode);
    setSelectedCafeId('all');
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

  const renderPhotoGrid = (postsToShow: CampaignPost[]) => (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
      {postsToShow.map((post) => {
        const stats = analyticsByPost[post.id];
        const totalLikes = (stats?.likes ?? 0) + post.likedByUserIds.length;
        const totalComments =
          (stats?.comments ?? 0) + post.comments.filter((c) => !c.isHiddenByTeacher).length;
        const imgUrl = post.mediaUrl ? resolveAssetUrl(post.mediaUrl, '') : '';

        return (
          <button
            key={post.id}
            type="button"
            onClick={() => setModalPostId(post.id)}
            aria-label={`Open post by ${post.cafeName}: ${post.caption.slice(0, 60)}`}
            className="group relative aspect-square overflow-hidden rounded-2xl border border-[#EFE2D9] bg-[#FFF2EA] text-left shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C13584]"
          >
            {imgUrl ? (
              <img
                src={imgUrl}
                alt={post.mediaAlt || `${post.cafeName} post`}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full flex-col justify-between p-3.5 bg-gradient-to-br from-[#FFF9F5] to-[#FDEBF3]">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#C13584]">
                  {post.format}
                </span>
                <p className="line-clamp-4 text-xs font-semibold text-[#262626]">{post.caption}</p>
                <span className="truncate text-[10px] font-semibold text-[#665D58]">
                  {post.cafeName}
                </span>
              </div>
            )}

            {/* Platform badge top-left */}
            <span
              className="absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold text-white shadow-xs"
              style={{ backgroundColor: SIMULATED_PLATFORMS[post.platform].badgeColour }}
            >
              {SIMULATED_PLATFORMS[post.platform].name}
            </span>

            {/* Hover & bottom overlay with café name and simulated counts */}
            <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/75 via-black/20 to-transparent p-2.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
              <p className="truncate text-xs font-bold text-white">{post.cafeName}</p>
              <div className="mt-1 flex items-center gap-3 text-[11px] font-semibold text-white/95">
                <span className="inline-flex items-center gap-1">
                  <Heart className="h-3.5 w-3.5 fill-white" aria-hidden="true" />
                  {totalLikes}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MessageCircle className="h-3.5 w-3.5 fill-white" aria-hidden="true" />
                  {totalComments}
                </span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Top Feed Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E1306C]/25 bg-[#FDEBF3]/80 px-3 py-1 text-xs font-semibold text-[#9E245B]">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            Private to {currentClass?.name || 'Your Class'} · Simulated Social Feed
          </div>
          <h1 className="font-display mt-2 text-2xl font-bold text-[#262626] sm:text-3xl">
            Class Social Feed
          </h1>
          <p className="mt-1 text-sm text-[#665D58]">
            Scroll classmates’ café campaigns in your class group, interact with posts and leave constructive peer feedback.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefreshFeed}
          className="inline-flex items-center gap-1.5 self-start rounded-2xl border border-[#EFE2D9] bg-white px-3.5 py-2 text-xs font-semibold text-[#262626] hover:border-[#C13584] hover:text-[#C13584] sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          Refresh Feed
        </button>
      </div>

      {/* Instagram-Inspired Mode Switcher Bar */}
      <div
        role="tablist"
        aria-label="Class social space views"
        className="flex flex-wrap items-center gap-2 rounded-3xl border border-[#EFE2D9] bg-white p-2 shadow-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'classmates'}
          onClick={() => handleModeChange('classmates')}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl px-3.5 py-2.5 text-xs font-semibold transition sm:flex-none ${
            viewMode === 'classmates'
              ? 'btn-brand-gradient shadow-xs'
              : 'text-[#665D58] hover:bg-[#FFF9F5] hover:text-[#262626]'
          }`}
        >
          <Users className="h-4 w-4" aria-hidden="true" />
          <span>{isTeacher ? 'Student Feed' : "Classmates' Feed"}</span>
          <span
            className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
              viewMode === 'classmates'
                ? 'bg-white/25 text-white'
                : 'bg-[#FDEBF3] text-[#C13584]'
            }`}
          >
            {classmatesOnlyPosts.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'explore_grid'}
          onClick={() => handleModeChange('explore_grid')}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl px-3.5 py-2.5 text-xs font-semibold transition sm:flex-none ${
            viewMode === 'explore_grid'
              ? 'btn-brand-gradient shadow-xs'
              : 'text-[#665D58] hover:bg-[#FFF9F5] hover:text-[#262626]'
          }`}
        >
          <Grid3X3 className="h-4 w-4" aria-hidden="true" />
          <span>Explore Grid</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'all_class'}
          onClick={() => handleModeChange('all_class')}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl px-3.5 py-2.5 text-xs font-semibold transition sm:flex-none ${
            viewMode === 'all_class'
              ? 'btn-brand-gradient shadow-xs'
              : 'text-[#665D58] hover:bg-[#FFF9F5] hover:text-[#262626]'
          }`}
        >
          <LayoutList className="h-4 w-4" aria-hidden="true" />
          <span>All Class ({classFeedPosts.length})</span>
        </button>

        {!isTeacher && (
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'cafe_profile'}
            onClick={() => handleModeChange('cafe_profile')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl px-3.5 py-2.5 text-xs font-semibold transition sm:flex-none ${
              viewMode === 'cafe_profile'
                ? 'btn-brand-gradient shadow-xs'
                : 'text-[#665D58] hover:bg-[#FFF9F5] hover:text-[#262626]'
            }`}
          >
            <Store className="h-4 w-4" aria-hidden="true" />
            <span>My Café ({myPublishedPosts.length})</span>
          </button>
        )}
      </div>

      {/* Main 2-Column Composition: Central Visual Feed + Right Context Rail */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* CENTRAL FEED COLUMN */}
        <div className="space-y-5 xl:col-span-8">
          {/* Classmate Café Story-Style Ring Strip */}
          {viewMode !== 'cafe_profile' && visibleCafes.length > 0 && (
            <section
              aria-label="Classmate cafés in your class"
              className="rounded-3xl border border-[#EFE2D9] bg-white px-4 py-3.5 shadow-xs"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#665D58]">
                  {viewMode === 'all_class' ? 'Cafés in Your Class' : 'Classmates’ Cafés'}
                </span>
                <span className="text-[11px] text-[#8C7B71]">Tap a café to filter</span>
              </div>
              <div className="no-scrollbar flex items-center gap-4 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCafeId('all')}
                  className="flex shrink-0 flex-col items-center gap-1.5 text-center"
                >
                  <span
                    className={`flex h-14 w-14 items-center justify-center rounded-full border-2 text-xs font-bold transition ${
                      selectedCafeId === 'all'
                        ? 'btn-brand-gradient border-transparent'
                        : 'border-[#EFE2D9] bg-[#FFF9F5] text-[#262626] hover:border-[#C13584]'
                    }`}
                  >
                    All ({basePostsForMode.length})
                  </span>
                  <span className="max-w-[72px] truncate text-[11px] font-semibold text-[#262626]">
                    Everyone
                  </span>
                </button>

                {visibleCafes.map((cafe) => {
                  const active = selectedCafeId === cafe.campaignId;
                  return (
                    <button
                      key={cafe.campaignId}
                      type="button"
                      onClick={() => setSelectedCafeId(active ? 'all' : cafe.campaignId)}
                      className="flex shrink-0 flex-col items-center gap-1.5 text-center"
                    >
                      <span
                        className={`ring-brand-gradient rounded-full transition ${
                          active ? 'scale-105 shadow-md' : 'opacity-90 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={resolveAssetUrl(cafe.logoUrl)}
                          alt={cafe.cafeName}
                          className="h-[52px] w-[52px] rounded-full border-2 border-white bg-white object-cover"
                        />
                      </span>
                      <span
                        className={`max-w-[82px] truncate text-[11px] ${
                          active ? 'font-bold text-[#C13584]' : 'font-medium text-[#262626]'
                        }`}
                      >
                        {cafe.cafeName.split(' ')[0]} ({cafe.postCount})
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Instagram-Style Café Profile Header when "My Café" mode is active */}
          {viewMode === 'cafe_profile' && (
            <section className="overflow-hidden rounded-3xl border border-[#EFE2D9] bg-white shadow-xs">
              <div className="bg-brand-gradient h-24" />
              <div className="px-5 pb-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div className="flex items-end gap-4">
                    <div className="ring-brand-gradient -mt-11 shrink-0 rounded-full">
                      <img
                        src={resolveAssetUrl(activeCampaign.cafeProfile.logoUrl)}
                        alt={`${activeCampaign.cafeProfile.cafeName} logo`}
                        className="h-20 w-20 rounded-full border-4 border-white bg-white object-cover"
                      />
                    </div>
                    <div>
                      <h2 className="font-display text-2xl font-bold text-[#262626]">
                        {activeCampaign.cafeProfile.cafeName}
                      </h2>
                      <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-[#665D58]">
                        <MapPin className="h-3.5 w-3.5 text-[#E1306C]" />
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
                        className="btn-brand-gradient inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
                      >
                        Unit 15 Website <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectTab('setup')}
                      className="rounded-xl border border-[#EFE2D9] bg-[#FFF9F5] px-3.5 py-2 text-xs font-semibold text-[#262626] hover:border-[#C13584]"
                    >
                      Edit Profile
                    </button>
                  </div>
                </div>

                {activeCampaign.cafeProfile.description && (
                  <p className="mt-4 text-sm leading-relaxed text-[#665D58]">
                    {activeCampaign.cafeProfile.description}
                  </p>
                )}

                {/* Profile Stats Row */}
                <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-2xl border border-[#EFE2D9] bg-[#FFF9F5] p-3 text-center">
                  <div>
                    <p className="text-lg font-bold text-[#262626]">
                      {myPublishedPosts.length}{' '}
                      <span className="text-xs font-medium text-[#665D58]">/ {MIN_REQUIRED_POSTS}</span>
                    </p>
                    <p className="text-[11px] font-semibold text-[#665D58]">Published Posts</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-[#262626]">
                      {myTotals.estimatedReach.toLocaleString('en-GB')}
                    </p>
                    <p className="text-[11px] font-semibold text-[#665D58]">Sim Reach</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-[#C13584]">{myTotals.websiteClicks}</p>
                    <p className="text-[11px] font-semibold text-[#665D58]">Sim Website Clicks</p>
                  </div>
                </div>

                {/* Grid vs Feed toggle for My Café */}
                <div className="mt-4 flex items-center justify-between border-t border-[#EFE2D9] pt-3">
                  <span className="text-xs font-semibold text-[#665D58]">
                    Your published simulated posts
                  </span>
                  <div className="inline-flex rounded-full bg-[#FFF2EA] p-1">
                    <button
                      type="button"
                      onClick={() => setProfileLayout('grid')}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                        profileLayout === 'grid'
                          ? 'bg-white text-[#262626] shadow-xs'
                          : 'text-[#665D58]'
                      }`}
                    >
                      <Grid3X3 className="h-3.5 w-3.5" /> Grid
                    </button>
                    <button
                      type="button"
                      onClick={() => setProfileLayout('feed')}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                        profileLayout === 'feed'
                          ? 'bg-white text-[#262626] shadow-xs'
                          : 'text-[#665D58]'
                      }`}
                    >
                      <LayoutList className="h-3.5 w-3.5" /> Feed
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Clean Feed Sort & Filter Bar */}
          <section
            aria-label="Filter class feed"
            className="rounded-3xl border border-[#EFE2D9] bg-white p-3.5 shadow-xs space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {/* Sort pills */}
              <div className="inline-flex rounded-full bg-[#FFF2EA] p-1">
                <button
                  type="button"
                  onClick={() => setSortBy('latest')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                    sortBy === 'latest'
                      ? 'bg-white text-[#262626] shadow-xs'
                      : 'text-[#665D58] hover:text-[#262626]'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" /> Latest
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy('most_liked')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                    sortBy === 'most_liked'
                      ? 'bg-white text-[#E1306C] shadow-xs'
                      : 'text-[#665D58] hover:text-[#262626]'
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
                    className="rounded-full border border-[#EFE2D9] bg-[#FFF9F5] py-1.5 pl-8 pr-3 text-xs font-semibold text-[#262626]"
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
                    className="max-w-[200px] rounded-full border border-[#EFE2D9] bg-[#FFF9F5] py-1.5 pl-8 pr-3 text-xs font-semibold text-[#262626]"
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
                    className="rounded-full px-2.5 py-1 text-xs font-semibold text-[#C13584] hover:bg-[#FDEBF3]"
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
                  className="animate-pulse overflow-hidden rounded-3xl border border-[#EFE2D9] bg-white p-5 space-y-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-[#EFE2D9]" />
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-36 rounded bg-[#EFE2D9]" />
                      <div className="h-2.5 w-24 rounded bg-[#FFF2EA]" />
                    </div>
                  </div>
                  <div className="h-64 w-full rounded-2xl bg-[#FFF2EA]" />
                  <div className="h-3 w-3/4 rounded bg-[#EFE2D9]" />
                </div>
              ))}
            </div>
          ) : visiblePosts.length === 0 ? (
            /* Friendly Empty State tailored to the active tab */
            <div className="rounded-3xl border border-dashed border-[#D8C9BC] bg-white px-6 py-12 text-center shadow-xs">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FDEBF3] text-[#C13584]">
                {viewMode === 'classmates' || viewMode === 'explore_grid' ? (
                  <Users className="h-7 w-7" aria-hidden="true" />
                ) : (
                  <CalendarPlus className="h-7 w-7" aria-hidden="true" />
                )}
              </div>
              <h2 className="font-display mt-4 text-xl font-bold text-[#262626]">
                {hasActiveFilters
                  ? 'No posts match your current filters'
                  : viewMode === 'classmates' || viewMode === 'explore_grid'
                    ? 'Waiting for classmates to publish posts'
                    : viewMode === 'cafe_profile'
                      ? 'You have not published any simulated posts yet'
                      : 'No posts published in this group yet'}
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-[#665D58]">
                {hasActiveFilters
                  ? 'Try clearing your platform, objective or café filters to see more posts in your class.'
                  : viewMode === 'classmates' || viewMode === 'explore_grid'
                    ? `This space shows other students' posts from ${currentClass?.name || 'your class'} so you can scroll and review classmates' work. As soon as classmates publish, their posts will appear here.`
                    : `Create and publish simulated café posts in your Content Planner (aim for at least ${MIN_REQUIRED_POSTS} posts) so classmates can interact and leave peer feedback.`}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="rounded-xl border border-[#EFE2D9] bg-[#FFF9F5] px-4 py-2.5 text-sm font-semibold text-[#262626] hover:border-[#C13584]"
                  >
                    Reset Filters
                  </button>
                )}
                {(viewMode === 'classmates' || viewMode === 'explore_grid') && classFeedPosts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleModeChange('all_class')}
                    className="rounded-xl border border-[#EFE2D9] bg-[#FFF9F5] px-4 py-2.5 text-sm font-semibold text-[#262626] hover:border-[#C13584]"
                  >
                    View All Class ({classFeedPosts.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSelectTab('planner')}
                  className="btn-brand-gradient inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
                >
                  Create a Post
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : viewMode === 'explore_grid' || (viewMode === 'cafe_profile' && profileLayout === 'grid') ? (
            /* Instagram-Style 3-Column Photo Grid */
            <section aria-label="Visual photo grid of posts">
              <div className="mb-2.5 flex items-center justify-between text-xs text-[#665D58]">
                <span>
                  Showing <strong>{visiblePosts.length}</strong> post(s) · Click any tile to open, like, comment & leave peer feedback
                </span>
              </div>
              {renderPhotoGrid(visiblePosts)}
            </section>
          ) : (
            /* Main Scrollable Post Cards Stream */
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
            <section className="rounded-3xl border border-[#EFE2D9] bg-white p-5 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="ring-brand-gradient shrink-0 rounded-full">
                  <img
                    src={resolveAssetUrl(activeCampaign.cafeProfile.logoUrl)}
                    alt={`${activeCampaign.cafeProfile.cafeName} logo`}
                    className="h-11 w-11 rounded-full border-2 border-white bg-white object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#C13584]">
                    Your Active Campaign
                  </p>
                  <h2 className="truncate text-sm font-bold text-[#262626]">
                    {activeCampaign.cafeProfile.cafeName}
                  </h2>
                  <p className="truncate text-xs text-[#665D58]">{activeCampaign.title}</p>
                </div>
              </div>

              <div className="mt-4 space-y-3 rounded-2xl bg-[#FFF9F5] p-3">
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#665D58]">Posts aim (min {MIN_REQUIRED_POSTS})</span>
                    <span className="font-bold text-[#262626]">
                      {myPublishedPosts.length}/{MIN_REQUIRED_POSTS}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#EFE2D9]">
                    <div
                      className="bg-brand-gradient h-full rounded-full transition-all"
                      style={{ width: `${postAimPercent}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#665D58]">Overall journey guidance</span>
                    <span className="font-bold text-[#262626]">{overallPercent}%</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#EFE2D9]">
                    <div
                      className="h-full rounded-full bg-[#38664E] transition-all"
                      style={{ width: `${overallPercent}%` }}
                    />
                  </div>
                </div>

                <p className="text-[11px] text-[#665D58]">
                  Objective: <strong className="text-[#262626]">{activeCampaign.primaryObjective}</strong>
                </p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onSelectTab('planner')}
                  className="btn-brand-gradient inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
                >
                  <CalendarPlus className="h-3.5 w-3.5" /> New Post
                </button>
                <button
                  type="button"
                  onClick={() => onSelectTab('plan')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#EFE2D9] bg-white px-3 py-2 text-xs font-semibold text-[#262626] hover:border-[#C13584]"
                >
                  My Campaign
                </button>
              </div>
            </section>

            {/* 2. Weekly Campaign Tip Card */}
            <section className="rounded-3xl border border-[#EFE2D9] bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C13584]">
                  <Lightbulb className="h-4 w-4 text-[#F77737]" aria-hidden="true" />
                  Weekly Campaign Tip
                </span>
                <button
                  type="button"
                  onClick={() => setTipIndex((i) => i + 1)}
                  className="text-[11px] font-semibold text-[#665D58] hover:text-[#C13584]"
                >
                  Next tip →
                </button>
              </div>
              <h3 className="mt-2.5 text-sm font-bold text-[#262626]">{currentTip.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#665D58]">{currentTip.body}</p>
              <button
                type="button"
                onClick={() => onSelectTab('coach')}
                className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-bold text-[#C13584] hover:underline"
              >
                <Sparkles className="h-3.5 w-3.5" /> Ask AI Campaign Coach
              </button>
            </section>

            {/* 3. Classmates' Recent Activity */}
            <section className="rounded-3xl border border-[#EFE2D9] bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#665D58]">
                  Class Recent Activity
                </h2>
                <span className="text-[11px] font-medium text-[#8C7B71]">
                  {currentClass?.joinCode || 'Class'}
                </span>
              </div>

              {recentActivity.length === 0 ? (
                <p className="mt-3 text-xs text-[#665D58]">
                  Recent posts, comments and peer reviews from your class will appear here.
                </p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {recentActivity.map((item) => (
                    <li key={item.id} className="flex items-start gap-2.5 text-xs">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FDEBF3] text-[#C13584]">
                        <MessageCircle className="h-3 w-3" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[#262626]">
                          <strong className="font-semibold">{item.actor}</strong>{' '}
                          <span className="text-[#665D58]">{item.summary}</span>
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

      {/* Lightbox Modal when clicking a tile in Explore Grid or My Café Grid */}
      {modalPost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#262626]/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={`Post preview from ${modalPost.cafeName}`}
          onClick={() => setModalPostId(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setModalPostId(null)}
              aria-label="Close post view"
              className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#262626] shadow-md hover:bg-[#FDEBF3] hover:text-[#C13584]"
            >
              <X className="h-5 w-5" />
            </button>
            <PostPreviewCard
              post={modalPost}
              analytics={analyticsByPost[modalPost.id]}
              campaignObjective={objectiveByCampaignId[modalPost.campaignId]}
              interactive
              isSamplePreview={!isSupabaseMode && modalPost.id.startsWith('post-')}
            />
          </div>
        </div>
      )}
    </div>
  );
};
