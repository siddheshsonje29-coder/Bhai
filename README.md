# Brainheaters AI – Bhai (The Agentic Study Orchestrator)

A complete, database-backed **Agentic Study Orchestrator** inspired by the [Brainheaters](https://www.brainheaters.in/) academic ecosystem for Indian engineering students across **Mumbai University**, **Gujarat University**, and **Pune University (SPPU)**.

**Bhai** serves as the central Master Super Agent that connects live student progress, material completion (`BH_NOTES`, `PYQ`, `VIVA`, `QBANK`, `LMR`), module-level quiz/lab weaknesses, existing saved agent artifacts (`Pluto`, `Kabir`, `Lilic`, `Uzi`), exam countdowns, and persistent study plans—powered by **Google Gemini (`gemini-3.5-flash` / `gemini-3.5-flash-lite`)**, **Vercel AI SDK**, **Prisma ORM**, and **SQLite / Turso (libSQL)**.

---

## Quick Start (< 3 Minutes)

```bash
# 1. Configure environment variables
cp .env.example .env
# Add your GEMINI_API_KEY in .env (server-side only)

# 2. Install dependencies, run Prisma migration & seed 3 student personas
npm install
npx prisma migrate dev --name init
npm run db:seed

# 3. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (or [http://localhost:3000/dashboard](http://localhost:3000/dashboard)).

---

## Table of Contents

1. [Project Introduction](#1-project-introduction)
2. [Problem Statement](#2-problem-statement)
3. [Project Objectives](#3-project-objectives)
4. [System Architecture & Workflow](#4-system-architecture--workflow)
5. [Technology Stack](#5-technology-stack)
6. [Project Structure](#6-project-structure)
7. [Database Architecture & Aggregation Math](#7-database-architecture--aggregation-math)
8. [Five Zod-Validated Backend Agent Tools](#8-five-zod-validated-backend-agent-tools)
9. [Specialist Agent Delegation (Uzi, Kabir, Lilic)](#9-specialist-agent-delegation-uzi-kabir-lilic)
10. [API Endpoints & SSE Streaming Protocol](#10-api-endpoints--sse-streaming-protocol)
11. [Gemini Integration, Timeouts & Automatic Fallback](#11-gemini-integration-timeouts--automatic-fallback)
12. [Developer Trace Drawer & Short-TTL Caching](#12-developer-trace-drawer--short-ttl-caching)
13. [Frontend Workspace & Interactive Action Cards](#13-frontend-workspace--interactive-action-cards)
14. [Demo Student Personas](#14-demo-student-personas)
15. [Security & Data Validation](#15-security--data-validation)
16. [Installation, Environment & Database Commands](#16-installation-environment--database-commands)
17. [Testing & Evaluation Suite](#17-testing--evaluation-suite)
18. [Vercel + Turso/libSQL Production Deployment](#18-vercel--tursolibsql-production-deployment)
19. [Loom Demonstration Guide (2–3 Minutes)](#19-loom-demonstration-guide-23-minutes)
20. [Screenshots & Known Limitations](#20-screenshots--known-limitations)

---

## 1. Project Introduction

Engineering students preparing for end-semester examinations and ATKTs often rely on disconnected tools: PDF notes, previous-year question papers, standalone question banks, quiz logs, and ad-hoc chatbots. **Brainheaters AI – Bhai** acts as an intelligent academic coordinator that understands:

- What materials the student has already read (`readPages / totalPages`, `completedPyqs / totalPyqs`).
- Which modules are weakest based on actual quiz and lab scores.
- Which Pluto notes, Kabir QBanks/PYQ packs, Lilic doubts, and Uzi rule guides already exist so duplicate content is avoided.
- How many days remain until each examination.
- What concrete study tasks should be scheduled and persisted next.

---

## 2. Problem Statement

Stateless academic chatbots fail students in four ways:
1. **Zero Academic Context:** They cannot inspect real page-level progress or quiz/lab score gaps.
2. **Duplicate Generation:** They regenerate notes or question banks when saved Pluto/Kabir work already exists.
3. **No Persistent Action:** Advice stays trapped in chat text instead of creating persistent study tasks.
4. **No Observability or Reliability:** They lack per-turn latency/token/cost traces, model fallback handling, and grounded university-rule disclaimers.

---

## 3. Project Objectives

- Build an end-to-end **Master Super Agent** (`orchestrator.ts`) backed by **five Zod-validated Prisma tools**.
- Deliver real-time **SSE streaming** of live execution steps, specialist handoffs, Gemini text deltas, interactive Action Cards, and per-turn Developer Traces.
- Guarantee **strict per-student isolation** across three seeded student personas (`rohan-sharma`, `priya-patel`, `aarav-mehta`) in both backend tools and frontend stream state.
- Ensure **production readiness** for Vercel with Turso/libSQL (`@prisma/adapter-libsql`), strict TypeScript, ESLint, and a 26-test Vitest verification suite.

---

## 4. System Architecture & Workflow

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                   Frontend Workspace (Next.js App Router)                  │
│  AppSidebar │ Topbar + PersonaSwitcher (abort-safe persona isolation)      │
│  ChatWorkspace (SSE stream, ToolProgress, AgentHandoff, ActionCards,       │
│                 View Execution Trace Drawer)                               │
│  StudentSnapshot (Profile, SubjectProgress, WeakTopics, Artifacts,         │
│                   StudyPlan, UpcomingExams)                                │
└─────────────────────────────────────┬──────────────────────────────────────┘
                                      │ POST /api/bhai (SSE: text/event-stream)
                                      │ GET  /api/students & /api/students/[id]
                                      │ POST / PATCH /api/actions
                                      ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                Central Orchestrator (src/lib/agent/orchestrator.ts)        │
│  1. Zod Request Validation (ChatRequestSchema)                             │
│  2. Intent Detection & Subject Alias Matching (intent.ts)                  │
│  3. Dynamic Tool Selection + 45s Short-TTL Read Cache (cache.ts)           │
│  4. Minimal-Slice Specialist Delegation (Uzi / Kabir / Lilic)              │
│  5. Grounded Context & DB-Backed Action Card Generation (context-builder)  │
│  6. Gemini Primary -> Fallback Stream + Token/Cost Telemetry (fallback.ts) │
└───────┬─────────────────────────────┬──────────────────────────────┬───────┘
        │                             │                              │
        ▼                             ▼                              ▼
┌───────────────────┐       ┌──────────────────┐        ┌────────────────────┐
│ 5 Agent Tools     │       │ Specialist Slice │        │ Vercel AI SDK      │
│ (Zod I/O + Prisma)│       │ Uzi (Demo Rules) │        │ @ai-sdk/google     │
│                   │       │ Kabir / Lilic    │        │ streamText()       │
└───────┬───────────┘       └──────────────────┘        └────────────────────┘
        │
        ▼
┌────────────────────────────────────────────────────────────────────────────┐
│            Prisma ORM 6.19.3 (SQLite Local / Turso libSQL Prod)            │
│  Student · Subject · MaterialProgress · ModulePerformance ·                │
│  AgentArtifact · StudyTask · Exam                                          │
└────────────────────────────────────────────────────────────────────────────┘
```

### Core Request Lifecycle

1. **Input & Validation:** User submits a query or clicks one of 6 dynamic starter prompts. `POST /api/bhai` validates `{ studentId, query, history, simulateFallback }` via `ChatRequestSchema`.
2. **Intent Classification:** `classifyIntent` inspects the query + student's enrolled subjects (including aliases like `OS`, `DS`, `CN`, `DBMS`, `DLCA`, `TOC`) and picks only the required tools and specialist (`UZI`, `KABIR`, `LILIC`, or `NONE`).
3. **Live Tool Execution:** Selected read tools query Prisma (checking the 45-second TTL `readCache` first) and emit live `step` events (`running` → `success` or `error` with `latencyMs` and `cacheHit`).
4. **Specialist Delegation:** When triggered, `consultSpecialist` receives **only** the relevant student slice (never the full database) and emits a visible `specialist` handoff card.
5. **Streaming & Fallback:** `executeGeminiWithFallback` calls `streamText` (`ai` + `@ai-sdk/google`) on `GEMINI_PRIMARY_MODEL` (`gemini-3.5-flash`) with a 15-second `AbortController` timeout, automatically falling back to `GEMINI_FALLBACK_MODEL` (`gemini-3.5-flash-lite`) on timeout, failure, or developer-enabled `simulateFallback`.
6. **Action Cards & Database Mutation:** Bhai emits `ActionCard` payloads grounded in real DB records. Clicking **Add 3-Day Recovery Plan** calls `POST /api/actions`, persists `StudyTask` rows inside a Prisma transaction, invalidates the student's read cache, and immediately refreshes the right-side **My Study Plan**.
7. **Telemetry:** Every turn concludes with a `trace` event populating the collapsed-by-default **View Execution Trace** drawer.

---

## 5. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js `16.5.1` (App Router, Cache Components + `connection()`), React `19.3.1`, TypeScript `^5` (`strict: true`), Tailwind CSS `4.3.3`, Lucide React |
| **Backend & Validation** | Next.js Route Handlers, Zod `^4` (strict input + output validation + discriminated action unions) |
| **AI & Streaming** | Vercel AI SDK (`ai@7.1.4`), `@ai-sdk/google@4.0.138`, `@ai-sdk/react@4.0.200`, `gemini-3.5-flash` (primary) & `gemini-3.5-flash-lite` (fallback) |
| **Database & Adapter** | Prisma ORM `6.19.3`, SQLite (local `file:./dev.db`), Turso / libSQL (`@prisma/adapter-libsql@6.19.3` + `@libsql/client@0.8.1`) |
| **Testing** | Vitest `5.1.2`, `tsx` |

---

## 6. Project Structure

```text
c:\BHAI/
├── prisma/
│   ├── schema.prisma              # 7 relational models with cascade deletes & indexes
│   ├── seed.ts                    # Idempotent seedDatabase() for 3 student personas
│   └── migrations/                # Initial SQLite migration (20261211111842_init)
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── actions/route.ts   # POST (execute ActionCard) & PATCH (toggle task status)
│   │   │   ├── bhai/route.ts      # POST SSE streaming orchestrator endpoint
│   │   │   ├── students/route.ts  # GET list of personas + server runtime flags
│   │   │   └── students/[studentId]/route.ts # GET full live dashboard payload
│   │   ├── dashboard/page.tsx     # Workspace route (Suspense + BhaiWorkspaceLoader)
│   │   ├── globals.css            # Clean light academic theme tokens
│   │   ├── layout.tsx             # Root layout & Geist typography
│   │   └── page.tsx               # Primary entry route
│   ├── components/
│   │   ├── chat/                  # ActionCard, AgentHandoff, ChatInput, ChatMessage,
│   │   │                          # ChatWorkspace, StarterPrompts, ToolProgress
│   │   ├── dashboard/             # AgentArtifacts, ProgressOverview, StudentSnapshot,
│   │   │                          # StudyPlan, SubjectProgress, UpcomingExams, WeakTopics
│   │   ├── layout/                # AppSidebar, BhaiWorkspaceLoader, DashboardShell, Topbar
│   │   ├── student/               # PersonaSwitcher
│   │   ├── trace/                 # ToolExecutionLog, TraceDrawer
│   │   └── ui/                    # Badge, Button, Card, Modal
│   ├── lib/
│   │   ├── agent/                 # context-builder, intent, orchestrator, prompts,
│   │   │                          # specialist-agents, uzi-rules
│   │   ├── ai/                    # fallback, gemini, telemetry
│   │   ├── db/prisma.ts           # PrismaClient singleton (SQLite / Turso libSQL adapter)
│   │   ├── schemas/               # action.schema, student.schema, tool.schema
│   │   ├── services/              # student.service, study-plan.service
│   │   ├── tools/                 # progress, weak-topics, artifacts, study-plan, actions
│   │   └── utils/                 # cache.ts (45s TTL) & utils.ts (sanitization)
│   └── types/                     # agent.ts, student.ts, trace.ts
├── tests/
│   ├── tools.test.ts              # 6 tests: Zod schemas, 5 tools, TTL cache, DB persistence
│   ├── orchestrator.test.ts       # 6 tests: routing, specialists, telemetry, tool failures
│   ├── evaluation.test.ts         # 9 tests: 8-prompt eval + ActionCard DB mutation
│   └── streaming-and-routes.test.ts # 5 tests: timeout/fallback, live SSE, HTTP routes
├── .env.example
├── .gitignore
├── next.config.ts                 # cacheComponents + serverExternalPackages for libSQL
├── package.json
├── vitest.config.mts
└── README.md
```

---

## 7. Database Architecture & Aggregation Math

Defined in [`prisma/schema.prisma`](prisma/schema.prisma):

1. **`Student`**: `id`, `name`, `semester`, `branch`, `university`, `avatar`, `weeklyReadingHours`, `weeklyReadingTarget`, `studyStreak`
2. **`Subject`**: `id`, `name`, `code`, `studentId` (`@@unique([studentId, name])`, cascade delete)
3. **`MaterialProgress`**: `id`, `type` (`BH_NOTES | PYQ | VIVA | QBANK | LMR | SOLUTIONS`), `title`, `totalPages`, `readPages`, `subjectId`
4. **`ModulePerformance`**: `id`, `module`, `quizScore`, `labScore`, `subjectId`
5. **`AgentArtifact`**: `id`, `agent` (`PLUTO | KABIR | LILIC | UZI`), `type` (`NOTE | QBANK | PYQ_PACK | VIVA_IMP | FORMULA_LIST | DOUBT | RULE_GUIDE`), `title`, `subject`, `content`, `createdAt`, `studentId`
6. **`StudyTask`**: `id`, `title`, `description`, `subject`, `dueDate`, `status` (`PENDING | IN_PROGRESS | COMPLETED`), `priority` (`HIGH | MEDIUM | LOW`), `studentId`, `createdAt`
7. **`Exam`**: `id`, `subject`, `examDate`, `examType`, `studentId`

### Progress & Weakness Calculations (100% Derived from Seeded DB Rows)

- **Overall Subject Progress:** Page-weighted completion across all materials in the subject:  
  `overallProgressPercent = Math.round((sum(readPages) / sum(totalPages)) * 100)`
- **Separate Material Metrics:** BH Notes, PYQ count (`readPages >= totalPages`), VIVA, QBank, and LMR are computed and displayed independently so overall progress is never conflated with BH Notes completion (e.g., Rohan's Operating Systems is `50/119 = 42%` overall, while his OS BH Notes are `32/50 = 64%` with `18` pages remaining and `0/3` PYQs completed).
- **Module Weakness Formula:**  
  `combinedScore = 0.65 * quizScore + 0.35 * labScore`  
  - `CRITICAL`: `quizScore < 40 || combinedScore < 50`
  - `WEAK`: `quizScore < 60 || combinedScore < 65`
  - `MODERATE`: `combinedScore < 75`
  - `STRONG`: `combinedScore >= 75`

---

## 8. Five Zod-Validated Backend Agent Tools

All five tools enforce strict **Zod input and output validation** (`src/lib/schemas/tool.schema.ts`, `src/lib/schemas/action.schema.ts`) and run real Prisma queries:

| Tool | File | Inputs | Outputs | Cache |
| :--- | :--- | :--- | :--- | :--- |
| `get_student_progress` | [`progress.tool.ts`](src/lib/tools/progress.tool.ts) | `{ studentId, subject? }` | Student summary, aggregation formula, subject-wise overall %, material breakdown, completed/remaining pages, PYQ counts, VIVA/QBank/BH Notes %, reading hours vs target, streak | 45s TTL |
| `get_weak_topics` | [`weak-topics.tool.ts`](src/lib/tools/weak-topics.tool.ts) | `{ studentId, subject? }` | Weakness formula, subject-wise & module-wise quiz/lab scores, sorted `weakestModules`, `weakestSubjects`, prioritized recommendations | 45s TTL |
| `get_agent_artifacts` | [`artifacts.tool.ts`](src/lib/tools/artifacts.tool.ts) | `{ studentId, subject?, agent? }` | Sanitized Pluto notes, Kabir QBanks/PYQ packs/VIVA IMPs/formula lists, Lilic doubts, Uzi rule guides with real artifact IDs, previews, content, and dates | 45s TTL |
| `get_study_plan` | [`study-plan.tool.ts`](src/lib/tools/study-plan.tool.ts) | `{ studentId, range: "today" \| "3days" \| "week" }` | Date-partitioned `overdueTasks`, `todayTasks`, `upcomingTasks`, `completedTasks`, `upcomingExams` with `daysRemaining`, and `studyOpportunities` | 45s TTL |
| `mutate_study_plan_or_recommend_action` | [`actions.tool.ts`](src/lib/tools/actions.tool.ts) | `{ studentId, action }` (discriminated union) | Executes `SCHEDULE_REVISION` (atomic Prisma `$transaction` insert + cache invalidation), `OPEN_PLUTO_NOTE`, `OPEN_KABIR_PACK`, `START_QUIZ`, or `ASK_UZI_RULE` | Never cached (invalidates student cache) |

---

## 9. Specialist Agent Delegation (Uzi, Kabir, Lilic)

Implemented in [`src/lib/agent/specialist-agents.ts`](src/lib/agent/specialist-agents.ts) and surfaced visibly via [`AgentHandoff.tsx`](src/components/chat/AgentHandoff.tsx). Specialists receive **only the relevant context slice**, never the full database:

- **Uzi (`UZI`)**: Triggered on ATKT recovery, passing criteria, grace marks, and university eligibility queries. Queries [`src/lib/agent/uzi-rules.ts`](src/lib/agent/uzi-rules.ts)—a clearly labelled **Seeded Demo University Rules Fixture** for Mumbai, Gujarat, and Pune Universities—and always sets `requiresVerification: true` so students verify against official university circulars.
- **Kabir (`KABIR`)**: Triggered on QBank, PYQ analysis, VIVA IMP, and formula sheet requests. Inspects existing Kabir packs first to prevent duplicate generation and targets weak modules.
- **Lilic (`LILIC`)**: Triggered on concept explanation and doubt queries. Builds step-by-step teaching plans grounded in existing Lilic doubts/Pluto notes and module quiz/lab scores.

---

## 10. API Endpoints & SSE Streaming Protocol

- **`GET /api/students`** ([`route.ts`](src/app/api/students/route.ts))  
  Returns all seeded student personas plus safe server runtime metadata (`geminiConfigured`, `primaryModel`, `fallbackModel` — never exposing `GEMINI_API_KEY`).
- **`GET /api/students/[studentId]`** ([`route.ts`](src/app/api/students/[studentId]/route.ts))  
  Validates `studentId` via `StudentIdSchema` and returns the complete `StudentDashboardPayload` assembled via the backend tools.
- **`POST /api/actions` & `PATCH /api/actions`** ([`route.ts`](src/app/api/actions/route.ts))  
  - `POST` validates discriminated action payloads (`MutateOrRecommendInputSchema`) and executes `mutateStudyPlanOrRecommendAction`.  
  - `PATCH` validates `TaskStatusUpdateSchema`, verifies task ownership by `studentId`, updates `StudyTask.status` in Prisma, and invalidates `readCache`.
- **`POST /api/bhai`** ([`route.ts`](src/app/api/bhai/route.ts))  
  Streams `text/event-stream` (`Cache-Control: no-cache, no-transform`, `X-Accel-Buffering: no`) emitting typed JSON SSE events:
  - `{ type: "step", step }` — live `running` / `success` / `error` status for intent, each tool, specialist, and synthesis
  - `{ type: "specialist", consultation }` — Uzi / Kabir / Lilic handoff summary
  - `{ type: "text-delta", delta }` — progressive token deltas from Gemini
  - `{ type: "actions", actions }` — validated DB-backed Action Card payloads
  - `{ type: "trace", trace }` — full `DeveloperTrace` telemetry
  - `{ type: "error", message, recoverable }` — honest error propagation if API key is missing or both models fail
  - `{ type: "done" }`

---

## 11. Gemini Integration, Timeouts & Automatic Fallback

Implemented in [`src/lib/ai/gemini.ts`](src/lib/ai/gemini.ts), [`src/lib/ai/fallback.ts`](src/lib/ai/fallback.ts), and [`src/lib/ai/telemetry.ts`](src/lib/ai/telemetry.ts):

- **Models:** `GEMINI_PRIMARY_MODEL` (`gemini-3.5-flash`) and `GEMINI_FALLBACK_MODEL` (`gemini-3.5-flash-lite`), invoked server-side via `createGoogleGenerativeAI({ apiKey })` and `streamText` with `stopWhen: stepCountIs(3)` and student-scoped Zod tools.
- **Timeout & Retry:** Primary and fallback calls each enforce a `15,000ms` `AbortController` timeout (`PRIMARY_MODEL_TIMEOUT_MS`, `FALLBACK_MODEL_TIMEOUT_MS`). Max 1 primary attempt + 1 fallback attempt.
- **Automatic & Simulated Fallback:** On primary error/timeout—or when `simulateFallback: true` is toggled in **Developer Tools**—Bhai records `fallbackTriggered: true`, `simulatedFallback` flag, and `errorInfo`, then retries on `GEMINI_FALLBACK_MODEL`.
- **Honest Failure Handling:** If `GEMINI_API_KEY` is unset or both models fail, Bhai surfaces a clear error notice without fabricating academic advice and marks `tokenUsage.availability = "unavailable"`.

---

## 12. Developer Trace Drawer & Short-TTL Caching

- **View Execution Trace Drawer** ([`TraceDrawer.tsx`](src/components/trace/TraceDrawer.tsx), [`ToolExecutionLog.tsx`](src/components/trace/ToolExecutionLog.tsx)): Collapsed by default on every assistant message. Expanding it displays:
  - **Total Latency (`ms`)**, **Input Tokens**, **Output Tokens**, **Total Tokens**, **Estimated API Cost (USD)**, and **Fallback Status** (`Primary OK` / `Triggered` / `Simulated Triggered`)
  - **Intent**, **Selected Model** (with primary/fallback names), **Specialist**, and **Cache Hit**
  - **Per-Tool Log:** tool name, execution status, `cacheHit` vs `DB Query` badge, individual `latencyMs`, serialized `args`, and expandable **View Tool Output** JSON
- **Short-TTL Read Cache** ([`cache.ts`](src/lib/utils/cache.ts)): 45-second TTL in-memory cache keyed by `${studentId}:<tool>:<filters>`. Mutation operations (`SCHEDULE_REVISION` and task status `PATCH`) are never cached and immediately call `readCache.invalidateStudent(studentId)`.

---

## 13. Frontend Workspace & Interactive Action Cards

- **Clean Light Academic UI:** White surfaces (`#FFFFFF`) over `#F8FAFC`, `#E2E8F0` borders, deep indigo accents (`#3730A3` / `#4F46E5`), responsive mobile navigation + slide-over Student Snapshot drawer.
- **Sidebar Views (`AppSidebar.tsx` / `DashboardShell.tsx`):**
  - **Dashboard** & **Chat with Bhai** (3-column workspace with 6 dynamic starter prompts replacing `[Subject Name]` per active student)
  - **My Study Plan** (interactive task list with persistent Done/Pending toggles)
  - **My Resources** (browse and inspect saved Pluto, Kabir, Lilic, and Uzi artifacts)
  - **Student Profile** (full material-by-material breakdown and weakness metrics)
  - **Developer Tools** (Simulated Fallback Mode toggle, active model info, recent turn traces)
- **Interactive Action Cards (`ActionCard.tsx`):**
  - **Add 3-Day Recovery / Revision Plan (`SCHEDULE_REVISION`)**: Persists 3 prioritized tasks to Prisma, locks against duplicate submission, and refreshes the right-side Study Plan immediately.
  - **Open Saved Pluto Note (`OPEN_PLUTO_NOTE`)** & **Open Kabir Pack (`OPEN_KABIR_PACK`)**: Fetches and opens the actual database artifact in a modal (with a shortcut to **My Resources**).
  - **Start Practice Quiz (`START_QUIZ`)**: Opens an interactive, domain-specific MCQ drill (Deadlocks, Memory Management, Graphs/BFS/DFS, TCP Congestion Control/Subnetting, etc.) with live scoring and explanations.
  - **Consult Uzi (`ASK_UZI_RULE`)**: Opens Uzi's grounded demo rule card with explicit official circular verification badge.

---

## 14. Demo Student Personas

Switch instantaneously via the topbar **Persona Switcher** ([`PersonaSwitcher.tsx`](src/components/student/PersonaSwitcher.tsx)):

| Persona | ID | Profile | Key Seeded Metrics |
| :--- | :--- | :--- | :--- |
| **Rohan Sharma** | `rohan-sharma` | Sem 5 • Computer Engineering • Mumbai University | **OS ATKT in 4 days**; OS overall `42%` (`50/119` pages); OS BH Notes `32/50 = 64%` (`18` left); OS PYQs `0/3`; Deadlocks Quiz `30%` (`CRITICAL`), Memory Mgmt `45%` (`WEAK`); 1 overdue task; Pluto Banker's note, Kabir Deadlocks QBank, Kabir OS VIVA IMP, Lilic Memory doubt, Uzi MU ATKT guide |
| **Priya Patel** | `priya-patel` | Sem 3 • Computer Engineering • Gujarat University | **Exam-week** (`DS` exam in 2 days); Data Structures overall `68%` (`82/120` pages, `1/2` PYQs); Graphs Quiz `48%`, Trees `60%`; saved Pluto AVL cheat sheet, Kabir Graphs/Trees IMP pack, Lilic Dijkstra doubt |
| **Aarav Mehta** | `aarav-mehta` | Sem 5 • Computer Engineering • Pune University | **Consistent learner** (`18`-day streak, `14.5h / 14h` weekly target); Computer Networks overall `90%` (`126/140` pages, `3/3` PYQs); high quiz/lab scores (`79%–94%`); saved Pluto TCP summary, Kabir CN PYQ pack, Lilic BGP/OSPF doubt |

---

## 15. Security & Data Validation

- **Server-Only Secrets:** `GEMINI_API_KEY` and `TURSO_AUTH_TOKEN` are never imported in Client Components or returned by API routes; `.gitignore` ignores `.env*` while explicitly keeping `!.env.example`.
- **Zod Input & Output Validation:** Every API request body, route param, tool input, tool output, and discriminated action payload is validated with Zod before use.
- **Cross-Student Isolation:** All database queries, artifact lookups, and task status updates scope strictly by `studentId` (verified in automated tests); switching personas in the UI aborts any in-flight stream and isolates message/trace history per `studentId`.
- **Prompt Injection & Content Sanitization:** Retrieved artifact text passes through `sanitizeAcademicContent()` (`src/lib/utils.ts`) to strip script tags and common override directives, and `BHAI_SYSTEM_PROMPT` instructs Gemini to treat artifact content strictly as academic material.

---

## 16. Installation, Environment & Database Commands

Copy [`.env.example`](.env.example) to `.env`:

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_PRIMARY_MODEL=gemini-3.5-flash
GEMINI_FALLBACK_MODEL=gemini-3.5-flash-lite
DATABASE_URL="file:./dev.db"
TURSO_DATABASE_URL=
TURSO_AUTH_TOKEN=
```

Available npm scripts ([`package.json`](package.json)):

- `npm run dev` — Start Next.js development server on `http://localhost:3000`
- `npm run build` — Run `prisma generate && next build`
- `npm run start` — Start production Next.js server
- `npm run lint` — Run ESLint (`eslint`)
- `npm run test` — Run all Vitest test suites (`vitest run`)
- `npm run db:migrate` — Run `prisma migrate dev`
- `npm run db:push` — Push Prisma schema without creating migration files
- `npm run db:seed` — Seed/reset all 3 student personas (`tsx prisma/seed.ts`)

---

## 17. Testing & Evaluation Suite

Run the complete test suite:

```bash
npm run test
```

All **26 tests across 4 files** cover:

1. **[`tests/tools.test.ts`](tests/tools.test.ts) (6 tests):** Zod input/output schemas, `get_student_progress` math (Rohan 42% / 64% BH Notes / 0/3 PYQs, Priya 68%, Aarav 90%), `get_weak_topics`, `get_agent_artifacts` (Pluto, Kabir QBank/Formula/VIVA IMP, Lilic, Uzi), `get_study_plan` (`today` / `3days` / `week` ranges), `mutate_study_plan_or_recommend_action` (`SCHEDULE_REVISION`, `OPEN_PLUTO_NOTE`, `START_QUIZ`, `ASK_UZI_RULE`, cross-student rejection, missing student error), and 45s TTL cache hit/invalidation.
2. **[`tests/orchestrator.test.ts`](tests/orchestrator.test.ts) (6 tests):** Intent detection, specialist routing (Uzi, Kabir, Lilic), grounded context assembly, token/cost telemetry normalization, missing-key graceful error (zero fabricated text), and single-tool failure resilience.
3. **[`tests/evaluation.test.ts`](tests/evaluation.test.ts) (9 tests):** 8 sample prompts across Rohan, Priya, and Aarav asserting expected tool calls, specialist routing, zero hallucinated scores, zero fabricated artifacts, strict student isolation, plus end-to-end Action Card DB mutation.
4. **[`tests/streaming-and-routes.test.ts`](tests/streaming-and-routes.test.ts) (5 tests):** Mocked primary-timeout -> fallback-model recovery, simulated fallback mode, both-models-failing error propagation, live SSE event streaming from `POST /api/bhai`, and HTTP route persistence/isolation across `/api/students`, `/api/students/[studentId]`, and `/api/actions`.

---

## 18. Vercel + Turso/libSQL Production Deployment

1. Create a persistent Turso database:
   ```bash
   turso db create bhai-agent
   turso db show bhai-agent --url
   turso db tokens create bhai-agent
   ```
2. Push the Prisma schema and seed the database:
   ```bash
   DATABASE_URL="libsql://your-db.turso.io" npx prisma db push
   TURSO_DATABASE_URL="libsql://your-db.turso.io" TURSO_AUTH_TOKEN="..." npm run db:seed
   ```
   *(If a fresh Turso database is empty on first request, `ensureSeeded()` in `student.service.ts` also seeds the 3 demo personas automatically.)*
3. Push your repository to GitHub (confirm `.env` and `prisma/dev.db` are excluded via `.gitignore`).
4. Import the project in **Vercel** and set Environment Variables:
   - `GEMINI_API_KEY`
   - `GEMINI_PRIMARY_MODEL=gemini-3.5-flash`
   - `GEMINI_FALLBACK_MODEL=gemini-3.5-flash-lite`
   - `DATABASE_URL=file:./dev.db`
   - `TURSO_DATABASE_URL=libsql://...`
   - `TURSO_AUTH_TOKEN=...`
5. Deploy — Vercel runs `postinstall` (`prisma generate`) and `npm run build` (`prisma generate && next build`), using `@prisma/adapter-libsql` via [`src/lib/db/prisma.ts`](src/lib/db/prisma.ts).

---

## 19. Loom Demonstration Guide (2–3 Minutes)

1. **0:00–0:20 — Overview:** Introduce Brainheaters AI – Bhai as the orchestrator connecting student progress, weak modules, existing Pluto/Kabir/Lilic artifacts, exams, and persistent study plans.
2. **0:20–0:40 — Persona Switching:** Switch between **Rohan Sharma** (OS ATKT in 4 days, 42% OS), **Priya Patel** (DS 68%, exam in 2 days), and **Aarav Mehta** (CN 90%, 18-day streak), showing all dashboard sections and starter prompts update cleanly.
3. **0:40–1:20 — Agentic Orchestration & Uzi Delegation:** As Rohan, ask `"How can I clear my ATKT in Operating Systems?"` Highlight live tool steps, visible **Uzi** handoff banner, and personalized streaming recovery advice referencing `32/50` BH Notes, `0/3` PYQs, `30%` Deadlocks, and existing Pluto/Kabir work.
4. **1:20–1:45 — Action Card DB Persistence:** Click **+ Add 3-Day OS ATKT Recovery Plan**, show the right-side **My Study Plan** update immediately, and refresh the page to prove SQLite/Turso persistence.
5. **1:45–2:10 — View Execution Trace:** Expand **View Execution Trace** to show `toolsCalled`, arguments, expandable JSON tool outputs, latencies, token counts, cost estimate, and specialist.
6. **2:10–2:30 — Simulated Fallback:** Open **Developer Tools**, enable **Simulated Fallback Mode**, ask a query, and show `fallbackTriggered: true`, `Simulated Fallback`, and `selectedModel: gemini-3.5-flash-lite` in the trace.
7. **2:30–2:50 — Repository & Deployment:** Show [`prisma/schema.prisma`](prisma/schema.prisma), `tests/`, `README.md`, and Vercel + Turso deployment configuration.

---

## 20. Screenshots & Known Limitations

### Screenshots
*(Capture and place screenshots under `docs/screenshots/` after running locally or deploying to Vercel:)*
- `docs/screenshots/rohan-atkt-workspace.png` — Main 3-column workspace with live tool execution & Uzi delegation
- `docs/screenshots/action-card-plan-update.png` — 3-Day OS ATKT Recovery Plan updating My Study Plan
- `docs/screenshots/developer-trace-drawer.png` — Expanded View Execution Trace & Simulated Fallback telemetry

### Known Limitations
- **Proof-of-Concept Scope:** Uses a self-seeded SQLite/Turso database rather than live Brainheaters production APIs.
- **Uzi Knowledge Fixture:** Uses a clearly labelled demo regulation fixture ([`uzi-rules.ts`](src/lib/agent/uzi-rules.ts)) for Mumbai, Gujarat, and Pune Universities; official university examination circulars must always be verified separately.
- **Per-Instance Short-TTL Cache:** The 45-second `readCache` runs in server memory per process instance; mutations invalidate immediately on the executing instance.
- **Gemini Key Required for Live Generation:** Without a valid `GEMINI_API_KEY`, backend tools, specialists, Action Cards, and Developer Trace execute normally while the chat displays an honest setup error rather than fabricated AI prose.
