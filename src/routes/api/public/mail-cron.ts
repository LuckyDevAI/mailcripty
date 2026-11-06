import { createFileRoute } from "@tanstack/react-router";

// Consegna i messaggi programmati e invia i promemoria del calendario.
// Chiamato ogni minuto da un'attività pianificata del database con bearer segreto.
export const Route = createFileRoute("/api/public/mail-cron")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secrets = [
          process.env["CRON_SHARED_SECRET"],
          process.env["MAIL_CRON_SECRET"],
          process.env["MAIL_CRON_SECRET_V2"],
        ].filter(Boolean) as string[];
        if (secrets.length === 0)
          return new Response("Server configuration error", { status: 500 });
        const auth = request.headers.get("authorization") ?? "";
        if (!secrets.some((s) => auth === `Bearer ${s}`))
          return new Response("Unauthorized", { status: 401 });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
        const nowIso = new Date().toISOString();

        let delivered = 0;
        let reminders = 0;

        // 1. Messaggi programmati arrivati a scadenza
        const { data: due } = await supabaseAdmin
          .from("messages")
          .select(
            "id, sender_id, recipient_id, is_encrypted, external_address, sender_email, recipient_email, plain_subject, plain_body",
          )
          .eq("status", "scheduled")
          .lte("scheduled_at", nowIso)
          .limit(100);

        for (const row of due ?? []) {
          try {
            const participantIds = [row.sender_id, row.recipient_id].filter(Boolean) as string[];
            if (participantIds.length > 0) {
              const { data: blocked } = await supabaseAdmin
                .from("account_moderation")
                .select("user_id")
                .in("user_id", participantIds)
                .or("suspended.eq.true,mail_frozen.eq.true")
                .limit(1);
              if (blocked?.length) continue;
            }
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
            const { data: moderation } = await supabaseAdmin
              .from("account_moderation")
              .select("suspended")
              .eq("user_id", ev.user_id)
              .maybeSingle();
            if (moderation?.suspended) continue;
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

        // 2b. Promemoria fine prova gratuita (20° giorno, una sola volta)
        try {
          const { shouldSendTrialReminder, TRIAL_DAYS, TRIAL_REMINDER_DAY } = await import("@/lib/trial");
          const reminderHorizon = new Date(
            Date.now() + (TRIAL_DAYS - TRIAL_REMINDER_DAY) * 86400000,
          ).toISOString();
          const { data: trials } = await supabaseAdmin
            .from("subscriptions")
            .select("id, user_id, current_period_end")
            .eq("status", "trialing")
            .is("trial_reminder_sent_at", null)
            .gt("current_period_end", nowIso)
            .lte("current_period_end", reminderHorizon)
            .limit(100);
          for (const t of trials ?? []) {
            if (!t.current_period_end) continue;
            const end = new Date(t.current_period_end);
            if (!shouldSendTrialReminder(end, new Date())) continue;
            const { data: profile } = await supabaseAdmin
              .from("profiles").select("email").eq("id", t.user_id).maybeSingle();
            if (profile?.email) {
              await sendTemplateEmail("trial-reminder", profile.email, {
                templateData: {
                  endDate: end.toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" }),
                },
                idempotencyKey: `trial-reminder-${t.id}`,
              });
            }
            await supabaseAdmin
              .from("subscriptions")
              .update({ trial_reminder_sent_at: new Date().toISOString() })
              .eq("id", t.id);
          }
        } catch (e) {
          console.error("trial reminder failed", e);
        }

        // 3. Risposte automatiche (fuori sede)
        let autoreplies = 0;
        const { data: activeSettings } = await supabaseAdmin
          .from("user_settings")
          .select("user_id, autoreply_subject, autoreply_body, autoreply_from, autoreply_to")
          .eq("autoreply_enabled", true)
          .limit(200);

        for (const s of activeSettings ?? []) {
          const { data: moderation } = await supabaseAdmin
            .from("account_moderation")
            .select("suspended, mail_frozen")
            .eq("user_id", s.user_id)
            .maybeSingle();
          if (moderation?.suspended || moderation?.mail_frozen) continue;
          const from = s.autoreply_from ? new Date(s.autoreply_from).getTime() : null;
          const until = s.autoreply_to ? new Date(s.autoreply_to).getTime() : null;
          if (from && Date.now() < from) continue;
          if (until && Date.now() > until) continue;

          const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
          const { data: incoming } = await supabaseAdmin
            .from("messages")
            .select("id, sender_id, sender_email, recipient_email, is_encrypted")
            .eq("recipient_id", s.user_id)
            .eq("status", "sent")
            .is("deleted_at", null)
            .gte("created_at", since)
            .limit(50);

          for (const msg of incoming ?? []) {
            const senderAddress = (msg.sender_email ?? "").toLowerCase();
            if (!senderAddress || senderAddress.includes("mailer-daemon")) continue;
            const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
            const { data: already } = await supabaseAdmin
              .from("autoreply_log")
              .select("id")
              .eq("user_id", s.user_id)
              .eq("sender_email", senderAddress)
              .gte("sent_at", dayAgo)
              .maybeSingle();
            if (already) continue;

            try {
              if (msg.sender_id) {
                // Mittente interno: la risposta automatica non è segreta, viaggia in chiaro.
                await supabaseAdmin.from("messages").insert({
                  sender_id: null,
                  recipient_id: msg.sender_id,
                  sender_email: msg.recipient_email,
                  recipient_email: senderAddress,
                  is_encrypted: false,
                  direction: "internal",
                  plain_subject: s.autoreply_subject,
                  plain_body: s.autoreply_body,
                  status: "sent",
                });
              } else {
                await sendTemplateEmail("external-message", senderAddress, {
                  templateData: {
                    senderAddress: msg.recipient_email,
                    subject: s.autoreply_subject,
                    body: s.autoreply_body,
                  },
                  idempotencyKey: `autoreply-${s.user_id}-${msg.id}`,
                  ...(msg.recipient_email ? { replyTo: msg.recipient_email } : {}),
                });
              }
              await supabaseAdmin
                .from("autoreply_log")
                .insert({ user_id: s.user_id, sender_email: senderAddress });
              autoreplies += 1;
            } catch (e) {
              console.error("autoreply failed", msg.id, e);
            }
          }
        }

        // 4. Cassette sicure scadute (link a 30 giorni)
        let securePurged = 0;
        try {
          const { data: purged } = await supabaseAdmin.rpc("delete_expired_secure_threads");
          securePurged = (purged as number | null) ?? 0;
        } catch (e) {
          console.error("secure threads purge failed", e);
        }


        // 5. Avviso spazio all'80% (controllo orario, max 1 email a settimana)
        let storageWarnings = 0;
        if (new Date().getUTCMinutes() === 0) {
          try {
            const { data: over } = await supabaseAdmin.rpc("users_over_storage_threshold", { _threshold: 0.8 });
            const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
            const { formatBytes, PLANS } = await import("@/lib/plans");
            for (const u of (over ?? []) as Array<{ user_id: string; email: string; plan: string; used_bytes: number; quota_bytes: number }>) {
              if (!u.email) continue;
              const { data: log } = await supabaseAdmin
                .from("storage_alert_log").select("last_sent_at").eq("user_id", u.user_id).maybeSingle();
              if (log && new Date(log.last_sent_at).getTime() > weekAgo) continue;
              const percent = Math.min(100, Math.round((Number(u.used_bytes) / Number(u.quota_bytes)) * 100));
              const week = Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000));
              await sendTemplateEmail("storage-warning", u.email, {
                templateData: {
                  percent,
                  used: formatBytes(Number(u.used_bytes)),
                  quota: formatBytes(Number(u.quota_bytes)),
                  planName: (PLANS as any)[u.plan]?.name ?? u.plan.toUpperCase(),
                },
                idempotencyKey: `storage-warning-${u.user_id}-${week}`,
              });
              await supabaseAdmin.from("storage_alert_log").upsert({
                user_id: u.user_id, last_sent_at: new Date().toISOString(), last_percent: percent,
              });
              storageWarnings += 1;
            }
          } catch (e) {
            console.error("storage warning failed", e);
          }
        }
        return new Response(
          JSON.stringify({ delivered, reminders, autoreplies, securePurged, storageWarnings }),
          { headers: { "content-type": "application/json" } },
        );


      },
    },
  },
});
