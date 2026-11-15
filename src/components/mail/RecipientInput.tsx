import { useState, type KeyboardEvent } from "react";
import { X } from "lucide-react";

type Contact = { id: string; address: string; display_name: string };

/** Multi-recipient field: each address becomes a chip; the value stays a comma-separated string. */
export function RecipientInput({ id, value, onChange, contacts, placeholder, draft: draftProp, onDraftChange }: {
  id: string; value: string; onChange: (v: string) => void; contacts: Contact[]; placeholder?: string;
  /** Optional controlled draft, so the parent can include a not-yet-committed address when sending. */
  draft?: string; onDraftChange?: (v: string) => void;
}) {
  const [localDraft, setLocalDraft] = useState("");
  const draft = draftProp ?? localDraft;
  const setDraft = (v: string) => { setLocalDraft(v); onDraftChange?.(v); };
  const chips = value.split(/[;,]/).map((v) => v.trim()).filter(Boolean);
  const commit = (raw: string) => {
    const parts = raw.split(/[;,\s]/).map((v) => v.trim()).filter(Boolean);
    if (!parts.length) return;
    const next = [...chips];
    for (const p of parts) if (!next.some((c) => c.toLowerCase() === p.toLowerCase())) next.push(p);
    onChange(next.join(", "));
    setDraft("");
  };
  const remove = (i: number) => onChange(chips.filter((_, j) => j !== i).join(", "));
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (["Enter", ",", ";", "Tab"].includes(e.key) && draft.trim()) { e.preventDefault(); commit(draft); }
    else if (e.key === "Backspace" && !draft && chips.length) remove(chips.length - 1);
  };
  const q = draft.trim().toLowerCase();
  const suggestions = q
    ? contacts.filter((c) => (c.address.toLowerCase().includes(q) || c.display_name.toLowerCase().includes(q)) && !chips.some((x) => x.toLowerCase() === c.address.toLowerCase())).slice(0, 6)
    : [];
  return (
    <div className="relative">
      <div className="flex min-h-10 w-full flex-wrap items-center gap-1.5 rounded-md border border-input bg-background px-2 py-1.5 focus-within:ring-2 focus-within:ring-ring">
        {chips.map((c, i) => (
          <span key={`${c}-${i}`} className="inline-flex max-w-full items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-sm text-secondary-foreground">
            <span className="truncate">{c}</span>
            <button type="button" aria-label={`Rimuovi ${c}`} onClick={() => remove(i)} className="rounded-full hover:text-destructive"><X className="h-3 w-3" /></button>
          </span>
        ))}
        <input
          id={id}
          type="text"
          autoComplete="off"
          className="min-w-[10rem] flex-1 bg-transparent text-sm outline-none"
          placeholder={chips.length ? "Aggiungi destinatario" : placeholder}
          value={draft}
          onChange={(e) => { const v = e.target.value; if (/[,;]/.test(v)) commit(v); else setDraft(v); }}
          onKeyDown={onKey}
          onBlur={() => setTimeout(() => draft.trim() && commit(draft), 150)}
          onPaste={(e) => { const t = e.clipboardData.getData("text"); if (/[,;\s]/.test(t.trim())) { e.preventDefault(); commit(draft + t); } }}
        />
      </div>
      {suggestions.length > 0 && (
        <ul className="absolute z-50 mt-1 w-full overflow-hidden rounded-md border border-border bg-popover text-popover-foreground shadow-md">
          {suggestions.map((c) => (
            <li key={c.id}>
              <button type="button" className="flex w-full flex-col items-start px-3 py-2 text-left text-sm hover:bg-accent" onMouseDown={(e) => { e.preventDefault(); commit(c.address); }}>
                <span>{c.display_name}</span><span className="text-xs text-muted-foreground">{c.address}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
