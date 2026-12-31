import { Network } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { interopText } from "@/lib/i18n-sections";

export function EuInteroperability({ lang }: { lang: string }) {
  const x = interopText(lang);
  return (
    <div className="mt-6 flex gap-4 rounded-xl border border-primary/40 bg-primary/5 px-6 py-5">
      <Network className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden />
      <div>
        <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-primary">{x.title}</p>
        <p className="mt-2 text-sm leading-relaxed text-foreground">{x.body}</p>
        <Dialog>
          <DialogTrigger className="mt-3 text-left text-sm font-semibold text-foreground underline underline-offset-2 hover:opacity-80">
            {x.link}
          </DialogTrigger>
          <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-mono">{x.popTitle}</DialogTitle>
              <DialogDescription className="sr-only">{x.eidasT}</DialogDescription>
            </DialogHeader>
            <section>
              <h3 className="font-semibold">{x.eidasT}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{x.eidasD}</p>
            </section>
            <section>
              <h3 className="font-semibold">{x.enisaT}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{x.enisaD}</p>
            </section>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
