# NxtStep Architecture

> **Tagline:** Search. Plan. Progress.  
> **Scope:** Production architecture blueprint for the NxtStep monorepo (`apps/web`, `apps/mobile`, `packages/*`, and `supabase/`).

---

## 1. High-Level System Architecture

NxtStep is a cross-platform personal growth, learning, and productivity platform built as an **npm workspaces monorepo** backed by a single **Supabase** project and a **server-side Google Gemini AI** layer.

```text
+---------------------------+        +---------------------------+
|   Web App (apps/web)      |        |  Mobile App (apps/mobile) |
|   Next.js App Router      |        |  Expo Router (RN)         |
|   Tailwind + shadcn/ui    |        |  NativeWind + SecureStore |
+-------------+-------------+        +-------------+-------------+
              |                                    |
              |  Shared Types / Zod / API Client   |
              |  (@nxtstep/shared, validation, api)|
              +-----------------+------------------+
                                |
          +---------------------+---------------------+
          |                                           |
          v                                           v
+-----------------------------+         +-----------------------------+
|  Supabase (Shared Backend)  |         |  Next.js Server API (/api)  |
|  - Auth (Web cookies /      |         |  - AI Roadmap Generator     |
|    Mobile SecureStore)      |         |  - AI Mentor Chat           |
|  - PostgreSQL + RLS         |         |  - Zod Input/Output Guards  |
|  - Storage                  |         |  - Server-only Gemini Key   |
+-----------------------------+         +--------------+--------------+
                                                       |
                                                       v
                                        +-----------------------------+
                                        |  Google Gemini API          |
                                        |  (Structured JSON Output)   |
                                        +-----------------------------+
```

### Core Architectural Principles

1. **Single source of truth for contracts:** Domain types, Zod validation schemas, and API request/response contracts live in `packages/*` so web and mobile never drift.
2. **Strict platform separation where required:** Next.js handles web SSR/cookies and server-side AI endpoints; Expo handles native navigation and `expo-secure-store` session persistence.
3. **Zero client-side AI secrets:** Both web and mobile invoke Next.js Route Handlers (`/api/*`) authenticated via Supabase JWTs. The Gemini API key stays strictly server-side.
4. **Database-enforced security:** All user data in PostgreSQL is protected with Supabase Row Level Security (RLS) scoped to `auth.uid()`.
5. **Unverified AI output is never trusted:** Every Gemini JSON response is parsed and validated with Zod schemas from `@nxtstep/validation` before reaching the database or UI.

---

## 2. Monorepo Workspace Topology & Dependency Graph

The repository uses **npm workspaces** configured in the root `package.json` (`"workspaces": ["apps/*", "packages/*"]`).

### Directed Acyclic Dependency Graph (No Circular Dependencies)

```text
packages/config        (tsconfig, ESLint, Prettier — dev/config only)
       ^
       |
packages/design-tokens (Platform-independent colors, typography, layout, motion, contracts)
       ^
       |
packages/shared        (Pure TypeScript types, enums, constants, analytics, gamification)
       ^
       |
packages/validation    (Zod schemas importing types/constants from @nxtstep/shared)
       ^
       |
packages/api           (Typed API client, error wrappers, Supabase types/helpers)
       ^
       |
   +---+---+
   |       |
apps/web  apps/mobile
```

### Package Responsibilities

- **`packages/config` (`@nxtstep/config`)**
  - Shared `tsconfig.base.json`, ESLint flat config, and Prettier configuration.
- **`packages/design-tokens` (`@nxtstep/design-tokens`)**
  - Zero runtime dependencies. Light/dark semantic color palettes, typography scales, spacing/radii/elevation metrics, animation durations, and platform-independent component contracts (`getProgressRingGeometry`, `getAvatarInitials`, `getPriorityBadgeTone`).
- **`packages/shared` (`@nxtstep/shared`)**
  - Zero runtime platform dependencies.
  - Domain entities (`UserProfile`, `Goal`, `RoadmapPhase`, `Milestone`, `Task`, `DailyActivity`, `XpTransaction`, `Achievement`, `AiConversation`, `AiMessage`, `UserPreferences`).
  - Gamification helpers (XP/level calculations, streak helpers, date formatting utilities).
- **`packages/validation` (`@nxtstep/validation`)**
  - Depends only on `zod` and `@nxtstep/shared`.
  - Auth schemas, onboarding schemas, goal/task CRUD schemas, AI request schemas, and strict AI structured-output schemas (roadmap phases, milestones, tasks, mentor responses).
- **`packages/api` (`@nxtstep/api`)**
  - Depends on `@nxtstep/shared`, `@nxtstep/validation`, and `@supabase/supabase-js`.
  - Typed HTTP client for calling NxtStep AI & server endpoints (used by both web and mobile), normalized `ApiError` / `ApiResult<T>` types, and platform-agnostic Supabase query helpers.
  - Note: Platform-specific Supabase client factories (SSR cookies on Next.js vs. `expo-secure-store` adapter on Expo) stay in `apps/web/src/lib/supabase/` and `apps/mobile/lib/supabase/`.

---

## 3. Web Application Architecture (`apps/web`)

- **Framework:** Next.js App Router (TypeScript strict mode)
- **Styling & UI:** Tailwind CSS, `shadcn/ui`, `lucide-react`, `recharts`
- **Forms & Validation:** `react-hook-form` + `@hookform/resolvers/zod` + `@nxtstep/validation`

### Route Structure (`src/app/`)

