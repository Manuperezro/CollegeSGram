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
  FileDown,
  FlaskConical,
  GitBranch,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareHeart,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { AppTab } from '../types/campaign';
import { useApp } from '../lib/store';

interface LayoutShellProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  children: React.ReactNode;
}

interface NavItem {
  id: AppTab;
  label: string;
  icon: React.FC<{ className?: string }>;
  badge?: string;
}

export const LayoutShell: React.FC<LayoutShellProps> = ({ activeTab, onSelectTab, children }) => {
  const {
    isSupabaseMode,
    currentUser,
    actualUserRole,
    teacherPreviewAsStudent,
    toggleTeacherStudentView,
    users,
    currentClass,
    activeCampaign,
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

  const studentNav: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'setup', label: 'Café & Objectives', icon: Store },
    { id: 'plan', label: 'Campaign Plan', icon: ClipboardList },
    { id: 'planner', label: 'Content Planner', icon: CalendarDays },
    { id: 'feed', label: 'Class Feed', icon: MessageSquareHeart, badge: 'Sim' },
    { id: 'analytics', label: 'Analytics & SEO', icon: BarChart3 },
    { id: 'coach', label: 'AI Campaign Coach', icon: Sparkles },
    { id: 'versions', label: 'Versions & Reflection', icon: GitBranch },
    { id: 'report', label: 'Evidence Report', icon: FileDown },
    { id: 'guide', label: 'Student Tutorial', icon: BookOpen, badge: 'Help' },
  ];

  const teacherNav: NavItem[] = [
    { id: 'teacher', label: 'Teacher Hub', icon: GraduationCap },
    { id: 'feed', label: 'Moderate Class Feed', icon: ShieldCheck },
    { id: 'dashboard', label: 'Inspect Campaign', icon: LayoutDashboard },
    { id: 'analytics', label: 'Campaign Analytics', icon: BarChart3 },
    { id: 'report', label: 'Student Evidence', icon: BookOpenCheck },
    { id: 'guide', label: 'Teacher & Student Guide', icon: BookOpen, badge: 'Help' },
  ];

  const navItems = isTeacher ? teacherNav : studentNav;

  const handleNavClick = (tab: AppTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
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

  const sidebarContent = (
    <div className="flex h-full flex-col overflow-hidden bg-[#1E2D45] text-[#FAF7F2]">
      {/* Brand header */}
      <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-4">
        <button
          type="button"
          onClick={() => handleNavClick(isTeacher ? 'teacher' : 'dashboard')}
          className="flex items-center gap-3 text-left"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#B85D3B] text-white shadow-sm">
            <Coffee className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <span className="font-display block text-lg font-bold leading-tight tracking-tight text-white">
              Campaign Studio
            </span>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-[#E6C7B3]">
              Unit 8 Simulator
            </span>
          </div>
        </button>
        <button
          type="button"
          className="rounded-lg p-1.5 text-white/75 hover:bg-white/10 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Active café or class card */}
      <div className="mx-3 mt-3 shrink-0 rounded-xl border border-white/10 bg-white/5 p-3">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#E6C7B3]">
          <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Classroom Simulation</span>
        </div>
        <p className="mt-1 truncate text-sm font-semibold text-white">
          {isTeacher ? currentClass?.name || 'All Classes' : activeCampaign.cafeProfile.cafeName}
        </p>
        <p className="truncate text-xs text-white/70">
          {currentClass ? `${currentClass.name} • Code: ${currentClass.joinCode}` : 'No group joined'}
        </p>
      </div>

      {/* Primary scrollable nav */}
      <nav className="mt-3 flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Main navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                active
                  ? 'bg-[#B85D3B] text-white shadow-sm'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </span>
              {item.badge && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                    active ? 'bg-white/20 text-white' : 'bg-white/10 text-[#E6C7B3]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Compact bottom footer */}
      {!isTeacher && (
        <div className="shrink-0 border-t border-white/10 p-3">
          <button
            type="button"
            onClick={() => {
              setJoinFeedback(null);
              setJoinModalOpen(true);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15"
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Join a Group with Code</span>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2C1E18] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-72 lg:shrink-0">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw]">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Context Banner — Always visible user & Sign Out controls at top right */}
        <header className="sticky top-0 z-30 border-b border-[#E6DCD2] bg-[#FAF7F2]/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg border border-[#E6DCD2] bg-white p-2 text-[#2C1E18] hover:bg-[#F3ECE4] lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B85D3B]/30 bg-[#B85D3B]/10 px-3 py-1 text-xs font-semibold text-[#8F4326]">
                  <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Classroom Simulation Only</span>
                  <span className="sm:hidden">Simulation</span>
                </span>
                {!isSupabaseMode ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-700/25 bg-amber-100/80 px-2.5 py-1 text-xs font-semibold text-amber-950">
                    Demo Mode
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700/25 bg-emerald-100/80 px-2.5 py-1 text-xs font-semibold text-emerald-950">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span className="hidden md:inline">Supabase Connected</span>
                  </span>
                )}
              </div>
            </div>

            {/* Right side: Account controls pinned at top */}
            <div className="flex items-center gap-2.5">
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
                    className="rounded-xl border border-[#D8CBBF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#2C1E18]"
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
                    className="inline-flex items-center gap-1 rounded-xl border border-[#D8CBBF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#5F5048] hover:bg-[#F3ECE4]"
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
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        teacherPreviewAsStudent
                          ? 'border-[#B85D3B] bg-[#B85D3B] text-white hover:bg-[#9E4C2D]'
                          : 'border-[#1E2D45]/30 bg-white text-[#1E2D45] hover:border-[#B85D3B]'
                      }`}
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{teacherPreviewAsStudent ? 'Back to Teacher View' : 'Student View'}</span>
                    </button>
                  )}
                  <div className="flex items-center gap-2 rounded-full border border-[#E6DCD2] bg-white py-1 pl-1.5 pr-3">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                      style={{ backgroundColor: currentUser.avatarColour }}
                    >
                      {currentUser.avatarInitials}
                    </span>
                    <div className="leading-tight">
                      <span className="block max-w-[130px] truncate text-xs font-bold text-[#2C1E18]">
                        {currentUser.fullName}
                      </span>
                      <span className="block text-[10px] font-semibold capitalize text-[#5F5048]">
                        {teacherPreviewAsStudent ? 'Teacher (Student Preview)' : currentUser.role}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => signOutSupabase()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E2D45] px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#B85D3B]"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page body */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>

      {/* Join Class Modal */}
      {joinModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="join-class-heading"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 id="join-class-heading" className="font-display text-xl font-bold text-[#2C1E18]">
                  Join a Group
                </h2>
                <p className="mt-1 text-sm text-[#5F5048]">
                  Enter the join code given by your teacher (for example <code className="rounded bg-[#F3ECE4] px-1.5 py-0.5 font-semibold">GROUP-A-26</code> or <code className="rounded bg-[#F3ECE4] px-1.5 py-0.5 font-semibold">GROUP-B-26</code>).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setJoinModalOpen(false)}
                className="rounded-lg p-1 text-[#5F5048] hover:bg-[#F3ECE4]"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleJoinSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="class-join-code" className="block text-sm font-semibold text-[#2C1E18]">
                  Class Join Code
                </label>
                <input
                  id="class-join-code"
                  type="text"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value)}
                  placeholder="e.g. BTEC-U8-26"
                  className="mt-1.5 w-full rounded-xl border border-[#D8CBBF] bg-[#FAF7F2] px-3.5 py-2.5 text-sm font-semibold uppercase tracking-wider text-[#2C1E18]"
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
                  className="rounded-xl border border-[#D8CBBF] px-4 py-2 text-sm font-semibold text-[#2C1E18] hover:bg-[#F3ECE4]"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#B85D3B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9E4C2D]"
                >
                  Join Class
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
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${
            toast.tone === 'error'
              ? 'bg-red-700'
              : toast.tone === 'info'
                ? 'bg-[#1E2D45]'
                : 'bg-[#3D6B52]'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
};
