import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { calendarCopy, formatCalendarReminder } from "@/lib/i18n-calendar";
import {
  autoreplySince,
  CALENDAR_REMINDER_HORIZON_DAYS,
  holdNeedsNotice,
  normalizeCalendarReminderOffsets,
  pendingEventReminderOffsets,
  eventReminderToSend,
  reminderLookaheadMinutes,
  scheduledHoldReason,
  storageCheckDue,
  type ScheduledHoldReason,
} from "@/lib/mail-cron-rules";

// Consegna i messaggi programmati e invia i promemoria del calendario.
// Chiamato ogni 10 minuti (pausa notturna) da attività pianificate gestite: la credenziale
// è della piattaforma, mai scritta nel codice o nelle migrazioni.
export const Route = createFileRoute("/api/public/mail-cron")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const lookahead = reminderLookaheadMinutes(await request.json().catch(() => null));

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
        const { externalSendingPaused, sendUserMail } = await import("@/lib/user-mail.server");
        const { resolveOwnedSender } = await import("@/lib/sender-addresses.server");
        const nowIso = new Date().toISOString();

        let delivered = 0;
        let reminders = 0;

        // 1. Messaggi programmati arrivati a scadenza
        const { data: due } = await supabaseAdmin
          .from("messages")
          .select(
            "id, sender_id, recipient_id, is_encrypted, external_address, sender_email, recipient_email, plain_subject, plain_body, scheduled_at, direction, thread_id, deleted_at",
          )
          .eq("status", "scheduled")
          .lte("scheduled_at", nowIso)
          // Un invio programmato messo nel cestino dal suo autore non deve partire.
          .is("sender_deleted_at", null)
          .limit(100);

        // Un messaggio che non può partire non resta in coda in silenzio: il motivo viene
        // registrato in una tabella che solo l'autore può leggere (mai il destinatario)
        // e l'autore riceve un solo avviso per motivo.
        const storedHolds = new Map<string, string>();
        if (due && due.length > 0) {
          const { data: holds, error: holdsError } = await supabaseAdmin
            .from("scheduled_send_holds")
            .select("message_id, reason")
            .in("message_id", due.map((row) => row.id));
          if (holdsError) console.error("scheduled holds lookup failed");
          for (const hold of holds ?? []) storedHolds.set(hold.message_id, hold.reason);
        }
        const holdScheduled = async (
          row: { id: string; sender_id: string | null; scheduled_at: string | null },
          reason: ScheduledHoldReason,
          status: "scheduled" | "blocked",
        ) => {
          if (status === "blocked") {
            const { error } = await supabaseAdmin.from("messages").update({ status }).eq("id", row.id);
            if (error) throw new Error(error.message);
          }
          if (!row.sender_id || !holdNeedsNotice(storedHolds.get(row.id), reason)) return;
          const { error: holdError } = await supabaseAdmin
            .from("scheduled_send_holds")
            .upsert({ message_id: row.id, author_id: row.sender_id, reason });
          if (holdError) throw new Error(holdError.message);
          try {
            const { data: author } = await supabaseAdmin
              .from("profiles").select("email").eq("id", row.sender_id).maybeSingle();
            if (!author?.email) return;
            await sendTemplateEmail("scheduled-hold", author.email, {
              templateData: {
                reason,
                scheduledFor: row.scheduled_at
                  ? new Date(row.scheduled_at).toLocaleString("it-IT", { timeZone: "Europe/Rome" })
                  : "",
              },
              idempotencyKey: `scheduled-hold-${row.id}-${reason}`,
            });
          } catch (e) {
            console.error("scheduled hold notice failed", row.id, e);
          }
        };

        for (const row of due ?? []) {
          try {
            // Posta esterna o a se stessi: il cestino è quello dell'autore.
            if (row.deleted_at && (!row.recipient_id || row.recipient_id === row.sender_id)) continue;
            // Alias condiviso: se l'autore ha annullato l'invio, non partono nemmeno le copie dei colleghi.
            if (!row.sender_id && row.direction === "internal" && row.thread_id) {
              const { data: original, error: originalError } = await supabaseAdmin
                .from("messages")
                .select("id, status, sender_deleted_at")
                .eq("thread_id", row.thread_id)
                .eq("sender_email", row.sender_email)
                .eq("recipient_email", row.recipient_email)
                .eq("scheduled_at", row.scheduled_at as string)
                .not("sender_id", "is", null);
              if (originalError) throw new Error(originalError.message);
              if (!original?.length) {
                // Originale eliminato prima della partenza: la copia, mai consegnata, non serve più.
                await supabaseAdmin.from("messages").delete().eq("id", row.id).eq("status", "scheduled");
                continue;
              }
              if (!original.some((m) => m.status === "sent" || !m.sender_deleted_at)) continue;
            }
            const participantIds = [row.sender_id, row.recipient_id].filter(Boolean) as string[];
            const blockedIds = new Set<string>();
            if (participantIds.length > 0) {
              const { data: flags, error: flagsError } = await supabaseAdmin
                .from("account_moderation")
                .select("user_id, suspended, mail_frozen")
                .in("user_id", participantIds);
              if (flagsError) throw new Error(flagsError.message);
              for (const flag of flags ?? []) {
                if (flag.suspended || flag.mail_frozen) blockedIds.add(flag.user_id);
              }
            }
            const external = !row.is_encrypted && Boolean(row.external_address);
            const hold = scheduledHoldReason({
              authorBlocked: Boolean(row.sender_id) && blockedIds.has(row.sender_id as string),
              recipientBlocked:
                Boolean(row.recipient_id) && row.recipient_id !== row.sender_id && blockedIds.has(row.recipient_id as string),
              external,
              // Posta scritta dall'utente: parte a suo nome e solo se l'invio esterno non è sospeso.
              externalPaused:
                external && Boolean(row.sender_id) && (await externalSendingPaused(supabaseAdmin, row.sender_id as string)),
            });
            if (hold) {
              await holdScheduled(row, hold, "scheduled");
              continue;
            }
            if (external && row.external_address) {
              // Il mittente deve appartenere ancora a chi ha programmato l'invio: altrimenti non parte.
              let ownedSenderId: string | null = row.sender_id;
              try {
                if (!ownedSenderId) throw new Error("no author");
                await resolveOwnedSender(supabaseAdmin, ownedSenderId, row.sender_email);
              } catch {
                ownedSenderId = null;
              }
              if (!ownedSenderId) {
                await holdScheduled(row, "sender_not_owned", "blocked");
                console.error("scheduled message blocked: sender not owned", row.id);
                continue;
              }
              await sendUserMail(supabaseAdmin, {
                userId: ownedSenderId,
                kind: "message",
                template: "external-message",
                to: row.external_address,
                senderAddress: row.sender_email,
                templateData: {
                  senderAddress: row.sender_email,
                  subject: row.plain_subject ?? "",
                  body: row.plain_body ?? "",
                },
                idempotencyKey: `scheduled-message-${row.id}`,
              });
            }
            await supabaseAdmin
              .from("messages")
              .update({ status: "sent", created_at: new Date().toISOString() })
              .eq("id", row.id);
            if (storedHolds.has(row.id)) {
              await supabaseAdmin.from("scheduled_send_holds").delete().eq("message_id", row.id);
            }
            delivered += 1;
          } catch (e) {
            console.error("scheduled message failed", row.id, e);
          }
        }

        // 2. Promemoria eventi: ogni anticipo ha stato e chiave di invio separati.
        const horizon = new Date(
          Date.now() + CALENDAR_REMINDER_HORIZON_DAYS * 24 * 60 * 60 * 1000,
        ).toISOString();
        const { data: events, error: eventsError } = await supabaseAdmin
          .from("calendar_events")
          .select("id, user_id, title, description, location, starts_at, reminder_minutes, reminder_sent_at, reminder_offsets_minutes, reminder_sent_offsets_minutes")
          .gte("starts_at", nowIso)
          .lte("starts_at", horizon)
          .or("reminder_minutes.not.is.null,reminder_offsets_minutes.not.is.null")
          .order("starts_at", { ascending: true })
          .limit(100);
        if (eventsError) console.error("calendar reminders lookup failed", eventsError);

        for (const ev of events ?? []) {
          // Un solo avviso per giro: il più vicino all'evento; quelli superati si segnano come inviati.
          const { send: dueOffset, settle: settledOffsets } = eventReminderToSend(
            pendingEventReminderOffsets(ev),
            ev.starts_at,
            Date.now(),
            lookahead,
          );
          if (dueOffset === null) continue;

          let recipientEmail: string | null = null;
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
            recipientEmail = profile?.email ?? null;
          } catch (e) {
            console.error("reminder recipient lookup failed", ev.id, e);
            continue;
          }

          {
            const minutes = dueOffset;
            try {
              if (recipientEmail) {
                await sendTemplateEmail("event-reminder", recipientEmail, {
                  templateData: {
                    title: ev.title,
                    when: new Date(ev.starts_at).toLocaleString("it-IT", { timeZone: "Europe/Rome" }),
                    location: ev.location ?? "",
                    description: ev.description ?? "",
                    reminder: `Avviso ${formatCalendarReminder(minutes, calendarCopy("it"))} prima dell'evento.`,
                  },
                  idempotencyKey: `event-reminder-${ev.id}-${minutes}`,
                });
              }
              if (ev.reminder_offsets_minutes && ev.reminder_offsets_minutes.length > 0) {
                const sentOffsets = normalizeCalendarReminderOffsets([
                  ...(ev.reminder_sent_offsets_minutes ?? []),
                  ...settledOffsets,
                ]);
                const { error } = await supabaseAdmin
                  .from("calendar_events")
                  .update({ reminder_sent_offsets_minutes: sentOffsets })
                  .eq("id", ev.id);
                if (error) throw new Error(error.message);
                ev.reminder_sent_offsets_minutes = sentOffsets;
              } else {
                const sentAt = new Date().toISOString();
                const { error } = await supabaseAdmin
                  .from("calendar_events")
                  .update({ reminder_sent_at: sentAt })
                  .eq("id", ev.id);
                if (error) throw new Error(error.message);
                ev.reminder_sent_at = sentAt;
              }
              reminders += 1;
            } catch (e) {
              console.error("reminder failed", ev.id, minutes, e);
            }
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
            .select("suspended, mail_frozen, external_send_paused")
            .eq("user_id", s.user_id)
            .maybeSingle();
          if (moderation?.suspended || moderation?.mail_frozen) continue;
          const from = s.autoreply_from ? new Date(s.autoreply_from).getTime() : null;
          const until = s.autoreply_to ? new Date(s.autoreply_to).getTime() : null;
          if (from && Date.now() < from) continue;
          if (until && Date.now() > until) continue;

          const since = autoreplySince(Date.now(), s.autoreply_from);
          const { data: incoming } = await supabaseAdmin
            .from("messages")
            .select("id, sender_id, sender_email, recipient_email, is_encrypted, direction")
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
                if (msg.direction === "internal") {
                  // Mittente interno che ha eliminato l'account: non c'è più nessuno a cui rispondere.
                  const { data: owner, error: ownerError } = await supabaseAdmin.rpc("resolve_inbound_recipient", { _address: senderAddress });
                  if (ownerError) throw new Error(ownerError.message);
                  if (!owner) continue;
                }
                if (moderation?.external_send_paused) continue;
                await sendUserMail(supabaseAdmin, {
                  userId: s.user_id,
                  kind: "autoreply",
                  template: "external-message",
                  to: senderAddress,
                  senderAddress: msg.recipient_email,
                  templateData: {
                    senderAddress: msg.recipient_email,
                    subject: s.autoreply_subject,
                    body: s.autoreply_body,
                  },
                  idempotencyKey: `autoreply-${s.user_id}-${msg.id}`,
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


        // Il registro degli invii esterni serve solo ad attribuire rimbalzi e reclami recenti.
        try {
          await supabaseAdmin.from("external_send_log").delete()
            .lt("created_at", new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString());
        } catch (e) {
          console.error("external send log cleanup failed", e);
        }

        // 5. Avviso spazio all'80% (controllo orario, max 1 email a settimana)
        let storageWarnings = 0;
        if (storageCheckDue(new Date())) {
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
