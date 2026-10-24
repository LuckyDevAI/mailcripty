import { useTimedReveal } from "@/components/auth/RevealPasswordInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Copy, Eye, EyeOff, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWER = "abcdefghijkmnopqrstuvwxyz";
const DIGITS = "23456789";
const SYMBOLS = "!@#$%&*?-_=+";

function pick(set: string): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return set[buf[0]! % set.length]!;
}

export function generatePassword(length = 24): string {
  const all = UPPER + LOWER + DIGITS + SYMBOLS;
  const chars = [pick(UPPER), pick(LOWER), pick(DIGITS), pick(SYMBOLS)];
  while (chars.length < length) chars.push(pick(all));
  for (let i = chars.length - 1; i > 0; i--) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    const j = buf[0]! % (i + 1);
    [chars[i], chars[j]] = [chars[j]!, chars[i]!];
  }
  return chars.join("");
}

export function passwordStrong(pw: string): boolean {
  return pw.length >= 20 && /\d/.test(pw) && /[^A-Za-z0-9]/.test(pw);
}

export function PasswordField({
  value,
  onChange,
  mode,
}: {
  value: string;
  onChange: (v: string) => void;
  mode: "signin" | "signup";
}) {
  const { t } = useI18n();
  const [show, setShow] = useTimedReveal();
  const strong = passwordStrong(value);

  return (
    <div className="space-y-2">
      <Label htmlFor="password" style={{ color: "rgb(255 5 3)" }}>{t("auth.passLabel")}</Label>
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={show ? "text" : "password"}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              placeholder="••••••••"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
              aria-label={show ? t("auth.hidePass") : t("auth.showPass")}
            >
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          <p className="mt-1 text-right text-[10px] leading-tight text-muted-foreground">
            {show ? t("auth.hidePass") : t("auth.showPass")}
          </p>
        </div>
        {mode === "signup" && (
          <>
            <div className="flex w-20 flex-col items-center">
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                onClick={() => {
                  onChange(generatePassword(24));
                  setShow(true);
                }}
                title={t("auth.genPass")}
              >
                <Wand2 className="size-4" />
              </Button>
              <span className="mt-1 text-center text-[10px] leading-tight text-muted-foreground">
                {t("auth.genPass")}
              </span>
            </div>
            <div className="flex w-20 flex-col items-center">
              <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={!value}
                onClick={async () => {
                  await navigator.clipboard.writeText(value);
                  toast.success(t("auth.copied"));
                }}
                title={t("auth.copyPass")}
              >
                <Copy className="size-4" />
              </Button>
              <span className="mt-1 text-center text-[10px] leading-tight text-muted-foreground">
                {t("auth.copyPass")}
              </span>
            </div>
          </>
        )}
      </div>

      {mode === "signup" && (
        <p className={"text-xs " + (value && strong ? "text-success" : "text-muted-foreground")}>
          {value && strong ? t("auth.passStrong") : t("auth.passHint")}
        </p>
      )}
    </div>
  );
}
