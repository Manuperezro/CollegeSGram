import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  BookOpen,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Flag,
  GraduationCap,
  Info,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { AppTab } from '../types/campaign';
import { useApp } from '../lib/store';
import {
  computeCriteriaEvidenceReadiness,
  computeStageProgress,
  MIN_REQUIRED_POSTS,
} from '../lib/progressUtils';
import { aggregateCampaignMetrics } from '../lib/simulationEngine';
import { StudentWorkInspector } from './StudentWorkInspector';

interface TeacherHubViewProps {
  onInspectCampaign: (tab: AppTab) => void;
}

export const TeacherHubView: React.FC<TeacherHubViewProps> = ({ onInspectCampaign }) => {
  const {
    isSupabaseMode,
    users,
    classes,
    campaigns,
    posts,
    analyticsByPost,
    createClass,
    deleteClass,
    assignStudentToClass,
    moveStudentToClass,
    removeStudentFromClass,
    refreshClasses,
    setActiveCampaignId,
    toggleModeratePost,
    toggleModerateComment,
    dismissCommentReport,
    toggleModeratePeerFeedback,
    showToast,
  } = useApp();

  const [selectedClassId, setSelectedClassId] = useState<string>(classes[0]?.id || '');
  const [newClassName, setNewClassName] = useState('');
  const [newAcademicYear, setNewAcademicYear] = useState('2026/27');
  const [newCustomCode, setNewCustomCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [inspectingCampaignId, setInspectingCampaignId] = useState<string | null>(null);

  const activeClass = classes.find((c) => c.id === selectedClassId) || classes[0];

  const hasGroupA = classes.some((c) => /\bgroup\s*a\b/i.test(c.name));
  const hasGroupB = classes.some((c) => /\bgroup\s*b\b/i.test(c.name));

  const classCampaigns = useMemo(
    () => campaigns.filter((c) => !activeClass || c.classId === activeClass.id),
    [campaigns, activeClass],
  );

  const classPosts = useMemo(
    () => posts.filter((p) => !activeClass || p.classId === activeClass.id),
    [posts, activeClass],
  );

  const reportedComments = useMemo(
    () =>
      classPosts.flatMap((p) =>
        p.comments
          .filter((c) => c.isReported || c.isHiddenByTeacher)
          .map((c) => ({ post: p, comment: c })),
      ),
    [classPosts],
  );

  const allPeerFeedback = useMemo(
    () => classPosts.flatMap((p) => p.peerFeedback.map((pf) => ({ post: p, feedback: pf }))),
    [classPosts],
  );

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newClassName.trim().length < 2) {
      showToast('Enter a group name (e.g. Group A — L3 BTEC IT).', 'error');
      return;
    }
    setCreating(true);
    const created = await createClass(newClassName, newAcademicYear, newCustomCode || undefined);
    setCreating(false);
    if (created) {
      setSelectedClassId(created.id);
      setNewClassName('');
      setNewCustomCode('');
    }
  };

  const handleQuickCreateGroup = async (label: 'A' | 'B') => {
    setCreating(true);
    const created = await createClass(`Group ${label} — L3 BTEC IT`, newAcademicYear, `GROUP-${label}-26`);
    setCreating(false);
    if (created) {
      setSelectedClassId(created.id);
    }
  };

  const handleConfirmDelete = async (classId: string) => {
    setDeletingId(classId);
    const ok = await deleteClass(classId);
    setDeletingId(null);
    setConfirmDeleteId(null);
    if (ok && selectedClassId === classId) {
      const remaining = classes.filter((c) => c.id !== classId);
      setSelectedClassId(remaining[0]?.id || '');
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshClasses();
    setRefreshing(false);
    showToast('Groups synced with database.', 'info');
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    showToast(`Copied join code ${code} to clipboard.`);
  };

  const otherClasses = classes.filter((c) => c.id !== activeClass?.id);

  // All registered students in the database vs students not yet enrolled in any group
  const allStudents = useMemo(
    () =>
      Object.values(users)
        .filter((u) => u.role === 'student')
        .sort((a, b) => a.fullName.localeCompare(b.fullName)),
    [users],
  );

  const enrolledStudentIds = useMemo(
    () => new Set(classes.flatMap((c) => c.memberIds)),
    [classes],
  );

  const unassignedStudents = useMemo(
    () => allStudents.filter((s) => !enrolledStudentIds.has(s.id)),
    [allStudents, enrolledStudentIds],
  );

  // If teacher clicked "Inspect Full Work" on a student, render the dedicated Student Work Inspector
  const inspectingCampaign = inspectingCampaignId
    ? campaigns.find((c) => c.id === inspectingCampaignId)
    : undefined;

  if (inspectingCampaign) {
    const studentPosts = posts.filter((p) => p.campaignId === inspectingCampaign.id);
    const studentClass = classes.find((c) => c.id === inspectingCampaign.classId);
    return (
      <StudentWorkInspector
        campaign={inspectingCampaign}
        classroom={studentClass}
        posts={studentPosts}
        analyticsByPost={analyticsByPost}
        onClose={() => setInspectingCampaignId(null)}
        onToggleModeratePost={toggleModeratePost}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-2">
          <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#1E2D45] px-3 py-1 text-xs font-semibold text-white">
            <GraduationCap className="h-3.5 w-3.5" />
            Teacher / Administrator Console
          </div>
          <h1 className="font-display text-2xl font-bold text-[#2C1E18] sm:text-3xl">
            Group Management (A / B), Evidence Review & Moderation
          </h1>
          <p className="text-sm text-[#5F5048]">
            Create or delete student groups directly in the database, move students between Group A and Group B, inspect Unit 8 evidence, and moderate classroom interactions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onInspectCampaign('guide')}
          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-[#1E2D45]/25 bg-white px-4 py-2.5 text-xs font-semibold text-[#1E2D45] shadow-xs hover:border-[#B85D3B]"
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          Teacher & Student Guide
        </button>
      </div>

      {/* Explicit non-grading reminder */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[#1E2D45]/20 bg-[#1E2D45]/5 px-4 py-3 text-xs text-[#1E2D45]">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          <strong>Assessment integrity:</strong> Campaign Studio tracks student progress and organises Unit 8 evidence, but does <strong>not</strong> calculate or award Pass, Merit or Distinction grades. All formal assessment remains with the teacher.
        </p>
      </div>

      {/* Groups / Classes Manager */}
      <section className="rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#B85D3B]" />
            <h2 className="font-display text-lg font-bold text-[#2C1E18]">
              Groups & Join Codes ({classes.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!hasGroupA && (
              <button
                type="button"
                disabled={creating}
                onClick={() => handleQuickCreateGroup('A')}
                className="inline-flex items-center gap-1 rounded-lg border border-[#B85D3B] bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#8F4326] hover:bg-[#B85D3B] hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Quick-Add Group A
              </button>
            )}
            {!hasGroupB && (
              <button
                type="button"
                disabled={creating}
                onClick={() => handleQuickCreateGroup('B')}
                className="inline-flex items-center gap-1 rounded-lg border border-[#1E2D45] bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#1E2D45] hover:bg-[#1E2D45] hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Quick-Add Group B
              </button>
            )}
            {isSupabaseMode && (
              <button
                type="button"
                disabled={refreshing}
                onClick={handleRefresh}
                className="inline-flex items-center gap-1 rounded-lg border border-[#D8CBBF] bg-white px-3 py-1.5 text-xs font-semibold text-[#2C1E18] hover:bg-[#FAF7F2]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                Sync DB
              </button>
            )}
          </div>
        </div>

        {classes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D8CBBF] bg-[#FAF7F2] p-6 text-center">
            <p className="text-sm font-bold text-[#2C1E18]">No groups created yet</p>
            <p className="mt-1 text-xs text-[#5F5048]">
              Use Quick-Add Group A / Group B or the form below to create your first classroom groups in the database.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {classes.map((cls) => {
              const isSelected = activeClass?.id === cls.id;
              const isConfirming = confirmDeleteId === cls.id;
              return (
                <div
                  key={cls.id}
                  onClick={() => setSelectedClassId(cls.id)}
                  className={`cursor-pointer rounded-xl border p-4 transition ${
                    isSelected
                      ? 'border-[#B85D3B] bg-[#FAF7F2] ring-1 ring-[#B85D3B]'
                      : 'border-[#E6DCD2] bg-white hover:border-[#B85D3B]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#2C1E18]">{cls.name}</p>
                      <p className="text-xs text-[#5F5048]">
                        {cls.academicYear} • {cls.memberIds.length} student{cls.memberIds.length === 1 ? '' : 's'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopyCode(cls.joinCode);
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#D8CBBF] bg-white px-2.5 py-1 text-xs font-bold tracking-wider text-[#1E2D45] hover:bg-[#F3ECE4]"
                      title="Copy group join code"
                    >
                      {cls.joinCode}
                      <Copy className="h-3 w-3" />
                    </button>
                  </div>

                  {/* Delete group control with safe inline confirmation */}
                  <div className="mt-3 flex items-center justify-between border-t border-[#E6DCD2] pt-2.5">
                    <span className="text-[11px] font-medium text-[#5F5048]">
                      {isSelected ? 'Selected group' : 'Click to inspect'}
                    </span>

                    {!isConfirming ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDeleteId(cls.id);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete Group
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          disabled={deletingId === cls.id}
                          onClick={() => handleConfirmDelete(cls.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-red-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-800"
                        >
                          {deletingId === cls.id ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-[#D8CBBF] bg-white px-2 py-1 text-[11px] font-semibold text-[#5F5048]"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Create new custom group */}
        <form
          onSubmit={handleCreateClass}
          className="grid grid-cols-1 gap-3 rounded-xl border border-dashed border-[#D8CBBF] bg-[#FAF7F2]/70 p-4 sm:grid-cols-12"
        >
          <input
            type="text"
            value={newClassName}
            onChange={(e) => setNewClassName(e.target.value)}
            placeholder="Group name (e.g. Group A — L3 BTEC IT, Group C)"
            className="rounded-xl border border-[#D8CBBF] bg-white px-3.5 py-2 text-xs sm:col-span-5"
          />
          <input
            type="text"
            value={newAcademicYear}
            onChange={(e) => setNewAcademicYear(e.target.value)}
            placeholder="Year (2026/27)"
            className="rounded-xl border border-[#D8CBBF] bg-white px-3.5 py-2 text-xs sm:col-span-2"
          />
          <input
            type="text"
            value={newCustomCode}
            onChange={(e) => setNewCustomCode(e.target.value.toUpperCase())}
            placeholder="Optional code (e.g. GROUP-C-26)"
            className="rounded-xl border border-[#D8CBBF] bg-white px-3.5 py-2 text-xs uppercase tracking-wider sm:col-span-3"
          />
          <button
            type="submit"
            disabled={creating}
            className="btn-brand-gradient inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-60 sm:col-span-2"
          >
            {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-4 w-4" />}
            Add Group
          </button>
        </form>
      </section>

      {/* Unassigned Students (Registered in Database, Not Yet in a Group) */}
      {unassignedStudents.length > 0 && (
        <section className="rounded-2xl border border-amber-300/80 bg-amber-50/70 p-6 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-[#C13584]" />
              <div>
                <h2 className="font-display text-lg font-bold text-[#262626]">
                  Unassigned Students ({unassignedStudents.length})
                </h2>
                <p className="text-xs text-[#665D58]">
                  These students have registered in Campaign Studio but have not joined a group yet. Assign them directly to Group A or Group B below.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            {unassignedStudents.map((student) => (
              <div
                key={student.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-[#EFE2D9] bg-white px-4 py-3 text-xs sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold text-white"
                    style={{ backgroundColor: student.avatarColour || '#C13584' }}
                  >
                    {student.avatarInitials}
                  </span>
                  <div>
                    <span className="font-bold text-[#262626]">{student.fullName}</span>
                    <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-950">
                      Not in a group
                    </span>
                  </div>
                </div>

                {classes.length === 0 ? (
                  <span className="text-[11px] font-semibold text-[#665D58]">
                    Create Group A or B above first to assign
                  </span>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Assign ${student.fullName} to a group`}
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) {
                          assignStudentToClass(student.id, e.target.value);
                          e.target.value = '';
                        }
                      }}
                      className="rounded-lg border border-[#EFE2D9] bg-[#FFF9F5] px-3 py-1.5 text-xs font-semibold text-[#262626]"
                    >
                      <option value="" disabled>
                        Assign to group...
                      </option>
                      {classes.map((cls) => (
                        <option key={cls.id} value={cls.id}>
                          {cls.name} ({cls.joinCode})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Group Student Roster — Move students between Group A / Group B */}
      {activeClass && (
        <section className="rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#2C1E18]">
                Students in {activeClass.name} ({activeClass.memberIds.length})
              </h2>
              <p className="text-xs text-[#5F5048]">
                Give students join code <strong className="text-[#1E2D45]">{activeClass.joinCode}</strong> or move enrolled students between groups below.
              </p>
            </div>
          </div>

          {activeClass.memberIds.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#D8CBBF] bg-[#FAF7F2] p-4 text-xs text-[#5F5048]">
              No students have joined {activeClass.name} yet. Share code <strong>{activeClass.joinCode}</strong> when they create their account or click “Join a Class with Code”.
            </p>
          ) : (
            <div className="space-y-2">
              {activeClass.memberIds.map((studentId) => {
                const student = users[studentId];
                const studentName = student?.fullName || `Student (${studentId.slice(0, 6)})`;
                const studentCamp = campaigns.find((c) => c.ownerId === studentId);
                const studentPosts = studentCamp
                  ? posts.filter((p) => p.campaignId === studentCamp.id && p.status === 'published')
                  : [];
                return (
                  <div
                    key={studentId}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-[#EFE2D9] bg-[#FFF9F5] px-4 py-3 text-xs sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold text-white"
                        style={{ backgroundColor: student?.avatarColour || '#C13584' }}
                      >
                        {student?.avatarInitials || 'ST'}
                      </span>
                      <div>
                        <span className="font-bold text-[#262626]">{studentName}</span>
                        <span className="ml-2 text-[11px] text-[#665D58]">
                          {studentCamp
                            ? `${studentCamp.cafeProfile.cafeName} · ${studentPosts.length}/${MIN_REQUIRED_POSTS} posts`
                            : 'Has not started campaign yet'}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {studentCamp && (
                        <button
                          type="button"
                          onClick={() => setInspectingCampaignId(studentCamp.id)}
                          className="btn-brand-gradient inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold"
                        >
                          <Eye className="h-3.5 w-3.5" /> Inspect Full Work
                        </button>
                      )}
                      {otherClasses.length > 0 && (
                        <div className="flex items-center gap-1.5">
                          <ArrowRightLeft className="h-3.5 w-3.5 text-[#5F5048]" />
                          <select
                            aria-label={`Move ${studentName} to another group`}
                            defaultValue=""
                            onChange={(e) => {
                              if (e.target.value) {
                                moveStudentToClass(studentId, activeClass.id, e.target.value);
                                e.target.value = '';
                              }
                            }}
                            className="rounded-lg border border-[#D8CBBF] bg-white px-2.5 py-1 text-xs font-semibold text-[#1E2D45]"
                          >
                            <option value="" disabled>
                              Move to group...
                            </option>
                            {otherClasses.map((oc) => (
                              <option key={oc.id} value={oc.id}>
                                {oc.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => removeStudentFromClass(activeClass.id, studentId)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 font-semibold text-red-700 hover:bg-red-50"
                      >
                        <UserMinus className="h-3.5 w-3.5" /> Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Student Campaigns Progress Table */}
      <section className="rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs space-y-4">
        <h2 className="font-display text-lg font-bold text-[#2C1E18]">
          Student Campaigns in {activeClass?.name || 'All Groups'} ({classCampaigns.length})
        </h2>

        {classCampaigns.length === 0 ? (
          <p className="text-xs text-[#5F5048]">No student campaigns recorded for this group yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#EFE2D9] bg-[#FFF9F5] uppercase tracking-wider text-[#665D58]">
                  <th className="px-3 py-2.5">Student & Café</th>
                  <th className="px-3 py-2.5">Posts Aim (Min {MIN_REQUIRED_POSTS})</th>
                  <th className="px-3 py-2.5">Criteria Evidence (B.P3–BC.D3)</th>
                  <th className="px-3 py-2.5">Sim Clicks / Reach</th>
                  <th className="px-3 py-2.5">Inspect Full Portfolio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE2D9]">
                {classCampaigns.map((camp) => {
                  const cPosts = posts.filter((p) => p.campaignId === camp.id);
                  const pubPosts = cPosts.filter((p) => p.status === 'published');
                  const criteriaList = computeCriteriaEvidenceReadiness(camp, cPosts);
                  const criteriaPct = Math.round(
                    criteriaList.reduce((s, c) => s + c.percent, 0) / Math.max(1, criteriaList.length),
                  );
                  const postPct = Math.min(100, Math.round((pubPosts.length / MIN_REQUIRED_POSTS) * 100));
                  const simTotals = aggregateCampaignMetrics(
                    pubPosts.map((p) => analyticsByPost[p.id]).filter(Boolean),
                  );
                  return (
                    <tr key={camp.id} className="hover:bg-[#FFF9F5]">
                      <td className="px-3 py-3">
                        <p className="font-bold text-[#262626]">{camp.ownerName}</p>
                        <p className="text-[#665D58]">{camp.cafeProfile.cafeName}</p>
                        <p className="text-[10px] font-semibold text-[#C13584]">{camp.currentVersionLabel}</p>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-24 overflow-hidden rounded-full bg-[#EFE2D9]">
                            <div
                              className={`h-full rounded-full ${
                                pubPosts.length >= MIN_REQUIRED_POSTS ? 'bg-[#38664E]' : 'bg-brand-gradient'
                              }`}
                              style={{ width: `${postPct}%` }}
                            />
                          </div>
                          <span className="font-bold text-[#262626]">
                            {pubPosts.length}/{MIN_REQUIRED_POSTS}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[10px] text-[#665D58]">{cPosts.length} total planned</p>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-24 overflow-hidden rounded-full bg-[#EFE2D9]">
                            <div className="bg-brand-gradient h-full rounded-full" style={{ width: `${criteriaPct}%` }} />
                          </div>
                          <span className="font-bold text-[#262626]">{criteriaPct}%</span>
                        </div>
                        <p className="mt-0.5 text-[10px] text-[#665D58]">
                          {criteriaList.filter((c) => c.status === 'ready').length}/9 criteria ready
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-bold text-[#C13584]">{simTotals.websiteClicks} clicks</p>
                        <p className="text-[10px] text-[#665D58]">{simTotals.estimatedReach} reach (sim)</p>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => setInspectingCampaignId(camp.id)}
                            className="btn-brand-gradient rounded-lg px-3 py-1.5 font-semibold"
                          >
                            View Full Work
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveCampaignId(camp.id);
                              onInspectCampaign('report');
                            }}
                            className="rounded-lg border border-[#EFE2D9] bg-white px-2.5 py-1.5 font-semibold text-[#262626] hover:border-[#C13584]"
                          >
                            Report
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Moderation Queue: Reported Comments, Posts & Peer Feedback */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <Flag className="h-5 w-5 text-amber-700" />
            <h2 className="font-display text-lg font-bold text-[#2C1E18]">
              Reported & Moderated Comments ({reportedComments.length})
            </h2>
          </div>

          {reportedComments.length === 0 ? (
            <p className="text-xs text-[#5F5048]">No reported comments awaiting teacher review in this group.</p>
          ) : (
            <div className="space-y-3">
              {reportedComments.map(({ post, comment }) => (
                <div key={comment.id} className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#2C1E18]">
                      {comment.authorName} on {post.cafeName}
                    </span>
                    <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-950">
                      {comment.isHiddenByTeacher ? 'Hidden' : 'Reported'}
                    </span>
                  </div>
                  <p className="rounded-lg bg-white p-2 text-[#2C1E18]">“{comment.body}”</p>
                  {comment.reportReason && (
                    <p className="text-[#5F5048]">
                      <strong>Report note:</strong> {comment.reportReason}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {!comment.isHiddenByTeacher ? (
                      <button
                        type="button"
                        onClick={() => toggleModerateComment(post.id, comment.id, true)}
                        className="inline-flex items-center gap-1 rounded-lg bg-red-700 px-3 py-1.5 font-semibold text-white hover:bg-red-800"
                      >
                        <EyeOff className="h-3.5 w-3.5" /> Hide Comment
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleModerateComment(post.id, comment.id, false)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#3D6B52] px-3 py-1.5 font-semibold text-white"
                      >
                        <Eye className="h-3.5 w-3.5" /> Restore Comment
                      </button>
                    )}
                    {comment.isReported && (
                      <button
                        type="button"
                        onClick={() => dismissCommentReport(post.id, comment.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#D8CBBF] bg-white px-3 py-1.5 font-semibold text-[#2C1E18]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Dismiss Flag
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#3D6B52]" />
            <h2 className="font-display text-lg font-bold text-[#2C1E18]">
              Post & Peer Feedback Moderation
            </h2>
          </div>

          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {classPosts.length === 0 ? (
              <p className="text-xs text-[#5F5048]">No posts published in this group yet.</p>
            ) : (
              classPosts.map((post) => (
                <div
                  key={post.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E6DCD2] bg-[#FAF7F2] p-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#2C1E18]">{post.cafeName}</p>
                    <p className="truncate text-[#5F5048]">{post.caption}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleModeratePost(post.id, !post.isHiddenByTeacher, 'Moderated by class teacher')}
                    className={`shrink-0 rounded-lg px-2.5 py-1.5 font-semibold ${
                      post.isHiddenByTeacher
                        ? 'bg-[#3D6B52] text-white'
                        : 'border border-red-200 bg-white text-red-700 hover:bg-red-50'
                    }`}
                  >
                    {post.isHiddenByTeacher ? 'Restore' : 'Hide Post'}
                  </button>
                </div>
              ))
            )}

            {allPeerFeedback.map(({ post, feedback }) => (
              <div
                key={feedback.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E6DCD2] bg-white p-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-[#1E2D45]">
                    Peer review by {feedback.reviewerName} → {post.cafeName}
                  </p>
                  <p className="truncate text-[#5F5048]">{feedback.suggestionNote}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleModeratePeerFeedback(post.id, feedback.id, !feedback.isHiddenByTeacher)}
                  className="shrink-0 rounded-lg border border-[#D8CBBF] px-2.5 py-1 font-semibold text-[#2C1E18]"
                >
                  {feedback.isHiddenByTeacher ? 'Restore' : 'Hide'}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
