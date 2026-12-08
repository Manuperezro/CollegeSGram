import { BusinessPurpose, CampaignVersionStage, MetricKey, PostFormat, SimulatedPlatform } from '../types/campaign';

/**
 * Resolves bundled sample asset paths cleanly across both local dev (`/`)
 * and subpath deployments such as GitHub Pages (`/CollegeSGram/`).
 */
export function resolveAssetUrl(url: string | undefined | null, fallback = '/samples/cafe-logo.svg'): string {
  const raw = (url || fallback).trim();
  if (!raw) return '';
  if (/^(https?:|data:|blob:)/i.test(raw)) return raw;
  const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
  if (base && raw.startsWith(`${base}/`)) return raw;
  return `${base}/${raw.replace(/^\//, '')}`;
}

export interface PlatformMeta {
  id: SimulatedPlatform;
  name: string;
  styleNote: string;
  description: string;
  bestFormats: PostFormat[];
  badgeColour: string;
  audienceFit: string;
}

export const SIMULATED_PLATFORMS: Record<SimulatedPlatform, PlatformMeta> = {
  snapgrid: {
    id: 'snapgrid',
    name: 'SnapGrid',
    styleNote: 'Visual photo & story feed (Instagram-style simulation)',
    description: 'High-impact photography, behind-the-scenes stories, visual polls and local hashtags.',
    bestFormats: ['image', 'story', 'poll', 'video'],
    badgeColour: '#B85D3B',
    audienceFit: '16–35 visual browsers, students, food & coffee lovers',
  },
  townsquare: {
    id: 'townsquare',
    name: 'TownSquare',
    styleNote: 'Local community page (Facebook-style simulation)',
    description: 'Community updates, event invitations, clickable website links, offers and local discussions.',
    bestFormats: ['link', 'image', 'poll', 'text'],
    badgeColour: '#1E2D45',
    audienceFit: '25–65+ local residents, families, commuters and event attendees',
  },
  clippulse: {
    id: 'clippulse',
    name: 'ClipPulse',
    styleNote: 'Short-form vertical video (TikTok-style simulation)',
    description: 'Fast, upbeat 15–45 second clips: latte pours, pastry reveals, student study deals and trends.',
    bestFormats: ['video', 'story', 'quiz'],
    badgeColour: '#3D6B52',
    audienceFit: '16–28 students, young adults and local discovery audiences',
  },
  streamreel: {
    id: 'streamreel',
    name: 'StreamReel',
    styleNote: 'Longer video channel (YouTube-style simulation)',
    description: 'Mini coffee guides, bakery tours, seasonal menu launches and link descriptions to your website.',
    bestFormats: ['video', 'link', 'poll'],
    badgeColour: '#8C3B3B',
    audienceFit: 'Broad age groups searching for tutorials, reviews and local spots',
  },
};

export const POST_FORMAT_LABELS: Record<PostFormat, string> = {
  image: 'Photo / Image',
  video: 'Video Clip',
  story: '24h Story',
  poll: 'Interactive Poll',
  quiz: 'Quick Quiz',
  link: 'Website Link Card',
  text: 'Text Update',
};

export const BUSINESS_PURPOSE_LABELS: Record<BusinessPurpose, string> = {
  information: 'Information',
  promotion: 'Promotion',
  humour: 'Humour / Light-hearted',
  special_offer: 'Special Offer',
  customer_service: 'Customer Service',
};

export const EXAMPLE_OBJECTIVES: string[] = [
  'Encourage visits to the café website',
  'Increase awareness of the café',
  'Promote a product or special offer',
  'Increase event bookings',
  'Encourage customer feedback',
  'Increase enquiries',
];

export const TARGET_METRICS: Record<MetricKey, { label: string; unit: string; helper: string }> = {
  website_clicks: {
    label: 'Simulated website clicks',
    unit: 'clicks',
    helper: 'Best for driving traffic to your Unit 15 café website.',
  },
  engagement_rate: {
    label: 'Simulated engagement rate',
    unit: '%',
    helper: 'Percentage of reached viewers who like, comment, share or vote.',
  },
  estimated_reach: {
    label: 'Simulated campaign reach',
    unit: 'people',
    helper: 'Useful when your goal is raising awareness among local customers.',
  },
  total_interactions: {
    label: 'Simulated total interactions',
    unit: 'interactions',
    helper: 'Combined likes, comments, shares and poll responses.',
  },
  offer_enquiries: {
    label: 'Simulated offer enquiries',
    unit: 'enquiries',
    helper: 'Useful for special offers, student deals or catering requests.',
  },
  event_signups: {
    label: 'Simulated event sign-ups',
    unit: 'sign-ups',
    helper: 'Useful for acoustic nights, workshops or tasting events.',
  },
};

export const VERSION_STAGES: CampaignVersionStage[] = [
  'Initial plan',
  'Reviewed plan',
  'First content version',
  'Improved content version',
  'Final campaign',
];

export interface SampleAsset {
  id: string;
  label: string;
  url: string;
  alt: string;
  category: 'photo' | 'graphic' | 'logo';
}

