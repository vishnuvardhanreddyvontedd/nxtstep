import type { UserProfile } from "@nxtstep/shared";
import type { Session } from "@supabase/supabase-js";
import * as React from "react";
import { useMobileRealtimeSync } from "@/hooks/use-supabase-realtime";
import { mapProfileRow, type ProfileRow } from "./mappers";
import { getMobileSupabaseClient } from "./supabase";

interface MobileAuthContextValue {
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  configError: string | null;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const MobileAuthContext = React.createContext<MobileAuthContextValue | null>(null);

const PROFILE_SELECT =
  "id, email, full_name, avatar_url, primary_goal, skill_level, daily_minutes_available, target_completion_date, learning_style, current_experience, onboarding_completed, total_xp, current_level, current_streak, longest_streak, last_active_date, created_at, updated_at";

export function MobileAuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<Session | null>(null);
  const [profile, setProfile] = React.useState<UserProfile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [configError, setConfigError] = React.useState<string | null>(null);

  const loadProfileForUser = React.useCallback(async (userId: string) => {
    const supabase = getMobileSupabaseClient();
    const { data, error } = await supabase
      .from("profiles")
      .select(PROFILE_SELECT)
      .eq("id", userId)
      .maybeSingle<ProfileRow>();

    if (!error && data) {
      const mapped = mapProfileRow(data);
      let resolvedAvatar = mapped.avatarUrl;
      if (
        resolvedAvatar &&
        !resolvedAvatar.startsWith("http://") &&
        !resolvedAvatar.startsWith("https://")
      ) {
        const { data: signed } = await supabase.storage
          .from("avatars")
          .createSignedUrl(resolvedAvatar, 3600);
        resolvedAvatar = signed?.signedUrl ?? null;
      }
      setProfile({ ...mapped, avatarUrl: resolvedAvatar });
    } else {
      setProfile(null);
    }
  }, []);

  const userId = session?.user.id;

  const refreshProfile = React.useCallback(async () => {
    if (!userId) return;
    await loadProfileForUser(userId);
  }, [userId, loadProfileForUser]);

  useMobileRealtimeSync(userId, [{ table: "profiles", filterColumn: "id" }], () => {
    void refreshProfile();
  });

  React.useEffect(() => {
    let active = true;
    let subscription: { unsubscribe: () => void } | null = null;

    async function init() {
      try {
        const supabase = getMobileSupabaseClient();
        const {
          data: { session: currentSession },
        } = await supabase.auth.getSession();

        if (!active) return;
        setSession(currentSession);
        if (currentSession?.user.id) {
          await loadProfileForUser(currentSession.user.id);
        }

        const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
          if (!active) return;
          setSession(nextSession);
          if (nextSession?.user.id) {
            void loadProfileForUser(nextSession.user.id);
          } else {
            setProfile(null);
          }
        });
        subscription = data.subscription;
      } catch (err) {
        if (!active) return;
        setConfigError(err instanceof Error ? err.message : "Failed to initialize auth.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void init();

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, [loadProfileForUser]);

  const signOut = React.useCallback(async () => {
    const supabase = getMobileSupabaseClient();
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  }, []);

  const value = React.useMemo(
    () => ({ session, profile, loading, configError, refreshProfile, signOut }),
    [session, profile, loading, configError, refreshProfile, signOut],
  );

  return <MobileAuthContext.Provider value={value}>{children}</MobileAuthContext.Provider>;
}

export function useMobileAuth(): MobileAuthContextValue {
  const ctx = React.useContext(MobileAuthContext);
  if (!ctx) {
    throw new Error("useMobileAuth must be used within a MobileAuthProvider");
  }
  return ctx;
}
