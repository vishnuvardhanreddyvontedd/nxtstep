-- Add difficulty level and structured subtasks checklist to tasks table

alter table public.tasks
  add column if not exists difficulty text not null default 'medium'
    check (difficulty in ('easy', 'medium', 'hard', 'expert')),
  add column if not exists subtasks jsonb not null default '[]'::jsonb;
