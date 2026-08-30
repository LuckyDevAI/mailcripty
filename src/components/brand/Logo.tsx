import logoAsset from "@/assets/mailcripty-logo.png.asset.json";
import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  size?: number;
  withWordmark?: boolean;
  tagline?: boolean;
};

export function Logo({ className, size = 36, withWordmark = false, tagline = false }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-3", className)}>
      <img
        src={logoAsset.url}
        alt="MailCripty — secure & encrypted mail"
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className="shrink-0 rounded-md object-contain"
        loading="lazy"
        decoding="async"
      />
      {withWordmark && (
        <span className="leading-tight">
          <span className="block font-mono text-sm font-semibold tracking-[0.18em]">MAILCRIPTY</span>
          {tagline && (
            <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
              secure &amp; encrypted mail
            </span>
          )}
        </span>
      )}
    </span>
  );
}
