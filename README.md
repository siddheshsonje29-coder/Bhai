# Bhai – The Agentic Study Orchestrator

**Bhai – The Agentic Study Orchestrator** (`Brainheaters AI – Bhai`) is an AI-powered academic master agent built for engineering students, inspired by the [Brainheaters](https://www.brainheaters.in/) academic ecosystem. It coordinates student academic progress, existing study artifacts, weak-topic diagnostics, persistent study planning, and specialist AI agents (`Uzi`, `Kabir`, and `Lilic`) through a grounded, tool-driven architecture.

---

## 2. Project Overview

### Problem Being Addressed
Engineering students preparing for semester examinations and ATKTs often rely on disconnected tools—notes, question banks, previous year question papers (PYQs), doubt solvers, and static schedules. Generic chatbots lack access to a student's real reading progress, quiz/lab scores, saved materials, or exam countdowns, causing generic advice and duplicate content generation.

### Why an Academic Master Agent Is Useful
Rather than acting as a stateless Q&A bot, **Bhai** orchestrates the full academic picture before answering. It checks what the student has already studied, identifies where scores are weakest, reuses existing saved work, consults the right specialist agent when needed, and converts advice into persistent database actions.

### How Bhai Connects Information & Produces Grounded Recommendations
When a student submits a question, Bhai's central orchestrator (`src/lib/agent/orchestrator.ts`) detects intent, executes only the relevant Zod-validated Prisma tools, routes specialized queries to `Uzi`, `Kabir`, or `Lilic` with minimal context slices, streams a response from Google Gemini grounded in those exact tool results, and surfaces interactive **Action Cards** that persist changes directly to the database and refresh the dashboard.

---

## 3. Key Features

### Implemented Features
- **Student Persona Switching:** One-click switching between three isolated demo engineering students (`Rohan Sharma`, `Priya Patel`, `Aarav Mehta`) via `PersonaSwitcher.tsx`, aborting any in-flight stream on switch.
- **Academic Progress Tracking:** Page-weighted overall subject completion alongside separate material-level metrics (`BH_NOTES`, `PYQ`, `VIVA`, `QBANK`, `LMR`) and remaining page/PYQ counts.
- **Weak-Topic Analysis:** Transparent weighted weakness scoring (`0.65 * quizScore + 0.35 * labScore`) classifying modules into `CRITICAL`, `WEAK`, `MODERATE`, and `STRONG` with prioritized next steps.
- **Existing Agent Artifact Retrieval:** Searches saved `Pluto` notes, `Kabir` QBanks / PYQ packs / VIVA IMPs / formula lists, `Lilic` doubts, and `Uzi` rule guides with sanitization so existing work is reused instead of duplicated.
- **Personalized Study Planning:** Date-partitioned `Overdue`, `Today`, `Upcoming`, and `Completed` tasks (`today`, `3days`, `week` ranges), upcoming exam countdowns, and persistent completion toggles.
- **Specialist Agent Delegation:** Dynamic routing to **Uzi** (university/ATKT rules from a labelled demo fixture), **Kabir** (QBank/PYQ/IMP strategy), and **Lilic** (step-by-step concept teaching) with visible UI handoff cards (`AgentHandoff.tsx`).
- **Interactive Action Cards:** One-click cards for `SCHEDULE_REVISION` (persisted via Prisma `$transaction`), `OPEN_PLUTO_NOTE`, `OPEN_KABIR_PACK`, `START_QUIZ`, and `ASK_UZI_RULE`.
- **Streaming AI Responses & Live Execution Steps:** Server-Sent Events (`POST /api/bhai`) streaming real-time `running` / `success` / `error` step progress (`ToolProgress.tsx`) followed by progressive Gemini text deltas.
- **Developer Execution Trace:** Collapsible **View Execution Trace** drawer (`TraceDrawer.tsx`) on every assistant message showing `toolsCalled`, tool arguments, expandable tool outputs, per-tool latency, total latency, input/output/total tokens, estimated cost, selected model, specialist, `cacheHit`, and fallback status.
- **Gemini Model Fallback & Short-TTL Cache:** Automatic fallback from primary (`gemini-3.5-flash`) to secondary (`gemini-3.5-flash-lite`) on timeout or error, developer-controlled **Simulated Fallback Mode**, and a 45-second TTL read cache (`readCache`) invalidated on mutations.

### Incomplete / External-Pending Items
- **Live Brainheaters Platform Integration:** Uses a self-seeded SQLite/Turso POC database rather than live private Brainheaters student APIs.
- **Live Cloud Deployment & Remote Turso Instance:** Local SQLite and `@prisma/adapter-libsql` (`PrismaLibSQL`) have been verified locally, while live Vercel deployment and remote Turso provisioning require external account credentials.

---

## 4. Technology Stack

- **Framework:** Next.js `16.5.1` (App Router, React `19.3.1`, Cache Components)
- **Language:** TypeScript `^5` (`strict: true`)
- **Styling & UI Components:** Tailwind CSS `4.3.3`, custom reusable UI primitives (`src/components/ui/Badge.tsx`, `Button.tsx`, `Card.tsx`, `Modal.tsx`) built with `clsx`, `tailwind-merge`, `class-variance-authority`, and `lucide-react` *(shadcn/ui CLI registry is not installed)*
- **AI & Streaming:** Google Gemini API via Vercel AI SDK (`ai@7.1.4`, `@ai-sdk/google@4.0.138`, `@ai-sdk/react@4.0.200`)
- **Validation:** Zod `^4.6.7` (input/output tool schemas, API request schemas, discriminated action payloads)
- **ORM & Database:** Prisma ORM `6.19.3`, SQLite (`file:./dev.db`) for local development, Turso/libSQL (`@prisma/adapter-libsql@6.19.3`, `@libsql/client@0.8.1`) configured for production
- **Testing:** Vitest `5.1.2`
- **Deployment Target:** Vercel

---

## 5. System Architecture

```mermaid
flowchart TD
    Student["Student User"] --> ChatUI["Bhai Chat Interface & Student Snapshot"]
    ChatUI -->|"POST /api/bhai (SSE)"| Orchestrator["Agent Orchestrator (orchestrator.ts)"]
    Orchestrator --> Intent["Intent Detection & Subject Matching (intent.ts)"]
    Intent -->|"Selects Relevant Tools"| Tools["5 Zod-Validated Backend Agent Tools + 45s Read Cache"]
    Tools <-->|"Prisma Queries & Mutations"| PrismaDB["Prisma ORM (SQLite / Turso libSQL)"]
    Tools -->|"Minimal Student Slice"| SpecialistRouter{"Specialist Delegation"}
    SpecialistRouter -->|"University / ATKT Rules"| Uzi["Uzi (Demo Rules Fixture)"]
    SpecialistRouter -->|"QBank / PYQs / IMPs"| Kabir["Kabir (IMP & PYQ Strategy)"]
    SpecialistRouter -->|"Concept Explanations"| Lilic["Lilic (Step-by-Step Tutor)"]
    Uzi --> ContextBuilder["Grounded Context & Action Card Builder"]
    Kabir --> ContextBuilder
    Lilic --> ContextBuilder
    Tools --> ContextBuilder
    ContextBuilder --> Gemini["Gemini Primary (gemini-3.5-flash) / Fallback (gemini-3.5-flash-lite)"]
    Gemini -->|"Streamed Text + Trace"| ChatUI
    ContextBuilder -->|"Structured Payloads"| ActionCards["Interactive Action Cards"]
    ActionCards -->|"POST /api/actions"| MutateTool["mutate_study_plan_or_recommend_action"]
    MutateTool -->|"Transactional Insert & Cache Invalidation"| PrismaDB
    ActionCards -->|"GET /api/students/[studentId]"| StudyPlanUpdate["Updated Right-Side Study Plan & Snapshot"]
```

---

## 6. Backend Agent Tools

All five tools reside in `src/lib/tools/`, execute real Prisma queries, and validate both inputs and outputs with Zod (`src/lib/schemas/tool.schema.ts`, `src/lib/schemas/action.schema.ts`):

1. **`get_student_progress`** (`src/lib/tools/progress.tool.ts`)
   - **Purpose:** Retrieves overall page-weighted subject progress alongside separate material-level progress so overall and per-material metrics are never conflated.
   - **Input:** `{ studentId, subject? }`
   - **Output:** Student profile summary, aggregation methodology note, and per-subject totals (`overallProgressPercent`, `completedPages`, `remainingPages`, `completedPyqs`, `remainingPyqs`, `totalPyqs`, `bhNotesCompletionPercent`, `vivaCompletionPercent`, `qbankCompletionPercent`, and `materials[]`).
2. **`get_weak_topics`** (`src/lib/tools/weak-topics.tool.ts`)
   - **Purpose:** Evaluates module-level quiz and lab performance to pinpoint academic risks without fabricated scores.
   - **Input:** `{ studentId, subject? }`
   - **Output:** Transparent `weaknessFormula`, subject-wise averages, module-wise `quizScore`, `labScore`, `combinedScore`, `weaknessLevel`, sorted `weakestModules`, `weakestSubjects`, and `prioritizedRecommendations`.
3. **`get_agent_artifacts`** (`src/lib/tools/artifacts.tool.ts`)
   - **Purpose:** Fetches existing saved AI outputs for the student so Bhai references prior work before suggesting duplicates.
   - **Input:** `{ studentId, subject?, agent? }`
   - **Output:** `totalCount`, `groupedCounts` (`plutoNotes`, `kabirPacks`, `lilicDoubts`, `uziRules`), and sanitized `artifacts[]` with actual DB IDs, agent, type, title, subject, creation date, preview, and full content.
4. **`get_study_plan`** (`src/lib/tools/study-plan.tool.ts`)
   - **Purpose:** Computes date-accurate task buckets and exam countdowns for planning horizons.
   - **Input:** `{ studentId, range: "today" | "3days" | "week" }`
   - **Output:** Window boundaries, `todayTasks`, `upcomingTasks`, `overdueTasks`, `completedTasks`, `allTasks`, `upcomingExams` (with `daysRemaining`), and `studyOpportunities`.
5. **`mutate_study_plan_or_recommend_action`** (`src/lib/tools/actions.tool.ts`)
   - **Purpose:** Executes validated database mutations and structured academic recommendations using a discriminated union schema.
   - **Input:** `{ studentId, action }` where `action.type` is `SCHEDULE_REVISION | OPEN_PLUTO_NOTE | OPEN_KABIR_PACK | START_QUIZ | ASK_UZI_RULE`.
   - **Output:** Created `StudyTask` records (persisted transactionally with cache invalidation), real artifact records + navigation destination, targeted diagnostic `quizSession`, or `uziConsultation`. Rejects missing students, invalid payloads, and cross-student artifact lookups.

---

## 7. Specialist Agents

Implemented in [`src/lib/agent/specialist-agents.ts`](src/lib/agent/specialist-agents.ts):

- **Uzi (`UZI`) – University & ATKT Rules:** Advises on ATKT eligibility, passing thresholds, and grace-mark guidance using a clearly labelled seeded demo knowledge fixture ([`src/lib/agent/uzi-rules.ts`](src/lib/agent/uzi-rules.ts)) covering Mumbai, Gujarat, and Pune Universities. Always sets `requiresVerification: true` and discloses that official university circulars must be verified.
- **Kabir (`KABIR`) – Question Banks, PYQs & IMPs:** Checks existing Kabir QBanks/PYQ packs/VIVA IMPs first, then guides high-yield exam question generation aligned with weak modules and remaining PYQ papers.
- **Lilic (`LILIC`) – Concept Explanations & Doubts:** References existing Lilic doubts and Pluto notes alongside weak module scores to structure step-by-step concept breakdowns.

---

## 8. Database Structure

Defined in [`prisma/schema.prisma`](prisma/schema.prisma) with cascading deletes (`onDelete: Cascade`) and query indexes:

- **`Student`**: Core student record (`id`, `name`, `semester`, `branch`, `university`, `avatar`, `weeklyReadingHours`, `weeklyReadingTarget`, `studyStreak`). Has many `Subject`, `AgentArtifact`, `StudyTask`, and `Exam` records.
- **`Subject`**: Enrolled courses (`id`, `name`, `code`, `studentId`) with unique `(studentId, name)`. Has many `MaterialProgress` and `ModulePerformance` rows.
- **`MaterialProgress`**: Tracks pages per material (`id`, `type`, `title`, `totalPages`, `readPages`, `subjectId`).
- **`ModulePerformance`**: Stores module-level scores (`id`, `module`, `quizScore`, `labScore`, `subjectId`).
- **`AgentArtifact`**: Stores saved work (`id`, `agent`, `type`, `title`, `subject`, `content`, `createdAt`, `studentId`).
- **`StudyTask`**: Persistent tasks (`id`, `title`, `description`, `subject`, `dueDate`, `status`, `priority`, `studentId`, `createdAt`).
- **`Exam`**: Upcoming examinations (`id`, `subject`, `examDate`, `examType`, `studentId`).

---

## 9. Demo Student Personas

The database is **self-seeded** via [`prisma/seed.ts`](prisma/seed.ts) (`npm run db:seed`) for demonstration purposes (with automatic `ensureSeeded()` fallback if an empty database is queried):

1. **Rohan Sharma (`rohan-sharma`)** — Semester 5, Computer Engineering, Mumbai University. At-risk student with an **Operating Systems ATKT in 4 days**, `42%` overall OS progress (`50/119` pages), `64%` OS BH Notes (`32/50`, `18` remaining), `0/3` OS PYQs completed, Deadlocks quiz `30%`, Memory Management quiz `45%`, one overdue study task, and saved Pluto/Kabir/Lilic/Uzi OS artifacts.
2. **Priya Patel (`priya-patel`)** — Semester 3, Computer Engineering, Gujarat University. Exam-week student (`Data Structures` exam in 2 days), `68%` DS progress (`82/120` pages, `1/2` PYQs), Graphs quiz `48%`, Trees quiz `60%`, saved Pluto/Kabir/Lilic DS artifacts, and active revision tasks.
3. **Aarav Mehta (`aarav-mehta`)** — Semester 5, Computer Engineering, Pune University. Consistent learner (`18`-day study streak, `14.5h / 14h` weekly reading), `90%` Computer Networks progress (`126/140` pages, `3/3` PYQs), high quiz/lab scores (`79%–94%`), and saved Pluto/Kabir/Lilic CN artifacts.

---

## 10. Project Setup – Under 3 Minutes

### Prerequisites
- Node.js `>= 22` (tested on `v24.16.0`) and `npm`
- A server-side Google Gemini API key (optional for database/UI exploration, required for live Gemini text streaming)

### Step-by-Step Setup

```bash
# 1. Clone the repository and enter the project directory
git clone <your-github-repo-url>
cd BHAI

# 2. Install dependencies (postinstall automatically runs prisma generate)
npm install

# 3. Configure environment variables
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY

# 4. Initialize the local SQLite database and apply migrations
npm run db:migrate -- --name init

# 5. Seed the three demo student personas
npm run db:seed

# 6. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 11. Environment Variables

Actual credentials must be supplied by the developer in `.env` (never committed to Git). [`.env.example`](.env.example) provides safe placeholders:

```env
GEMINI_API_KEY=
GEMINI_PRIMARY_MODEL=
GEMINI_FALLBACK_MODEL=
DATABASE_URL=
TURSO_DATABASE_URL=
TURSO_AUTH_TOKEN=
```

- `GEMINI_API_KEY`: Server-only Google Gemini API key (never exposed to browser code).
- `GEMINI_PRIMARY_MODEL`: Primary Gemini model ID (defaults to `gemini-3.5-flash` in `src/lib/ai/gemini.ts`).
- `GEMINI_FALLBACK_MODEL`: Secondary Gemini model ID (defaults to `gemini-3.5-flash-lite`).
- `DATABASE_URL`: Local SQLite path (`"file:./dev.db"`).
- `TURSO_DATABASE_URL` & `TURSO_AUTH_TOKEN`: Optional remote Turso/libSQL credentials for production persistence via `@prisma/adapter-libsql`.

---

## 12. Running the Application

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server (`next dev`) |
| `npm run build` | Generate Prisma Client and create the production build (`prisma generate && next build`) |
| `npm run start` | Start the production server (`next start`) |
| `npm run lint` | Run ESLint across the codebase (`eslint`) |
| `npm run test` | Run all Vitest unit, orchestration, streaming, and 8-prompt evaluation tests (`vitest run`) |
| `npm run db:migrate` | Apply Prisma migrations locally (`prisma migrate dev`) |
| `npm run db:push` | Push Prisma schema directly (`prisma db push`) |
| `npm run db:seed` | Populate/reset the 3 demo personas (`tsx prisma/seed.ts`) |

---

## 13. AI Reliability and Observability

- **Timeouts & Automatic Fallback (`src/lib/ai/fallback.ts`):** Both primary and fallback Gemini calls enforce a `15,000ms` `AbortController` timeout. If the primary model fails or times out, Bhai logs `errorInfo`, sets `fallbackTriggered: true`, and retries once on `GEMINI_FALLBACK_MODEL`.
- **Developer Fallback Simulation:** **Developer Tools** in the left sidebar lets a reviewer toggle **Simulated Fallback Mode**, triggering `SimulatedFallbackError` so the fallback flow can be demonstrated deterministically and clearly tagged (`simulatedFallback: true`).
- **Graceful Error Reporting:** If `GEMINI_API_KEY` is missing or both models fail, Bhai displays an explicit error notice instead of fabricating academic advice.
- **Token, Cost & Latency Telemetry (`src/lib/ai/telemetry.ts`):** Collects `inputTokens`, `outputTokens`, and `totalTokens` from `result.totalUsage`. When provider token counts are available, `estimatedCostUsd` is computed from reference model rates; when a model call does not complete, `tokenUsage.availability` is honestly marked `"unavailable"` and cost is `null`.
- **View Execution Trace Drawer (`src/components/trace/TraceDrawer.tsx`):** Displays `toolsCalled`, arguments, expandable tool outputs, individual tool latencies, `cacheHit`, `totalLatencyMs`, token breakdown, cost estimate, selected model, specialist delegation, and fallback status.

---

## 14. Screenshots

Placeholders for reviewer/demo screenshots (capture after running the application locally or on Vercel):

- **Dashboard** — *[Add Dashboard screenshot showing the three-column academic workspace]*
- **Chat workspace** — *[Add Chat workspace screenshot showing live execution steps, specialist handoff, and streaming answer]*
- **Student Snapshot** — *[Add Student Snapshot screenshot showing subject progress, weak topics, saved artifacts, tasks, and exams]*
- **Action Cards** — *[Add Action Cards screenshot showing "+ Add 3-Day OS ATKT Recovery Plan" and saved resource cards]*
- **Developer Trace Drawer** — *[Add Developer Trace Drawer screenshot showing expanded tool logs, token counts, cost, and fallback status]*

---

## 15. Deployment

The application is configured for **Vercel** with persistent **Turso/libSQL** storage:

1. [`src/lib/db/prisma.ts`](src/lib/db/prisma.ts) automatically detects `TURSO_DATABASE_URL` (or a `libsql://` / `https://` `DATABASE_URL`) and initializes `PrismaClient` with `PrismaLibSQL` from `@prisma/adapter-libsql`.
2. [`next.config.ts`](next.config.ts) marks `@libsql/client` and `@prisma/adapter-libsql` in `serverExternalPackages`.
3. [`package.json`](package.json) defines `postinstall: "prisma generate"` and `build: "prisma generate && next build"`.
4. To deploy:
   - Provision a Turso database and obtain `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN`.
   - Push the schema (`DATABASE_URL="libsql://..." npm run db:push`) and seed (`TURSO_DATABASE_URL="libsql://..." TURSO_AUTH_TOKEN="..." npm run db:seed`).
   - Add `GEMINI_API_KEY`, `GEMINI_PRIMARY_MODEL`, `GEMINI_FALLBACK_MODEL`, `DATABASE_URL`, `TURSO_DATABASE_URL`, and `TURSO_AUTH_TOKEN` in Vercel Project Settings and deploy.

deployment link : https://bhai-tau.vercel.app/
---

## 16. Project Limitations

- **Self-Seeded Demo Data:** Academic records, quiz/lab scores, and saved artifacts come from `prisma/seed.ts` rather than live private Brainheaters backend APIs.
- **Demo University Regulations:** Uzi's ATKT, passing, and grace-mark guidance relies on a seeded demo fixture (`src/lib/agent/uzi-rules.ts`) and explicitly requires verification against official university circulars.
- **External API Requirement:** Live text generation requires a valid server-side `GEMINI_API_KEY`; without it, backend tools and Action Cards still run while the UI reports a key configuration error.
- **Per-Instance Read Cache:** The 45-second `readCache` lives in Node memory per server instance; mutations immediately invalidate the executing instance's cache.

---

## 17.Demo Video

**Bhai – Agentic Study Orchestrator**

Watch the complete 2–3 minute demonstration:

[Watch Loom Demo]([YOUR_LOOM_SHARE_LINK](https://www.loom.com/share/cdef44542840440e943e8df7406e2320))

The demonstration covers:
- Student persona switching
- Multi-tool AI orchestration
- Pluto and Kabir artifact retrieval
- Specialist agent delegation
- Interactive Action Cards
- Persistent study plan updates
- Developer Trace
- Simulated model fallback

## 17. License

No license has been specified for this repository.
