# NxtStep Project Plan

> **Tagline:** Search. Plan. Progress.  
> **Architecture:** npm workspaces monorepo (`apps/web`, `apps/mobile`, `packages/*`, `supabase/`)

---

## Core Product Scope

NxtStep turns ambitious learning and career goals into structured roadmaps, daily tasks, progress telemetry, and context-aware AI mentoring across both web and native mobile.

### Implemented Platform Capabilities

- **Unified Design System (`packages/design-tokens`)**: Light-first editorial palette (`#F7F6F2` / `#171717` / `#7565E8` / `#B8E0D2` / `#F0C9A8`) with full dark mode (`#111118` / `#1B1B27` / `#8B7CFF`), `Space Grotesk` headings, `Inter` body text, and matched web + mobile component libraries.
- **Landing Page & Auth (`apps/web`)**: Responsive editorial landing page, Supabase Auth (signup, login, email confirmation callback, forgot/reset password, protected route middleware), and guided onboarding.
- **Dashboard & Goals**: Personalized daily overview, active goals KPIs, weekly Recharts bar chart, upcoming milestones, and Goal CRUD (create, edit, pause, resume, complete, delete).
- **AI Roadmap Studio (`/roadmap` & `/api/ai/roadmap`)**: Server-side Gemini structured JSON generation validated with Zod (`aiGeneratedRoadmapSchema`), review-before-save editor, and phase/milestone/task persistence.
- **Task Management (`/tasks` & mobile Tasks tab)**: Full CRUD, status toggles, search/priority/schedule filtering, completion history tracking, and overdue task rollover with explicit user confirmation.
- **AI Mentor (`/mentor` & `/api/ai/mentor`)**: Persistent multi-turn chat conversations hydrated with the user's active goal, current roadmap phase, skill level, and pending tasks.
- **Analytics & Gamification (`/analytics` & mobile Profile Progress)**: Daily (30d), weekly (6w), and monthly (6m) activity charts, cumulative XP trajectory, 30-day consistency heatmap, goal breakdown, XP ledger, automatic badge unlocking (`first_step`, `roadmap_architect`, `streak_3`, `streak_7`, `streak_30`, `tasks_10`, `tasks_50`, `goal_finisher`), and milestone/goal XP awards.
- **Settings (`/settings` & mobile Profile Preferences)**: Profile editing, private Supabase Storage `avatars` uploads with signed URLs, Light/Dark/System theme persistence, notification preferences, JSON account data export, password management, and global device sign-out.

---

## Implementation Phases

| Phase | Milestone                                                    | Status    |
| :---: | :----------------------------------------------------------- | :-------- |
|   1   | Inspect repository & configure npm workspaces monorepo       | Completed |
|   2   | Initialize Next.js App Router web app (`apps/web`)           | Completed |
|   3   | Initialize Expo Router mobile app (`apps/mobile`)            | Completed |
|   4   | Build shared packages (`shared`, `validation`, `api`, etc.)  | Completed |
|   5   | Establish unified design tokens (`design-tokens`) & landing  | Completed |
|   6   | Configure Supabase schema, RLS, auth trigger & seed badges   | Completed |
|   7   | Implement cross-platform authentication & onboarding         | Completed |
|   8   | Build Dashboard & Goals management                           | Completed |
|   9   | Build AI Roadmap generator with review-before-save & Zod     | Completed |
|  10   | Implement Task management, completion history & rollover     | Completed |
|  11   | Implement context-aware AI Mentor & conversation history     | Completed |
|  12   | Build Analytics (`/analytics`), Gamification & `/settings`   | Completed |
|  13   | Connect mobile app fully to shared backend, progress & CRUD  | Completed |
|  14   | Verify cross-platform data, auth & theme synchronization     | Completed |
|  15   | Security review, documentation sync & deployment preparation | Completed |
