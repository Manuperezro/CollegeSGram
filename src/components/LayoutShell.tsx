import React, { useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Coffee,
  Compass,
  FileDown,
  FlaskConical,
  GitBranch,
  GraduationCap,
  Home,
  KeyRound,
  LogOut,
  Menu,
  PlayCircle,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { AppTab } from '../types/campaign';
import { resolveAssetUrl } from '../lib/constants';
import { useApp } from '../lib/store';

interface LayoutShellProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenTour?: () => void;
  children: React.ReactNode;
}

interface NavItem {
  id: AppTab;
  label: string;
  mobileLabel?: string;
  icon: React.FC<{ className?: string }>;
  badge?: string;
}

export const LayoutShell: React.FC<LayoutShellProps> = ({
  activeTab,
  onSelectTab,
  onOpenTour,
  children,
}) => {
  const {
    isSupabaseMode,
    currentUser,
    actualUserRole,
    teacherPreviewAsStudent,
    toggleTeacherStudentView,
    users,
    currentClass,
    activeCampaign,
    classFeedPosts,
    switchDemoUser,
    joinClassByCode,
    resetDemoWorkspace,
    signOutSupabase,
    toast,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinFeedback, setJoinFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const isTeacher = currentUser.role === 'teacher' || currentUser.role === 'admin';

  // Clean social-app primary navigation for students
  const studentPrimaryNav: NavItem[] = [
    { id: 'dashboard', label: 'Home', mobileLabel: 'Home', icon: Home },
    {
      id: 'feed',
      label: 'Class Feed',
      mobileLabel: 'Feed',
      icon: Compass,
      badge: classFeedPosts.length > 0 ? String(classFeedPosts.length) : undefined,
    },
    { id: 'plan', label: 'My Campaign', mobileLabel: 'Campaign', icon: ClipboardList },
    { id: 'planner', label: 'Content Planner', mobileLabel: 'Planner', icon: CalendarDays },
    { id: 'analytics', label: 'Analytics', mobileLabel: 'Stats', icon: BarChart3 },
    { id: 'report', label: 'Evidence Report', mobileLabel: 'Report', icon: FileDown },
    { id: 'setup', label: 'Café Profile', mobileLabel: 'Profile', icon: Store },
  ];

  // Secondary learning tools (kept 1-click accessible without cluttering the main list)
  const studentToolsNav: NavItem[] = [
    { id: 'coach', label: 'AI Campaign Coach', icon: Sparkles },
    { id: 'versions', label: 'Versions & Reflection', icon: GitBranch },
    { id: 'guide', label: 'Student Guide', icon: BookOpen },
  ];

  const teacherPrimaryNav: NavItem[] = [
    { id: 'teacher', label: 'Teacher Hub', mobileLabel: 'Hub', icon: GraduationCap },
    {
      id: 'feed',
      label: 'Class Feed',
      mobileLabel: 'Feed',
      icon: ShieldCheck,
      badge: classFeedPosts.length > 0 ? String(classFeedPosts.length) : undefined,
    },
    { id: 'dashboard', label: 'Inspect Campaign', mobileLabel: 'Campaign', icon: Home },
    { id: 'analytics', label: 'Analytics', mobileLabel: 'Stats', icon: BarChart3 },
    { id: 'report', label: 'Student Evidence', mobileLabel: 'Evidence', icon: BookOpenCheck },
  ];

  const teacherToolsNav: NavItem[] = [
    { id: 'guide', label: 'Teacher & Student Guide', icon: BookOpen },
  ];

  const primaryNav = isTeacher ? teacherPrimaryNav : studentPrimaryNav;
  const toolsNav = isTeacher ? teacherToolsNav : studentToolsNav;

  // Compact 5-item bottom bar for mobile viewports
  const mobileBottomNav: NavItem[] = isTeacher
    ? teacherPrimaryNav.slice(0, 5)
    : [
        studentPrimaryNav[0], // Home
        studentPrimaryNav[1], // Class Feed
        studentPrimaryNav[3], // Planner
        studentPrimaryNav[4], // Analytics
        studentPrimaryNav[6], // Café Profile
      ];

  const handleNavClick = (tab: AppTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) {
      setJoinFeedback({ ok: false, message: 'Please enter a group join code.' });
      return;
    }
    const result = await joinClassByCode(joinCodeInput);
    setJoinFeedback(result);
    if (result.ok) {
      setJoinCodeInput('');
    }
  };

  const renderNavButton = (item: NavItem) => {
    const Icon = item.icon;
    const active = activeTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleNavClick(item.id)}
        aria-current={active ? 'page' : undefined}
        className={`group flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-[14px] font-semibold transition ${
          active
            ? 'btn-brand-gradient shadow-sm'
            : 'text-[#443C38] hover:bg-[#FFF2EA] hover:text-[#262626]'
        }`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <Icon
            className={`h-[18px] w-[18px] shrink-0 ${
              active ? 'text-white' : 'text-[#7A6F69] group-hover:text-[#C13584]'
            }`}
            aria-hidden="true"
          />
          <span className="truncate">{item.label}</span>
        </span>
        {item.badge && (
          <span
            className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-bold ${
              active ? 'bg-white/25 text-white' : 'bg-[#FDEBF3] text-[#C13584]'
            }`}
          >
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col overflow-hidden border-r border-[#EFE2D9] bg-white text-[#262626]">
      {/* Brand header */}
      <div className="flex shrink-0 items-center justify-between px-5 py-5">
        <button
          type="button"
          onClick={() => handleNavClick(isTeacher ? 'teacher' : 'dashboard')}
          className="flex items-center gap-3 text-left"
        >
          <div className="bg-brand-gradient flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-sm">
            <Coffee className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <span className="font-display block text-[19px] font-bold leading-tight text-[#262626]">
              Campaign Studio
            </span>
            <span className="block text-[11px] font-semibold tracking-wide text-[#C13584]">
              Café Marketing Simulator
            </span>
          </div>
        </button>
        <button
          type="button"
          className="rounded-xl p-2 text-[#62524A] hover:bg-[#F5EFE7] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary & Tools Navigation (scrollable) */}
      <div className="flex-1 overflow-y-auto px-3 pb-4">
        <nav className="space-y-1" aria-label="Main navigation">
          {primaryNav.map(renderNavButton)}
        </nav>

        <div className="mt-5 border-t border-[#EFE7DF] pt-4">
          <p className="px-3.5 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8C7B71]">
            Learning Tools
          </p>
          <nav className="space-y-1" aria-label="Learning tools navigation">
            {toolsNav.map(renderNavButton)}
          </nav>
        </div>
      </div>

      {/* Bottom Active Profile / Class Card */}
      <div className="shrink-0 border-t border-[#EFE2D9] bg-[#FFF9F5] p-3.5 space-y-2.5">
        <button
          type="button"
          onClick={() => handleNavClick(isTeacher ? 'teacher' : 'setup')}
          className="flex w-full items-center gap-3 rounded-2xl border border-[#EFE2D9] bg-white p-2.5 text-left hover:border-[#E1306C]/50"
        >
          {!isTeacher ? (
            <span className="ring-brand-gradient shrink-0 rounded-full">
              <img
                src={resolveAssetUrl(activeCampaign.cafeProfile.logoUrl)}
                alt={`${activeCampaign.cafeProfile.cafeName} avatar`}
                className="h-8 w-8 rounded-full border-2 border-white bg-white object-cover"
              />
            </span>
          ) : (
            <span className="bg-brand-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white">
              {currentUser.avatarInitials}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-[#262626]">
              {isTeacher ? currentUser.fullName : activeCampaign.cafeProfile.cafeName}
            </p>
            <p className="truncate text-[11px] text-[#665D58]">
              {currentClass ? `${currentClass.name} · ${currentClass.joinCode}` : 'No group joined'}
            </p>
          </div>
        </button>

        {!isTeacher && (
          <button
            type="button"
            onClick={() => {
              setJoinFeedback(null);
              setJoinModalOpen(true);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#EFE2D9] bg-white px-3 py-2 text-xs font-semibold text-[#262626] hover:border-[#C13584] hover:text-[#C13584]"
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Join Group with Code</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FFF9F5] text-[#262626] lg:flex">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-64 lg:shrink-0">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-out Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-[#241914]/45 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw]">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Sticky Top Bar */}
        <header className="sticky top-0 z-30 border-b border-[#E7DDD3] bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E7DDD3] bg-white text-[#241914] hover:bg-[#F5EFE7] lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>

              {/* Mobile brand mark */}
              <button
                type="button"
                onClick={() => handleNavClick(isTeacher ? 'teacher' : 'dashboard')}
                className="flex items-center gap-2 lg:hidden"
              >
                <span className="bg-brand-gradient flex h-8 w-8 items-center justify-center rounded-xl text-white">
                  <Coffee className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="font-display text-base font-bold text-[#262626]">Campaign Studio</span>
              </button>

              {/* Simulation & mode pills */}
              <div className="hidden items-center gap-2 sm:flex">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E1306C]/25 bg-[#FDEBF3]/70 px-3 py-1 text-xs font-semibold text-[#9E245B]">
                  <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                  Classroom Simulation
                </span>
                {!isSupabaseMode ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-700/20 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900">
                    Demo Preview
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700/20 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-900">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span className="hidden md:inline">Supabase Connected</span>
                  </span>
                )}
              </div>
            </div>

            {/* Right side account & role controls */}
            <div className="flex shrink-0 items-center gap-2">
              {!isTeacher && onOpenTour && (
                <button
                  type="button"
                  onClick={onOpenTour}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E1306C]/30 bg-[#FDEBF3] px-2.5 py-1.5 text-xs font-semibold text-[#9E245B] hover:bg-[#FDEBF3]/80"
                  title="Open dynamic step-by-step student tutorial"
                >
                  <PlayCircle className="h-3.5 w-3.5 text-[#C13584]" aria-hidden="true" />
                  <span className="hidden sm:inline">Guided Tour</span>
                </button>
              )}
              {!isSupabaseMode ? (
                <div className="flex items-center gap-1.5">
                  <label htmlFor="top-demo-user-select" className="sr-only">
                    Switch demo account
                  </label>
                  <select
                    id="top-demo-user-select"
                    value={currentUser.id}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      switchDemoUser(nextId);
                      const nextRole = users[nextId]?.role;
                      onSelectTab(nextRole === 'teacher' || nextRole === 'admin' ? 'teacher' : 'dashboard');
                    }}
                    className="max-w-[165px] rounded-xl border border-[#E7DDD3] bg-[#F9F6F1] px-2.5 py-1.5 text-xs font-semibold text-[#241914] sm:max-w-none"
                  >
                    {Object.values(users).map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.fullName} ({u.role === 'teacher' ? 'Teacher' : 'Student'})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={resetDemoWorkspace}
                    title="Reset sample data"
                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-[#E7DDD3] bg-white px-2.5 text-xs font-semibold text-[#62524A] hover:bg-[#F5EFE7]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Reset</span>
                  </button>
                </div>
              ) : (
                <>
                  {(actualUserRole === 'teacher' || actualUserRole === 'admin') && (
                    <button
                      type="button"
                      onClick={() => {
                        toggleTeacherStudentView();
                        onSelectTab(teacherPreviewAsStudent ? 'teacher' : 'dashboard');
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                        teacherPreviewAsStudent
                          ? 'btn-brand-gradient border-transparent'
                          : 'border-[#EFE2D9] bg-white text-[#262626] hover:border-[#C13584]'
                      }`}
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">
                        {teacherPreviewAsStudent ? 'Back to Teacher View' : 'Student View'}
                      </span>
                    </button>
                  )}

                  <div className="hidden items-center gap-2 rounded-full border border-[#E7DDD3] bg-[#F9F6F1] py-1 pl-1.5 pr-3 sm:flex">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                      style={{ backgroundColor: currentUser.avatarColour }}
                    >
                      {currentUser.avatarInitials}
                    </span>
                    <div className="leading-tight">
                      <span className="block max-w-[120px] truncate text-xs font-bold text-[#241914]">
                        {currentUser.fullName}
                      </span>
                      <span className="block text-[10px] font-semibold capitalize text-[#62524A]">
                        {teacherPreviewAsStudent ? 'Student Preview' : currentUser.role}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => signOutSupabase()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#262626] px-3 py-2 text-xs font-semibold text-white hover:bg-[#C13584]"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Body (extra bottom clearance on mobile for bottom nav) */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E7DDD3] bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] pt-1.5 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {mobileBottomNav.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-semibold ${
                  active ? 'text-[#C13584]' : 'text-[#665D58] hover:text-[#262626]'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} aria-hidden="true" />
                <span className="truncate">{item.mobileLabel || item.label}</span>
                {active && (
                  <span className="bg-brand-gradient absolute bottom-0.5 h-1 w-7 rounded-full" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Join Group Modal */}
      {joinModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#241914]/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="join-class-heading"
        >
          <div className="w-full max-w-md rounded-3xl border border-[#E7DDD3] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 id="join-class-heading" className="font-display text-xl font-bold text-[#241914]">
                  Join a Group
                </h2>
                <p className="mt-1 text-sm text-[#62524A]">
                  Enter the join code given by your teacher (for example{' '}
                  <code className="rounded bg-[#F5EFE7] px-1.5 py-0.5 font-semibold text-[#241914]">GROUP-A-26</code>{' '}
                  or{' '}
                  <code className="rounded bg-[#F5EFE7] px-1.5 py-0.5 font-semibold text-[#241914]">GROUP-B-26</code>).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setJoinModalOpen(false)}
                className="rounded-xl p-1.5 text-[#62524A] hover:bg-[#F5EFE7]"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleJoinSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="class-join-code" className="block text-sm font-semibold text-[#241914]">
                  Group Join Code
                </label>
                <input
                  id="class-join-code"
                  type="text"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value)}
                  placeholder="e.g. GROUP-A-26"
                  className="mt-1.5 w-full rounded-xl border border-[#DDD0C4] bg-[#F9F6F1] px-3.5 py-2.5 text-sm font-semibold uppercase tracking-wider text-[#241914]"
                />
              </div>

              {joinFeedback && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-sm ${
                    joinFeedback.ok
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-red-200 bg-red-50 text-red-900'
                  }`}
                >
                  {joinFeedback.message}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setJoinModalOpen(false)}
                  className="rounded-xl border border-[#DDD0C4] px-4 py-2 text-sm font-semibold text-[#241914] hover:bg-[#F5EFE7]"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="btn-brand-gradient rounded-xl px-4 py-2 text-sm font-semibold"
                >
                  Join Group
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Live Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-20 right-4 z-50 flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-semibold text-white shadow-lg lg:bottom-6 lg:right-6 ${
            toast.tone === 'error'
              ? 'bg-red-700'
              : toast.tone === 'info'
                ? 'bg-[#241914]'
                : 'bg-[#38664E]'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
};
