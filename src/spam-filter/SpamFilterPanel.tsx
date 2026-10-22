import { useState } from "react";
import { RefreshCw, RotateCcw, ShieldCheck, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { useSpamFilter } from "./useSpamFilter";
import { localSpamThreshold, type SpamMode } from "./mode";
import type { Email } from "./types";

type Classified = ReturnType<ReturnType<typeof useSpamFilter>["classifyEmail"]>;

export function SpamFilterPanel({ filter: f, mode, disabled = false }: {
  filter: ReturnType<typeof useSpamFilter>;
  mode: SpamMode;
  disabled?: boolean;
}) {
  const threshold = localSpamThreshold(mode);
  const [test, setTest] = useState({ from: "", subject: "", body: "" });
  const [lastEmail, setLastEmail] = useState<Email | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const classified = lastEmail ? f.classifyEmail(lastEmail) : null;
  const result: Classified | null = classified ? { ...classified, isSpam: classified.spamScore >= threshold } : null;

  const runTest = () => {
    const email: Email = {
      id: crypto.randomUUID(),
      from: test.from || "sconosciuto@test.com",
      subject: test.subject,
      body: test.body,
      headers: {},
      receivedAt: new Date(),
    };
    setLastEmail(email);
    setFeedback(null);
  };

  const give = (spam: boolean) => {
    if (!lastEmail || disabled || feedback) return;
    f.reportEmail(lastEmail, spam);
    setFeedback(spam ? "Imparato: questo tipo di email è spam." : "Imparato: questo tipo di email è buona.");
  };

  const stat = (label: string, value: string | number, cls = "text-foreground") => (
    <div className="rounded-md border border-border bg-muted/30 px-3 py-2 text-center">
      <div className={`text-lg font-semibold ${cls}`}>{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );

  return (
    <div className="mt-5 space-y-4 border-t border-border pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Apprendimento e verifica</h3>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => void f.fetchRemoteRules()} disabled={disabled || !f.loaded || f.isUpdating || !f.config.enableRemoteRules}>
            <RefreshCw className={`mr-1 h-4 w-4 ${f.isUpdating ? "animate-spin" : ""}`} /> Aggiorna regole
          </Button>
          <Button size="sm" variant="outline" disabled={disabled || !f.loaded} onClick={() => {
            if (confirm("Azzerare ciò che il filtro ha imparato?")) {
              f.resetFilter();
              f.setConfig((config) => ({ ...config, threshold }));
              setLastEmail(null);
              setFeedback(null);
            }
          }}>
            <RotateCcw className="mr-1 h-4 w-4" /> Azzera
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stat("Segnalazioni", f.stats.totalProcessed)}
        {stat("Spam", f.stats.totalSpam, "text-destructive")}
        {stat("Buone", f.stats.totalHam, "text-primary")}
        {stat("Regole attive", f.rules.length)}
      </div>
      <p className="text-xs text-muted-foreground">
        {f.stats.lastRuleUpdate ? `Ultimo aggiornamento regole: ${new Date(f.stats.lastRuleUpdate).toLocaleString()}` : "Regole non ancora aggiornate."}
        {f.updateError && <span className="ml-2 text-destructive">Aggiornamento non riuscito: {f.updateError}</span>}
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="spam-update-interval">Aggiornamento regole ogni</Label>
          <Select disabled={disabled || !f.loaded || !f.config.enableRemoteRules} value={String(f.config.autoUpdateInterval)} onValueChange={(value) => f.setConfig((c) => ({ ...c, autoUpdateInterval: Number(value) }))}>
            <SelectTrigger id="spam-update-interval"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="900000">15 minuti</SelectItem>
              <SelectItem value="3600000">1 ora</SelectItem>
              <SelectItem value="21600000">6 ore</SelectItem>
              <SelectItem value="86400000">24 ore</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Switch aria-label="Apprendimento dal mio feedback" disabled={disabled || !f.loaded} checked={f.config.enableBayesian} onCheckedChange={(v) => f.setConfig((c) => ({ ...c, enableBayesian: v }))} />
          Apprendimento dal mio feedback
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Switch aria-label="Regole nuove dal server" disabled={disabled || !f.loaded} checked={f.config.enableRemoteRules} onCheckedChange={(v) => f.setConfig((c) => ({ ...c, enableRemoteRules: v }))} />
          Regole nuove dal server
        </label>
      </div>

      <fieldset disabled={disabled || !f.loaded} className="min-w-0 space-y-2 border-t border-border pt-4">
        <h4 className="text-sm font-semibold">Prova un'email</h4>
        <Input aria-label="Mittente di prova" placeholder="Mittente" value={test.from} onChange={(e) => setTest({ ...test, from: e.target.value })} />
        <div className="flex items-center gap-1.5">
          <Label htmlFor="spam-test-subject" className="w-20 shrink-0">Oggetto</Label>
          <Input id="spam-test-subject" placeholder="Oggetto" value={test.subject} onChange={(e) => setTest({ ...test, subject: e.target.value})} className="min-w-0 flex-1" />
        </div>
        <Textarea aria-label="Testo di prova" placeholder="Testo" rows={3} value={test.body} onChange={(e) => setTest({ ...test, body: e.target.value })} />
        <Button size="sm" onClick={runTest}>Analizza</Button>
        {result && (
          <div role="status" className={`rounded-md border p-3 text-sm ${result.isSpam ? "border-destructive/60 bg-destructive/10" : "border-primary/60 bg-primary/10"}`}>
            <div className="flex items-center gap-2 font-semibold">
              {result.isSpam ? <ShieldAlert className="h-4 w-4 text-destructive" /> : <ShieldCheck className="h-4 w-4 text-primary" />}
              {result.isSpam ? "SPAM" : "Non spam"} — punteggio {result.spamScore} · {mode === "strict" ? "Forte" : "Normale"}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              Regole: {result.detail.ruleScore.toFixed(2)} · Apprendimento: {result.detail.bayesScore.toFixed(2)}
              {result.detail.matched.length > 0 && <> · Indizi: {result.detail.matched.map((r) => r.description).join(", ")}</>}
            </div>
            <div className="mt-2 flex gap-2">
              <Button size="sm" variant="destructive" disabled={Boolean(feedback)} onClick={() => give(true)}>È spam</Button>
              <Button size="sm" variant="outline" disabled={Boolean(feedback)} onClick={() => give(false)}>Non è spam</Button>
            </div>
            {feedback && <p className="mt-2 text-xs">{feedback}</p>}
          </div>
        )}
      </fieldset>
    </div>
  );
}
