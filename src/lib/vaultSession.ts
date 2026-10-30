// Persistenza locale (3 ore) del segreto che sblocca la cassetta postale.
// Il segreto resta solo sul dispositivo, offuscato, e scade automaticamente.

export const VAULT_SESSION_HOURS = 3;
export const VAULT_LOCK_OPTIONS = [1, 2, 3, 4] as const;
const TTL_MS = VAULT_SESSION_HOURS * 60 * 60 * 1000;
const PREVIOUS_TTL_MS = 5 * 60 * 60 * 1000;
const KEY = "mailcripty.vault.session";
const HOURS_KEY = "mailcripty.vault.lockHours";

export function getVaultLockHours(): number {
  if (typeof window === "undefined") return VAULT_SESSION_HOURS;
  const n = Number(window.localStorage.getItem(HOURS_KEY));
  return (VAULT_LOCK_OPTIONS as readonly number[]).includes(n) ? n : VAULT_SESSION_HOURS;
}

export function setVaultLockHours(hours: number) {
  if (typeof window === "undefined") return;
  if (!(VAULT_LOCK_OPTIONS as readonly number[]).includes(hours)) return;
  window.localStorage.setItem(HOURS_KEY, String(hours));
  // Aggiorna la scadenza della sessione attiva in base alla nuova scelta.
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Stored & { t?: number };
    const start = parsed.t ?? parsed.exp - TTL_MS;
    parsed.exp = start + hours * 3600_000;
    window.localStorage.setItem(KEY, JSON.stringify(parsed));
    window.dispatchEvent(new Event("mailcripty-vault-lock-changed"));
  } catch {
    /* noop */
  }
}

type Stored = { u: string; s: string; exp: number; v?: 2; t?: number };

const encode = (value: string) =>
  typeof btoa === "function"
    ? btoa(String.fromCharCode(...new TextEncoder().encode(value)))
    : value;

const decode = (value: string) => {
  try {
    const bytes = Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
};

export function saveVaultSession(userId: string, secret: string) {
  if (typeof window === "undefined" || !userId || !secret) return;
  const now = Date.now();
  const payload: Stored = { u: userId, s: encode(secret), exp: now + getVaultLockHours() * 3600_000, v: 2, t: now };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(payload));
  } catch {
    /* storage non disponibile */
  }
}

export function readVaultSession(userId: string): { secret: string; expiresAt: number } | null {
  if (typeof window === "undefined" || !userId) return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Stored;
    // Le sessioni create prima della riduzione da 5 a 3 ore conservano la
    // scadenza originale: anticipala senza concedere altre ore di accesso.
    const expiresAt = parsed.v === 2 ? parsed.exp : parsed.exp - (PREVIOUS_TTL_MS - TTL_MS);
    if (parsed.u !== userId || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
      clearVaultSession();
      return null;
    }
    const secret = decode(parsed.s);
    if (!secret) {
      clearVaultSession();
      return null;
    }
    return { secret, expiresAt };
  } catch {
    return null;
  }
}

export function clearVaultSession() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* noop */
  }
}
