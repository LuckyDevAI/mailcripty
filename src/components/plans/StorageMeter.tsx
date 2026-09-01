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
    <div className="w-[220px] max-w-full shrink-0 rounded-lg border border-border bg-surface-raised px-1.5 py-1">
      <div className="flex items-center justify-between gap-2 text-[10px]">
        <span className="inline-flex items-center gap-1 font-mono uppercase tracking-[0.12em] text-muted-foreground">
          <HardDrive className="size-3 text-primary" /> {plan.name}
        </span>
        <Link to="/piani" className="font-mono text-[10px] text-primary hover:underline">
          {plan.tier === "top" ? "Piani" : "Aggiorna"}
        </Link>
      </div>
      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-border">
        <div
          className={`h-full rounded-full transition-all ${
            percent >= 90 ? "bg-destructive" : percent >= 70 ? "bg-gold" : "bg-primary"
          }`}
          style={{ width: `${Math.max(percent, 1)}%` }}
        />
      </div>
      <div className="mt-0.5 flex items-baseline justify-between gap-2 font-mono text-[10px] text-muted-foreground">
        <span>
          {formatBytes(usedBytes)} / {plan.quotaLabel}
        </span>
        <span className="text-primary">
          {formatBytes(Math.max(plan.quotaBytes - usedBytes, 0))} liberi · {Math.round(percent)}%
        </span>
      </div>
    </div>
  );
}
