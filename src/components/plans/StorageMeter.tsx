import { Link } from "@tanstack/react-router";
import { HardDrive } from "lucide-react";
import { formatBytes, type PlanDef } from "@/lib/plans";

export function StorageMeter({
  plan,
  usedBytes,
  percent,
}: {
  plan: PlanDef;
  usedBytes: number;
  percent: number;
}) {
  return (
    <div className="w-full max-w-xs rounded-lg border border-border bg-surface-raised px-3 py-2">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="inline-flex items-center gap-1.5 font-mono uppercase tracking-[0.14em] text-muted-foreground">
          <HardDrive className="size-3.5 text-primary" /> {plan.name}
        </span>
        <Link to="/piani" className="font-mono text-[11px] text-primary hover:underline">
          {plan.tier === "top" ? "Piani" : "Aggiorna"}
        </Link>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border">
        <div
          className={`h-full rounded-full transition-all ${
            percent >= 90 ? "bg-destructive" : percent >= 70 ? "bg-warning" : "bg-primary"
          }`}
          style={{ width: `${Math.max(percent, 1)}%` }}
        />
      </div>
      <div className="mt-1.5 flex items-baseline justify-between gap-2 font-mono text-[11px]">
        <span className="text-muted-foreground">
          {formatBytes(usedBytes)} / {plan.quotaLabel}
        </span>
        <span className="text-muted-foreground">{Math.round(percent)}%</span>
      </div>
      <p className="mt-0.5 font-mono text-[11px] text-primary">
        {formatBytes(Math.max(plan.quotaBytes - usedBytes, 0))} liberi
      </p>
    </div>
  );
}
