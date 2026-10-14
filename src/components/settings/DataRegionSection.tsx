import { useEffect, useState } from "react";
import { Globe } from "lucide-react";
import { Button } from "@/components/ui/button";

export type DataRegion = "eu" | "global";
const KEY = "mailcripty.dataRegion";

export function getDataRegion(): DataRegion {
  if (typeof window === "undefined") return "eu";
  return localStorage.getItem(KEY) === "global" ? "global" : "eu";
}

function EuFlag() {
  const stars = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return { x: 15 + Math.cos(a) * 6, y: 10 + Math.sin(a) * 6 };
  });
  return (
    <svg viewBox="0 0 30 20" className="h-5 w-7 shrink-0 rounded-sm" aria-label="European Union flag">
      <rect width="30" height="20" fill="#003399" />
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r="0.9" fill="#FFCC00" />
      ))}
    </svg>
  );
}

export function DataRegionSettingsSection() {
  const [region, setRegion] = useState<DataRegion>("eu");
  useEffect(() => setRegion(getDataRegion()), []);
  const choose = (r: DataRegion) => {
    setRegion(r);
    localStorage.setItem(KEY, r);
  };
  const options = [
    {
      id: "eu" as const,
      icon: <EuFlag />,
      title: "European Union (Recommended)",
      desc: "EU datacenters (various cities), full GDPR compliance.",
    },
    {
      id: "global" as const,
      icon: <Globe className="size-5 shrink-0" />,
      title: "Global / International",
      desc: "Default multi-region routing for maximum speed.",
    },
  ];
  return (
    <div className="space-y-2">
      {options.map((o) => (
        <Button
          key={o.id}
          type="button"
          variant="outline"
          aria-pressed={region === o.id}
          onClick={() => choose(o.id)}
          className={`flex h-auto w-full items-start justify-start gap-3 whitespace-normal px-3 py-3 text-left ${
            region === o.id ? "border-primary bg-primary/10" : "border-border"
          }`}
        >
          {o.icon}
          <span className="min-w-0">
            <span className="block text-sm font-semibold">{o.title}</span>
            <span className="block text-xs text-muted-foreground">{o.desc}</span>
          </span>
        </Button>
      ))}
      <p className="text-xs text-muted-foreground">
        Your content is always end-to-end encrypted on your device before storage.
      </p>
    </div>
  );
}
