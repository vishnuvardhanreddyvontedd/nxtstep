import { useFocusEffect, useRouter, type Href } from "expo-router";
import * as React from "react";

/**
 * Tracks in-flight mobile screen navigation so buttons show a loading state until
 * the target screen renders (and automatically clears when returning or timing out).
 */
export function useNavLoading() {
  const router = useRouter();
  const [pendingKey, setPendingKey] = React.useState<string | null>(null);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearPending = React.useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setPendingKey(null);
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      clearPending();
      return () => {
        if (timerRef.current) {
          clearTimeout(timerRef.current);
          timerRef.current = null;
        }
      };
    }, [clearPending]),
  );

  const navigate = React.useCallback(
    (key: string, href: Href, mode: "push" | "replace" = "push") => {
      if (pendingKey) return;
      setPendingKey(key);
      requestAnimationFrame(() => {
        if (mode === "replace") {
          router.replace(href);
        } else {
          router.push(href);
        }
      });
      timerRef.current = setTimeout(() => {
        setPendingKey((current) => (current === key ? null : current));
      }, 1200);
    },
    [pendingKey, router],
  );

  return {
    pendingKey,
    isPending: (key: string) => pendingKey === key,
    navigate,
  };
}
