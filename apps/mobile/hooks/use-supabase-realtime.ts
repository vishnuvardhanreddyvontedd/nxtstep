import * as React from "react";
import { getMobileSupabaseClient } from "@/lib/supabase";

export interface MobileRealtimeTarget {
  table: string;
  filterColumn?: "user_id" | "id";
}

export function useMobileRealtimeSync(
  userId: string | undefined,
  targets: MobileRealtimeTarget[],
  onSync: () => void,
) {
  const onSyncRef = React.useRef(onSync);

  React.useEffect(() => {
    onSyncRef.current = onSync;
  }, [onSync]);

  const targetKey = targets.map((t) => `${t.table}:${t.filterColumn ?? "user_id"}`).join("|");

  React.useEffect(() => {
    if (!userId || targets.length === 0) return;

    const supabase = getMobileSupabaseClient();
    let timer: ReturnType<typeof setTimeout> | null = null;

    const scheduleSync = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        onSyncRef.current();
      }, 250);
    };

    const channelName = `mobile-sync-${userId}-${targetKey}`;
    let channel = supabase.channel(channelName);

    for (const target of targets) {
      const col = target.filterColumn ?? "user_id";
      channel = channel.on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: target.table,
          filter: `${col}=eq.${userId}`,
        },
        scheduleSync,
      );
    }

    channel.subscribe();

    return () => {
      if (timer) clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
    // targetKey encodes the target list stably
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, targetKey]);
}
