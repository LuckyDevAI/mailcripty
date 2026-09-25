import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Download, Eye, FileText, Loader2, RefreshCw } from "lucide-react";
import { getInvoicePdfUrl, listInvoices, type InvoiceRow } from "@/utils/payments.functions";

const STATUS_LABEL: Record<string, string> = {
  completed: "Pagata",
  billed: "Da pagare",
  past_due: "Scaduta",
};

function formatAmount(total: string | null, currency: string) {
  if (!total) return "—";
  const value = Number(total) / 100;
  if (Number.isNaN(value)) return "—";
  try {
    return new Intl.NumberFormat("it-IT", { style: "currency", currency }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

export function InvoicesSection({ bare = false }: { bare?: boolean }) {
  const fetchInvoices = useServerFn(listInvoices);
  const fetchPdf = useServerFn(getInvoicePdfUrl);
  const [invoices, setInvoices] = useState<InvoiceRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ url: string; label: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setInvoices(await fetchInvoices({}));
    } catch {
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  }, [fetchInvoices]);

  useEffect(() => {
    void load();
  }, [load]);

  const label = (inv: InvoiceRow) => inv.invoiceNumber ?? inv.id;

  const openPdf = async (inv: InvoiceRow, mode: "inline" | "attachment") => {
    setBusy(`${inv.id}:${mode}`);
    try {
      const url = await fetchPdf({ data: { transactionId: inv.id, disposition: mode } });
      if (mode === "inline") {
        setPreview({ url, label: label(inv) });
      } else {
        window.open(url, "_blank", "noopener");
      }
    } catch (e) {
      toast.error("Fattura non disponibile", {
        description: e instanceof Error ? e.message : "Riprova tra poco.",
      });
    } finally {
      setBusy(null);
    }
  };

  const body = (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {bare ? (
          <p className="text-sm text-muted-foreground">
            Scarica o consulta i PDF delle tue fatture: sono emesse dal nostro rivenditore
            autorizzato e includono l'IVA del tuo paese.
          </p>
        ) : (
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <FileText className="size-4 text-primary" /> Fatture
          </h2>
        )}
        <button
          type="button"
          onClick={() => void load()}
          className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-primary"
        >
          <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} /> Aggiorna
        </button>
      </div>
      {!bare && (
        <p className="mt-2 text-sm text-muted-foreground">
          Scarica o consulta i PDF delle tue fatture: sono emesse dal nostro rivenditore autorizzato
          e includono l'IVA del tuo paese.
        </p>
      )}

      {loading ? (
        <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Carico le fatture…
        </p>
      ) : !invoices?.length ? (
        <p className="mt-6 rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
          Nessuna fattura disponibile. Compariranno qui dopo il primo pagamento.
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {invoices.map((inv) => (
            <li
              key={inv.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3"
            >
              <div className="min-w-0">
                <p className="font-mono text-sm">{label(inv)}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {inv.billedAt ? new Date(inv.billedAt).toLocaleDateString("it-IT") : "—"} ·{" "}
                  {formatAmount(inv.total, inv.currency)} ·{" "}
                  {STATUS_LABEL[inv.status] ?? inv.status}
                  {inv.description ? ` · ${inv.description}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={busy === `${inv.id}:inline`}
                  onClick={() => void openPdf(inv, "inline")}
                >
                  {busy === `${inv.id}:inline` ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                  Anteprima
                </Button>
                <Button
                  size="sm"
                  variant="gold"
                  disabled={busy === `${inv.id}:attachment`}
                  onClick={() => void openPdf(inv, "attachment")}
                >
                  {busy === `${inv.id}:attachment` ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Download className="size-4" />
                  )}
                  PDF
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!preview} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle className="font-mono text-sm">Fattura {preview?.label}</DialogTitle>
          </DialogHeader>
          {preview && (
            <>
              <iframe
                src={preview.url}
                title={`Anteprima fattura ${preview.label}`}
                className="h-[70vh] w-full rounded-lg border border-border bg-white"
              />
              <a
                href={preview.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-center text-xs text-muted-foreground underline hover:text-primary"
              >
                Apri il PDF in una nuova scheda
              </a>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );

  return bare ? <div className="mt-4">{body}</div> : <section className="panel p-6">{body}</section>;
}
