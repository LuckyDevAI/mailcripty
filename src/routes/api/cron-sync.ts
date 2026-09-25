import { createFileRoute } from "@tanstack/react-router";

// TEMPORANEA: allinea la chiave delle attività pianificate nel vault del
// database con il segreto del server e verifica che gli endpoint rispondano 200.
// Richiede un bearer token di un utente con ruolo admin. Eliminare dopo l'uso.
export const Route = createFileRoute("/api/cron-sync")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = (request.headers.get("authorization") ?? "").replace(
          /^Bearer\s+/i,
          "",
        );
        if (!token) return new Response("Unauthorized", { status: 401 });

        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
        const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;
        const authHeaders = {
          apikey: anonKey,
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        };

        const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
          headers: authHeaders,
        });
        if (!userRes.ok) return new Response("Unauthorized", { status: 401 });
        const user = (await userRes.json()) as { id: string };

        const roleRes = await fetch(`${supabaseUrl}/rest/v1/rpc/has_role`, {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify({ _user_id: user.id, _role: "admin" }),
        });
        const isAdmin = roleRes.ok && (await roleRes.json()) === true;
        if (!isAdmin) return new Response("Forbidden", { status: 403 });

        const secret = process.env["CRON_SHARED_SECRET"];
        if (!secret)
          return new Response("Server configuration error", { status: 500 });

        const vaultRes = await fetch(
          `${supabaseUrl}/rest/v1/rpc/admin_set_vault_secret`,
          {
            method: "POST",
            headers: authHeaders,
            body: JSON.stringify({
              p_name: "MAIL_CRON_SECRET",
              p_secret: secret,
            }),
          },
        );
        if (!vaultRes.ok) {
          return Response.json(
            { step: "vault", error: await vaultRes.text() },
            { status: 500 },
          );
        }

        const base = new URL(request.url).origin;
        const headers = {
          "Content-Type": "application/json",
          Authorization: `Bearer ${secret}`,
        };
        const [mailCron, spamRetrain] = await Promise.all([
          fetch(`${base}/api/public/mail-cron`, {
            method: "POST",
            headers,
            body: "{}",
          }),
          fetch(`${base}/api/public/spam-retrain`, {
            method: "POST",
            headers,
            body: "{}",
          }),
        ]);

        return Response.json({
          vault: "updated",
          mailCron: mailCron.status,
          spamRetrain: spamRetrain.status,
        });
      },
    },
  },
});
