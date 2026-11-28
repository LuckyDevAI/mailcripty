import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount } from "@/lib/active-account-middleware";

export const claimOAuthMailAddress = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((data: unknown) =>
    z
      .object({
        handle: z
          .string()
          .trim()
          .toLowerCase()
          .regex(/^[a-z0-9][a-z0-9.]{1,28}[a-z0-9]$/)
          .refine((value) => !value.includes("..")),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: address, error } = await supabaseAdmin.rpc("claim_oauth_mail_address" as never, {
      _user_id: context.userId,
      _handle: data.handle,
    } as never);

    if (error || typeof address !== "string") {
      return { ok: false as const, error: "Indirizzo non disponibile. Scegli un altro nome." };
    }
    return { ok: true as const, address };
  });
