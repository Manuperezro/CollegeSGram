import React, { useMemo, useState } from 'react';
import {
  ExternalLink,
  FlaskConical,
  MapPin,
  Store,
  Users,
} from 'lucide-react';
import { SimulatedPlatform } from '../types/campaign';
import { resolveAssetUrl, SIMULATED_PLATFORMS } from '../lib/constants';
import { useApp } from '../lib/store';
import { PostPreviewCard } from './PostPreviewCard';

export const ClassFeedView: React.FC = () => {
  const { currentClass, activeCampaign, classFeedPosts, analyticsByPost } = useApp();
  const [viewMode, setViewMode] = useState<'class_feed' | 'cafe_profile'>('class_feed');
  const [platformFilter, setPlatformFilter] = useState<'all' | SimulatedPlatform>('all');

  const visiblePosts = useMemo(() => {
    return classFeedPosts.filter((p) => {
      if (viewMode === 'cafe_profile' && p.campaignId !== activeCampaign.id) return false;
      if (platformFilter !== 'all' && p.platform !== platformFilter) return false;
      return true;
    });
  }, [classFeedPosts, viewMode, platformFilter, activeCampaign.id]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-950">
            <FlaskConical className="h-3.5 w-3.5" />
            Classroom Simulation — Private to {currentClass?.name || 'Your Class'}
          </div>
          <h1 className="font-display mt-2 text-2xl font-bold text-[#2C1E18] sm:text-3xl">
            Simulated Social Feed & Café Profile
          </h1>
          <p className="mt-1 text-sm text-[#5F5048]">
            Review published café posts, answer classmate polls, leave constructive comments and give structured peer feedback.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#E6DCD2] bg-white p-1">
          <button
            type="button"
            onClick={() => setViewMode('class_feed')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              viewMode === 'class_feed'
                ? 'bg-[#1E2D45] text-white'
                : 'text-[#5F5048] hover:text-[#2C1E18]'
            }`}
          >
            <Users className="h-3.5 w-3.5" /> Class Feed
          </button>
          <button
            type="button"
            onClick={() => setViewMode('cafe_profile')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              viewMode === 'cafe_profile'
                ? 'bg-[#B85D3B] text-white'
                : 'text-[#5F5048] hover:text-[#2C1E18]'
            }`}
          >
            <Store className="h-3.5 w-3.5" /> My Café Profile
          </button>
        </div>
      </div>

      {/* Café Profile Banner when toggled */}
      {viewMode === 'cafe_profile' && (
        <section className="overflow-hidden rounded-2xl border border-[#E6DCD2] bg-white shadow-xs">
          <div
            className="h-28"
            style={{
              background: `linear-gradient(135deg, ${activeCampaign.cafeProfile.primaryColour}, ${activeCampaign.cafeProfile.accentColour})`,
            }}
          />
          <div className="flex flex-col gap-4 px-6 pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <img
                src={resolveAssetUrl(activeCampaign.cafeProfile.logoUrl)}
                alt={`${activeCampaign.cafeProfile.cafeName} logo`}
                className="-mt-12 h-24 w-24 rounded-2xl border-4 border-white bg-white object-cover shadow-md"
              />
              <div>
                <h2 className="font-display text-2xl font-bold text-[#2C1E18]">
                  {activeCampaign.cafeProfile.cafeName}
                </h2>
                <p className="flex items-center gap-1 text-xs font-medium text-[#5F5048]">
                  <MapPin className="h-3.5 w-3.5 text-[#B85D3B]" />
                  {activeCampaign.cafeProfile.location || 'Local UK Café'}
                </p>
              </div>
            </div>
            {activeCampaign.cafeProfile.websiteUrl && (
              <a
                href={activeCampaign.cafeProfile.websiteUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: activeCampaign.cafeProfile.primaryColour }}
              >
                Visit Unit 15 Café Website <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
          <div className="border-t border-[#E6DCD2] px-6 py-4 text-sm text-[#5F5048]">
            {activeCampaign.cafeProfile.description}
          </div>
        </section>
      )}

      {/* Platform Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setPlatformFilter('all')}
          className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
            platformFilter === 'all'
              ? 'border-[#2C1E18] bg-[#2C1E18] text-white'
              : 'border-[#E6DCD2] bg-white text-[#2C1E18] hover:border-[#B85D3B]'
          }`}
        >
          All Simulated Platforms
        </button>
        {(Object.keys(SIMULATED_PLATFORMS) as SimulatedPlatform[]).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPlatformFilter(p)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              platformFilter === p
                ? 'border-[#B85D3B] bg-[#B85D3B] text-white'
                : 'border-[#E6DCD2] bg-white text-[#2C1E18] hover:border-[#B85D3B]'
            }`}
          >
            {SIMULATED_PLATFORMS[p].name}
          </button>
        ))}
      </div>

      {/* Feed Column */}
      {visiblePosts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D8CBBF] bg-white p-10 text-center">
          <p className="font-display text-lg font-bold text-[#2C1E18]">No published simulated posts yet</p>
          <p className="mt-1 text-sm text-[#5F5048]">
            Publish a post from the Content Planner so classmates can view it and share constructive peer feedback.
          </p>
        </div>
      ) : (
        <div className="mx-auto max-w-2xl space-y-6">
          {visiblePosts.map((post) => (
            <PostPreviewCard
              key={post.id}
              post={post}
              analytics={analyticsByPost[post.id]}
              interactive
            />
          ))}
        </div>
      )}
    </div>
  );
};
