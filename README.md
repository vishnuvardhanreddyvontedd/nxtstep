# NxtStep

Monorepo containing the NxtStep web application, mobile application, shared workspace packages, and Supabase backend configuration.

## Workspace Structure

- `apps/web` — Next.js (App Router, TypeScript, Tailwind CSS)
- `apps/mobile` — Expo (Expo Router, TypeScript)
- `packages/shared` — Shared types, constants, and utilities
- `packages/validation` — Shared Zod validation schemas
- `packages/api` — Shared API and Supabase client helpers
- `packages/config` — Shared TypeScript / ESLint configuration
- `supabase/` — Database migrations and seed data
- `docs/` — Project planning, architecture, schema, and development guides

## Documentation

- [Project Plan](./docs/PROJECT_PLAN.md)
- [Architecture](./docs/ARCHITECTURE.md)
- [Database Schema](./docs/DATABASE_SCHEMA.md)
- [Development Guide](./docs/DEVELOPMENT_GUIDE.md)
