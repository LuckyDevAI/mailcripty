import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { verifyWebhook, EventName, gatewayFetch, type PaddleEnv } from "@/lib/paddle.server";
import { sendTemplateEmail } from "@/lib/email-templates/send-email";
import { PLAN_LIST } from "@/lib/plans";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _supabase: any = null;
function admin() {
  if (!_supabase) {
    _supabase = createClient(
      process.env["SUPABASE_URL"]!,
      process.env["SUPABASE_SERVICE_ROLE_KEY"]!,
    );
  }
  return _supabase;
}
function subscriptionsTable() {
  return admin().from("subscriptions");
}

/* eslint-disable @typescript-eslint/no-explicit-any */
async function handleSubscriptionCreated(data: any, env: PaddleEnv) {
  const { id, customerId, items, status, currentBillingPeriod, customData } = data;

  const userId = customData?.userId;
  if (!userId) {
    console.error("No userId in customData");
    return;
  }

  const item = items[0];
  const priceId = item.price.importMeta?.externalId;
  const productId = item.product?.importMeta?.externalId;
  if (!priceId || !productId) {
    console.warn("Skipping subscription: missing importMeta.externalId", {
      rawPriceId: item.price.id,
      rawProductId: item.product?.id,
    });
    return;
  }

  await subscriptionsTable()
    .upsert(
      {
        user_id: userId,
        paddle_subscription_id: id,
        paddle_customer_id: customerId,
        product_id: productId,
        price_id: priceId,
        status,
        current_period_start: currentBillingPeriod?.startsAt,
        current_period_end: currentBillingPeriod?.endsAt,
        environment: env,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "paddle_subscription_id" },
    );
}

async function handleSubscriptionUpdated(data: any, env: PaddleEnv) {
  const { id, status, currentBillingPeriod, scheduledChange, items } = data;

  const item = items?.[0];
  const priceId = item?.price?.importMeta?.externalId;
  const productId = item?.product?.importMeta?.externalId;

  await subscriptionsTable()
    .update({
      status,
      // Upgrade/downgrade: il piano segue subito il nuovo prodotto acquistato.
      ...(productId ? { product_id: productId } : {}),
      ...(priceId ? { price_id: priceId } : {}),
      current_period_start: currentBillingPeriod?.startsAt,
      current_period_end: currentBillingPeriod?.endsAt,
      cancel_at_period_end: scheduledChange?.action === "cancel",
      updated_at: new Date().toISOString(),
    })
    .eq("paddle_subscription_id", id)
    .eq("environment", env);
}

async function handleSubscriptionCanceled(data: any, env: PaddleEnv) {
  // Accesso mantenuto fino a current_period_end (gestito lato database).
  await subscriptionsTable()
    .update({ status: "canceled", updated_at: new Date().toISOString() })
    .eq("paddle_subscription_id", data.id)
    .eq("environment", env);
}
function formatAmount(total?: string | null, currency?: string | null): string {
  if (!total || !currency) return "—";
  const value = Number(total) / 100;
  if (Number.isNaN(value)) return "—";
  try {
    return new Intl.NumberFormat("it-IT", { style: "currency", currency }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

/** Invia la fattura in PDF appena il pagamento è completato. */
async function handleTransactionCompleted(data: any, env: PaddleEnv) {
  const transactionId: string = data.id;
  const customerId: string | undefined = data.customerId;
  let userId: string | undefined = data.customData?.userId;

  if (!userId && (data.subscriptionId || customerId)) {
    const query = subscriptionsTable().select("user_id").eq("environment", env).limit(1);
    const { data: rows } = data.subscriptionId
      ? await query.eq("paddle_subscription_id", data.subscriptionId)
      : await query.eq("paddle_customer_id", customerId);
    userId = rows?.[0]?.user_id;
  }
  if (!userId) {
    console.warn("Fattura non inviata: utente non identificato", { transactionId });
    return;
  }

  const { data: profile } = await admin()
    .from("profiles")
    .select("email")
    .eq("id", userId)
    .maybeSingle();
  const email: string | undefined = profile?.email;
  if (!email) {
    console.warn("Fattura non inviata: email mancante", { transactionId });
    return;
  }

  let pdfUrl: string | undefined;
  try {
    const res = await gatewayFetch(
      env,
      `/transactions/${transactionId}/invoice?disposition=attachment`,
    );
    if (res.ok) {
      const json = (await res.json()) as { data?: { url?: string } };
      pdfUrl = json.data?.url;
    }
  } catch (e) {
    console.warn("PDF fattura non disponibile", e);
  }

  const priceExternalId: string | undefined = data.items?.[0]?.price?.importMeta?.externalId;
  const plan = PLAN_LIST.find((p) => p.tier !== "free" && p.priceId === (
    priceExternalId === "mailcripty_pro_trial"
      ? "mailcripty_pro_yearly"
      : priceExternalId === "mailcripty_top_trial"
        ? "mailcripty_top_yearly"
        : priceExternalId
  ));

  await sendTemplateEmail("invoice", email, {
    idempotencyKey: `invoice-${transactionId}`,
    templateData: {
      invoiceNumber: data.invoiceNumber ?? transactionId,
      amount: formatAmount(data.details?.totals?.total, data.currencyCode),
      billedAt: data.billedAt
        ? new Date(data.billedAt).toLocaleDateString("it-IT")
        : new Date().toLocaleDateString("it-IT"),
      planName: plan ? `MailCripty ${plan.name} · ${plan.quotaLabel}` : "Abbonamento MailCripty",
      pdfUrl,
    },
  });
}
/* eslint-enable @typescript-eslint/no-explicit-any */

async function handleWebhook(req: Request, env: PaddleEnv) {
  const event = await verifyWebhook(req, env);

  switch (event.eventType) {
    case EventName.SubscriptionCreated:
      await handleSubscriptionCreated(event.data, env);
      break;
    case EventName.SubscriptionUpdated:
      await handleSubscriptionUpdated(event.data, env);
      break;
    case EventName.SubscriptionCanceled:
      await handleSubscriptionCanceled(event.data, env);
      break;
    case EventName.TransactionCompleted:
      await handleTransactionCompleted(event.data, env);
      break;
    default:
      console.log("Unhandled event:", event.eventType);
  }
}

export const Route = createFileRoute("/api/public/payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const url = new URL(request.url);
        const env = (url.searchParams.get("env") || "sandbox") as PaddleEnv;
        try {
          await handleWebhook(request, env);
          return Response.json({ received: true });
        } catch (e) {
          console.error("Webhook error:", e);
          return new Response("Webhook error", { status: 400 });
        }
      },
    },
  },
});
