import fullLogo from "@/assets/mailcripty-transparent.png.asset.json";
import iconLogo from "@/assets/mailcripty-icon.png.asset.json";
import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  size?: number;
  withWordmark?: boolean;
  tagline?: boolean;
};

export function Logo({ className, size = 36, withWordmark = false }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center", className)}>
      <img
        src={withWordmark ? fullLogo.url : iconLogo.url}
        alt={withWordmark ? "MailCripty — Secure & Encrypted Mail. Everyone should have it!" : "MailCripty"}
        width={withWordmark ? 1809 : size}
        height={withWordmark ? 490 : size}
        style={
          withWordmark
            ? { width: Math.round(Math.max(220, size * 6.1) * 0.84), height: "auto" }
            : { width: size, height: size }
        }
        className="block max-w-full shrink-0 object-contain"
        loading="eager"
        decoding="async"
      />
    </span>
  );
}
