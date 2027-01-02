import { createServerFn } from "@tanstack/react-start";
import { requireActiveAccount } from "@/lib/active-account-middleware";
import type { PaddleEnv } from "@/lib/paddle.server";

const ALLOWED_PRICE_IDS = new Set(["mailcripty_pro_yearly", "mailcripty_top_yearly", "mailcripty_pro_trial",
  "mailcripty_top_trial"]);

export const resolvePaddlePrice = createServerFn({ method: "GET" })
  .inputValidator((data: { priceId: string; environment: PaddleEnv }) => {
    if (!data || !ALLOWED_PRICE_IDS.has(data.priceId)) throw new Error("Prezzo non valido");
    if (data.environment !== "sandbox" && data.environment !== "live") {
      throw new Error("Ambiente non valido");
    }
    return { priceId: data.priceId, environment: data.environment };
  })
  .handler(async ({ data }) => {
    const { gatewayFetch } = await import("@/lib/paddle.server");
    const response = await gatewayFetch(
      data.environment,
      `/prices?external_id=${encodeURIComponent(data.priceId)}`,
    );
    const result = (await response.json()) as { data?: { id: string }[] };
    if (!result.data?.length) throw new Error("Price not found");
    return result.data[0]!.id;
  });

export const openCustomerPortal = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .handler(async ({ context }) => {
    const { data: sub } = await context.supabase
      .from("subscriptions")
      .select("paddle_subscription_id, paddle_customer_id, environment")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!sub) return null;

    const { getPaddleClient } = await import("@/lib/paddle.server");
    const paddle = getPaddleClient(sub.environment as PaddleEnv);
    const session = await paddle.customerPortalSessions.create(sub.paddle_customer_id, [
      sub.paddle_subscription_id,
    ]);
    return session.urls.general.overview;
  });

export type InvoiceRow = {
  id: string;
  invoiceNumber: string | null;
  status: string;
  billedAt: string | null;
  currency: string;
  total: string | null;
  description: string | null;
};

/** Paddle customer ids + environment linked to the signed-in user. */
async function customerScope(supabase: any, userId: string) {
  const { data } = await supabase
    .from("subscriptions")
    .select("paddle_customer_id, environment")
    .eq("user_id", userId);
  const rows = (data ?? []) as { paddle_customer_id: string; environment: string }[];
  const ids = [...new Set(rows.map((r) => r.paddle_customer_id))];
  const environment = (rows[0]?.environment ?? "sandbox") as PaddleEnv;
  return { ids, environment };
}

export const listInvoices = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .handler(async ({ context }): Promise<InvoiceRow[]> => {
    const { ids, environment } = await customerScope(context.supabase, context.userId);
    if (!ids.length) return [];

    const { gatewayFetch } = await import("@/lib/paddle.server");
    const params = new URLSearchParams({
      customer_id: ids.join(","),
      status: "completed,billed,past_due",
      order_by: "billed_at[DESC]",
      per_page: "50",
    });
    const res = await gatewayFetch(environment, `/transactions?${params.toString()}`);
    if (!res.ok) throw new Error("Impossibile leggere le fatture");
    const json = (await res.json()) as {
      data?: {
        id: string;
        invoice_number?: string | null;
        status: string;
        billed_at?: string | null;
        currency_code: string;
        details?: { totals?: { total?: string } };
        items?: { price?: { name?: string; description?: string } }[];
      }[];
    };

    return (json.data ?? []).map((t) => ({
      id: t.id,
      invoiceNumber: t.invoice_number ?? null,
      status: t.status,
      billedAt: t.billed_at ?? null,
      currency: t.currency_code,
      total: t.details?.totals?.total ?? null,
      description: t.items?.[0]?.price?.name ?? t.items?.[0]?.price?.description ?? null,
    }));
  });

export const getInvoicePdfUrl = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((data: { transactionId: string; disposition?: "inline" | "attachment" }) => {
    if (!/^txn_[a-zA-Z0-9]+$/.test(data.transactionId)) throw new Error("Fattura non valida");
    return data;
  })
  .handler(async ({ data, context }): Promise<string> => {
    const { ids, environment } = await customerScope(context.supabase, context.userId);
    if (!ids.length) throw new Error("Nessuna fattura disponibile");

    const { gatewayFetch } = await import("@/lib/paddle.server");

    // Ownership check: the transaction must belong to one of the user's customers.
    const txRes = await gatewayFetch(environment, `/transactions/${data.transactionId}`);
    if (!txRes.ok) throw new Error("Fattura non trovata");
    const tx = (await txRes.json()) as { data?: { customer_id?: string } };
    if (!tx.data?.customer_id || !ids.includes(tx.data.customer_id)) {
      throw new Error("Fattura non trovata");
    }

    const res = await gatewayFetch(
      environment,
      `/transactions/${data.transactionId}/invoice?disposition=${data.disposition ?? "inline"}`,
    );
    if (!res.ok) throw new Error("PDF non disponibile");
    const json = (await res.json()) as { data?: { url?: string } };
    if (!json.data?.url) throw new Error("PDF non disponibile");
    return json.data.url;
  });
