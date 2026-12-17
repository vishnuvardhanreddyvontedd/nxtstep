# NxtStep Database Schema

NxtStep uses a single **Supabase PostgreSQL** database shared by both the Next.js web application (`apps/web`) and the Expo mobile application (`apps/mobile`). All user data is isolated with **Row Level Security (RLS)**.

---

## Entity Relationship Overview

```mermaid
erDiagram
  profiles ||--|| user_preferences : has
  profiles ||--o{ goals : owns
  goals ||--o{ roadmap_phases : contains
  roadmap_phases ||--o{ milestones : contains
  goals ||--o{ milestones : tracks
  goals ||--o{ tasks : scopes
  milestones ||--o{ tasks : groups
  profiles ||--o{ tasks : owns
  tasks ||--o{ task_completion_history : logs
  profiles ||--o{ daily_activity : records
  profiles ||--o{ xp_transactions : earns
  achievements ||--o{ user_achievements : unlocks
  profiles ||--o{ user_achievements : collects
  profiles ||--o{ ai_conversations : starts
  goals ||--o{ ai_conversations : contextualizes
  ai_conversations ||--o{ ai_messages : contains
```

---

## Migrations

Located in `supabase/migrations/`:

1. [`202612170001_initial_schema.sql`](../supabase/migrations/202612170001_initial_schema.sql) — `pgcrypto` extension, `set_updated_at()` trigger function, all 13 tables, `CHECK` constraints, foreign keys, and query/foreign-key indexes.
2. [`202612170002_rls_and_auth_triggers.sql`](../supabase/migrations/202612170002_rls_and_auth_triggers.sql) — Enables RLS on all 13 tables using `(SELECT auth.uid())`, adds the `on_auth_user_created` signup trigger (`handle_new_user`), and provisions the private `avatars` storage bucket with folder-scoped policies.
3. [`202612170003_seed_achievements.sql`](../supabase/migrations/202612170003_seed_achievements.sql) — Seeds the 8 built-in achievement definitions idempotently.
4. [`202612170004_task_difficulty_and_subtasks.sql`](../supabase/migrations/202612170004_task_difficulty_and_subtasks.sql) — Adds `difficulty` (`easy`/`medium`/`hard`/`expert`) and `subtasks` (`jsonb`) columns to `public.tasks` for difficulty-scaled XP and interactive sub-steps.
5. [`202612170005_enable_realtime.sql`](../supabase/migrations/202612170005_enable_realtime.sql) — Enables Supabase Realtime replication (`supabase_realtime`) on user progress tables for live web ↔ mobile sync.

---

## Tables Summary

| Table                     | Purpose                                                                         | Key Relationships & Constraints                                  |
| :------------------------ | :------------------------------------------------------------------------------ | :--------------------------------------------------------------- |
| `profiles`                | User profile, onboarding fields, XP, level, and streaks                         | PK `id` → `auth.users(id)` (`ON DELETE CASCADE`)                 |
| `user_preferences`        | Theme (`system`/`light`/`dark`) and reminder toggles                            | `user_id` unique FK → `profiles(id)`                             |
| `goals`                   | Long-term growth/learning goals & progress %                                    | `user_id` FK → `profiles(id)`, `progress_percent` `0..100`       |
| `roadmap_phases`          | Ordered learning phases under a goal                                            | `goal_id` FK → `goals(id)`, `learning_objectives` `jsonb`        |
| `milestones`              | Weekly/phase checkpoints with completion criteria                               | `phase_id` FK → `roadmap_phases(id)`, `goal_id` FK → `goals(id)` |
| `tasks`                   | Actionable daily tasks with priority, difficulty, subtasks, due date, XP reward | Optional `goal_id` / `milestone_id` (`ON DELETE SET NULL`)       |
| `task_completion_history` | Audit log of task completions and XP earned                                     | `task_id` FK → `tasks(id)` (`ON DELETE CASCADE`)                 |
| `daily_activity`          | Per-day summary (`tasks_completed`, `minutes_logged`, `xp_earned`)              | Unique `(user_id, activity_date)`                                |
| `xp_transactions`         | Immutable XP ledger for levels and analytics                                    | `source` checked against valid gamification events               |
| `achievements`            | Read-only catalog of unlockable milestones                                      | Unique `code`                                                    |
| `user_achievements`       | User-unlocked achievements                                                      | Unique `(user_id, achievement_id)`                               |
| `ai_conversations`        | AI mentor chat threads optionally linked to a goal                              | `goal_id` FK → `goals(id)` (`ON DELETE SET NULL`)                |
| `ai_messages`             | Messages within an AI conversation (`user`/`assistant`/`system`)                | `conversation_id` FK → `ai_conversations(id)`                    |

---

## Security & RLS Design

- **Private by default:** Every table has `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`.
- **Single-evaluation `auth.uid()`:** Policies wrap `(SELECT auth.uid())` so PostgreSQL caches the user ID per statement instead of re-evaluating per row.
- **Cross-table ownership checks:** `roadmap_phases`, `milestones`, and `ai_messages` verify ownership of their parent `goal_id` or `conversation_id` in `WITH CHECK`.
- **Storage isolation:** The `avatars` bucket is private (`public = false`) with `2 MB` size limit and `image/jpeg`, `image/png`, `image/webp` MIME restrictions; users can only read/write objects under `<their-user-id>/`.
- **Service-role isolation:** `SUPABASE_SERVICE_ROLE_KEY` is never exposed to `apps/web` client bundles or `apps/mobile`.

---

## Applying Migrations to Supabase

### Option A — Supabase SQL Editor (Cloud Dashboard, No Docker Required)

1. Open your Supabase project dashboard → **SQL Editor**.
2. Run the four migration files in order:
   1. `supabase/migrations/202612170001_initial_schema.sql`
   2. `supabase/migrations/202612170002_rls_and_auth_triggers.sql`
   3. `supabase/migrations/202612170003_seed_achievements.sql`
   4. `supabase/migrations/202612170004_task_difficulty_and_subtasks.sql`
   5. `supabase/migrations/202612170005_enable_realtime.sql`
3. Verify under **Table Editor** and **Authentication → Policies** that all 13 tables exist and show RLS enabled.

### Option B — Supabase CLI

```powershell
supabase login
supabase link --project-ref <your-project-ref>
supabase db push
```