- **`/` (`page.tsx`):** Public marketing landing page (Hero, Features, How It Works, Product Preview, Benefits, CTA, Footer).
- **`(auth)/`:** Unauthenticated routes (`login/`, `register/`, password reset, onboarding flow).
- **`(dashboard)/`:** Protected workspace routes guarded by Next.js middleware + server session checks:
  - `dashboard/` — Overview, today's tasks, streak, XP, active goals, upcoming milestones
  - `goals/` — Goal CRUD, pause/resume, progress tracking
  - `roadmap/` — AI roadmap generator, review-before-save workflow, phase/milestone browser
  - `tasks/` — Task list, search/filtering, priorities, due dates, incomplete task rollover with confirmation
  - `mentor/` — Context-aware AI mentor chat with persistent history
  - `analytics/` — Recharts visualizations (daily activity, weekly completions, monthly progress, XP trend)
  - `settings/` — Profile, theme toggle (light/dark), notifications, password/account management
- **`api/`:** Server-side Route Handlers (AI roadmap generation, AI mentor chat, health check).

---

## 4. Mobile Application Architecture (`apps/mobile`)

- **Framework:** Expo + Expo Router (file-based native routing) + TypeScript strict mode
- **Styling:** NativeWind (Tailwind utility classes on React Native primitives) + shared color/spacing tokens
- **Auth Storage:** `expo-secure-store` custom storage adapter passed to `@supabase/supabase-js`

### Route Structure (`app/`)

- **`_layout.tsx`:** Root provider tree (Auth session listener, theme provider + `user_preferences.theme` sync, safe area, stack navigator)
- **`(auth)/`:** Login and registration
- **`onboarding.tsx`:** Guided mobile onboarding flow
- **`(tabs)/`:** Native bottom tab navigation (`Dashboard`, `Roadmap`, `Tasks`, `Mentor`, `Profile` with progress, 7-day activity chart, achievements & settings sheets)
- **`goals/index.tsx`:** Goal management list and status/edit action sheets

### Monorepo Metro Configuration

Because npm workspaces hoists dependencies to the repository root `node_modules/`, `apps/mobile/metro.config.js` will:

1. Include the monorepo root in `watchFolders` so Metro watches `packages/*`.
2. Configure `resolver.nodeModulesPaths` for both `apps/mobile/node_modules` and root `node_modules`.
3. Enforce singleton resolution for `react` / `react-native` if needed.

---

## 5. Backend & Database Architecture (`supabase/`)

Both `apps/web` and `apps/mobile` connect to the same Supabase project:

- **PostgreSQL + Migrations (`supabase/migrations/`):** Version-controlled SQL migrations defining:
  - `profiles` (1:1 with `auth.users`)
  - `user_preferences`
  - `goals`
  - `roadmap_phases`
  - `milestones`
  - `tasks`
  - `task_completion_history`
  - `daily_activity`
  - `xp_transactions`
  - `achievements` & `user_achievements`
  - `ai_conversations` & `ai_messages`
- **Row Level Security (RLS):** Enabled on all user-owned tables with policies verifying `auth.uid() = user_id` (or ownership via parent `goal_id` / `conversation_id`).
- **Credentials Isolation:** Only `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` (web) and `EXPO_PUBLIC_SUPABASE_URL` + `EXPO_PUBLIC_SUPABASE_ANON_KEY` (mobile) are exposed to clients. `SUPABASE_SERVICE_ROLE_KEY` is strictly server-only.

---

## 6. AI Security & Reliability Architecture

All AI features (Roadmap Generation and AI Mentor) execute exclusively in `apps/web/src/app/api/ai/*`:

1. **Authentication:** Mobile and web clients send the user's Supabase access token (`Authorization: Bearer <jwt>` or web session cookie). The Route Handler verifies the user via Supabase Auth before calling Gemini.
2. **Input Validation:** Request payloads are validated with `@nxtstep/validation` schemas.
3. **Context Hydration:** For AI Mentor requests, the server fetches the user's active goal, current roadmap phase, and recent conversation history directly from Supabase (enforcing ownership).
4. **Structured Output & Zod Guard:** Gemini is invoked with structured JSON output instructions/schema, and the raw response is parsed and validated with Zod before returning to the client.
5. **Failure & Abuse Resilience:**
   - Request timeouts using `AbortController`
   - Explicit handling for HTTP 429 rate limits, empty responses, malformed JSON, and upstream network failures
   - User-friendly typed error responses (`ApiError`) so clients can retry cleanly without crashing.

---

## 7. Framework Compatibility & Version Alignment Notes

To keep **npm workspaces** clean and prevent React version hoisting collisions between `apps/web` and `apps/mobile`:

- **Align both apps on React 19** (using **Next.js 15/16** for web and **Expo SDK 54–58** for mobile, both of which use React 19 natively).
- Avoid mixing React 18 in `apps/mobile` (Expo SDK 52) with React 19 in `apps/web`, as npm hoisting can break hooks or bundler resolution.
- When installing **Recharts** on React 19 with npm, include `react-is` or verify peer dependency compatibility cleanly during Phase 2.
- For **NativeWind** on Expo SDK 56–58: either use stable NativeWind `v4.2.7+` (Tailwind v3 config in `apps/mobile`) or NativeWind v5 (Tailwind v4); keeping Tailwind v3 locally scoped inside `apps/mobile` while `apps/web` uses Tailwind v4 is safe if dependencies are cleanly scoped, or both can align on Tailwind v4 if using NativeWind v5 RC. Stable **NativeWind v4.2.7+** is recommended for reliability unless v5 is stable at install time.
