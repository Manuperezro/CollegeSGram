import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileDown,
  FlaskConical,
  GitBranch,
  GraduationCap,
  KeyRound,
  MessageSquareHeart,
  ShieldCheck,
  Sparkles,
  Store,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { AppTab } from '../types/campaign';
import { UNIT8_CRITERIA_INDEX } from '../lib/constants';
import { useApp } from '../lib/store';

interface TutorialGuideViewProps {
  onSelectTab: (tab: AppTab) => void;
}

interface TutorialStep {
  number: number;
  title: string;
  badge: string;
  summary: string;
  bullets: string[];
  actionLabel?: string;
  targetTab?: AppTab;
  icon: React.FC<{ className?: string }>;
}

export const TutorialGuideView: React.FC<TutorialGuideViewProps> = ({ onSelectTab }) => {
  const { currentUser } = useApp();
  const isTeacher = currentUser.role === 'teacher' || currentUser.role === 'admin';
  const [guideMode, setGuideMode] = useState<'student' | 'teacher'>(isTeacher ? 'teacher' : 'student');

  const studentSteps: TutorialStep[] = [
    {
      number: 1,
      title: 'Join Your Class Group (Group A or Group B)',
      badge: 'Getting Started',
      icon: KeyRound,
      summary:
        'Campaign Studio keeps every class private. Use the join code from your teacher so your posts and peer reviews stay inside your group.',
      bullets: [
        'If you did not enter your code when signing up, click "Join a Class with Code" in the left sidebar.',
        'Type your group code (for example GROUP-A-26 or GROUP-B-26) and press Join Class.',
        'No college or personal email is collected — only your chosen display name and username.',
      ],
      actionLabel: 'Go to Dashboard',
      targetTab: 'dashboard',
    },
    {
      number: 2,
      title: 'Set Up Your Café Profile & Measurable Targets',
      badge: 'Stages 1 & 2 • B.P3',
      icon: Store,
      summary:
        'Connect the café website you created in Unit 15 Website Development and decide what your social media campaign is trying to achieve.',
      bullets: [
        'Add your café name, logo (upload or pick a safe sample), short description, brand colours, location and menu prices in GBP (£).',
        'Paste your Unit 15 café website URL so posts can drive traffic back to it.',
        'Choose or write a campaign objective and set 2–3 realistic measurable targets (for example simulated website clicks or engagement rate).',
      ],
      actionLabel: 'Open Café & Objectives',
      targetTab: 'setup',
    },
    {
      number: 3,
      title: 'Complete Your Guided Campaign Plan',
      badge: 'Stages 3 & 4 • B.P3 & B.M2',
      icon: ClipboardList,
      summary:
        'Use the 6 plan tabs to document your audience, platforms, keywords, legal/ethical rules and risks — always explaining WHY each choice fits your café.',
      bullets: [
        'Define your target audience: age range, local area, interests, customer needs and peak online browsing times.',
        'Pick only the simulated platforms that genuinely suit your audience (SnapGrid, TownSquare, ClipPulse or StreamReel) and justify each choice.',
        'Complete your UK legal & ethical notes (UK GDPR photo consent, copyright, ASA honest £ pricing, alt text) and add risks + mitigations.',
      ],
      actionLabel: 'Open Campaign Plan',
      targetTab: 'plan',
    },
    {
      number: 4,
      title: 'Create, Preview & Publish Simulated Posts',
      badge: 'Stage 5 • C.P5',
      icon: CalendarDays,
      summary:
        'Build a varied content calendar across formats (photo, video, story, poll, quiz, website link card or text) and preview every post before publishing.',
      bullets: [
        'Click "New Planned Post" to choose platform, format, business purpose, caption, hashtags, call to action and Unit 15 website link.',
        'Upload your own café image or choose from the built-in safe sample café photography and graphics, and always write descriptive alt text.',
        'Check the live Simulation Engine preview, reorder your schedule with the arrows, then click "Publish to Simulated Feed".',
      ],
      actionLabel: 'Open Content Planner',
      targetTab: 'planner',
    },
    {
      number: 5,
      title: 'Interact in the Private Class Feed & Give Peer Feedback',
      badge: 'Stage 5–6 • B.P4 & C.M3',
      icon: MessageSquareHeart,
      summary:
        'View your café profile and your classmates’ published posts inside the controlled classroom simulator.',
      bullets: [
        'Like classmates’ posts, vote on interactive café polls and leave constructive comments.',
        'Click "Give Peer Feedback" on classmates’ posts to review whether the post suits its target audience and campaign objective.',
        'If you ever see an unhelpful or inappropriate comment, click "Report" so your teacher can moderate it.',
      ],
      actionLabel: 'Open Class Feed',
      targetTab: 'feed',
    },
    {
      number: 6,
      title: 'Analyse Simulated Data & Track Real SEO Habits',
      badge: 'Stage 6 • C.P6',
      icon: BarChart3,
      summary:
        'Review deterministic simulated learning data against your targets — remember that likes are NOT the only measure of success.',
      bullets: [
        'Compare simulated results by post format, posting time slot (Morning / Lunch / Evening) and campaign version.',
        'Click "Inspect Factors" on any post row to see all 9 transparent educational rules behind its simulated score.',
        'Write your own explanation of why the results happened, and log any real search engine checks you perform manually in the SEO Evidence log.',
      ],
      actionLabel: 'Open Analytics & SEO',
      targetTab: 'analytics',
    },
    {
      number: 7,
      title: 'Use the AI Campaign Coach & Save Improved Versions',
      badge: 'Stage 7 • B.P4, C.P7 & C.M3',
      icon: Sparkles,
      summary:
        'Get supportive formative pointers (never grades!) and decide independently which suggestions to accept, adapt or leave out.',
      bullets: [
        'Pick a review lens (Plan Coherence, Specific Post, Simulated Analytics, Legal/Ethical Check or Next Post Idea).',
        'Mark each suggestion as Accepted, Adapted or Not used and explain your decision in your own words — this saves as Unit 8 evidence.',
        'After making edits to your plan or posts, open Versions & Reflection to save a new Campaign Version snapshot and compare progress over time.',
      ],
      actionLabel: 'Open AI Campaign Coach',
      targetTab: 'coach',
    },
    {
      number: 8,
      title: 'Write Your Reflection & Export Your Evidence Report',
      badge: 'Stage 8 • BC.D2 & BC.D3',
      icon: FileDown,
      summary:
        'Complete your own written evaluation notes and download both an editable Word (.docx) report and a fixed PDF (.pdf) snapshot.',
      bullets: [
        'Fill in the 8 student reflection prompts in Versions & Reflection (feedback received, changes made, what worked, target achievement and self-management).',
        'Go to Evidence Report to review the Unit 8 Criteria Index (B.P3–BC.D3) and download Word (.docx) or PDF (.pdf).',
        'Remember: exported reports clearly separate [Collected Fact] from [Student Analysis] — always expand and polish your own written analysis in Word before submitting.',
      ],
      actionLabel: 'Open Evidence Report',
      targetTab: 'report',
    },
  ];

  const teacherSteps: TutorialStep[] = [
    {
      number: 1,
      title: 'Create & Manage Groups (Group A, Group B & More)',
      badge: 'Class Setup',
      icon: Users,
      summary:
        'Divide your students into separate private groups directly in the Supabase database from the Teacher Hub.',
      bullets: [
        'Click "Quick-Add Group A" (code GROUP-A-26) and "Quick-Add Group B" (code GROUP-B-26), or create any custom group with your own code.',
        'Click any group card to inspect its students, campaigns, posts and moderation queue.',
        'To remove an old or test group from the database, click "Delete Group" → "Confirm Delete" on that group card.',
      ],
      actionLabel: 'Open Teacher Hub',
      targetTab: 'teacher',
    },
    {
      number: 2,
      title: 'Enrol Students Securely (No College Email Required)',
      badge: 'Privacy & Onboarding',
      icon: UserCheck,
      summary:
        'Students sign up with minimal personal data — just a Display Name, Username, Password and optional Group Join Code.',
      bullets: [
        'Copy the join code from your group card (click the code badge) and display it on the classroom board.',
        'Students enter the join code during account creation, or later via "Join a Class with Code" in the sidebar.',
        'Make sure "Confirm email" is turned OFF in Supabase → Authentication → Providers → Email so username accounts sign in immediately.',
      ],
      actionLabel: 'Manage Group Codes',
      targetTab: 'teacher',
    },
    {
      number: 3,
      title: 'Move or Remove Students Between Group A & Group B',
      badge: 'Roster Control',
      icon: GitBranch,
      summary:
        'Rebalance classes or fix a student who joined the wrong group with one click.',
      bullets: [
        'Select a group in Teacher Hub to view the "Students in [Group]" roster panel.',
        'Use the "Move to group..." dropdown next to any student to transfer them straight to Group A, Group B or another class.',
        'Use "Remove" to unenroll a test account or a student who changed groups, or click "Sync DB" to refresh live enrolments.',
      ],
      actionLabel: 'Open Student Roster',
      targetTab: 'teacher',
    },
    {
      number: 4,
      title: 'Monitor Progress & Inspect Student Unit 8 Evidence',
      badge: 'Evidence Review (No Auto-Grading)',
      icon: BookOpen,
      summary:
        'Track which students are making steady progress across the 8 campaign stages and inspect their work before formal marking.',
      bullets: [
        'The "Checklist Guidance" bar shows stage completion for coaching only — Campaign Studio never calculates or awards Pass, Merit or Distinction grades.',
        'Click "Campaign" on any student row to inspect their Dashboard, Plan, Posts, AI Coach decision log and Simulated Analytics.',
        'Click "Evidence" to preview or export the student’s Unit 8 Evidence Report (.docx / .pdf) with the B.P3–BC.D3 Criteria Index.',
      ],
      actionLabel: 'View Student Campaigns',
      targetTab: 'teacher',
    },
    {
      number: 5,
      title: 'Moderate the Class Feed, Reported Comments & Peer Reviews',
      badge: 'Safeguarding & Moderation',
      icon: ShieldCheck,
      summary:
        'Keep classroom interactions constructive, professional and strictly private to each group.',
      bullets: [
        'Check "Reported & Moderated Comments" in Teacher Hub whenever a student flags a comment.',
        'Choose "Hide Comment" to remove inappropriate remarks from student view, "Restore Comment" if resolved, or "Dismiss Flag" to keep constructive comments visible.',
        'You can also hide or restore published posts and peer feedback entries either in Teacher Hub or directly from "Moderate Class Feed".',
      ],
      actionLabel: 'Open Class Feed Moderation',
      targetTab: 'feed',
    },
    {
      number: 6,
      title: 'AI Campaign Coach & Technical Admin Checklist',
      badge: 'Platform Setup',
      icon: Sparkles,
      summary:
        'Understand how simulated metrics and Gemini formative feedback stay safe and reliable during lessons.',
      bullets: [
        'Metrics are generated by a deterministic 9-factor simulation engine — Gemini never invents analytics or grades.',
        'When GEMINI_API_KEY is stored in Supabase Edge Function Secrets and `ai-campaign-coach` is deployed, students receive live Gemini formative coaching; otherwise the app seamlessly uses clearly labelled Demo Feedback Mode.',
        'All 3 SQL migrations (001_initial_schema, 002_rls_and_storage, 003_group_management) enforce Row Level Security so students only edit their own campaigns and only interact inside their own group.',
      ],
      actionLabel: 'Inspect AI Coach',
      targetTab: 'coach',
    },
  ];

  const steps = guideMode === 'teacher' ? teacherSteps : studentSteps;

  return (
    <div className="space-y-6">
      {/* Header & Role Switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B85D3B]/15 px-3 py-1 text-xs font-semibold text-[#8F4326]">
            <BookOpen className="h-3.5 w-3.5" />
            Interactive Walkthrough & Classroom Handbook
          </span>
          <h1 className="font-display mt-2 text-2xl font-bold text-[#2C1E18] sm:text-3xl">
            Campaign Studio Tutorial Guide
          </h1>
          <p className="mt-1 text-sm text-[#5F5048]">
            Step-by-step instructions for students completing Unit 8 Assignment 2 and teachers managing classes and evidence.
          </p>
        </div>

        {/* Toggle between Student Guide and Teacher Guide */}
        <div
          className="inline-flex self-start rounded-xl border border-[#E6DCD2] bg-white p-1 shadow-xs"
          role="tablist"
          aria-label="Choose tutorial audience"
        >
          <button
            type="button"
            role="tab"
            aria-selected={guideMode === 'student'}
            onClick={() => setGuideMode('student')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              guideMode === 'student'
                ? 'bg-[#B85D3B] text-white'
                : 'text-[#5F5048] hover:text-[#2C1E18]'
            }`}
          >
            <Users className="h-4 w-4" />
            Student Tutorial
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={guideMode === 'teacher'}
            onClick={() => setGuideMode('teacher')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              guideMode === 'teacher'
                ? 'bg-[#1E2D45] text-white'
                : 'text-[#5F5048] hover:text-[#2C1E18]'
            }`}
          >
            <GraduationCap className="h-4 w-4" />
            Teacher Tutorial
          </button>
        </div>
      </div>

      {/* Key Principles Banner */}
      <section className="rounded-2xl border border-[#1E2D45]/20 bg-[#1E2D45] p-5 text-[#FAF7F2] shadow-xs">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#E6C7B3]">
              <FlaskConical className="h-4 w-4" />
              {guideMode === 'teacher'
                ? 'Teacher Overview — Everything You Can Manage'
                : 'Student Overview — How Campaign Studio Helps Your Unit 8 Work'}
            </div>
            <h2 className="font-display text-xl font-bold text-white">
              {guideMode === 'teacher'
                ? 'Manage Group A & Group B, moderate interactions, and review authentic Unit 8 evidence.'
                : 'Plan, test, refine and document your café campaign safely inside a classroom simulator.'}
            </h2>
            <p className="text-xs text-white/80">
              {guideMode === 'teacher'
                ? 'Students never publish to real social networks, all analytics are clearly labelled as simulated learning data, and formal grading always stays with you.'
                : 'Nothing is posted to real Instagram, TikTok or Facebook. Use your simulated results, classmate feedback and AI Coach prompts to make your own informed decisions.'}
            </p>
          </div>
          <div className="shrink-0 rounded-xl bg-white/10 px-4 py-3 text-xs">
            <p className="font-bold text-[#E6C7B3]">Remember:</p>
            <ul className="mt-1 space-y-0.5 text-white/90">
              <li>• Private classroom simulation</li>
              <li>• Simulated learning data only</li>
              <li>• No automatic grading</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Interactive Step-by-Step Cards */}
      <section aria-label={guideMode === 'teacher' ? 'Teacher steps' : 'Student steps'} className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {steps.map((step) => {
          const Icon = step.icon;
          const canJump =
            step.targetTab &&
            (isTeacher
              ? ['teacher', 'feed', 'dashboard', 'analytics', 'report'].includes(step.targetTab)
              : step.targetTab !== 'teacher');

          return (
            <article
              key={`${guideMode}-${step.number}`}
              className="flex flex-col justify-between rounded-2xl border border-[#E6DCD2] bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white ${
                        guideMode === 'teacher' ? 'bg-[#1E2D45]' : 'bg-[#B85D3B]'
                      }`}
                    >
                      {step.number}
                    </span>
                    <div>
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-[#5F5048]">
                        {step.badge}
                      </span>
                      <h3 className="font-display text-base font-bold text-[#2C1E18]">{step.title}</h3>
                    </div>
                  </div>
                  <Icon className="h-5 w-5 shrink-0 text-[#B85D3B]" aria-hidden="true" />
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#5F5048]">{step.summary}</p>

                <ul className="mt-3 space-y-1.5 text-xs text-[#2C1E18]">
                  {step.bullets.map((b, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3D6B52]" aria-hidden="true" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {step.actionLabel && step.targetTab && canJump && (
                <div className="mt-4 border-t border-[#E6DCD2] pt-3">
                  <button
                    type="button"
                    onClick={() => onSelectTab(step.targetTab!)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E2D45] hover:text-[#B85D3B]"
                  >
                    {step.actionLabel}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </section>

      {/* Student Dos & Don'ts OR Teacher Unit 8 Criteria Reference */}
      {guideMode === 'student' ? (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
            <h3 className="font-display text-base font-bold text-emerald-950">
              Good Practice for Unit 8 Assignment 2
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs text-emerald-950">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                Explain WHY your objective, target audience, platforms and times suit your café (vital for B.M2).
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                Save multiple Campaign Versions (Initial → Reviewed → First → Improved → Final) to prove optimisation (C.P7 / C.M3).
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                Record your own reasoning when accepting, adapting or rejecting AI Coach and peer suggestions.
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                Always label Campaign Studio figures as simulated learning data in your assignment.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5">
            <h3 className="font-display text-base font-bold text-amber-950">
              Common Pitfalls to Avoid
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs text-amber-950">
              <li className="flex items-start gap-2">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" />
                Do not judge campaign success by likes alone — match the metric to your business objective (e.g. Unit 15 website clicks).
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" />
                Do not submit the exported .docx report with blank [Student Analysis Required] sections — finish your evaluation in your own words.
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" />
                Do not present simulated numbers or the SEO practice score as real Instagram, TikTok or Google rankings.
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" />
                Do not upload photos containing people’s faces without consent or copyrighted images without permission.
              </li>
            </ul>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-[#E6DCD2] bg-white p-6 shadow-xs">
          <h2 className="font-display text-lg font-bold text-[#2C1E18]">
            Teacher Quick Reference: Unit 8 Criteria Evidence Map
          </h2>
          <p className="mt-1 text-xs text-[#5F5048]">
            Where to inspect student-generated evidence across Campaign Studio and the exported Word/PDF reports.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E6DCD2] bg-[#FAF7F2] uppercase tracking-wider text-[#5F5048]">
                  <th className="px-3 py-2.5">Criterion</th>
                  <th className="px-3 py-2.5">Level</th>
                  <th className="px-3 py-2.5">Assessment Focus</th>
                  <th className="px-3 py-2.5">Where to Review Evidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DCD2]">
                {UNIT8_CRITERIA_INDEX.map((item) => (
                  <tr key={item.code}>
                    <td className="px-3 py-2.5 font-bold text-[#1E2D45]">{item.code}</td>
                    <td className="px-3 py-2.5 font-semibold text-[#B85D3B]">{item.level}</td>
                    <td className="px-3 py-2.5 text-[#2C1E18]">{item.area}</td>
                    <td className="px-3 py-2.5 text-[#5F5048]">{item.evidenceSources}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
