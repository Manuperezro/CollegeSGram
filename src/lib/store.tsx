import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  AiDecisionStatus,
  AiFeedbackItem,
  Campaign,
  CampaignPost,
  CampaignVersionStage,
  Classroom,
  PeerFeedbackItem,
  SimulatedAnalytics,
  UserProfile,
} from '../types/campaign';
import {
  DEMO_CLASSES,
  DEMO_USERS,
  INITIAL_DEMO_CAMPAIGNS,
  INITIAL_DEMO_POSTS,
} from './demoData';
import { aggregateCampaignMetrics, simulatePostAnalytics } from './simulationEngine';
import { isSupabaseConfigured, supabase } from './supabaseClient';

const STORAGE_KEY = 'campaign_studio_state_v1';

interface PersistedState {
  currentUserId: string;
  users: Record<string, UserProfile>;
  classes: Classroom[];
  campaigns: Campaign[];
  posts: CampaignPost[];
}

interface AppContextValue {
  isSupabaseMode: boolean;
  currentUser: UserProfile;
  actualUserRole: UserProfile['role'];
  teacherPreviewAsStudent: boolean;
  toggleTeacherStudentView: () => void;
  users: Record<string, UserProfile>;
  classes: Classroom[];
  currentClass: Classroom | undefined;
  campaigns: Campaign[];
  activeCampaign: Campaign;
  posts: CampaignPost[];
  activeCampaignPosts: CampaignPost[];
  classFeedPosts: CampaignPost[];
  analyticsByPost: Record<string, SimulatedAnalytics>;
  toast: { message: string; tone: 'success' | 'info' | 'error' } | null;
  showToast: (message: string, tone?: 'success' | 'info' | 'error') => void;
  switchDemoUser: (userId: string) => void;
  setActiveCampaignId: (campaignId: string) => void;
  updateCampaign: (updater: (prev: Campaign) => Campaign) => void;
  createNewCampaign: (cafeName: string, title: string, websiteUrl: string) => void;
  savePost: (post: Omit<CampaignPost, 'id' | 'createdAt' | 'updatedAt' | 'likedByUserIds' | 'comments' | 'peerFeedback' | 'isHiddenByTeacher'> & { id?: string }) => void;
  deletePost: (postId: string) => void;
  reorderPost: (postId: string, direction: 'up' | 'down') => void;
  toggleLikePost: (postId: string) => void;
  addComment: (postId: string, body: string) => void;
  reportComment: (postId: string, commentId: string, reason: string) => void;
  votePoll: (postId: string, optionIndex: number) => void;
  addPeerFeedback: (postId: string, feedback: Omit<PeerFeedbackItem, 'id' | 'postId' | 'campaignId' | 'reviewerId' | 'reviewerName' | 'createdAt' | 'isHiddenByTeacher'>) => void;
  addAiFeedback: (item: AiFeedbackItem) => void;
  updateAiDecision: (feedbackId: string, decision: AiDecisionStatus, explanation: string) => void;
  saveCampaignVersion: (stageLabel: CampaignVersionStage, summaryOfChanges: string) => void;
  logReportExport: (format: 'docx' | 'pdf') => void;
  // Teacher / class (group) management actions
  createClass: (name: string, academicYear: string, customJoinCode?: string) => Promise<Classroom | null>;
  deleteClass: (classId: string) => Promise<boolean>;
  joinClassByCode: (joinCode: string) => Promise<{ ok: boolean; message: string }>;
  moveStudentToClass: (studentId: string, fromClassId: string, toClassId: string) => Promise<void>;
  removeStudentFromClass: (classId: string, studentId: string) => Promise<void>;
  refreshClasses: () => Promise<void>;
  toggleModeratePost: (postId: string, hide: boolean, note?: string) => void;
  toggleModerateComment: (postId: string, commentId: string, hide: boolean) => void;
  dismissCommentReport: (postId: string, commentId: string) => void;
  toggleModeratePeerFeedback: (postId: string, feedbackId: string, hide: boolean) => void;
  resetDemoWorkspace: () => void;
  signOutSupabase: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed?.campaigns?.length && parsed?.users) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted local storage
  }
  return {
    currentUserId: 'student-maya',
    users: DEMO_USERS,
    classes: DEMO_CLASSES,
    campaigns: INITIAL_DEMO_CAMPAIGNS,
    posts: INITIAL_DEMO_POSTS,
  };
}

function generateJoinCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `CS-${suffix}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('camp-maya-harbourside');
  const [teacherPreviewAsStudent, setTeacherPreviewAsStudent] = useState<boolean>(false);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'info' | 'error' } | null>(null);

  const refreshClasses = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const { data: classRows, error: classErr } = await supabase
      .from('classes')
      .select('id, name, academic_year, unit_label, join_code, teacher_id, created_at')
      .eq('is_archived', false)
      .order('name', { ascending: true });

    if (classErr || !classRows) return;

    const classIds = classRows.map((c) => c.id);
    let memberships: { class_id: string; user_id: string }[] = [];
    if (classIds.length > 0) {
      const { data: memRows } = await supabase
        .from('class_memberships')
        .select('class_id, user_id')
        .in('class_id', classIds);
      memberships = memRows || [];
    }

    const userIds = Array.from(
      new Set([
        ...classRows.map((c) => c.teacher_id),
        ...memberships.map((m) => m.user_id),
      ]),
    );

    const profileMap: Record<string, UserProfile> = {};
    if (userIds.length > 0) {
      const { data: profRows } = await supabase
        .from('profiles')
        .select('id, full_name, role')
        .in('id', userIds);

      for (const p of profRows || []) {
        const initials =
          (p.full_name || 'CS')
            .split(/\s+/)
            .map((part: string) => part[0])
            .join('')
            .toUpperCase()
            .slice(0, 2) || 'CS';
        profileMap[p.id] = {
          id: p.id,
          fullName: p.full_name,
          email: '',
          role: p.role as UserProfile['role'],
          avatarInitials: initials,
          avatarColour: p.role === 'teacher' || p.role === 'admin' ? '#1E2D45' : '#B85D3B',
        };
      }
    }

    const mappedClasses: Classroom[] = classRows.map((row) => ({
      id: row.id,
      name: row.name,
      academicYear: row.academic_year,
      unitLabel: row.unit_label,
      joinCode: row.join_code,
      teacherId: row.teacher_id,
      teacherName: profileMap[row.teacher_id]?.fullName || 'Teacher',
      memberIds: memberships.filter((m) => m.class_id === row.id).map((m) => m.user_id),
      createdAt: row.created_at,
    }));

    setState((prev) => ({
      ...prev,
      classes: mappedClasses,
      users: { ...prev.users, ...profileMap },
    }));
  };

  // When Supabase is connected, hydrate currentUser from the authenticated Supabase session & profiles table
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;

    const syncAuthUser = async () => {
      const { data: userData } = await supabase!.auth.getUser();
      const authUser = userData?.user;
      if (!authUser || !active) return;

      let profileRow: { id: string; full_name: string; role: string } | null = null;
      const { data: directProfile, error: directErr } = await supabase!
        .from('profiles')
        .select('id, full_name, role')
        .eq('id', authUser.id)
        .maybeSingle();

      if (!directErr && directProfile) {
        profileRow = directProfile;
      } else {
        // Fallback to non-recursive SECURITY DEFINER RPC
        const { data: rpcRows } = await supabase!.rpc('get_my_profile');
        if (Array.isArray(rpcRows) && rpcRows.length > 0) {
          profileRow = rpcRows[0];
        }
      }

      const meta = (authUser.user_metadata || {}) as {
        full_name?: string;
        username?: string;
      };
      const fullName =
        profileRow?.full_name || meta.full_name || meta.username || authUser.email?.split('@')[0] || 'Campaign Studio User';
      // Security: always trust the server-side profiles.role column (never client metadata)
      const role: UserProfile['role'] = (profileRow?.role as UserProfile['role']) || 'student';

      if (!profileRow && !directErr) {
        await supabase!.from('profiles').insert({
          id: authUser.id,
          full_name: fullName,
          role: 'student',
        });
      }

      const initials = fullName
        .split(/\s+/)
        .map((part: string) => part[0])
        .join('')
        .toUpperCase()
        .slice(0, 2) || 'CS';

      const mappedUser: UserProfile = {
        id: authUser.id,
        fullName,
        email: '', // Privacy-first: do not expose or store personal/synthetic auth emails in UI state
        role,
        avatarInitials: initials,
        avatarColour: role === 'teacher' || role === 'admin' ? '#1E2D45' : '#B85D3B',
      };

      if (!active) return;
      setState((prev) => {
        const hasOwnCampaign = prev.campaigns.some((c) => c.ownerId === mappedUser.id);
        let nextCampaigns = prev.campaigns;
        let nextSelectedId = selectedCampaignId;

        if (role === 'student' && !hasOwnCampaign) {
          const starterId = `camp-${mappedUser.id.slice(0, 8)}`;
          const baseTemplate = INITIAL_DEMO_CAMPAIGNS[0];
          const starterCampaign: Campaign = {
            ...baseTemplate,
            id: starterId,
            ownerId: mappedUser.id,
            ownerName: mappedUser.fullName,
            cafeProfile: {
              ...baseTemplate.cafeProfile,
              id: `cafe-${mappedUser.id.slice(0, 8)}`,
              ownerId: mappedUser.id,
            },
            versions: [],
            aiFeedback: [],
            reports: [],
          };
          nextCampaigns = [starterCampaign, ...prev.campaigns];
          nextSelectedId = starterId;
        } else if (role === 'student') {
          const own = prev.campaigns.find((c) => c.ownerId === mappedUser.id);
          if (own) nextSelectedId = own.id;
        }

        setSelectedCampaignId(nextSelectedId);
        return {
          ...prev,
          currentUserId: mappedUser.id,
          users: { ...prev.users, [mappedUser.id]: mappedUser },
          campaigns: nextCampaigns,
        };
      });

      await refreshClasses();
    };

    syncAuthUser();
    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        syncAuthUser();
      }
    });

    return () => {
      active = false;
      authSub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const showToast = (message: string, tone: 'success' | 'info' | 'error' = 'success') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3600);
  };

  const rawCurrentUser = state.users[state.currentUserId] || DEMO_USERS['student-maya'];
  const actualUserRole = rawCurrentUser.role;
  const isActuallyTeacher = actualUserRole === 'teacher' || actualUserRole === 'admin';

  // Teachers can safely preview the exact Student interface and switch straight back to Teacher Hub
  const currentUser: UserProfile = useMemo(
    () =>
      isActuallyTeacher && teacherPreviewAsStudent
        ? { ...rawCurrentUser, role: 'student' }
        : rawCurrentUser,
    [rawCurrentUser, isActuallyTeacher, teacherPreviewAsStudent],
  );

  const toggleTeacherStudentView = () => {
    if (!isActuallyTeacher) return;
    setTeacherPreviewAsStudent((prev) => {
      const next = !prev;
      showToast(
        next ? 'Switched to Student Preview mode.' : 'Returned to Teacher Hub view.',
        'info',
      );
      return next;
    });
  };

  const currentClass = useMemo(() => {
    if (currentUser.role === 'teacher' || currentUser.role === 'admin') {
      return state.classes.find((c) => c.teacherId === currentUser.id) || state.classes[0];
    }
    return state.classes.find((c) => c.memberIds.includes(currentUser.id)) || state.classes[0];
  }, [state.classes, currentUser]);

  // Determine the active campaign (student sees their own; teacher can inspect any class campaign)
  const activeCampaign = useMemo(() => {
    if (currentUser.role === 'student') {
      const own = state.campaigns.find((c) => c.id === selectedCampaignId && c.ownerId === currentUser.id);
      if (own) return own;
      const firstOwn = state.campaigns.find((c) => c.ownerId === currentUser.id);
      if (firstOwn) return firstOwn;
    }
    return state.campaigns.find((c) => c.id === selectedCampaignId) || state.campaigns[0];
  }, [state.campaigns, selectedCampaignId, currentUser]);

  const activeCampaignPosts = useMemo(
    () =>
      state.posts
        .filter((p) => p.campaignId === activeCampaign.id)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.plannedAt.localeCompare(b.plannedAt)),
    [state.posts, activeCampaign.id],
  );

  // Class feed strictly scoped to the user's current class
  const classFeedPosts = useMemo(() => {
    if (!currentClass) return [];
    return state.posts
      .filter((p) => {
        if (p.classId !== currentClass.id) return false;
        if (p.status !== 'published') return false;
        if (p.isHiddenByTeacher && currentUser.role === 'student' && p.authorId !== currentUser.id) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.plannedAt.localeCompare(a.plannedAt));
  }, [state.posts, currentClass, currentUser]);

  // Deterministic simulated analytics computed cleanly for every post
  const analyticsByPost = useMemo(() => {
    const map: Record<string, SimulatedAnalytics> = {};
    for (const camp of state.campaigns) {
      const campPosts = state.posts.filter((p) => p.campaignId === camp.id);
      for (const post of campPosts) {
        map[post.id] = simulatePostAnalytics(post, camp, campPosts);
      }
    }
    return map;
  }, [state.campaigns, state.posts]);

  const switchDemoUser = (userId: string) => {
    const nextUser = state.users[userId];
    if (!nextUser) return;
    setState((prev) => ({ ...prev, currentUserId: userId }));
    const userCampaign = state.campaigns.find((c) => c.ownerId === userId);
    if (userCampaign) setSelectedCampaignId(userCampaign.id);
    showToast(`Switched demo account to ${nextUser.fullName} (${nextUser.role})`, 'info');
  };

  const updateCampaign = (updater: (prev: Campaign) => Campaign) => {
    setState((prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) =>
        c.id === activeCampaign.id ? { ...updater(c), updatedAt: new Date().toISOString() } : c,
      ),
      posts: prev.posts.map((p) => {
        if (p.campaignId !== activeCampaign.id) return p;
        const updatedCamp = updater(activeCampaign);
        return {
          ...p,
          cafeName: updatedCamp.cafeProfile.cafeName,
          cafeLogoUrl: updatedCamp.cafeProfile.logoUrl,
          cafePrimaryColour: updatedCamp.cafeProfile.primaryColour,
        };
      }),
    }));
  };

  const createNewCampaign = (cafeName: string, title: string, websiteUrl: string) => {
    const now = new Date().toISOString();
    const id = `camp-${Date.now()}`;
    const newCampaign: Campaign = {
      id,
      ownerId: currentUser.id,
      ownerName: currentUser.fullName,
      classId: currentClass?.id || 'class-btec-b',
      cafeProfile: {
        id: `cafe-${Date.now()}`,
        ownerId: currentUser.id,
        cafeName: cafeName.trim(),
        logoUrl: '/samples/cafe-logo.svg',
        description: '',
        primaryColour: '#B85D3B',
        accentColour: '#1E2D45',
        websiteUrl: websiteUrl.trim(),
        location: '',
        productsServices: [],
      },
      title: title.trim(),
      startDate: new Date().toISOString().slice(0, 10),
      endDate: new Date(Date.now() + 28 * 86400000).toISOString().slice(0, 10),
      primaryObjective: 'Encourage visits to the café website',
      objectiveJustification: '',
      targets: [
        {
          id: `tgt-${Date.now()}`,
          metric: 'website_clicks',
          label: 'Simulated website clicks',
          targetValue: 80,
          unit: 'clicks',
          rationale: 'Encourages visitors to explore my Unit 15 café website.',
        },
      ],
      businessRequirements: '',
      campaignPurpose: '',
      purposeJustification: '',
      targetAudience: {
        ageRange: '',
        location: '',
        interests: '',
        needs: '',
        onlineBehaviour: '',
        justification: '',
      },
      platforms: [],
      keywords: [],
      hashtags: [],
      keywordJustification: '',
      responsibilitiesTimescales: '',
      legalEthicalConsiderations: '',
      risks: [],
      unit15WebsiteLinks: websiteUrl.trim(),
      analyticsInterpretation: '',
      currentVersionLabel: 'Initial plan',
      seo: { targetKeywords: [], plannedImprovements: '', realRankingEvidence: [] },
      reflection: {
        feedbackReceived: '',
        changesMade: '',
        notChangedAndWhy: '',
        whatWorkedAndNot: '',
        targetsMetAnalysis: '',
        audienceMatchAnalysis: '',
        doDifferentlyNextTime: '',
        responsibilityCreativitySelfMgmt: '',
        updatedAt: now,
      },
      versions: [],
      aiFeedback: [],
      reports: [],
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({ ...prev, campaigns: [newCampaign, ...prev.campaigns] }));
    setSelectedCampaignId(id);
    showToast(`Created campaign "${title}" for ${cafeName}`);
  };

  const savePost: AppContextValue['savePost'] = (postInput) => {
    const now = new Date().toISOString();
    setState((prev) => {
      if (postInput.id) {
        return {
          ...prev,
          posts: prev.posts.map((p) =>
            p.id === postInput.id ? { ...p, ...postInput, updatedAt: now } : p,
          ),
        };
      }
      const nextSort =
        prev.posts
          .filter((p) => p.campaignId === postInput.campaignId)
          .reduce((m, p) => Math.max(m, p.sortOrder), 0) + 1;
      const created: CampaignPost = {
        ...postInput,
        id: `post-${Date.now()}`,
        sortOrder: postInput.sortOrder || nextSort,
        likedByUserIds: [],
        comments: [],
        peerFeedback: [],
        isHiddenByTeacher: false,
        createdAt: now,
        updatedAt: now,
      };
      return { ...prev, posts: [...prev.posts, created] };
    });
    showToast(postInput.status === 'published' ? 'Post published to the simulated class feed!' : 'Planned post saved.');
  };

  const deletePost = (postId: string) => {
    setState((prev) => ({ ...prev, posts: prev.posts.filter((p) => p.id !== postId) }));
    showToast('Post removed from content planner.', 'info');
  };

  const reorderPost = (postId: string, direction: 'up' | 'down') => {
    const ordered = [...activeCampaignPosts];
    const idx = ordered.findIndex((p) => p.id === postId);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= ordered.length) return;
    const a = ordered[idx];
    const b = ordered[swapIdx];
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => {
        if (p.id === a.id) return { ...p, sortOrder: b.sortOrder };
        if (p.id === b.id) return { ...p, sortOrder: a.sortOrder };
        return p;
      }),
    }));
  };

  const toggleLikePost = (postId: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => {
        if (p.id !== postId) return p;
        const already = p.likedByUserIds.includes(currentUser.id);
        return {
          ...p,
          likedByUserIds: already
            ? p.likedByUserIds.filter((id) => id !== currentUser.id)
            : [...p.likedByUserIds, currentUser.id],
        };
      }),
    }));
  };

  const addComment = (postId: string, body: string) => {
    const trimmed = body.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [
                ...p.comments,
                {
                  id: `cmt-${Date.now()}`,
                  postId,
                  authorId: currentUser.id,
                  authorName: currentUser.fullName,
                  authorRole: currentUser.role,
                  body: trimmed,
                  createdAt: new Date().toISOString(),
                  isReported: false,
                  isHiddenByTeacher: false,
                },
              ],
            }
          : p,
      ),
    }));
    showToast('Comment added to simulated post.');
  };

  const reportComment = (postId: string, commentId: string, reason: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: p.comments.map((c) =>
                c.id === commentId ? { ...c, isReported: true, reportReason: reason || 'Reported for teacher review' } : c,
              ),
            }
          : p,
      ),
    }));
    showToast('Comment flagged for your teacher to review.', 'info');
  };

  const votePoll = (postId: string, optionIndex: number) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              pollVotes: { ...(p.pollVotes || {}), [currentUser.id]: optionIndex },
            }
          : p,
      ),
    }));
    showToast('Vote recorded on simulated poll.');
  };

  const addPeerFeedback: AppContextValue['addPeerFeedback'] = (postId, feedback) => {
    const targetPost = state.posts.find((p) => p.id === postId);
    if (!targetPost) return;
    const item: PeerFeedbackItem = {
      ...feedback,
      id: `pf-${Date.now()}`,
      postId,
      campaignId: targetPost.campaignId,
      reviewerId: currentUser.id,
      reviewerName: currentUser.fullName,
      createdAt: new Date().toISOString(),
      isHiddenByTeacher: false,
    };
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId ? { ...p, peerFeedback: [item, ...p.peerFeedback] } : p,
      ),
    }));
    showToast('Structured peer feedback submitted!');
  };

  const addAiFeedback = (item: AiFeedbackItem) => {
    updateCampaign((prev) => ({
      ...prev,
      aiFeedback: [item, ...prev.aiFeedback],
    }));
  };

  const updateAiDecision = (feedbackId: string, decision: AiDecisionStatus, explanation: string) => {
    updateCampaign((prev) => ({
      ...prev,
      aiFeedback: prev.aiFeedback.map((f) =>
        f.id === feedbackId
          ? { ...f, studentDecision: decision, studentExplanation: explanation, updatedAt: new Date().toISOString() }
          : f,
      ),
    }));
    showToast('Decision saved to your Unit 8 evidence log.');
  };

  const saveCampaignVersion = (stageLabel: CampaignVersionStage, summaryOfChanges: string) => {
    const campAnalytics = activeCampaignPosts
      .filter((p) => p.status === 'published')
      .map((p) => analyticsByPost[p.id])
      .filter(Boolean);
    const totals = aggregateCampaignMetrics(campAnalytics);
    const nextNum = activeCampaign.versions.length + 1;
    updateCampaign((prev) => ({
      ...prev,
      currentVersionLabel: stageLabel,
      versions: [
        ...prev.versions,
        {
          id: `ver-${Date.now()}`,
          campaignId: prev.id,
          versionNumber: nextNum,
          stageLabel,
          summaryOfChanges: summaryOfChanges.trim() || `Saved snapshot at stage: ${stageLabel}`,
          createdAt: new Date().toISOString(),
          snapshotSummary: {
            title: prev.title,
            primaryObjective: prev.primaryObjective,
            platforms: prev.platforms.map((p) => p.platform),
            postCount: activeCampaignPosts.length,
            publishedCount: activeCampaignPosts.filter((p) => p.status === 'published').length,
            keywordCount: prev.keywords.length,
          },
          simulatedTotals: {
            estimatedReach: totals.estimatedReach,
            estimatedViews: totals.estimatedViews,
            totalInteractions: totals.totalInteractions,
            websiteClicks: totals.websiteClicks,
            avgEngagementRate: totals.avgEngagementRate,
          },
        },
      ],
    }));
    showToast(`Saved Version ${nextNum} (${stageLabel}).`);
  };

  const logReportExport = (format: 'docx' | 'pdf') => {
    updateCampaign((prev) => ({
      ...prev,
      reports: [
        {
          id: `rep-${Date.now()}`,
          campaignId: prev.id,
          studentId: currentUser.id,
          studentName: currentUser.fullName,
          format,
          versionLabel: prev.currentVersionLabel,
          generatedAt: new Date().toISOString(),
        },
        ...prev.reports,
      ],
    }));
  };

  const createClass = async (
    name: string,
    academicYear: string,
    customJoinCode?: string,
  ): Promise<Classroom | null> => {
    const cleanName = name.trim();
    const cleanYear = academicYear.trim() || '2026/27';
    const joinCode = (customJoinCode?.trim().toUpperCase().replace(/\s+/g, '-') || generateJoinCode());

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('classes')
        .insert({
          name: cleanName,
          academic_year: cleanYear,
          unit_label: 'Unit 8: Social Media in Business (Assignment 2)',
          join_code: joinCode,
          teacher_id: currentUser.id,
        })
        .select('id, name, academic_year, unit_label, join_code, teacher_id, created_at')
        .single();

      if (error || !data) {
        showToast(error?.message || 'Could not create group in Supabase.', 'error');
        return null;
      }

      const created: Classroom = {
        id: data.id,
        name: data.name,
        academicYear: data.academic_year,
        unitLabel: data.unit_label,
        joinCode: data.join_code,
        teacherId: data.teacher_id,
        teacherName: currentUser.fullName,
        memberIds: [],
        createdAt: data.created_at,
      };
      setState((prev) => ({ ...prev, classes: [...prev.classes, created] }));
      showToast(`Created "${created.name}" in database (Join code: ${created.joinCode})`);
      return created;
    }

    const newClass: Classroom = {
      id: `class-${Date.now()}`,
      name: cleanName,
      academicYear: cleanYear,
      unitLabel: 'Unit 8: Social Media in Business (Assignment 2)',
      joinCode,
      teacherId: currentUser.id,
      teacherName: currentUser.fullName,
      memberIds: [],
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, classes: [...prev.classes, newClass] }));
    showToast(`Created group "${newClass.name}" (Join code: ${newClass.joinCode})`);
    return newClass;
  };

  const deleteClass = async (classId: string): Promise<boolean> => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('classes').delete().eq('id', classId);
      if (error) {
        showToast(
          error.message.includes('policy')
            ? 'Delete blocked by RLS — please run migration 003_group_management.sql in Supabase.'
            : `Could not delete group: ${error.message}`,
          'error',
        );
        return false;
      }
    }

    setState((prev) => ({
      ...prev,
      classes: prev.classes.filter((c) => c.id !== classId),
    }));
    showToast('Group deleted permanently.', 'info');
    return true;
  };

  const joinClassByCode = async (joinCode: string): Promise<{ ok: boolean; message: string }> => {
    const normalised = joinCode.trim().toUpperCase();
    if (!normalised) {
      return { ok: false, message: 'Please enter a group join code.' };
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.rpc('join_class_by_code', { p_join_code: normalised });
      if (error) {
        return {
          ok: false,
          message: error.message.includes('join_class_by_code')
            ? 'Run migration 003_group_management.sql in Supabase SQL Editor to enable join codes.'
            : error.message,
        };
      }
      const res = data as { ok: boolean; message: string };
      if (res?.ok) {
        await refreshClasses();
        showToast(res.message);
      }
      return res || { ok: false, message: 'Could not join group.' };
    }

    const target = state.classes.find((c) => c.joinCode.toUpperCase() === normalised);
    if (!target) {
      return { ok: false, message: `No group found matching join code "${normalised}".` };
    }
    if (target.memberIds.includes(currentUser.id)) {
      return { ok: true, message: `You are already enrolled in ${target.name}.` };
    }
    setState((prev) => ({
      ...prev,
      classes: prev.classes.map((c) =>
        c.id === target.id ? { ...c, memberIds: [...c.memberIds, currentUser.id] } : c,
      ),
    }));
    showToast(`Joined ${target.name}!`);
    return { ok: true, message: `Successfully joined ${target.name}.` };
  };

  const moveStudentToClass = async (studentId: string, fromClassId: string, toClassId: string) => {
    if (fromClassId === toClassId) return;
    if (isSupabaseConfigured && supabase) {
      const { error: insErr } = await supabase
        .from('class_memberships')
        .upsert({ class_id: toClassId, user_id: studentId }, { onConflict: 'class_id,user_id' });
      if (insErr) {
        showToast(`Could not move student: ${insErr.message}`, 'error');
        return;
      }
      await supabase
        .from('class_memberships')
        .delete()
        .eq('class_id', fromClassId)
        .eq('user_id', studentId);
      await refreshClasses();
      showToast('Student moved to new group in database.');
      return;
    }

    setState((prev) => ({
      ...prev,
      classes: prev.classes.map((c) => {
        if (c.id === fromClassId) {
          return { ...c, memberIds: c.memberIds.filter((id) => id !== studentId) };
        }
        if (c.id === toClassId) {
          return { ...c, memberIds: Array.from(new Set([...c.memberIds, studentId])) };
        }
        return c;
      }),
      campaigns: prev.campaigns.map((camp) =>
        camp.ownerId === studentId && camp.classId === fromClassId ? { ...camp, classId: toClassId } : camp,
      ),
      posts: prev.posts.map((post) =>
        post.authorId === studentId && post.classId === fromClassId ? { ...post, classId: toClassId } : post,
      ),
    }));
    showToast('Student moved to new group.');
  };

  const removeStudentFromClass = async (classId: string, studentId: string) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('class_memberships')
        .delete()
        .eq('class_id', classId)
        .eq('user_id', studentId);
      if (error) {
        showToast(`Could not remove student: ${error.message}`, 'error');
        return;
      }
      await refreshClasses();
      showToast('Student removed from group.', 'info');
      return;
    }

    setState((prev) => ({
      ...prev,
      classes: prev.classes.map((c) =>
        c.id === classId ? { ...c, memberIds: c.memberIds.filter((id) => id !== studentId) } : c,
      ),
    }));
    showToast('Student removed from group.', 'info');
  };

  const toggleModeratePost = (postId: string, hide: boolean, note?: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId ? { ...p, isHiddenByTeacher: hide, moderationNote: note || p.moderationNote } : p,
      ),
    }));
    showToast(hide ? 'Post hidden from class feed.' : 'Post restored to class feed.', 'info');
  };

  const toggleModerateComment = (postId: string, commentId: string, hide: boolean) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: p.comments.map((c) =>
                c.id === commentId ? { ...c, isHiddenByTeacher: hide, isReported: hide ? false : c.isReported } : c,
              ),
            }
          : p,
      ),
    }));
    showToast(hide ? 'Comment hidden by teacher.' : 'Comment restored.', 'info');
  };

  const dismissCommentReport = (postId: string, commentId: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: p.comments.map((c) =>
                c.id === commentId ? { ...c, isReported: false, reportReason: undefined } : c,
              ),
            }
          : p,
      ),
    }));
    showToast('Report dismissed and comment kept visible.', 'info');
  };

  const toggleModeratePeerFeedback = (postId: string, feedbackId: string, hide: boolean) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              peerFeedback: p.peerFeedback.map((pf) =>
                pf.id === feedbackId ? { ...pf, isHiddenByTeacher: hide } : pf,
              ),
            }
          : p,
      ),
    }));
    showToast(hide ? 'Peer feedback hidden.' : 'Peer feedback restored.', 'info');
  };

  const resetDemoWorkspace = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      currentUserId: 'student-maya',
      users: DEMO_USERS,
      classes: DEMO_CLASSES,
      campaigns: INITIAL_DEMO_CAMPAIGNS,
      posts: INITIAL_DEMO_POSTS,
    });
    setSelectedCampaignId('camp-maya-harbourside');
    showToast('Demo workspace reset to sample classroom data.', 'info');
  };

  const signOutSupabase = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
  };

  return (
    <AppContext.Provider
      value={{
        isSupabaseMode: isSupabaseConfigured,
        currentUser,
        actualUserRole,
        teacherPreviewAsStudent,
        toggleTeacherStudentView,
        users: state.users,
        classes: state.classes,
        currentClass,
        campaigns: state.campaigns,
        activeCampaign,
        posts: state.posts,
        activeCampaignPosts,
        classFeedPosts,
        analyticsByPost,
        toast,
        showToast,
        switchDemoUser,
        setActiveCampaignId: setSelectedCampaignId,
        updateCampaign,
        createNewCampaign,
        savePost,
        deletePost,
        reorderPost,
        toggleLikePost,
        addComment,
        reportComment,
        votePoll,
        addPeerFeedback,
        addAiFeedback,
        updateAiDecision,
        saveCampaignVersion,
        logReportExport,
        createClass,
        deleteClass,
        joinClassByCode,
        moveStudentToClass,
        removeStudentFromClass,
        refreshClasses,
        toggleModeratePost,
        toggleModerateComment,
        dismissCommentReport,
        toggleModeratePeerFeedback,
        resetDemoWorkspace,
        signOutSupabase,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
