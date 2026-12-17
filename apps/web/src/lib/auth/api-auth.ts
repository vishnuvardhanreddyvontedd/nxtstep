import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import { getPublicSupabaseEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface ApiRequestAuth {
  supabase: SupabaseClient;
  userId: string;
  email: string;
}

export async function getApiRequestAuth(request: NextRequest): Promise<ApiRequestAuth | null> {
  const authHeader = request.headers.get("authorization");
  const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;

  if (bearerToken) {
    const { url, anonKey } = getPublicSupabaseEnv();
    const tokenClient = createClient(url, anonKey, {
      global: {
        headers: {
          Authorization: `Bearer ${bearerToken}`,
        },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const {
      data: { user },
      error,
    } = await tokenClient.auth.getUser(bearerToken);

    if (error || !user) {
      return null;
    }

    return {
      supabase: tokenClient,
      userId: user.id,
      email: user.email ?? "",
    };
  }

  const serverClient = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await serverClient.auth.getUser();

  if (error || !user) {
    return null;
  }

  return {
    supabase: serverClient,
    userId: user.id,
    email: user.email ?? "",
  };
}
