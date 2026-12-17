-- Enable Supabase Realtime replication for cross-device live sync across web & mobile

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles',
    'goals',
    'roadmap_phases',
    'milestones',
    'tasks',
    'daily_activity',
    'ai_messages'
  ]
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    exception
      when duplicate_object then null;
    end;
  end loop;
end $$;
