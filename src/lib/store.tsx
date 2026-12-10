import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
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
import {
  createCampaignInSupabase,
  fetchWorkspaceFromSupabase,
  isUuid,
  persistCampaignToSupabase,
} from './supabaseSync';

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
  isSyncingData: boolean;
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
  createNewCampaign: (cafeName: string, title: string, websiteUrl: string) => Promise<void>;
  savePost: (
    post: Omit<
      CampaignPost,
      'id' | 'createdAt' | 'updatedAt' | 'likedByUserIds' | 'comments' | 'peerFeedback' | 'isHiddenByTeacher'
    > & { id?: string },
  ) => Promise<void>;
  deletePost: (postId: string) => Promise<void>;
  reorderPost: (postId: string, direction: 'up' | 'down') => Promise<void>;
  toggleLikePost: (postId: string) => Promise<void>;
  addComment: (postId: string, body: string) => Promise<void>;
  reportComment: (postId: string, commentId: string, reason: string) => Promise<void>;
  votePoll: (postId: string, optionIndex: number) => Promise<void>;
  addPeerFeedback: (
    postId: string,
    feedback: Omit<
      PeerFeedbackItem,
      'id' | 'postId' | 'campaignId' | 'reviewerId' | 'reviewerName' | 'createdAt' | 'isHiddenByTeacher'
    >,
  ) => Promise<void>;
  addAiFeedback: (item: AiFeedbackItem) => Promise<void>;
  updateAiDecision: (feedbackId: string, decision: AiDecisionStatus, explanation: string) => Promise<void>;
  saveCampaignVersion: (stageLabel: CampaignVersionStage, summaryOfChanges: string) => Promise<void>;
  logReportExport: (format: 'docx' | 'pdf') => Promise<void>;
  // Teacher / class (group) management actions
  createClass: (name: string, academicYear: string, customJoinCode?: string) => Promise<Classroom | null>;
  deleteClass: (classId: string) => Promise<boolean>;
  joinClassByCode: (joinCode: string) => Promise<{ ok: boolean; message: string }>;
  assignStudentToClass: (studentId: string, classId: string) => Promise<void>;
  moveStudentToClass: (studentId: string, fromClassId: string, toClassId: string) => Promise<void>;
  removeStudentFromClass: (classId: string, studentId: string) => Promise<void>;
  refreshClasses: () => Promise<void>;
  toggleModeratePost: (postId: string, hide: boolean, note?: string) => Promise<void>;
  toggleModerateComment: (postId: string, commentId: string, hide: boolean) => Promise<void>;
  dismissCommentReport: (postId: string, commentId: string) => Promise<void>;
  toggleModeratePeerFeedback: (postId: string, feedbackId: string, hide: boolean) => Promise<void>;
  resetDemoWorkspace: () => void;
  signOutSupabase: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function buildFallbackEmptyCampaign(user: UserProfile, classId = ''): Campaign {
  const now = new Date().toISOString();
  return {
    id: 'draft-unassigned',
    ownerId: user.id,
    ownerName: user.fullName,
    classId,
    cafeProfile: {
      id: 'cafe-unassigned',
      ownerId: user.id,
      cafeName: `${user.fullName.split(' ')[0]}’s Café`,
      logoUrl: '/samples/cafe-logo.svg',
      description: 'Join your class group (Group A or B) with your teacher’s join code, then customise your café profile.',
      primaryColour: '#B85D3B',
      accentColour: '#1E2D45',
      websiteUrl: '',
      location: '',
      productsServices: [],
    },
    title: 'My Café Social Media Campaign',
    startDate: now.slice(0, 10),
    endDate: new Date(Date.now() + 28 * 86400000).toISOString().slice(0, 10),
    primaryObjective: 'Encourage visits to the café website',
    objectiveJustification: '',
    targets: [],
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
    unit15WebsiteLinks: '',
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
}

function loadInitialState(): PersistedState {
  // In live Supabase mode, start cleanly without demo fixtures so real classroom data is never polluted
  if (isSupabaseConfigured) {
    return {
      currentUserId: '',
      users: {},
      classes: [],
      campaigns: [],
      posts: [],
    };
  }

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
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(
    isSupabaseConfigured ? '' : 'camp-maya-harbourside',
  );
  const [teacherPreviewAsStudent, setTeacherPreviewAsStudent] = useState<boolean>(false);
  const [isSyncingData, setIsSyncingData] = useState<boolean>(isSupabaseConfigured);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'info' | 'error' } | null>(null);

  const authUserRef = useRef<UserProfile | null>(null);

  const showToast = useCallback((message: string, tone: 'success' | 'info' | 'error' = 'success') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3600);
  }, []);

  // Persist to localStorage ONLY in Demo Mode
  useEffect(() => {
    if (isSupabaseConfigured) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  /**
   * Loads classes, campaigns, posts, likes, comments, poll votes, peer feedback, versions,
   * AI coach records, SEO, and reflections directly from Supabase under RLS.
   */
  const syncFullWorkspace = useCallback(async (userOverride?: UserProfile) => {
    if (!isSupabaseConfigured || !supabase) return;
    const targetUser = userOverride || authUserRef.current;
    if (!targetUser || !isUuid(targetUser.id)) return;

    setIsSyncingData(true);
    try {
      const hydrated = await fetchWorkspaceFromSupabase(targetUser);
      if (!hydrated) return;

      let finalCampaigns = hydrated.campaigns;

      // If this user is a student enrolled in a class and does not yet have a campaign in Supabase, create their starter campaign automatically
      if (targetUser.role === 'student') {
        const myClass = hydrated.classes.find((c) => c.memberIds.includes(targetUser.id));
        const hasOwnCampaign = finalCampaigns.some((c) => c.ownerId === targetUser.id);
        if (myClass && !hasOwnCampaign) {
          const starter = await createCampaignInSupabase({
            ownerId: targetUser.id,
            ownerName: targetUser.fullName,
            classId: myClass.id,
            cafeName: `${targetUser.fullName.split(' ')[0]}’s Independent Café`,
            title: 'My Unit 8 Café Social Media Campaign',
            websiteUrl: '',
          });
          if (starter) {
            finalCampaigns = [starter, ...finalCampaigns];
          }
        }
      }

      setState((prev) => ({
        currentUserId: targetUser.id,
        users: { ...prev.users, ...hydrated.users, [targetUser.id]: targetUser },
        classes: hydrated.classes,
        campaigns: finalCampaigns,
        posts: hydrated.posts,
      }));

      setSelectedCampaignId((prevId) => {
        if (prevId && finalCampaigns.some((c) => c.id === prevId)) return prevId;
        const own = finalCampaigns.find((c) => c.ownerId === targetUser.id);
        return own?.id || finalCampaigns[0]?.id || '';
      });
    } finally {
      setIsSyncingData(false);
    }
  }, []);

  const refreshClasses = useCallback(async () => {
    await syncFullWorkspace();
  }, [syncFullWorkspace]);

  // Hydrate authenticated Supabase user & full classroom workspace
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;

    const loadAuthAndWorkspace = async () => {
      setIsSyncingData(true);
      const { data: userData } = await supabase!.auth.getUser();
      const authUser = userData?.user;
      if (!authUser || !active) {
        setIsSyncingData(false);
        return;
      }

      let profileRow: { id: string; full_name: string; role: string } | null = null;
      const { data: directProfile, error: directErr } = await supabase!
        .from('profiles')
        .select('id, full_name, role')
        .eq('id', authUser.id)
        .maybeSingle();

      if (!directErr && directProfile) {
        profileRow = directProfile;
      } else {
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
        profileRow?.full_name ||
        meta.full_name ||
        meta.username ||
        authUser.email?.split('@')[0] ||
        'Campaign Studio User';
      const role: UserProfile['role'] = (profileRow?.role as UserProfile['role']) || 'student';

      if (!profileRow && !directErr) {
        await supabase!.from('profiles').insert({
          id: authUser.id,
          full_name: fullName,
          role: 'student',
        });
      }

      const initials =
        fullName
          .split(/\s+/)
          .map((part: string) => part[0])
          .join('')
          .toUpperCase()
          .slice(0, 2) || 'CS';

      const mappedUser: UserProfile = {
        id: authUser.id,
        fullName,
        email: '',
        role,
        avatarInitials: initials,
        avatarColour: role === 'teacher' || role === 'admin' ? '#1E2D45' : '#B85D3B',
      };

      if (!active) return;
      authUserRef.current = mappedUser;
      setState((prev) => ({
        ...prev,
        currentUserId: mappedUser.id,
        users: { ...prev.users, [mappedUser.id]: mappedUser },
      }));

      await syncFullWorkspace(mappedUser);
    };

    loadAuthAndWorkspace();

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        loadAuthAndWorkspace();
      } else {
        authUserRef.current = null;
        setState({ currentUserId: '', users: {}, classes: [], campaigns: [], posts: [] });
      }
    });

    return () => {
      active = false;
      authSub.subscription.unsubscribe();
    };
  }, [syncFullWorkspace]);

  const rawCurrentUser =
    state.users[state.currentUserId] ||
    (isSupabaseConfigured
      ? {
          id: state.currentUserId || 'loading-user',
          fullName: 'Loading...',
          email: '',
          role: 'student' as const,
          avatarInitials: 'CS',
          avatarColour: '#B85D3B',
        }
      : DEMO_USERS['student-maya']);

  const actualUserRole = rawCurrentUser.role;
  const isActuallyTeacher = actualUserRole === 'teacher' || actualUserRole === 'admin';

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
      showToast(next ? 'Switched to Student Preview mode.' : 'Returned to Teacher Hub view.', 'info');
      return next;
    });
  };

  const currentClass = useMemo(() => {
    if (isActuallyTeacher && !teacherPreviewAsStudent) {
      return state.classes.find((c) => c.teacherId === currentUser.id) || state.classes[0];
    }
    return state.classes.find((c) => c.memberIds.includes(currentUser.id)) || state.classes[0];
  }, [state.classes, currentUser.id, isActuallyTeacher, teacherPreviewAsStudent]);

  const activeCampaign = useMemo(() => {
    if (currentUser.role === 'student' && !isActuallyTeacher) {
      const own = state.campaigns.find((c) => c.id === selectedCampaignId && c.ownerId === currentUser.id);
      if (own) return own;
      const firstOwn = state.campaigns.find((c) => c.ownerId === currentUser.id);
      if (firstOwn) return firstOwn;
    }
    const found = state.campaigns.find((c) => c.id === selectedCampaignId) || state.campaigns[0];
    return found || buildFallbackEmptyCampaign(currentUser, currentClass?.id || '');
  }, [state.campaigns, selectedCampaignId, currentUser, isActuallyTeacher, currentClass?.id]);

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
    const updated = { ...updater(activeCampaign), updatedAt: new Date().toISOString() };

    setState((prev) => ({
      ...prev,
      campaigns: prev.campaigns.some((c) => c.id === activeCampaign.id)
        ? prev.campaigns.map((c) => (c.id === activeCampaign.id ? updated : c))
        : [updated, ...prev.campaigns],
      posts: prev.posts.map((p) => {
        if (p.campaignId !== activeCampaign.id) return p;
        return {
          ...p,
          cafeName: updated.cafeProfile.cafeName,
          cafeLogoUrl: updated.cafeProfile.logoUrl,
          cafePrimaryColour: updated.cafeProfile.primaryColour,
        };
      }),
    }));

    if (isSupabaseConfigured && isUuid(updated.id)) {
      persistCampaignToSupabase(updated).catch((err) => {
        console.error('Supabase campaign save failed:', err);
      });
    }
  };

  const createNewCampaign = async (cafeName: string, title: string, websiteUrl: string) => {
    if (isSupabaseConfigured && supabase) {
      if (!currentClass || !isUuid(currentClass.id)) {
        showToast('Please join your class group (Group A or B) with a join code first.', 'error');
        return;
      }
      const created = await createCampaignInSupabase({
        ownerId: currentUser.id,
        ownerName: currentUser.fullName,
        classId: currentClass.id,
        cafeName,
        title,
        websiteUrl,
      });
      if (!created) {
        showToast('Could not save new campaign to database. Check that you joined a class.', 'error');
        return;
      }
      setState((prev) => ({ ...prev, campaigns: [created, ...prev.campaigns] }));
      setSelectedCampaignId(created.id);
      showToast(`Created campaign "${title}" in database!`);
      return;
    }

    const now = new Date().toISOString();
    const id = `camp-${Date.now()}`;
    const newCampaign: Campaign = {
      ...buildFallbackEmptyCampaign(currentUser, currentClass?.id || 'class-btec-b'),
      id,
      title: title.trim(),
      unit15WebsiteLinks: websiteUrl.trim(),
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
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({ ...prev, campaigns: [newCampaign, ...prev.campaigns] }));
    setSelectedCampaignId(id);
    showToast(`Created campaign "${title}" for ${cafeName}`);
  };

  const savePost: AppContextValue['savePost'] = async (postInput) => {
    const now = new Date().toISOString();

    if (isSupabaseConfigured && supabase) {
      if (!isUuid(postInput.campaignId) || !isUuid(postInput.classId)) {
        showToast('Join your Group A or B first so your post can be saved to the class database.', 'error');
        return;
      }

      const payload = {
        campaign_id: postInput.campaignId,
        author_id: currentUser.id,
        class_id: postInput.classId,
        sort_order: postInput.sortOrder || activeCampaignPosts.length + 1,
        platform: postInput.platform,
        format: postInput.format,
        status: postInput.status,
        caption: postInput.caption,
        media_url: postInput.mediaUrl || null,
        media_alt: postInput.mediaAlt || '',
        hashtags: postInput.hashtags,
        keywords: postInput.keywords,
        website_link: postInput.websiteLink || '',
        call_to_action: postInput.callToAction || '',
        intended_audience: postInput.intendedAudience || '',
        planned_at: new Date(postInput.plannedAt).toISOString(),
        business_purpose: postInput.businessPurpose,
        poll_question: postInput.pollQuestion || null,
        poll_options: postInput.pollOptions || [],
        updated_at: now,
      };

      if (postInput.id && isUuid(postInput.id)) {
        const { error } = await supabase.from('posts').update(payload).eq('id', postInput.id);
        if (error) {
          showToast(`Could not update post: ${error.message}`, 'error');
          return;
        }
        setState((prev) => ({
          ...prev,
          posts: prev.posts.map((p) => (p.id === postInput.id ? { ...p, ...postInput, updatedAt: now } : p)),
        }));
      } else {
        const { data: inserted, error } = await supabase
          .from('posts')
          .insert(payload)
          .select('id, created_at, updated_at')
          .single();
        if (error || !inserted) {
          showToast(`Could not save post: ${error?.message || 'Unknown error'}`, 'error');
          return;
        }
        const created: CampaignPost = {
          ...postInput,
          id: inserted.id,
          sortOrder: payload.sort_order,
          likedByUserIds: [],
          comments: [],
          peerFeedback: [],
          isHiddenByTeacher: false,
          createdAt: inserted.created_at,
          updatedAt: inserted.updated_at,
        };
        setState((prev) => ({ ...prev, posts: [...prev.posts, created] }));
      }
      showToast(
        postInput.status === 'published'
          ? 'Post published to your live Class Feed!'
          : 'Planned post saved to database.',
      );
      return;
    }

    // Demo Mode fallback
    setState((prev) => {
      if (postInput.id) {
        return {
          ...prev,
          posts: prev.posts.map((p) => (p.id === postInput.id ? { ...p, ...postInput, updatedAt: now } : p)),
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

  const deletePost = async (postId: string) => {
    if (isSupabaseConfigured && supabase && isUuid(postId)) {
      const { error } = await supabase.from('posts').delete().eq('id', postId);
      if (error) {
        showToast(`Could not delete post: ${error.message}`, 'error');
        return;
      }
    }
    setState((prev) => ({ ...prev, posts: prev.posts.filter((p) => p.id !== postId) }));
    showToast('Post removed from content planner.', 'info');
  };

  const reorderPost = async (postId: string, direction: 'up' | 'down') => {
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

    if (isSupabaseConfigured && supabase && isUuid(a.id) && isUuid(b.id)) {
      await Promise.all([
        supabase.from('posts').update({ sort_order: b.sortOrder }).eq('id', a.id),
        supabase.from('posts').update({ sort_order: a.sortOrder }).eq('id', b.id),
      ]);
    }
  };

  const toggleLikePost = async (postId: string) => {
    const target = state.posts.find((p) => p.id === postId);
    if (!target) return;
    const already = target.likedByUserIds.includes(currentUser.id);

    // Optimistic update
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id !== postId
          ? p
          : {
              ...p,
              likedByUserIds: already
                ? p.likedByUserIds.filter((id) => id !== currentUser.id)
                : [...p.likedByUserIds, currentUser.id],
            },
      ),
    }));

    if (isSupabaseConfigured && supabase && isUuid(postId)) {
      if (already) {
        await supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', currentUser.id);
      } else {
        await supabase
          .from('post_likes')
          .upsert({ post_id: postId, user_id: currentUser.id }, { onConflict: 'post_id,user_id' });
      }
    }
  };

  const addComment = async (postId: string, body: string) => {
    const trimmed = body.trim();
    if (!trimmed) return;

    if (isSupabaseConfigured && supabase && isUuid(postId)) {
      const { data, error } = await supabase
        .from('post_comments')
        .insert({
          post_id: postId,
          author_id: currentUser.id,
          body: trimmed,
        })
        .select('id, created_at')
        .single();

      if (error || !data) {
        showToast(`Could not post comment: ${error?.message || 'Error'}`, 'error');
        return;
      }

      setState((prev) => ({
        ...prev,
        posts: prev.posts.map((p) =>
          p.id === postId
            ? {
                ...p,
                comments: [
                  ...p.comments,
                  {
                    id: data.id,
                    postId,
                    authorId: currentUser.id,
                    authorName: currentUser.fullName,
                    authorRole: currentUser.role,
                    body: trimmed,
                    createdAt: data.created_at,
                    isReported: false,
                    isHiddenByTeacher: false,
                  },
                ],
              }
            : p,
        ),
      }));
      showToast('Comment added to class feed.');
      return;
    }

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

  const reportComment = async (postId: string, commentId: string, reason: string) => {
    const cleanReason = reason.trim() || 'Reported for teacher review';
    if (isSupabaseConfigured && supabase && isUuid(commentId)) {
      const { error } = await supabase
        .from('post_comments')
        .update({ is_reported: true, report_reason: cleanReason })
        .eq('id', commentId);
      if (error) {
        showToast(`Could not report comment: ${error.message}`, 'error');
        return;
      }
    }

    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: p.comments.map((c) =>
                c.id === commentId ? { ...c, isReported: true, reportReason: cleanReason } : c,
              ),
            }
          : p,
      ),
    }));
    showToast('Comment flagged for your teacher to review.', 'info');
  };

  const votePoll = async (postId: string, optionIndex: number) => {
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

    if (isSupabaseConfigured && supabase && isUuid(postId)) {
      await supabase
        .from('poll_votes')
        .upsert(
          { post_id: postId, user_id: currentUser.id, option_index: optionIndex },
          { onConflict: 'post_id,user_id' },
        );
    }
    showToast('Vote recorded on simulated poll.');
  };

  const addPeerFeedback: AppContextValue['addPeerFeedback'] = async (postId, feedback) => {
    const targetPost = state.posts.find((p) => p.id === postId);
    if (!targetPost) return;

    if (isSupabaseConfigured && supabase && isUuid(postId) && isUuid(targetPost.campaignId)) {
      const { data, error } = await supabase
        .from('peer_feedback')
        .insert({
          post_id: postId,
          campaign_id: targetPost.campaignId,
          reviewer_id: currentUser.id,
          suits_audience: feedback.suitsAudience,
          suits_objective: feedback.suitsObjective,
          strength_note: feedback.strengthNote,
          suggestion_note: feedback.suggestionNote,
        })
        .select('id, created_at')
        .single();

      if (error || !data) {
        showToast(`Could not save peer feedback: ${error?.message || 'Error'}`, 'error');
        return;
      }

      const item: PeerFeedbackItem = {
        ...feedback,
        id: data.id,
        postId,
        campaignId: targetPost.campaignId,
        reviewerId: currentUser.id,
        reviewerName: currentUser.fullName,
        createdAt: data.created_at,
        isHiddenByTeacher: false,
      };
      setState((prev) => ({
        ...prev,
        posts: prev.posts.map((p) =>
          p.id === postId ? { ...p, peerFeedback: [item, ...p.peerFeedback] } : p,
        ),
      }));
      showToast('Structured peer feedback saved to database!');
      return;
    }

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

  const addAiFeedback = async (item: AiFeedbackItem) => {
    let savedItem = item;
    if (isSupabaseConfigured && supabase && isUuid(activeCampaign.id)) {
      const { data } = await supabase
        .from('ai_feedback')
        .insert({
          campaign_id: activeCampaign.id,
          post_id: item.postId && isUuid(item.postId) ? item.postId : null,
          source_mode: item.sourceMode,
          criterion_tag: item.criterionTag,
          focus_area: item.focusArea,
          strengths: item.strengths,
          gaps_or_issues: item.gapsOrIssues,
          alignment_explanation: item.alignmentExplanation,
          improvements: item.improvements,
          reflective_question: item.reflectiveQuestion,
          legal_ethical_note: item.legalEthicalNote,
          student_decision: item.studentDecision,
          student_explanation: item.studentExplanation,
        })
        .select('id, created_at, updated_at')
        .single();
      if (data) {
        savedItem = { ...item, id: data.id, createdAt: data.created_at, updatedAt: data.updated_at };
      }
    }

    setState((prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) =>
        c.id === activeCampaign.id ? { ...c, aiFeedback: [savedItem, ...c.aiFeedback] } : c,
      ),
    }));
  };

  const updateAiDecision = async (
    feedbackId: string,
    decision: AiDecisionStatus,
    explanation: string,
  ) => {
    const now = new Date().toISOString();
    if (isSupabaseConfigured && supabase && isUuid(feedbackId)) {
      await supabase
        .from('ai_feedback')
        .update({
          student_decision: decision,
          student_explanation: explanation,
          updated_at: now,
        })
        .eq('id', feedbackId);
    }

    setState((prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) =>
        c.id === activeCampaign.id
          ? {
              ...c,
              aiFeedback: c.aiFeedback.map((f) =>
                f.id === feedbackId
                  ? { ...f, studentDecision: decision, studentExplanation: explanation, updatedAt: now }
                  : f,
              ),
            }
          : c,
      ),
    }));
    showToast('Decision saved to your Unit 8 evidence log.');
  };

  const saveCampaignVersion = async (stageLabel: CampaignVersionStage, summaryOfChanges: string) => {
    const campAnalytics = activeCampaignPosts
      .filter((p) => p.status === 'published')
      .map((p) => analyticsByPost[p.id])
      .filter(Boolean);
    const totals = aggregateCampaignMetrics(campAnalytics);
    const nextNum = activeCampaign.versions.length + 1;
    const summary = summaryOfChanges.trim() || `Saved snapshot at stage: ${stageLabel}`;
    const snapshotSummary = {
      title: activeCampaign.title,
      primaryObjective: activeCampaign.primaryObjective,
      platforms: activeCampaign.platforms.map((p) => p.platform),
      postCount: activeCampaignPosts.length,
      publishedCount: activeCampaignPosts.filter((p) => p.status === 'published').length,
      keywordCount: activeCampaign.keywords.length,
    };
    const simulatedTotals = {
      estimatedReach: totals.estimatedReach,
      estimatedViews: totals.estimatedViews,
      totalInteractions: totals.totalInteractions,
      websiteClicks: totals.websiteClicks,
      avgEngagementRate: totals.avgEngagementRate,
    };

    let versionId = `ver-${Date.now()}`;
    let createdAt = new Date().toISOString();

    if (isSupabaseConfigured && supabase && isUuid(activeCampaign.id)) {
      const { data } = await supabase
        .from('campaign_versions')
        .insert({
          campaign_id: activeCampaign.id,
          version_number: nextNum,
          stage_label: stageLabel,
          summary_of_changes: summary,
          snapshot: snapshotSummary,
          simulated_totals: simulatedTotals,
        })
        .select('id, created_at')
        .single();
      if (data) {
        versionId = data.id;
        createdAt = data.created_at;
      }
      await supabase
        .from('campaigns')
        .update({ current_version_label: stageLabel, updated_at: createdAt })
        .eq('id', activeCampaign.id);
    }

    setState((prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) =>
        c.id === activeCampaign.id
          ? {
              ...c,
              currentVersionLabel: stageLabel,
              versions: [
                ...c.versions,
                {
                  id: versionId,
                  campaignId: c.id,
                  versionNumber: nextNum,
                  stageLabel,
                  summaryOfChanges: summary,
                  createdAt,
                  snapshotSummary,
                  simulatedTotals,
                },
              ],
            }
          : c,
      ),
    }));
    showToast(`Saved Version ${nextNum} (${stageLabel}).`);
  };

  const logReportExport = async (format: 'docx' | 'pdf') => {
    let reportId = `rep-${Date.now()}`;
    let generatedAt = new Date().toISOString();

    if (isSupabaseConfigured && supabase && isUuid(activeCampaign.id)) {
      const { data } = await supabase
        .from('report_records')
        .insert({
          campaign_id: activeCampaign.id,
          student_id: currentUser.id,
          format,
          version_label: activeCampaign.currentVersionLabel,
        })
        .select('id, generated_at')
        .single();
      if (data) {
        reportId = data.id;
        generatedAt = data.generated_at;
      }
    }

    setState((prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) =>
        c.id === activeCampaign.id
          ? {
              ...c,
              reports: [
                {
                  id: reportId,
                  campaignId: c.id,
                  studentId: currentUser.id,
                  studentName: currentUser.fullName,
                  format,
                  versionLabel: c.currentVersionLabel,
                  generatedAt,
                },
                ...c.reports,
              ],
            }
          : c,
      ),
    }));
  };

  const createClass = async (
    name: string,
    academicYear: string,
    customJoinCode?: string,
  ): Promise<Classroom | null> => {
    const cleanName = name.trim();
    const cleanYear = academicYear.trim() || '2026/27';
    const joinCode = customJoinCode?.trim().toUpperCase().replace(/\s+/g, '-') || generateJoinCode();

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
        await syncFullWorkspace();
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

  const assignStudentToClass = async (studentId: string, classId: string) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('class_memberships')
        .upsert({ class_id: classId, user_id: studentId }, { onConflict: 'class_id,user_id' });
      if (error) {
        showToast(`Could not assign student: ${error.message}`, 'error');
        return;
      }
      await syncFullWorkspace();
      showToast('Student assigned to group in database!');
      return;
    }

    setState((prev) => ({
      ...prev,
      classes: prev.classes.map((c) =>
        c.id === classId ? { ...c, memberIds: Array.from(new Set([...c.memberIds, studentId])) } : c,
      ),
    }));
    showToast('Student assigned to group!');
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
      await syncFullWorkspace();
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
      await syncFullWorkspace();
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

  const toggleModeratePost = async (postId: string, hide: boolean, note?: string) => {
    if (isSupabaseConfigured && supabase && isUuid(postId)) {
      const { error } = await supabase
        .from('posts')
        .update({ is_hidden_by_teacher: hide, moderation_note: note || null })
        .eq('id', postId);
      if (error) {
        showToast(`Could not update moderation: ${error.message}`, 'error');
        return;
      }
    }

    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId ? { ...p, isHiddenByTeacher: hide, moderationNote: note || p.moderationNote } : p,
      ),
    }));
    showToast(hide ? 'Post hidden from class feed.' : 'Post restored to class feed.', 'info');
  };

  const toggleModerateComment = async (postId: string, commentId: string, hide: boolean) => {
    if (isSupabaseConfigured && supabase && isUuid(commentId)) {
      const { error } = await supabase
        .from('post_comments')
        .update({ is_hidden_by_teacher: hide, is_reported: hide ? false : undefined })
        .eq('id', commentId);
      if (error) {
        showToast(`Could not moderate comment: ${error.message}`, 'error');
        return;
      }
    }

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

  const dismissCommentReport = async (postId: string, commentId: string) => {
    if (isSupabaseConfigured && supabase && isUuid(commentId)) {
      await supabase
        .from('post_comments')
        .update({ is_reported: false, report_reason: null })
        .eq('id', commentId);
    }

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

  const toggleModeratePeerFeedback = async (postId: string, feedbackId: string, hide: boolean) => {
    if (isSupabaseConfigured && supabase && isUuid(feedbackId)) {
      await supabase
        .from('peer_feedback')
        .update({ is_hidden_by_teacher: hide })
        .eq('id', feedbackId);
    }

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
        isSyncingData,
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
        assignStudentToClass,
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
