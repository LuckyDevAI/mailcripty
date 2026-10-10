import { useState } from "react";
import { RefreshCw, RotateCcw, ShieldCheck, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { useSpamFilter } from "./useSpamFilter";
import type { Email } from "./types";

type Classified = ReturnType<ReturnType<typeof useSpamFilter>["classifyEmail"]>;

export function SpamFilterPanel({ userId }: { userId: string | null }) {
  const f = useSpamFilter(userId);
  const [test, setTest] = useState({ from: "", subject: "", body: "" });
  const [result, setResult] = useState<Classified | null>(null);
  const [lastEmail, setLastEmail] = useState<Email | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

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
    setResult(f.classifyEmail(email));
    setFeedback(null);
  };

  const give = (spam: boolean) => {
    if (!lastEmail) return;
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
    <div className="mt-4 space-y-4 rounded-lg border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Filtro autoaggiornante (impara da te)</h3>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => void f.fetchRemoteRules()} disabled={f.isUpdating || !f.config.enableRemoteRules}>
            <RefreshCw className={`mr-1 h-4 w-4 ${f.isUpdating ? "animate-spin" : ""}`} /> Aggiorna regole
          </Button>
          <Button size="sm" variant="outline" onClick={() => { if (confirm("Azzerare ciò che il filtro ha imparato?")) f.resetFilter(); }}>
            <RotateCcw className="mr-1 h-4 w-4" /> Azzera
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {stat("Segnalazioni", f.stats.totalProcessed)}
        {stat("Spam", f.stats.totalSpam, "text-destructive")}
        {stat("Buone", f.stats.totalHam, "text-primary")}
        {stat("Regole attive", f.rules.length)}
        {stat("Soglia", f.config.threshold.toFixed(1))}
      </div>
      <p className="text-xs text-muted-foreground">
        {f.stats.lastRuleUpdate ? `Ultimo aggiornamento regole: ${new Date(f.stats.lastRuleUpdate).toLocaleString()}` : "Regole non ancora aggiornate."}
        {f.updateError && <span className="ml-2 text-destructive">Aggiornamento non riuscito: {f.updateError}</span>}
        {" "}Ogni volta che segni un'email come spam o non spam nella posta, il filtro impara.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Soglia spam: {f.config.threshold.toFixed(1)}</Label>
          <Slider min={1} max={10} step={0.5} value={[f.config.threshold]} onValueChange={([v]) => f.setConfig((c) => ({ ...c, threshold: v ?? c.threshold }))} />
        </div>
        <div className="space-y-2">
          <Label>Aggiornamento regole ogni</Label>
          <select
            className="w-full rounded-md border-2 border-primary bg-background px-2 py-1 text-sm text-foreground"
            value={f.config.autoUpdateInterval}
            onChange={(e) => f.setConfig((c) => ({ ...c, autoUpdateInterval: Number(e.target.value) }))}
          >
            <option value={900_000}>15 minuti</option>
            <option value={3_600_000}>1 ora</option>
            <option value={21_600_000}>6 ore</option>
            <option value={86_400_000}>24 ore</option>
          </select>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={f.config.enableBayesian} onCheckedChange={(v) => f.setConfig((c) => ({ ...c, enableBayesian: v }))} />
          Apprendimento dal mio feedback
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={f.config.enableRemoteRules} onCheckedChange={(v) => f.setConfig((c) => ({ ...c, enableRemoteRules: v }))} />
          Regole nuove dal server
        </label>
      </div>

      <div className="space-y-2 border-t border-border pt-4">
        <h4 className="text-sm font-semibold">Prova un'email</h4>
        <Input placeholder="Mittente" value={test.from} onChange={(e) => setTest({ ...test, from: e.target.value })} />
        <div className="flex items-center gap-3">
          <Label htmlFor="spam-test-subject" className="w-20 shrink-0">Oggetto</Label>
          <Input id="spam-test-subject" placeholder="Oggetto" value={test.subject} onChange={(e) => setTest({ ...test, subject: e.target.value})} className="flex-1" />
        </div>
        <Textarea placeholder="Testo" rows={3} value={test.body} onChange={(e) => setTest({ ...test, body: e.target.value })} />
        <Button size="sm" onClick={runTest}>Analizza</Button>
        {result && (
          <div className={`rounded-md border p-3 text-sm ${result.isSpam ? "border-destructive/60 bg-destructive/10" : "border-primary/60 bg-primary/10"}`}>
            <div className="flex items-center gap-2 font-semibold">
              {result.isSpam ? <ShieldAlert className="h-4 w-4 text-destructive" /> : <ShieldCheck className="h-4 w-4 text-primary" />}
              {result.isSpam ? "SPAM" : "Non spam"} — punteggio {result.spamScore} (soglia {f.config.threshold.toFixed(1)})
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              Regole: {result.detail.ruleScore.toFixed(2)} · Apprendimento: {result.detail.bayesScore.toFixed(2)}
              {result.detail.matched.length > 0 && <> · Indizi: {result.detail.matched.map((r) => r.description).join(", ")}</>}
            </div>
            <div className="mt-2 flex gap-2">
              <Button size="sm" variant="destructive" onClick={() => give(true)}>È spam</Button>
              <Button size="sm" variant="outline" onClick={() => give(false)}>Non è spam</Button>
            </div>
            {feedback && <p className="mt-2 text-xs">{feedback}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
