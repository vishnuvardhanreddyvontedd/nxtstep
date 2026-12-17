"use server";

import { uuidSchema } from "@nxtstep/validation";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

export async function deleteMentorConversationAction(
  conversationId: string,
): Promise<ActionResult<{ id: string }>> {
  const validId = uuidSchema.safeParse(conversationId);
  if (!validId.success) {
    return { ok: false, error: "Invalid conversation ID." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const { error } = await supabase
    .from("ai_conversations")
    .delete()
    .eq("id", validId.data)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/mentor");
  return { ok: true, data: { id: validId.data } };
}
