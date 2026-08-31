import { createFileRoute } from "@tanstack/react-router";

// Consegna i messaggi programmati e invia i promemoria del calendario.
// Chiamato ogni minuto da un'attività pianificata del database con bearer segreto.
export const Route = createFileRoute("/api/public/mail-cron")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["MAIL_CRON_SECRET"];
        if (!secret) return new Response("Server configuration error", { status: 500 });
        const auth = request.headers.get("authorization") ?? "";
        if (auth !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
        const nowIso = new Date().toISOString();

        let delivered = 0;
        let reminders = 0;

        // 1. Messaggi programmati arrivati a scadenza
        const { data: due } = await supabaseAdmin
          .from("messages")
          .select(
            "id, is_encrypted, external_address, sender_email, recipient_email, plain_subject, plain_body",
          )
          .eq("status", "scheduled")
          .lte("scheduled_at", nowIso)
          .limit(100);

        for (const row of due ?? []) {
          try {
            if (!row.is_encrypted && row.external_address) {
              await sendTemplateEmail("external-message", row.external_address, {
                templateData: {
                  senderAddress: row.sender_email,
                  subject: row.plain_subject ?? "",
                  body: row.plain_body ?? "",
                },
                idempotencyKey: `scheduled-message-${row.id}`,
                ...(row.sender_email ? { replyTo: row.sender_email } : {}),
              });
            }
            await supabaseAdmin
              .from("messages")
              .update({ status: "sent", created_at: new Date().toISOString() })
              .eq("id", row.id);
            delivered += 1;
          } catch (e) {
            console.error("scheduled message failed", row.id, e);
          }
        }

        // 2. Promemoria eventi
        const horizon = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
        const { data: events } = await supabaseAdmin
          .from("calendar_events")
          .select("id, user_id, title, description, location, starts_at, reminder_minutes")
          .is("reminder_sent_at", null)
          .not("reminder_minutes", "is", null)
          .gte("starts_at", nowIso)
          .lte("starts_at", horizon)
          .limit(100);

        for (const ev of events ?? []) {
          const fireAt = new Date(ev.starts_at).getTime() - (ev.reminder_minutes ?? 0) * 60_000;
          if (Date.now() < fireAt) continue;
          try {
            const { data: profile } = await supabaseAdmin
              .from("profiles")
              .select("email")
              .eq("id", ev.user_id)
              .maybeSingle();
            if (profile?.email) {
              await sendTemplateEmail("event-reminder", profile.email, {
                templateData: {
                  title: ev.title,
                  when: new Date(ev.starts_at).toLocaleString("it-IT"),
                  location: ev.location ?? "",
                  description: ev.description ?? "",
                },
                idempotencyKey: `event-reminder-${ev.id}`,
              });
            }
            await supabaseAdmin
              .from("calendar_events")
              .update({ reminder_sent_at: new Date().toISOString() })
              .eq("id", ev.id);
            reminders += 1;
          } catch (e) {
            console.error("reminder failed", ev.id, e);
          }
        }

        return new Response(JSON.stringify({ delivered, reminders }), {
          headers: { "content-type": "application/json" },
        });
      },
    },
  },
});
