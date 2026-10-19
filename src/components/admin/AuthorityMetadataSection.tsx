import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Download, FileText, Landmark, Loader2, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { extractAuthorityMetadata, type AuthorityReport } from "@/lib/mailmanager.functions";

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function cell(v: unknown) {
  const s = String(v ?? "");
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

function save(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function buildCsv(r: AuthorityReport) {
  const header = "id,data_utc,direzione,mittente,destinatario,envelope_smtp,letta_utc,cifrata,allegati,stato";
  return [
    header,
    ...r.records.map((m) =>
      [m.id, m.created_at, m.direction, m.sender_email, m.recipient_email, m.external_address, m.read_at,
        m.is_encrypted ? "si" : "no", m.has_attachments ? "si" : "no", m.status].map(cell).join(","),
    ),
  ].join("\n");
}

function buildReport(r: AuthorityReport, csvHash: string) {
  const a = r.account;
  const lines = [
    "MAILCRIPTY - VERBALE DI ESTRAZIONE METADATI",
    "============================================",
    `Indirizzo richiesto: ${r.target}`,
    `Data estrazione (UTC): ${r.generatedAt}`,
    `Operatore amministratore: ${r.operator}`,
    `Estremi richiesta autorita: ______________________________`,
    "",
    "1. SCHEDA ACCOUNT",
    a
      ? [
          `ID: ${a.id}`,
          `Email account: ${a.email}`,
          `Registrato il (UTC): ${a.created_at}`,
          `Piano: ${a.plan}`,
          `Alias: ${a.aliases.join(", ") || "nessuno"}`,
          `Indirizzi aziendali: ${a.orgAddresses.join(", ") || "nessuno"}`,
          `Sospeso: ${a.moderation?.suspended ? "si" : "no"} - Posta congelata: ${a.moderation?.mail_frozen ? "si" : "no"}`,
        ].join("\n")
      : "Nessun account MailCripty attivo associato (indirizzo esterno o eliminato).",
    "",
    "2. REGISTRO ELIMINAZIONI",
    r.deletions.length
      ? r.deletions.map((d) => `${d.created_at} | ${d.status} | IP ${d.ip ?? "-"} | ${d.user_agent ?? "-"}`).join("\n")
      : "Nessuna eliminazione registrata.",
    "",
    "3. TRAFFICO EMAIL",
    `Messaggi trovati: ${r.records.length} (dettaglio nel file CSV allegato)`,
    `SHA-256 del CSV: ${csvHash}`,
    "",
    "4. DICHIARAZIONE TECNICA",
    "Oggetto e corpo dei messaggi cifrati sono protetti end-to-end (AES-256-GCM, RSA-OAEP)",
    "con chiavi detenute esclusivamente dall'utente e protette dalla sua Master Password.",
    "MailCripty non possiede chiavi di decifratura ne chiavi di recupero lato server:",
    "e tecnicamente impossibile produrre il contenuto in chiaro dei messaggi cifrati.",
    "Il presente verbale contiene esclusivamente metadati di instradamento.",
    "",
    "Firma operatore: ______________________   Data: ______________",
  ];
  return lines.join("\n");
}

export function AuthorityMetadataSection() {
  const extract = useServerFn(extractAuthorityMetadata);
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<AuthorityReport | null>(null);

  const run = async () => {
    setBusy(true);
    try {
      const r = await extract({ data: { address } });
      setReport(r);
      toast.success(`${r.records.length} messaggi trovati`);
    } catch (e) {
      toast.error("Estrazione non riuscita", { description: e instanceof Error ? e.message : undefined });
    }
    setBusy(false);
  };

  const fileBase = report ? `metadati-autorita-${report.target.replace(/[^a-z0-9._-]/gi, "_")}` : "";

  const downloadAll = async () => {
    if (!report) return;
    const csv = buildCsv(report);
    save(`${fileBase}.csv`, csv, "text/csv;charset=utf-8");
    save(`${fileBase}-verbale.txt`, buildReport(report, await sha256(csv)), "text/plain;charset=utf-8");
  };

  return (
    <section className="mt-8 panel p-5">
      <h2 className="inline-flex items-center gap-2 text-lg font-semibold">
        <Landmark className="size-4 text-primary" /> Estrazione metadati per autorità
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Solo su richiesta formale dell'autorità. Inserisci qualsiasi indirizzo (account, alias,
        aziendale o esterno): ottieni data, mittente, destinatario e stato. Il contenuto dei
        messaggi cifrati non è accessibile.
      </p>
      <form
        className="mt-4 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void run();
        }}
      >
        <Input
          type="email"
          required
          placeholder="indirizzo@esempio.com"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="max-w-sm"
        />
        <Button type="submit" disabled={busy}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
          Estrai
        </Button>
      </form>

      {report && (
        <div className="mt-4 space-y-3 text-sm">
          <div className="rounded-md border border-border p-3">
            {report.account ? (
              <>
                <p className="font-mono text-xs">{report.account.email} · piano {report.account.plan}</p>
                <p className="text-xs text-muted-foreground">
                  Registrato il {new Date(report.account.created_at).toLocaleString("it-IT")} ·
                  alias {report.account.aliases.length} · eliminazioni {report.deletions.length}
                </p>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">
                Nessun account interno: indirizzo esterno o eliminato. Eliminazioni registrate: {report.deletions.length}
              </p>
            )}
            <p className="mt-1 text-xs">Messaggi trovati: <strong>{report.records.length}</strong></p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => void downloadAll()}>
              <FileText className="size-3.5" /> Verbale + CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => save(`${fileBase}.json`, JSON.stringify(report, null, 2), "application/json")}
            >
              <Download className="size-3.5" /> JSON
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
