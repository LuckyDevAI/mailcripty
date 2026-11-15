import { Network } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type Txt = {
  title: string;
  body: string;
  link: string;
  popTitle: string;
  eidasT: string;
  eidasD: string;
  enisaT: string;
  enisaD: string;
};

const it: Txt = {
  title: "Interoperabilità aperta",
  body: "MailCripty scambia posta cifrata end-to-end con chiunque sia altrettanto interoperabile: provider, client e organizzazioni che adottano gli standard aperti raccomandati in Europa (OpenPGP, WKD, MTA-STS). Verso le caselle tradizionali non cifrate resta il link protetto a scadenza.",
  link: "Norme Europee: eIDAS 2.0, REM ed ENISA →",
  popTitle: "Norme Europee sull'interoperabilità della posta",
  eidasT: "Regolamento eIDAS 2.0 (EU 2024/1183) e REM (Registered Electronic Mail)",
  eidasD: "L'Unione Europea non impone un protocollo proprietario unico per la posta comune, ma ha definito gli standard per la Posta Elettronica Raccomandata Qualificata (eIDAS REM) tramite gli standard tecnici ETSI EN 319 532 (che a livello italiano corrisponde all'evoluzione della PEC verso la REM europea). Questi standard regolano l'interoperabilità certificata tra gestori europei, la verifica dell'identità tramite EUDI Wallet (European Digital Identity Wallet) e la validità legale della trasmissione.",
  enisaT: "Standard Tecnici Raccomandati da ENISA (Agenzia UE per la Cybersicurezza)",
  enisaD: "Per la posta elettronica E2EE standard su infrastruttura SMTP, l'UE (tramite ENISA e le linee guida nazionali come BSI in Germania o ACN in Italia) riconosce e raccomanda esclusivamente due standard aperti internazionali: OpenPGP (RFC 4880 / RFC 9580) e S/MIME (RFC 8551), accompagnati dai protocolli di trasporto sicuro DANE (RFC 7672) e MTA-STS (RFC 8461).",
};

const en: Txt = {
  title: "Open interoperability",
  body: "MailCripty exchanges end-to-end encrypted mail with anyone equally interoperable: providers, clients and organisations using the open standards recommended in Europe (OpenPGP, WKD, MTA-STS). Traditional unencrypted mailboxes still receive an expiring protected link.",
  link: "European rules: eIDAS 2.0, REM and ENISA →",
  popTitle: "European rules on email interoperability",
  eidasT: "eIDAS 2.0 Regulation (EU 2024/1183) and REM (Registered Electronic Mail)",
  eidasD: "The European Union does not impose a single proprietary protocol for ordinary email, but it has defined the standards for Qualified Registered Electronic Mail (eIDAS REM) through the ETSI EN 319 532 technical standards (in Italy, the evolution of PEC towards the European REM). These standards govern certified interoperability between European providers, identity verification through the EUDI Wallet (European Digital Identity Wallet) and the legal validity of the transmission.",
  enisaT: "Technical standards recommended by ENISA (EU Agency for Cybersecurity)",
  enisaD: "For standard E2EE email over SMTP infrastructure, the EU (through ENISA and national guidelines such as BSI in Germany or ACN in Italy) recognises and recommends only two open international standards: OpenPGP (RFC 4880 / RFC 9580) and S/MIME (RFC 8551), together with the secure transport protocols DANE (RFC 7672) and MTA-STS (RFC 8461).",
};

export function EuInteroperability({ lang }: { lang: string }) {
  const x = lang === "it" ? it : en;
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
