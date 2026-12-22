import { getMobileSupabaseClient } from "./supabase";

export interface RecoveryLinkResult {
  handled: boolean;
  isRecovery: boolean;
  error?: string;
}

function parseUrlParams(rawUrl: string): Record<string, string> {
  const params: Record<string, string> = {};
  const queryIndex = rawUrl.indexOf("?");
  const hashIndex = rawUrl.indexOf("#");

  const segments: string[] = [];
  if (queryIndex !== -1) {
    const end = hashIndex > queryIndex ? hashIndex : rawUrl.length;
    segments.push(rawUrl.slice(queryIndex + 1, end));
  }
  if (hashIndex !== -1) {
    segments.push(rawUrl.slice(hashIndex + 1));
  }

  for (const segment of segments) {
    if (!segment) continue;
    for (const pair of segment.split("&")) {
      if (!pair) continue;
      const eq = pair.indexOf("=");
      if (eq === -1) continue;
      const key = decodeURIComponent(pair.slice(0, eq).replace(/\+/g, " "));
      const value = decodeURIComponent(pair.slice(eq + 1).replace(/\+/g, " "));
      params[key] = value;
    }
  }

  return params;
}

/**
 * Consumes Supabase recovery/auth tokens or PKCE code from a mobile deep link
 * (`nxtstep://forgot-password...`) and establishes the recovery session in-app.
 */
export async function consumeAuthDeepLink(
  url: string | null | undefined,
): Promise<RecoveryLinkResult> {
  if (!url) {
    return { handled: false, isRecovery: false };
  }

  const params = parseUrlParams(url);
  const isRecoveryPath = url.includes("forgot-password") || url.includes("reset-password");
  const isRecoveryType = params.type === "recovery" || isRecoveryPath;

  if (params.error_description || params.error) {
    return {
      handled: true,
      isRecovery: isRecoveryType,
      error: params.error_description || params.error,
    };
  }

  const supabase = getMobileSupabaseClient();

  if (params.code) {
    const { error } = await supabase.auth.exchangeCodeForSession(params.code);
    if (error) {
      return { handled: true, isRecovery: isRecoveryType, error: error.message };
    }
    return { handled: true, isRecovery: isRecoveryType };
  }

  if (params.access_token && params.refresh_token) {
    const { error } = await supabase.auth.setSession({
      access_token: params.access_token,
      refresh_token: params.refresh_token,
    });
    if (error) {
      return { handled: true, isRecovery: isRecoveryType, error: error.message };
    }
    return { handled: true, isRecovery: isRecoveryType };
  }

  return { handled: false, isRecovery: isRecoveryType };
}
