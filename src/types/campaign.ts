export type UserRole = 'student' | 'teacher' | 'admin';

export type SimulatedPlatform = 'snapgrid' | 'townsquare' | 'clippulse' | 'streamreel';

export type PostFormat = 'text' | 'image' | 'video' | 'story' | 'poll' | 'quiz' | 'link';

export type BusinessPurpose =
  | 'information'
  | 'promotion'
  | 'humour'
  | 'special_offer'
  | 'customer_service';

export type PostStatus = 'draft' | 'scheduled' | 'published';

export type AiDecisionStatus = 'pending' | 'accepted' | 'adapted' | 'not_used';

export type CampaignVersionStage =
  | 'Initial plan'
  | 'Reviewed plan'
  | 'First content version'
  | 'Improved content version'
  | 'Final campaign';

export type MetricKey =
  | 'website_clicks'
  | 'engagement_rate'
  | 'estimated_reach'
  | 'total_interactions'
  | 'offer_enquiries'
  | 'event_signups';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  avatarInitials: string;
  avatarColour: string;
}

export interface Classroom {
  id: string;
  name: string;
  academicYear: string;
  unitLabel: string;
  joinCode: string;
  teacherId: string;
  teacherName: string;
  memberIds: string[];
  createdAt: string;
}

export interface CafeProfile {
  id: string;
  ownerId: string;
  cafeName: string;
  logoUrl: string;
  description: string;
  primaryColour: string;
  accentColour: string;
  websiteUrl: string;
  location: string;
  productsServices: string[];
}

export interface MeasurableTarget {
  id: string;
  metric: MetricKey;
  label: string;
  targetValue: number;
  unit: string;
  rationale: string;
}

export interface TargetAudience {
  ageRange: string;
  location: string;
  interests: string;
  needs: string;
  onlineBehaviour: string;
  justification: string;
}

export interface PlatformSelection {
  platform: SimulatedPlatform;
  reason: string;
  postingFrequency: string;
  contentFocus: string;
}

export interface RiskItem {
  id: string;
  category: 'Negative comments' | 'Privacy & UK GDPR' | 'Image rights & copyright' | 'Security' | 'Reputation & accuracy';
  riskDescription: string;
  mitigation: string;
}

export interface FactorScore {
  key: string;
  label: string;
  score: number; // 0-100 educational estimate
  explanation: string;
}

export interface SimulatedAnalytics {
  postId: string;
  isSimulated: true;
  seedKey: string;
  estimatedReach: number;
  estimatedViews: number;
  likes: number;
  comments: number;
  shares: number;
  websiteClicks: number;
  offerEnquiries: number;
  eventSignups: number;
  engagementRate: number; // percentage
  overallQualityIndex: number; // 0-100
  factors: FactorScore[];
  objectiveAlignmentNote: string;
  calculatedAt: string;
}

export interface PostComment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  body: string;
  createdAt: string;
  isReported: boolean;
  reportReason?: string;
  isHiddenByTeacher: boolean;
}

export interface PeerFeedbackItem {
  id: string;
  postId: string;
  campaignId: string;
  reviewerId: string;
  reviewerName: string;
  suitsAudience: boolean;
  suitsObjective: boolean;
  strengthNote: string;
  suggestionNote: string;
  createdAt: string;
  isHiddenByTeacher: boolean;
}

export interface CampaignPost {
  id: string;
  campaignId: string;
  authorId: string;
  authorName: string;
  cafeName: string;
  cafeLogoUrl: string;
  cafePrimaryColour: string;
  classId: string;
  sortOrder: number;
  platform: SimulatedPlatform;
  format: PostFormat;
  status: PostStatus;
  caption: string;
  mediaUrl: string;
  mediaAlt: string;
  hashtags: string[];
  keywords: string[];
  websiteLink: string;
  callToAction: string;
  intendedAudience: string;
  plannedAt: string; // ISO date-time string
  businessPurpose: BusinessPurpose;
  pollQuestion?: string;
  pollOptions?: string[];
  pollVotes?: Record<string, number>; // userId -> optionIndex
  likedByUserIds: string[];
  comments: PostComment[];
  peerFeedback: PeerFeedbackItem[];
  isHiddenByTeacher: boolean;
  moderationNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AiFeedbackItem {
  id: string;
  campaignId: string;
  postId?: string;
  sourceMode: 'gemini' | 'demo';
  criterionTag: string;
  focusArea: string;
  strengths: string;
  gapsOrIssues: string;
  alignmentExplanation: string;
  improvements: string[];
  reflectiveQuestion: string;
  legalEthicalNote: string;
  studentDecision: AiDecisionStatus;
  studentExplanation: string;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignVersion {
  id: string;
  campaignId: string;
  versionNumber: number;
  stageLabel: CampaignVersionStage;
  summaryOfChanges: string;
  createdAt: string;
  snapshotSummary: {
    title: string;
    primaryObjective: string;
    platforms: SimulatedPlatform[];
    postCount: number;
    publishedCount: number;
    keywordCount: number;
  };
  simulatedTotals: {
    estimatedReach: number;
    estimatedViews: number;
    totalInteractions: number;
    websiteClicks: number;
    avgEngagementRate: number;
  };
}

export interface RealRankingEvidence {
  id: string;
  dateChecked: string;
  searchQuery: string;
  searchEngine: string;
  observedPosition: string;
  evidenceNotes: string;
}

export interface SeoRecord {
  targetKeywords: string[];
  plannedImprovements: string;
  realRankingEvidence: RealRankingEvidence[];
}

export interface ReflectionData {
  feedbackReceived: string;
  changesMade: string;
  notChangedAndWhy: string;
  whatWorkedAndNot: string;
  targetsMetAnalysis: string;
  audienceMatchAnalysis: string;
  doDifferentlyNextTime: string;
  responsibilityCreativitySelfMgmt: string;
  updatedAt: string;
}

export interface ReportRecord {
  id: string;
  campaignId: string;
  studentId: string;
  studentName: string;
  format: 'docx' | 'pdf';
  versionLabel: string;
  generatedAt: string;
}

export interface Campaign {
  id: string;
  ownerId: string;
  ownerName: string;
  classId: string;
  cafeProfile: CafeProfile;
  title: string;
  startDate: string;
  endDate: string;
  primaryObjective: string;
  objectiveJustification: string;
  targets: MeasurableTarget[];
  businessRequirements: string;
  campaignPurpose: string;
  purposeJustification: string;
  targetAudience: TargetAudience;
  platforms: PlatformSelection[];
  keywords: string[];
  hashtags: string[];
  keywordJustification: string;
  responsibilitiesTimescales: string;
  legalEthicalConsiderations: string;
  risks: RiskItem[];
  unit15WebsiteLinks: string;
  analyticsInterpretation: string;
  currentVersionLabel: CampaignVersionStage;
  seo: SeoRecord;
  reflection: ReflectionData;
  versions: CampaignVersion[];
  aiFeedback: AiFeedbackItem[];
  reports: ReportRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface StageProgressItem {
  stageNumber: number;
  title: string;
  shortLabel: string;
  navTab: AppTab;
  status: 'not_started' | 'in_progress' | 'ready';
  percent: number;
  hint: string;
}

export type AppTab =
  | 'dashboard'
  | 'setup'
  | 'plan'
  | 'planner'
  | 'feed'
  | 'analytics'
  | 'coach'
  | 'versions'
  | 'report'
  | 'teacher'
  | 'guide';
