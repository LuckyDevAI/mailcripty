// Ritorno alla pagina di consenso degli agenti (MCP) dopo l'accesso.
const KEY = "mailcripty.mcp.next";

const safe = (v: string | null | undefined) =>
  v && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v : null;

export function rememberNext(next: string | null | undefined) {
  const v = safe(next);
  if (v && typeof window !== "undefined") sessionStorage.setItem(KEY, v);
}

/** Se c'è un ritorno in sospeso, lo apre e restituisce true. */
export function goToPendingNext(): boolean {
  if (typeof window === "undefined") return false;
  const v = safe(sessionStorage.getItem(KEY));
  sessionStorage.removeItem(KEY);
  if (!v) return false;
  window.location.assign(v);
  return true;
}
