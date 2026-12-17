# Development & Deployment Guide

This guide covers local setup, environment variables, database setup, running web and mobile apps, automated checks, and preparing NxtStep for production deployment.

---

## 1. Prerequisites

- **Node.js** `>= 20.18.0` and **npm** (workspaces enabled)
- **Supabase project** (Cloud or local Supabase CLI)
- **Google Gemini API key** (server-side AI features)
- **Expo Go** (Android/iOS) or Android Emulator / Xcode Simulator for mobile testing

---

## 2. Installation

From the repository root (`nxtstep/`):

```powershell
npm install
```

All workspace packages (`@nxtstep/design-tokens`, `@nxtstep/shared`, `@nxtstep/validation`, `@nxtstep/api`, `@nxtstep/web`, `@nxtstep/mobile`) link automatically via npm workspaces.

---

## 3. Environment Variables

Copy `.env.example` to `.env` at the monorepo root (never commit `.env`):

```env
# Supabase
SUPABASE_URL=https://<your-project>.supabase.co
SUPABASE_ANON_KEY=<your-supabase-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>

# Next.js Web (apps/web)
NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-supabase-anon-key>
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Expo Mobile (apps/mobile)
EXPO_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<your-supabase-anon-key>
EXPO_PUBLIC_API_URL=http://localhost:3000

# Server-only AI (never prefix with NEXT_PUBLIC_ or EXPO_PUBLIC_)
GEMINI_API_KEY=<your-gemini-api-key>
```

> **Physical Mobile Devices:** `localhost` inside Expo Go refers to the phone itself. Set `EXPO_PUBLIC_API_URL=http://<YOUR_PC_LAN_IP>:3000` (and keep `npm run dev:web` running on the same network) so mobile **AI Roadmap** and **AI Mentor** requests reach the Next.js server.

> **Security Rule:** Never expose `GEMINI_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` in `NEXT_PUBLIC_*`, `EXPO_PUBLIC_*`, or any client/mobile source file.

---

## 4. Database Setup (`supabase/`)

Run the migrations in `supabase/migrations/` in exact filename order:

1. `202612170001_initial_schema.sql` — Tables, constraints, indexes, and `updated_at` triggers
2. `202612170002_rls_and_auth_triggers.sql` — Row Level Security across all 13 tables, `handle_new_user` auth trigger, and private `avatars` storage bucket policies
3. `202612170003_seed_achievements.sql` — Idempotent seed for all 8 achievements

In **Supabase Dashboard → Authentication → URL Configuration**:

- Set **Site URL** to `http://localhost:3000` (or your production domain)
- Add **Redirect URLs**: `http://localhost:3000/auth/callback` (and your production `/auth/callback` URL)

---

## 5. Running the Applications

- **Web (`apps/web`):**

  ```powershell
  npm run dev:web
  ```

  Opens on `http://localhost:3000`.

- **Mobile (`apps/mobile`):**
  ```powershell
  npm run dev:mobile
  # Or target a platform directly:
  npm run dev:mobile:android
  npm run dev:mobile:ios
  ```

---

## 6. Testing & Verification Commands

Run from the repository root:

```powershell
npm run typecheck      # Strict TypeScript check across all 6 workspaces
npm run lint           # ESLint across packages, web, and mobile
npm run test           # Vitest suites (shared, validation, api, design-tokens, web)
npm run format:check   # Prettier check across the monorepo
npm run build:web      # Production Next.js build verification
```

To verify the production Expo Android bundle (`apps/mobile`):

```powershell
cd apps/mobile
npx expo export --platform android --output-dir .expo-verify
```

---

## 7. Production Deployment Checklist

### Web (`apps/web` on Vercel)

1. Set the Vercel project **Root Directory** to `apps/web` (with monorepo build install running from root or `npm install` + `npm run build:web`).
2. Configure environment variables in Vercel (**Production & Preview**):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_APP_URL` (your deployed `https://...` URL)
   - `GEMINI_API_KEY` (server-side only)
3. Update Supabase Auth **Site URL** and **Redirect URLs** with your production domain (`https://your-domain.com/auth/callback`).
4. Verify `/api/health` returns `{ "ok": true }` and confirm `X-Frame-Options: DENY` and `X-Content-Type-Options: nosniff` headers in `next.config.ts`.

### Mobile (`apps/mobile` with EAS Build)

1. Point `EXPO_PUBLIC_API_URL` in EAS build profiles / `.env` to your deployed HTTPS web domain (`https://your-domain.com`).
2. Keep `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` set (never include `GEMINI_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY`).
3. Build Android/iOS binaries cleanly with `eas build --platform android` / `eas build --platform ios`.
