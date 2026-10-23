import { useCallback, useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { useFolders } from "@/hooks/useFolders";
import { applyRules, effectToUpdate, ruleHasCondition, type MailRule, type MailRuleAction } from "@/lib/mail-rules";

const EMPTY: Omit<MailRule, "id"> = {
  name: "", enabled: true, from_contains: "", to_contains: "", subject_contains: "", body_contains: "",
  has_attachments: false, action: "archive", folder_id: null, mark_read: false, star: false, never_spam: false,
};

const ACTION_LABEL: Record<MailRuleAction, string> = {
  archive: "Archivia",
  trash: "Sposta nel Cestino",
  folder: "Sposta in cartella",
  none: "Lascia in Posta in arrivo",
};

/** Filtri e regole automatiche: applicati all'arrivo e, a richiesta, alle email esistenti. */
export function MailRulesSection({ userId }: { userId: string | null }) {
  const { folders } = useFolders(userId);
  const [rules, setRules] = useState<MailRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<(Omit<MailRule, "id"> & { id?: string }) | null>(null);
  const [applyExisting, setApplyExisting] = useState(true);
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase.from("mail_rules").select("*").order("created_at", { ascending: true });
    setRules((data as MailRule[] | null) ?? []);
    setLoading(false);
  }, [userId]);

  useEffect(() => { void refresh(); }, [refresh]);

  const runOnExisting = async (rule: MailRule) => {
    if (!userId) return 0;
    const { data } = await supabase
      .from("messages")
      .select("id, sender_email, recipient_email, plain_subject, plain_body, has_attachments")
      .eq("recipient_id", userId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(2000);
    const now = new Date().toISOString();
    let count = 0;
    for (const m of data ?? []) {
      const effect = applyRules([rule], {
        from: m.sender_email ?? "", to: m.recipient_email ?? "", subject: m.plain_subject ?? "",
        body: m.plain_body ?? "", hasAttachments: m.has_attachments,
      });
      if (!effect) continue;
      const { error } = await supabase.from("messages").update(effectToUpdate(effect, now) as never).eq("id", m.id);
      if (!error) count++;
    }
    return count;
  };

  const save = async () => {
    if (!editing || !userId) return;
    if (!ruleHasCondition(editing)) { toast.error("Inserisci almeno una condizione."); return; }
    if (editing.action === "folder" && !editing.folder_id) { toast.error("Scegli la cartella di destinazione."); return; }
    setSaving(true);
    const { id, ...fields } = editing;
    const payload = { ...fields, folder_id: fields.action === "folder" ? fields.folder_id : null, user_id: userId };
    const res = id
      ? await supabase.from("mail_rules").update(payload).eq("id", id).select("*").single()
      : await supabase.from("mail_rules").insert(payload).select("*").single();
    if (res.error) {
      setSaving(false);
      toast.error(res.error.message);
      return;
    }
    let msg = "Filtro salvato.";
    if (applyExisting) {
      const n = await runOnExisting(res.data as MailRule);
      msg += ` Applicato a ${n} email esistenti.`;
    }
    setSaving(false);
    setEditing(null);
    toast.success(msg);
    void refresh();
  };

  const toggle = async (r: MailRule, enabled: boolean) => {
    await supabase.from("mail_rules").update({ enabled }).eq("id", r.id);
    void refresh();
  };

  const remove = async (r: MailRule) => {
    if (!confirm("Eliminare questo filtro?")) return;
    await supabase.from("mail_rules").delete().eq("id", r.id);
    void refresh();
  };

  const describe = (r: MailRule) => {
    const c: string[] = [];
    if (r.from_contains) c.push(`Da: ${r.from_contains}`);
    if (r.to_contains) c.push(`A: ${r.to_contains}`);
    if (r.subject_contains) c.push(`Oggetto: ${r.subject_contains}`);
    if (r.body_contains) c.push(`Testo: ${r.body_contains}`);
    if (r.has_attachments) c.push("con allegati");
    const a = [r.action === "folder" ? `Cartella "${folders.find((f) => f.id === r.folder_id)?.name ?? "?"}"` : ACTION_LABEL[r.action]];
    if (r.mark_read) a.push("segna come letta");
    if (r.star) a.push("aggiungi stella");
    if (r.never_spam) a.push("mai in Spam");
    return `${c.join(" · ")} → ${a.join(", ")}`;
  };

  const set = <K extends keyof MailRule>(k: K, v: MailRule[K]) => setEditing((e) => (e ? { ...e, [k]: v } : e));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Le email in arrivo che corrispondono a tutte le condizioni vengono spostate subito, in automatico. Più parole separate da virgola valgono come "una qualsiasi".
        </p>
        {!editing && (
          <Button size="sm" onClick={() => setEditing({ ...EMPTY })}>
            <Plus className="mr-1 h-4 w-4" /> Nuovo filtro
          </Button>
        )}
      </div>

      {editing && (
        <div className="space-y-3 rounded-lg border border-border p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nome (facoltativo)" value={editing.name} onChange={(v) => set("name", v)} placeholder="Report DMARC" />
            <Field label="Da (mittente contiene)" value={editing.from_contains} onChange={(v) => set("from_contains", v)} placeholder="google.com" />
            <Field label="A (destinatario contiene)" value={editing.to_contains} onChange={(v) => set("to_contains", v)} placeholder="alias@mailcripty.com" />
            <Field label="Oggetto contiene" value={editing.subject_contains} onChange={(v) => set("subject_contains", v)} placeholder="Report domain" />
            <Field label="Testo contiene" value={editing.body_contains} onChange={(v) => set("body_contains", v)} placeholder="fattura, ricevuta" />
            <label className="flex items-center gap-2 self-end pb-2 text-sm">
              <Checkbox checked={editing.has_attachments} onCheckedChange={(v) => set("has_attachments", v === true)} /> Ha allegati
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Azione</Label>
              <select
                value={editing.action}
                onChange={(e) => set("action", e.target.value as MailRuleAction)}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              >
                {(Object.keys(ACTION_LABEL) as MailRuleAction[]).map((a) => (
                  <option key={a} value={a}>{ACTION_LABEL[a]}</option>
                ))}
              </select>
            </div>
            {editing.action === "folder" && (
              <div className="space-y-1">
                <Label>Cartella</Label>
                <select
                  value={editing.folder_id ?? ""}
                  onChange={(e) => set("folder_id", e.target.value || null)}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="">Scegli…</option>
                  {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
                {folders.length === 0 && <p className="text-xs text-muted-foreground">Crea prima una cartella nella Posta.</p>}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2"><Checkbox checked={editing.mark_read} onCheckedChange={(v) => set("mark_read", v === true)} /> Segna come letta</label>
            <label className="flex items-center gap-2"><Checkbox checked={editing.star} onCheckedChange={(v) => set("star", v === true)} /> Aggiungi stella</label>
            <label className="flex items-center gap-2"><Checkbox checked={editing.never_spam} onCheckedChange={(v) => set("never_spam", v === true)} /> Non inviare mai a Spam</label>
            <label className="flex items-center gap-2"><Checkbox checked={applyExisting} onCheckedChange={(v) => setApplyExisting(v === true)} /> Applica anche alle email già ricevute</label>
          </div>

          <div className="flex gap-2">
            <Button onClick={() => void save()} disabled={saving}>
              {saving && <Loader2 className="mr-1 h-4 w-4 animate-spin" />} Salva filtro
            </Button>
            <Button variant="outline" onClick={() => setEditing(null)} disabled={saving}>Annulla</Button>
          </div>
        </div>
      )}

      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : rules.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nessun filtro creato.</p>
      ) : (
        <ul className="space-y-2">
          {rules.map((r) => (
            <li key={r.id} className="flex items-center gap-3 rounded-md border border-border p-3">
              <Switch checked={r.enabled} onCheckedChange={(v) => void toggle(r, v)} aria-label="Attiva filtro" />
              <div className="min-w-0 flex-1">
                {r.name && <p className="font-medium">{r.name}</p>}
                <p className="break-words text-sm text-muted-foreground">{describe(r)}</p>
              </div>
              <Button size="icon" variant="ghost" aria-label="Modifica" onClick={() => { setApplyExisting(false); setEditing({ ...r }); }}>
                <Pencil className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" aria-label="Elimina" onClick={() => void remove(r)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="space-y-1">
      <Label>{label}</Label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={300} />
    </div>
  );
}
