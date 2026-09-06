import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Check, CheckCircle2, Copy, Loader2, Shuffle, XCircle } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export const MAIL_DOMAIN = "@mailcripty.com";
export const HANDLE_RE = /^[a-z0-9][a-z0-9._-]{2,18}[a-z0-9]$/;

export type HandleStatus = "idle" | "invalid" | "checking" | "free" | "taken" | "error";

export function normalizeHandle(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 20);
}

export function HandleField({
  value,
  onChange,
  status,
  onStatusChange,
}: {
  value: string;
  onChange: (v: string) => void;
  status: HandleStatus;
  onStatusChange: (s: HandleStatus) => void;
}) {
  const { t } = useI18n();
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyEmail = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value + MAIL_DOMAIN);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard non disponibile */
    }
  };

  const generate = async () => {
    setGenerating(true);
    try {
      const base = (normalizeHandle(value).replace(/[^a-z0-9]/g, "").slice(0, 10) || "user").padEnd(4, "x");
      for (let attempt = 0; attempt < 8; attempt++) {
        let candidate = base;
        while (candidate.length < 20) candidate += Math.floor(Math.random() * 10);
        const { data, error } = await supabase.rpc("is_handle_available", { _handle: candidate });
        if (!error && data) {
          onChange(candidate);
          return;
        }
      }
    } finally {
      setGenerating(false);
    }
  };

  useEffect(() => {
    if (!value) {
      onStatusChange("idle");
      return;
    }
    if (!HANDLE_RE.test(value)) {
      onStatusChange("invalid");
      return;
    }
    onStatusChange("checking");
    let active = true;
    const timer = setTimeout(async () => {
      const { data, error } = await supabase.rpc("is_handle_available", { _handle: value });
      if (!active) return;
      if (error) onStatusChange("error");
      else onStatusChange(data ? "free" : "taken");
    }, 450);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [value, onStatusChange]);

  return (
    <div className="space-y-2">
      <Label htmlFor="handle" style={{ color: "rgb(255 5 3)" }}>{t("auth.handleLabel")}</Label>
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 items-stretch rounded-md border border-border bg-surface focus-within:ring-1 focus-within:ring-ring">
          <Input
            id="handle"
            value={value}
            onChange={(e) => onChange(normalizeHandle(e.target.value))}
            placeholder={t("auth.handlePlaceholder")}
            autoComplete="off"
            spellCheck={false}
            className="min-w-0 border-0 bg-transparent focus-visible:ring-0"
          />
          <span className="flex select-none items-center gap-2 border-l border-border px-3 font-mono text-sm text-muted-foreground">
            {MAIL_DOMAIN}
            {status === "checking" && <Loader2 className="size-4 animate-spin" />}
            {status === "free" && <CheckCircle2 className="size-4 text-success" />}
            {(status === "taken" || status === "invalid") && (
              <XCircle className="size-4 text-destructive" />
            )}
          </span>
        </div>
        <div className="flex w-20 shrink-0 flex-col items-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-10 w-full"
            disabled={!value}
            onClick={copyEmail}
            title={t("auth.handleCopy")}
            aria-label={t("auth.handleCopy")}
          >
            {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
          </Button>
          <span className="mt-1 text-center text-[10px] leading-tight text-muted-foreground">
            {copied ? t("auth.handleCopied") : t("auth.handleCopy")}
          </span>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{t("auth.handleGenerateHint")}</p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-auto min-h-10 w-full whitespace-normal text-balance leading-snug"
        onClick={generate}
        disabled={generating}
      >
        {generating ? (
          <>
            <Loader2 className="size-4 animate-spin" /> {t("auth.handleGenerating")}
          </>
        ) : (
          <>
            <Shuffle className="size-4" /> {t("auth.handleGenerate")}{" "}
            <span className="text-muted-foreground">{t("auth.handleOptional")}</span>
          </>
        )}
      </Button>

      <p
        className={
          "text-xs " +
          (status === "free"
            ? "text-success"
            : status === "taken" || status === "invalid" || status === "error"
              ? "text-destructive"
              : "text-muted-foreground")
        }
      >
        {status === "free"
          ? t("auth.handleFree", { address: value + MAIL_DOMAIN })
          : status === "taken"
            ? t("auth.handleTaken")
            : status === "invalid"
              ? t("auth.handleRules")
              : status === "error"
                ? t("auth.handleError")
                : t("auth.handleRules")}
      </p>
    </div>
  );
}
