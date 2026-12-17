# NxtStep

**Search. Plan. Progress.**

NxtStep is an AI-powered personal growth, learning roadmap, and productivity platform built as an **npm workspaces** monorepo spanning web (**Next.js App Router**) and native mobile (**Expo Router / React Native**), sharing one **Supabase** backend and a **server-side Google Gemini AI** layer.

---

## Workspace Structure

```text
nxtstep/
├── apps/
│   ├── web/                # Next.js 16 web application (marketing, dashboard, AI API routes)
│   └── mobile/             # Expo 55 / React Native app (Expo Router, SecureStore, NativeWind)
├── packages/
│   ├── design-tokens/      # Unified cross-platform light/dark colors, typography, motion, contracts
│   ├── shared/             # Pure TypeScript domain types, gamification, analytics & task utilities
│   ├── validation/         # Zod request, form, and AI structured-output schemas
│   ├── api/                # Typed API client, error wrappers, and common service contracts
│   └── config/             # Shared TypeScript, ESLint, and Prettier presets
├── supabase/
│   ├── migrations/         # PostgreSQL schema, RLS policies, auth trigger, storage, seeded badges
│   └── seed.sql            # Seed notes and starter reference
└── docs/
    ├── PROJECT_PLAN.md
    ├── ARCHITECTURE.md
    ├── DATABASE_SCHEMA.md
    └── DEVELOPMENT_GUIDE.md
```

---

## Quick Start

1. **Install dependencies** (from the repository root):
   ```powershell
   npm install
   ```
2. **Configure environment variables**:
   - Copy `.env.example` to `.env` at the monorepo root (and `apps/web/.env.local` or `apps/mobile/.env` if preferred).
   - Fill in your **Supabase** URL & anon key (`NEXT_PUBLIC_SUPABASE_*` and `EXPO_PUBLIC_SUPABASE_*`), plus your server-only `GEMINI_API_KEY`.
   - For testing Mobile AI features on a physical device with Expo Go, set `EXPO_PUBLIC_API_URL=http://<YOUR_PC_LAN_IP>:3000`.
3. **Apply Supabase migrations**:
   - Run the three SQL files inside `supabase/migrations/` in order via Supabase Dashboard → SQL Editor or Supabase CLI (`supabase db push`).
4. **Run the applications**:
   - Web: `npm run dev:web` (`http://localhost:3000`)
   - Mobile: `npm run dev:mobile` (scan QR code in Expo Go or press `a` / `i`)

---

## Quality & Build Commands

```powershell
npm run typecheck      # TypeScript strict check across all workspaces
npm run lint           # ESLint across packages, web, and mobile
npm run test           # Vitest suites across web, api, design-tokens, shared, validation
npm run format:check   # Prettier style check
npm run build:web      # Production Next.js build
```

---

## Documentation

- [Project Plan](./docs/PROJECT_PLAN.md) — Features, phases, and completion status
- [Architecture](./docs/ARCHITECTURE.md) — Monorepo dependency graph, security boundaries, and platform layers
- [Database Schema](./docs/DATABASE_SCHEMA.md) — PostgreSQL ER diagram, tables, RLS, and storage setup
- [Development & Deployment Guide](./docs/DEVELOPMENT_GUIDE.md) — Setup, env variables, testing, and production deployment
