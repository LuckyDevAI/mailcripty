import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server";

/**
 * Elimina definitivamente l'account dell'utente autenticato.
 * Registra sempre l'operazione in public.account_deletion_logs (visibile in /admin).
 */
export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { reason?: string } | undefined) => input ?? {})
  .handler(async ({ data, context }) => {
    const { userId, supabase } = context;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: profile } = await supabase
      .from("profiles")
      .select("email")
      .eq("id", userId)
      .maybeSingle();

    const ip = (() => {
      try {
        return getRequestIP({ xForwardedFor: true }) ?? null;
      } catch {
        return null;
      }
    })();
    const userAgent = (() => {
      try {
        return getRequestHeader("user-agent") ?? null;
      } catch {
        return null;
      }
    })();

    const logRow = {
      user_id: userId,
      email: profile?.email ?? null,
      reason: data.reason ?? null,
      ip,
      user_agent: userAgent,
    };

    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);

    await supabaseAdmin.from("account_deletion_logs").insert({
      ...logRow,
      status: error ? `failed: ${error.message}` : "completed",
    });

    if (error) throw new Error(error.message);
    return { ok: true };
  });
