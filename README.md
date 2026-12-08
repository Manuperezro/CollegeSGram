# Campaign Studio

**Campaign Studio** is a responsive UK Level 3 BTEC educational social media marketing simulator built to support **Unit 8: Social Media in Business (Assignment 2)**. Students plan, create, review, refine, and document a simulated social media campaign for the independent café website they developed in **Unit 15: Website Development**.

> **Educational Integrity Guardrails**
> - Clearly labelled as a **Classroom Simulation** — nothing is published to external social media platforms.
> - All performance figures are produced by a transparent, deterministic simulation engine and prominently labelled as **Simulated Learning Data**.
> - Never awards, estimates, or implies Pass, Merit, or Distinction grades.
> - Never writes a student’s final evaluation or assignment report for them.

---

## Features Implemented

### Student Journey (8 Guided Stages)
1. **Onboarding Dashboard** — Café overview, guidance-only 8-stage progress checklist (explicitly non-grading), simulated KPI snapshot, and recent peer feedback.
2. **Café Profile & Objectives** — Café name, logo upload or safe sample assets, description, brand colour pickers, Unit 15 website URL, location, GBP (£) menu items, campaign dates, selectable/custom objectives, and measurable targets with objective-aware KPI guidance.
3. **Guided Campaign Plan** — Business requirements, purpose, target audience (age, location, interests, needs, online behaviour), chosen simulated platforms (**SnapGrid**, **TownSquare**, **ClipPulse**, **StreamReel**), keywords & hashtags, responsibilities & timescales, UK legal/ethical considerations (UK GDPR, ASA CAP Code, copyright, accessibility), risk register, Unit 15 website links, and synced publishing schedule. Includes explicit *"Why does this suit your café and target audience?"* prompts throughout.
4. **Content Planner & Post Preview** — Add, edit, reorder, filter, preview, publish, and delete planned posts across text, image, video, story, poll, quiz, and website link card formats. Includes image upload + safe local café photography/graphics and live deterministic factor previews.
5. **Private Simulated Class Feed & Café Profile** — Polished classroom-only social feed with likes, constructive comments, comment reporting, interactive polls, and structured peer feedback (*Suits target audience?*, *Suits objective?*, *Strength*, *Suggestion*).
6. **Deterministic Simulation Engine & Analytics Dashboard** — Seeded, repeatable 9-factor educational engine (audience fit, objective fit, content clarity, platform-format suitability, CTA strength, keywords/hashtags, Unit 15 link, timing/spacing, interaction prompt). Visualised with Recharts (targets vs simulated results, format comparison, posting-time comparison, version comparison) plus an **SEO Practice Tracker** (learning estimate clearly distinguished from real Google rankings) and a manual **Real Search Ranking Evidence** log.
7. **AI Campaign Coach** — Server-side **Gemini API** integration via an authenticated Supabase Edge Function (`ai-campaign-coach`) with strict non-grading system instructions, plus a clearly labelled **Demo Feedback Mode** when no API key is configured. Students record every suggestion as **Accepted**, **Adapted**, or **Not used** with their own written explanation.
8. **Campaign Versions, Student Reflection & Evidence Export** — Snapshot versions (`Initial plan`, `Reviewed plan`, `First content version`, `Improved content version`, `Final campaign`), 8-prompt student-authored Reflection Journal, and one-click export to:
   - **Editable Word Document (`.docx`)**
   - **Fixed PDF Snapshot (`.pdf`)**
   Both exports include embedded post visual snapshots, peer & AI decision logs, prominently labelled simulated analytics, a full Unit 8 Criteria Evidence Index (`B.P3`, `B.P4`, `C.P5`, `C.P6`, `C.P7`, `B.M2`, `C.M3`, `BC.D2`, `BC.D3`), and clear separation between `[Collected Fact]` and `[Student Analysis]`.

### Teacher / Administrator Hub
- Create and manage classes with auto-generated **Class Join Codes** (e.g. `BTEC-U8-26`).
- View student campaigns, guidance-only checklist progress, simulated analytics, and evidence reports within their classes.
- Moderate reported comments (hide or dismiss report), hide/restore class posts, and moderate peer feedback.

---

## Quick Start (Demo Mode — No Credentials Required)

Campaign Studio works out of the box in **clearly labelled Demo Mode** with realistic UK sample data (*Harbourside Roasters & Bakehouse* and classmate café *Clifton Chai & Bakes*) and an instant Demo Account Switcher (Student / Classmate / Teacher) in the sidebar.

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

To run a production typecheck and build:

```bash
npm run typecheck
npm run build
```

---

## Connecting Supabase (Production / Classroom Deployment)

### 1. Environment Variables
Copy `.env.example` to `.env.local` and supply your Supabase project values:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
VITE_FORCE_DEMO_MODE=false
```

> **Security:** Never place `GEMINI_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` or any `VITE_*` frontend variable.

### 2. Privacy-First Username Sign-Up (No Student Email Required)
Campaign Studio avoids collecting personal or college email addresses from students. Students register with only a **Display Name** (e.g. `Maya P.`), a **Username** (e.g. `maya.p26`), and a **Password**. Internally, usernames map to a non-personal `@campaignstudio.local` auth identifier so Supabase Auth + Row Level Security work securely without storing student emails.

**Required one-time Supabase toggle:**
1. Open **Supabase Dashboard → Authentication → Providers → Email**.
2. Turn **OFF** **Confirm email** and click **Save**.

This allows students to register and sign in immediately with just their chosen username and password.

### 3. Database Migrations & Row Level Security (RLS)
Run the two SQL migration files in your Supabase SQL Editor (or via `supabase db push`):

1. `supabase/migrations/001_initial_schema.sql` — Creates all 19 tables (`profiles`, `classes`, `class_memberships`, `cafe_profiles`, `campaigns`, `campaign_objectives`, `target_audiences`, `posts`, `post_media`, `simulated_analytics`, `post_likes`, `post_comments`, `poll_votes`, `peer_feedback`, `ai_feedback`, `campaign_versions`, `seo_records`, `reflections`, `report_records`).
2. `supabase/migrations/002_rls_and_storage.sql` — Enables Row Level Security on every table and configures the private `campaign-media` Storage bucket:
   - Students can create/edit only their own campaigns, plans, posts, and reflections.
   - Students can view and interact only with published posts inside classes they belong to.
   - Teachers can view campaigns/evidence and moderate posts, comments, and peer feedback only for classes they manage.

### 3. Configuring the AI Campaign Coach (Gemini API via Supabase Edge Function)
The AI Campaign Coach calls Gemini strictly on the server side through `supabase/functions/ai-campaign-coach/index.ts`.

1. Install and sign in to the [Supabase CLI](https://supabase.com/docs/guides/cli).
2. Link your project:
   ```bash
   supabase link --project-ref YOUR_PROJECT_REF
   ```
3. Store your Gemini API key securely as a Supabase Edge Function Secret:
   ```bash
   supabase secrets set GEMINI_API_KEY=your_actual_gemini_api_key
   ```
4. Deploy the Edge Function:
   ```bash
   supabase functions deploy ai-campaign-coach
   ```

Until `GEMINI_API_KEY` is configured and deployed, Campaign Studio automatically runs in clearly labelled **Demo Feedback Mode** so students can still complete every stage without interruption.

---

## Report Export Notes
- **Word (`.docx`)** is generated client-side via `docx` and saved via `file-saver`, embedding rasterised post snapshots and editable tables so students can add their own final analysis in Microsoft Word or Google Docs.
- **PDF (`.pdf`)** is generated client-side via `jsPDF` + `jspdf-autotable` for fixed submission snapshots.
