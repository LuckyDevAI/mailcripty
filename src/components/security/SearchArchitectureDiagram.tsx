import { useState } from "react";

const STATES = [
  { label: "1. Primo sblocco e sincronizzazione", note: "Sincronizzazione in background attiva (nodi 1 → 4)", active: [0, 1, 2, 3] },
  { label: "2. Ricerca istantanea attiva", note: "Ricerca solo sul dispositivo (nodi 4 → 5)", active: [3, 4] },
  { label: "3. Casella bloccata / browser chiuso", note: "Chiave rimossa dalla memoria, indice cifrato a riposo (nodo 4)", active: [3] },
];

const NODES = [
  {
    zone: "Cloud remoto (cieco)", title: "1. Server MailCripty", sub: "Blob opachi E2EE", foot: "Zero query ricevute",
    text: "Conserva solo blob cifrati end-to-end. Nessun indice di ricerca risiede sul server e nessuna query di ricerca viene mai ricevuta.",
  },
  {
    zone: "Memoria volatile locale (RAM)", title: "2. Web Worker", sub: "Decifratura 1× in RAM", foot: "Interfaccia mai bloccata",
    text: "Ogni email cifrata viene decifrata una sola volta, in sottofondo, senza bloccare l'interfaccia. Il testo in chiaro non tocca mai il disco.",
  },
  {
    zone: "Memoria volatile locale (RAM)", title: "3. WebCrypto", sub: "Chiave dalla Master Password", foot: "Ricifratura locale",
    text: "Il testo indicizzabile viene ricifrato con AES-GCM 256 usando una chiave che si apre solo con la tua Master Password.",
  },
  {
    zone: "Disco locale persistente", title: "4. IndexedDB locale", sub: "Cache cifrata su disco", foot: "Persistente a riposo",
    text: "L'indice cifrato resta sul dispositivo anche dopo la chiusura del browser: alla riapertura non serve riscaricare né ridecifrare tutto.",
  },
  {
    zone: "Motore di ricerca locale", title: "5. Ricerca in RAM", sub: "Filtro locale", foot: "Zero traffico di rete",
    text: "La ricerca avviene nella memoria del browser in pochi millisecondi. Ciò che digiti non lascia mai il dispositivo: nessun log, nessun suggerimento remoto.",
  },
];

export function SearchArchitectureDiagram() {
  const [state, setState] = useState(0);
  const [node, setNode] = useState(0);
  const current = STATES[state] ?? STATES[0]!;
  const active = current.active;
  const n = NODES[node] ?? NODES[0]!;

  return (
    <div className="space-y-4 not-prose">
      <div className="rounded-2xl border border-border bg-card p-4">
        <p className="mb-3 font-semibold text-foreground">Stato operativo del dispositivo</p>
        <div className="flex flex-wrap gap-2">
          {STATES.map((s, i) => (
            <button
              key={s.label}
              type="button"
              onClick={() => setState(i)}
              aria-pressed={state === i}
              className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                state === i ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground hover:bg-muted"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <p className="mt-3 font-mono text-xs text-muted-foreground">{current.note}</p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {NODES.map((x, i) => (
            <button
              key={x.title}
              type="button"
              onClick={() => setNode(i)}
              className={`rounded-full border px-4 py-3 text-center transition-all ${
                node === i ? "ring-2 ring-primary" : ""
              } ${active.includes(i) ? "border-primary bg-primary/10" : "border-border opacity-60"}`}
            >
              <span className="block text-sm font-medium text-foreground">{x.title}</span>
              <span className="block font-mono text-xs italic text-muted-foreground">{x.sub}</span>
              <span className="block text-xs text-muted-foreground">{x.foot}</span>
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-4 border-t border-border pt-3 font-mono text-xs text-muted-foreground">
          <span>● Nodo attivo nello stato scelto</span>
          <span>AES-GCM 256 tra RAM e disco</span>
          <span>Clicca un nodo per i dettagli</span>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <p className="font-mono text-xs uppercase text-muted-foreground">Confine: {n.zone}</p>
        <p className="mt-1 text-xl font-semibold text-foreground">{n.title}</p>
        <div className="my-3 flex items-center gap-3">
          <button type="button" disabled={node === 0} onClick={() => setNode(node - 1)} className="rounded-full border border-border px-4 py-1.5 text-sm disabled:opacity-40">
            Precedente
          </button>
          <span className="font-mono text-sm text-muted-foreground">{node + 1} / {NODES.length}</span>
          <button type="button" disabled={node === NODES.length - 1} onClick={() => setNode(node + 1)} className="rounded-full border border-border px-4 py-1.5 text-sm disabled:opacity-40">
            Successivo
          </button>
        </div>
        <p className="text-foreground">{n.text}</p>
        <dl className="mt-4 grid gap-2 border-t border-border pt-3 text-sm">
          <div className="flex flex-wrap gap-2"><dt className="text-muted-foreground">Sincronizzazione:</dt><dd className="text-foreground">incrementale, solo le email nuove</dd></div>
          <div className="flex flex-wrap gap-2"><dt className="text-muted-foreground">Traffico di rete per ricerca:</dt><dd className="font-mono text-foreground">0 query inviate</dd></div>
        </dl>
      </div>
    </div>
  );
}
