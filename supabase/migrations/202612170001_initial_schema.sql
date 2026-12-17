-- NxtStep Initial Database Schema
-- Covers all 13 core tables, constraints, relationships, and performance indexes.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  primary_goal text,
  skill_level text check (skill_level in ('beginner', 'intermediate', 'advanced')),
  daily_minutes_available integer check (
    daily_minutes_available is null or daily_minutes_available between 15 and 720
  ),
  target_completion_date date,
  learning_style text check (learning_style in ('hands_on', 'reading', 'video', 'mixed')),
  current_experience text,
  onboarding_completed boolean not null default false,
  total_xp integer not null default 0 check (total_xp >= 0),
  current_level integer not null default 1 check (current_level >= 1),
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  last_active_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 2. user_preferences (1:1 with profiles)
create table if not exists public.user_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  theme text not null default 'dark' check (theme in ('system', 'light', 'dark')),
  daily_reminder_enabled boolean not null default true,
  daily_reminder_time text check (
    daily_reminder_time is null or daily_reminder_time ~ '^([01]\d|2[0-3]):[0-5]\d$'
  ),
  weekly_summary_enabled boolean not null default true,
  milestone_alerts_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_user_preferences_updated_at on public.user_preferences;
create trigger trg_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

-- 3. goals
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 3),
  description text,
  target_date date,
  status text not null default 'active' check (status in ('active', 'paused', 'completed', 'archived')),
  progress_percent integer not null default 0 check (progress_percent between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_goals_user_status on public.goals (user_id, status);
create index if not exists idx_goals_user_created on public.goals (user_id, created_at desc);

drop trigger if exists trg_goals_updated_at on public.goals;
create trigger trg_goals_updated_at
  before update on public.goals
  for each row execute function public.set_updated_at();

-- 4. roadmap_phases
create table if not exists public.roadmap_phases (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 2),
  description text,
  order_index integer not null default 0 check (order_index >= 0),
  estimated_days integer not null default 7 check (estimated_days > 0),
  learning_objectives jsonb not null default '[]'::jsonb,
  completion_criteria text,
  is_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_roadmap_phases_goal_order on public.roadmap_phases (goal_id, order_index);
create index if not exists idx_roadmap_phases_user_id on public.roadmap_phases (user_id);

drop trigger if exists trg_roadmap_phases_updated_at on public.roadmap_phases;
create trigger trg_roadmap_phases_updated_at
  before update on public.roadmap_phases
  for each row execute function public.set_updated_at();

-- 5. milestones
create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  phase_id uuid not null references public.roadmap_phases (id) on delete cascade,
  goal_id uuid not null references public.goals (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 2),
  description text,
  order_index integer not null default 0 check (order_index >= 0),
  target_date date,
  completion_criteria text,
  is_completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_milestones_phase_order on public.milestones (phase_id, order_index);
create index if not exists idx_milestones_goal_id on public.milestones (goal_id);
create index if not exists idx_milestones_user_target on public.milestones (user_id, target_date)
  where is_completed = false;

drop trigger if exists trg_milestones_updated_at on public.milestones;
create trigger trg_milestones_updated_at
  before update on public.milestones
  for each row execute function public.set_updated_at();

-- 6. tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  goal_id uuid references public.goals (id) on delete set null,
  milestone_id uuid references public.milestones (id) on delete set null,
  title text not null check (char_length(trim(title)) >= 2),
  description text,
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'completed', 'skipped')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  due_date date,
  estimated_minutes integer check (estimated_minutes is null or estimated_minutes between 5 and 480),
  xp_reward integer not null default 20 check (xp_reward >= 0),
  completed_at timestamptz,
  rolled_over_count integer not null default 0 check (rolled_over_count >= 0),
  resources jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tasks_user_status_due on public.tasks (user_id, status, due_date);
create index if not exists idx_tasks_goal_id on public.tasks (goal_id);
create index if not exists idx_tasks_milestone_id on public.tasks (milestone_id);

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- 7. task_completion_history
create table if not exists public.task_completion_history (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  completed_at timestamptz not null default now(),
  xp_earned integer not null default 0 check (xp_earned >= 0),
  notes text
);

create index if not exists idx_task_completion_history_user_date
  on public.task_completion_history (user_id, completed_at desc);
create index if not exists idx_task_completion_history_task_id
  on public.task_completion_history (task_id);

-- 8. daily_activity
create table if not exists public.daily_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  activity_date date not null,
  tasks_completed integer not null default 0 check (tasks_completed >= 0),
  minutes_logged integer not null default 0 check (minutes_logged >= 0),
  xp_earned integer not null default 0 check (xp_earned >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, activity_date)
);

create index if not exists idx_daily_activity_user_date
  on public.daily_activity (user_id, activity_date desc);

drop trigger if exists trg_daily_activity_updated_at on public.daily_activity;
create trigger trg_daily_activity_updated_at
  before update on public.daily_activity
  for each row execute function public.set_updated_at();

-- 9. xp_transactions
create table if not exists public.xp_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  amount integer not null check (amount <> 0),
  source text not null check (
    source in (
      'task_completed',
      'milestone_completed',
      'streak_bonus',
      'goal_completed',
      'achievement_unlocked'
    )
  ),
  reference_id uuid,
  description text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_xp_transactions_user_created
  on public.xp_transactions (user_id, created_at desc);

-- 10. achievements (catalog)
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  description text not null,
  icon_name text not null,
  xp_reward integer not null default 50 check (xp_reward >= 0),
  threshold integer not null default 1 check (threshold >= 1),
  created_at timestamptz not null default now()
);

-- 11. user_achievements
create table if not exists public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  achievement_id uuid not null references public.achievements (id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  unique (user_id, achievement_id)
);

create index if not exists idx_user_achievements_user_id on public.user_achievements (user_id);
create index if not exists idx_user_achievements_achievement_id on public.user_achievements (achievement_id);

-- 12. ai_conversations
create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  goal_id uuid references public.goals (id) on delete set null,
  title text not null default 'New Mentor Session',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_ai_conversations_user_updated
  on public.ai_conversations (user_id, updated_at desc);
create index if not exists idx_ai_conversations_goal_id on public.ai_conversations (goal_id);

drop trigger if exists trg_ai_conversations_updated_at on public.ai_conversations;
create trigger trg_ai_conversations_updated_at
  before update on public.ai_conversations
  for each row execute function public.set_updated_at();

-- 13. ai_messages
create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  suggested_actions jsonb not null default '[]'::jsonb,
  recommended_resources jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_messages_conversation_created
  on public.ai_messages (conversation_id, created_at asc);
create index if not exists idx_ai_messages_user_id on public.ai_messages (user_id);