export const SAMPLE_CAFE_ASSETS: SampleAsset[] = [
  {
    id: 'latte-art',
    label: 'Flat White Latte Art (Photo)',
    url: '/samples/latte-art.jpg',
    alt: 'Flat white coffee with rosetta latte art in a stoneware mug on an oak table',
    category: 'photo',
  },
  {
    id: 'pastries',
    label: 'Fresh Sourdough & Cinnamon Buns (Photo)',
    url: '/samples/pastries.jpg',
    alt: 'Freshly baked cinnamon buns, almond croissants and sourdough pastries on parchment',
    category: 'photo',
  },
  {
    id: 'cafe-interior',
    label: 'Cosy Café Study Space',
    url: '/samples/cafe-interior.svg',
    alt: 'Illustration of a sunlit independent UK café interior with study tables and chalkboard menu',
    category: 'graphic',
  },
  {
    id: 'iced-matcha',
    label: 'Seasonal Iced Matcha & Cold Brew',
    url: '/samples/iced-matcha.svg',
    alt: 'Graphic of iced oat matcha latte and cold brew coffee priced from £3.80',
    category: 'graphic',
  },
  {
    id: 'study-offer',
    label: '£5.50 Student Study Deal Poster',
    url: '/samples/study-offer.svg',
    alt: 'Promotional graphic for a £5.50 coffee and pastry student study deal',
    category: 'graphic',
  },
  {
    id: 'acoustic-night',
    label: 'Friday Acoustic Coffee & Cake Night',
    url: '/samples/acoustic-night.svg',
    alt: 'Event banner for Friday evening acoustic coffee and cake night',
    category: 'graphic',
  },
  {
    id: 'cafe-logo',
    label: 'Roastery Emblem Logo',
    url: '/samples/cafe-logo.svg',
    alt: 'Warm coffee cup emblem logo for an independent café',
    category: 'logo',
  },
];

export const BRAND_COLOUR_PRESETS = [
  { name: 'Terracotta Roast', primary: '#B85D3B', accent: '#1E2D45' },
  { name: 'Espresso & Sage', primary: '#4A3123', accent: '#3D6B52' },
  { name: 'Warm Caramel & Navy', primary: '#C46D3B', accent: '#1B314C' },
  { name: 'Matcha & Plum', primary: '#3D6B52', accent: '#5A3142' },
];

export interface CriterionIndexItem {
  code: string;
  level: 'Pass' | 'Merit' | 'Distinction';
  area: string;
  description: string;
  evidenceSources: string;
}

export const UNIT8_CRITERIA_INDEX: CriterionIndexItem[] = [
  {
    code: 'B.P3',
    level: 'Pass',
    area: 'Produce a plan for the use of social media in a business',
    description: 'Business requirements, target audience, chosen platforms, content schedule, keywords/hashtags and legal/ethical risks.',
    evidenceSources: 'Campaign Setup, Campaign Plan, Target Audience, Publishing Schedule, Risk Register',
  },
  {
    code: 'B.P4',
    level: 'Pass',
    area: 'Review the plan with others to identify improvements',
    description: 'Gathering feedback from peers, teacher or AI coach and recording decisions taken before/during rollout.',
    evidenceSources: 'Peer Feedback, AI Coach Decision History, Campaign Versions (Initial -> Reviewed Plan)',
  },
  {
    code: 'C.P5',
    level: 'Pass',
    area: 'Produce business-related content using social media tools',
    description: 'Creating varied posts across chosen platforms with media, hashtags, CTAs and links to the Unit 15 website.',
    evidenceSources: 'Content Planner, Published Simulated Feed, Post Snapshots',
  },
  {
    code: 'C.P6',
    level: 'Pass',
    area: 'Review social media data to monitor campaign performance',
    description: 'Examining simulated reach, views, interactions, website clicks and SEO keywords against campaign targets.',
    evidenceSources: 'Simulated Analytics Dashboard, SEO Tracker, Student Interpretation Notes',
  },
  {
    code: 'C.P7',
    level: 'Pass',
    area: 'Optimise the social media campaign based on feedback and data',
    description: 'Improving captions, posting times, formats, links or hashtags and comparing earlier vs improved versions.',
    evidenceSources: 'Campaign Versions (First -> Improved -> Final), Change Log, Reflection Journal',
  },
  {
    code: 'B.M2',
    level: 'Merit',
    area: 'Justify planning decisions for business requirements and audience',
    description: 'Explaining clearly why chosen objectives, platforms, timings, content types and risk mitigations fit the café.',
    evidenceSources: 'Justification prompts in Campaign Plan, Audience Justification, Platform Reasons',
  },
  {
    code: 'C.M3',
    level: 'Merit',
    area: 'Optimise content and interaction effectively for the target audience',
    description: 'Demonstrating purposeful iterations using both audience/peer interaction and simulated analytics trends.',
    evidenceSources: 'Peer Feedback Responses, Poll/Comment Activity, Version Performance Comparison',
  },
  {
    code: 'BC.D2',
    level: 'Distinction',
    area: 'Evaluate the plan and optimised campaign against business requirements',
    description: 'Balanced student-written evaluation of what worked, what did not, target achievement and future improvements.',
    evidenceSources: 'Student Reflection & Evaluation Section (student-authored analysis in exported report)',
  },
  {
    code: 'BC.D3',
    level: 'Distinction',
    area: 'Demonstrate individual responsibility, creativity and effective self-management',
    description: 'Consistent scheduling, creative brand cohesion, thoughtful independent decisions on AI/peer feedback and time management.',
    evidenceSources: 'Responsibilities & Timescales, Independent AI Decision Log, Self-Management Reflection',
  },
];
