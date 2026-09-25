import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Download, Globe, MousePointer2, Moon, Palette, Settings, Sun, Type, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { LanguagePicker } from "@/components/layout/LanguagePicker";
import { FontSettingsSection } from "@/components/layout/FontPicker";
import { THEMES, useTheme } from "@/lib/theme";
import { getTipsEnabled, setTipsEnabled } from "@/components/layout/MouseTips";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { encryptMessage } from "@/lib/crypto";

type Props = {
  userId: string | null;
  email: string;
  publicKeyJwk: string | null;
};

function Section({ icon: Icon, title, children }: { icon: typeof Globe; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-xl border border-border bg-surface-raised p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <Icon className="size-4 text-primary" /> {title}
      </h3>
      {children}
    </section>
  );
}

function ThemeSettingsSection() {
  const { theme, setTheme, mode, toggleMode } = useTheme();
  return (
    <div className="space-y-3">
      <Button type="button" variant="outline" size="sm" onClick={toggleMode}>
        {mode === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
        {mode === "dark" ? "Passa a chiaro" : "Passa a scuro"}
      </Button>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {THEMES.map((th) => (
          <button
            key={th.id}
            type="button"
            onClick={() => setTheme(th.id)}
            aria-pressed={theme === th.id}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors hover:bg-accent ${
              theme === th.id ? "border-primary bg-primary/10 font-semibold" : "border-border"
            }`}
          >
            <span className="size-4 shrink-0 rounded-full border border-border" style={{ background: th.dot }} />
            <span className="flex-1 truncate">{th.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Estrae intestazioni e corpo testuale da un file .eml semplice. */
function parseEml(raw: string) {
  const idx = raw.search(/\r?\n\r?\n/);
  const head = idx >= 0 ? raw.slice(0, idx) : raw;
  const body = idx >= 0 ? raw.slice(idx).trim() : "";
  const unfolded = head.replace(/\r?\n[ \t]+/g, " ");
  const get = (name: string) =>
    unfolded.match(new RegExp(`^${name}:\\s*(.*)$`, "im"))?.[1]?.trim() ?? "";
  return { from: get("From"), subject: get("Subject") || "(senza oggetto)", date: get("Date"), body };
}

function ImportSection({ userId, email, publicKeyJwk }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    if (!userId || !publicKeyJwk) {
      toast.error("Chiavi non disponibili: apri prima la Cassetta Postale una volta.");
      return;
    }
    setBusy(true);
    let ok = 0;
    try {
      for (const file of Array.from(files)) {
        const m = parseEml(await file.text());
        const enc = await encryptMessage(JSON.stringify({ subject: m.subject, body: m.body }), publicKeyJwk);
        const created = m.date && !Number.isNaN(Date.parse(m.date)) ? new Date(m.date).toISOString() : undefined;
        const { error } = await supabase.from("messages").insert({
          sender_id: userId,
          recipient_id: userId,
          sender_email: m.from || email,
          recipient_email: email,
          iv: enc.iv,
          ciphertext: enc.ciphertext,
          encrypted_aes_key: enc.encryptedAesKey,
          status: "sent",
          ...(created ? { created_at: created } : {}),
        } as never);
        if (!error) ok += 1;
      }
      toast.success(`Importati ${ok} messaggi su ${files.length}, cifrati con le tue chiavi.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Importazione non riuscita");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">Carica uno o più file .eml: vengono cifrati sul tuo dispositivo e aggiunti alla Posta in arrivo.</p>
      <input ref={inputRef} type="file" accept=".eml,message/rfc822" multiple className="hidden" onChange={(e) => void onFiles(e.target.files)} />
      <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => inputRef.current?.click()}>
        <Upload className="size-4" /> {busy ? "Importazione…" : "Scegli file .eml"}
      </Button>
    </div>
  );
}

function MouseTipsSettingsSection() {
  const [on, setOn] = useState(true);
  useEffect(() => setOn(getTipsEnabled()), []);
  return (
    <div className="flex items-center justify-between gap-4">
      <p className="text-xs text-muted-foreground">
        Mostra una spiegazione in MAIUSCOLO sopra ogni pulsante e funzione, al passaggio del mouse.
      </p>
      <Switch
        checked={on}
        aria-label="Attiva o disattiva i Mouse Tips"
        onCheckedChange={(v) => {
          setOn(v);
          setTipsEnabled(v);
        }}
      />
    </div>
  );
}

export function SettingsDialog(props: Props) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <Settings className="size-4" /> Impostazioni
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Impostazioni</DialogTitle>
          <DialogDescription>Lingua, carattere, temi e portabilità della posta.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Section icon={Download} title="Esporta Email">
            <p className="text-xs text-muted-foreground">L'esportazione in .eml avviene nella Cassetta Postale sbloccata, perché i messaggi vanno decifrati sul tuo dispositivo.</p>
            <Button asChild size="sm" variant="secondary">
              <Link to="/mailcripty"><Download className="size-4" /> Vai a esportare</Link>
            </Button>
          </Section>
          <Section icon={Type} title="Font">
            <FontSettingsSection />
          </Section>
          <Section icon={Upload} title="Importa Email">
            <ImportSection {...props} />
          </Section>
          <Section icon={Globe} title="Lingua">
            <LanguagePicker />
          </Section>
          <Section icon={MousePointer2} title="Mouse Tips">
            <MouseTipsSettingsSection />
          </Section>
          <Section icon={Palette} title="Temi">
            <ThemeSettingsSection />
          </Section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
