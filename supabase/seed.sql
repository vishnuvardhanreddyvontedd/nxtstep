-- Seed data for NxtStep local development (idempotent)
-- Built-in achievements are also seeded via migration 202612170003_seed_achievements.sql.

insert into public.achievements (code, title, description, icon_name, xp_reward, threshold)
values
  ('first_step', 'First Step', 'Complete your very first NxtStep task.', 'Footprints', 25, 1),
  ('roadmap_architect', 'Roadmap Architect', 'Generate and save your first AI learning roadmap.', 'Map', 50, 1),
  ('streak_3', '3-Day Momentum', 'Maintain a 3-day daily activity streak.', 'Flame', 50, 3),
  ('streak_7', 'Week of Focus', 'Maintain a 7-day daily activity streak.', 'Flame', 100, 7),
  ('streak_30', '30-Day Consistency', 'Maintain a 30-day daily activity streak.', 'Award', 300, 30),
  ('tasks_10', 'Ten Down', 'Complete 10 tasks across your goals.', 'CheckCircle2', 75, 10),
  ('tasks_50', 'Fifty Strong', 'Complete 50 tasks across your goals.', 'Trophy', 250, 50),
  ('goal_finisher', 'Goal Finisher', 'Complete an entire learning or growth goal.', 'Target', 300, 1)
on conflict (code) do nothing;
