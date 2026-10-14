/**
 * Passkey (WebAuthn) support per MailCripty.
 *
 * La passkey NON sostituisce la Master Password: viene usata come "chiave di
 * sblocco" locale. Il segreto derivato dall'estensione PRF (Windows Hello,
 * Touch ID, chiavi FIDO2) cifra la Master Password in AES-GCM e il blob
 * cifrato resta solo in localStorage del dispositivo. Il server non vede nulla.
 */

const STORAGE_PREFIX = "mailcripty.passkey.";
const PRF_INFO = new TextEncoder().encode("mailcripty-master-unlock");

type PasskeyRecord = {
  credentialId: string; // base64url
  prfSalt: string; // base64
  iv: string; // base64
  ciphertext: string; // base64
};

const enc = new TextEncoder();
const dec = new TextDecoder();

function b64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function unb64(value: string): Uint8Array<ArrayBuffer> {
  const bin = atob(value);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function b64url(buf: ArrayBuffer): string {
  return b64(buf).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function unb64url(value: string): Uint8Array<ArrayBuffer> {
  const pad = value.length % 4 === 0 ? "" : "=".repeat(4 - (value.length % 4));
  return unb64(value.replace(/-/g, "+").replace(/_/g, "/") + pad);
}

function storageKey(userId: string) {
  return STORAGE_PREFIX + userId;
}

/** L'anteprima gira dentro un iframe: WebAuthn è bloccato dalla Permissions Policy. */
export function isEmbedded(): boolean {
  try {
    return typeof window !== "undefined" && window.self !== window.top;
  } catch {
    return true;
  }
}

export const EMBEDDED_PASSKEY_MESSAGE =
  "Le passkey non funzionano nell'anteprima incorporata. Apri MailCripty in una scheda del browser (o nell'app desktop) e riprova.";

export function isPasskeySupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.PublicKeyCredential !== "undefined" &&
    typeof navigator.credentials?.create === "function"
  );
}


export async function isPlatformAuthenticatorAvailable(): Promise<boolean> {
  if (!isPasskeySupported()) return false;
  try {
    return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export function getPasskeyRecord(userId: string): PasskeyRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    return raw ? (JSON.parse(raw) as PasskeyRecord) : null;
  } catch {
    return null;
  }
}

export function hasPasskey(userId: string): boolean {
  return getPasskeyRecord(userId) !== null;
}

export function removePasskey(userId: string) {
  try {
    window.localStorage.removeItem(storageKey(userId));
  } catch {
    /* ignore */
  }
}

async function keyFromPrf(secret: ArrayBuffer): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey("raw", secret, "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: new Uint8Array(32), info: PRF_INFO },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

function prfResult(credential: PublicKeyCredential): ArrayBuffer | null {
  const ext = credential.getClientExtensionResults() as {
    prf?: { enabled?: boolean; results?: { first?: ArrayBuffer } };
  };
  return ext.prf?.results?.first ?? null;
}

/** Registra una passkey e vi lega (cifra) la Master Password. */
export async function enrollPasskey(opts: {
  userId: string;
  email: string;
  master: string;
}): Promise<void> {
  if (isEmbedded()) throw new Error(EMBEDDED_PASSKEY_MESSAGE);
  if (!isPasskeySupported()) throw new Error("Le passkey non sono supportate su questo dispositivo.");

  const prfSalt = crypto.getRandomValues(new Uint8Array(32));
  const challenge = crypto.getRandomValues(new Uint8Array(32));

  const credential = (await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: { name: "MailCripty", id: window.location.hostname },
      user: {
        id: enc.encode(opts.userId),
        name: opts.email,
        displayName: opts.email,
      },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      authenticatorSelection: {
        residentKey: "preferred",
        requireResidentKey: false,
        userVerification: "required",
      },
      timeout: 60_000,
      attestation: "none",
      extensions: { prf: { eval: { first: prfSalt } } } as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential | null;

  if (!credential) throw new Error("Registrazione passkey annullata.");

  const credentialId = b64url(credential.rawId);

  // Alcuni autenticatori (Windows Hello incluso) restituiscono il PRF solo in
  // fase di autenticazione: rieseguiamo una get() per ottenere il segreto.
  let secret = prfResult(credential);
  if (!secret) {
    const assertion = (await navigator.credentials.get({
      publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        rpId: window.location.hostname,
        allowCredentials: [{ type: "public-key", id: unb64url(credentialId) }],
        userVerification: "required",
        timeout: 60_000,
        extensions: { prf: { eval: { first: prfSalt } } } as AuthenticationExtensionsClientInputs,
      },
    })) as PublicKeyCredential | null;
    secret = assertion ? prfResult(assertion) : null;
  }

  if (!secret) {
    throw new Error(
      "Questo autenticatore non supporta la derivazione di chiavi (estensione PRF): impossibile proteggere la Master Password.",
    );
  }

  const key = await keyFromPrf(secret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(opts.master));

  const record: PasskeyRecord = {
    credentialId,
    prfSalt: b64(prfSalt),
    iv: b64(iv),
    ciphertext: b64(ciphertext),
  };
  window.localStorage.setItem(storageKey(opts.userId), JSON.stringify(record));
}

/** Sblocca con la passkey e restituisce la Master Password in chiaro (solo in RAM). */
export async function unlockWithPasskey(userId: string): Promise<string> {
  if (isEmbedded()) throw new Error(EMBEDDED_PASSKEY_MESSAGE);
  const record = getPasskeyRecord(userId);
  if (!record) throw new Error("Nessuna passkey registrata su questo dispositivo.");

  const prfSalt = unb64(record.prfSalt);
  const assertion = (await navigator.credentials.get({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rpId: window.location.hostname,
      allowCredentials: [{ type: "public-key", id: unb64url(record.credentialId) }],
      userVerification: "required",
      timeout: 60_000,
      extensions: { prf: { eval: { first: prfSalt } } } as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential | null;

  const secret = assertion ? prfResult(assertion) : null;
  if (!secret) throw new Error("Sblocco con passkey non riuscito.");

  const key = await keyFromPrf(secret);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: unb64(record.iv) },
    key,
    unb64(record.ciphertext),
  );
  return dec.decode(plain);
}

// ---------------- Accesso all'account con passkey ----------------
// Le credenziali di accesso (e opzionalmente la Master Password) vengono
// cifrate con il segreto PRF della passkey e restano solo su questo dispositivo.

const LOGIN_KEY = "mailcripty.passkey-login";

type LoginPayload = { email: string; password: string };

export function hasLoginPasskey(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return !!window.localStorage.getItem(LOGIN_KEY);
  } catch {
    return false;
  }
}

export function removeLoginPasskey() {
  try {
    window.localStorage.removeItem(LOGIN_KEY);
  } catch {
    /* ignore */
  }
}

async function prfAssert(credentialId: string, salt: Uint8Array<ArrayBuffer>): Promise<ArrayBuffer | null> {
  const a = (await navigator.credentials.get({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rpId: window.location.hostname,
      allowCredentials: [{ type: "public-key", id: unb64url(credentialId) }],
      userVerification: "required",
      timeout: 60_000,
      extensions: { prf: { eval: { first: salt } } } as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential | null;
  return a ? prfResult(a) : null;
}

export async function enrollLoginPasskey(payload: LoginPayload): Promise<void> {
  if (isEmbedded()) throw new Error(EMBEDDED_PASSKEY_MESSAGE);
  if (!isPasskeySupported()) throw new Error("Le passkey non sono supportate su questo dispositivo.");
  const prfSalt = crypto.getRandomValues(new Uint8Array(32));
  const credential = (await navigator.credentials.create({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: "MailCripty", id: window.location.hostname },
      user: { id: enc.encode("login:" + payload.email), name: payload.email, displayName: payload.email },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      authenticatorSelection: { residentKey: "preferred", userVerification: "required" },
      timeout: 60_000,
      attestation: "none",
      extensions: { prf: { eval: { first: prfSalt } } } as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential | null;
  if (!credential) throw new Error("Registrazione passkey annullata.");
  const credentialId = b64url(credential.rawId);
  const secret = prfResult(credential) ?? (await prfAssert(credentialId, prfSalt));
  if (!secret) throw new Error("Questo autenticatore non supporta l'estensione PRF.");
  const key = await keyFromPrf(secret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    enc.encode(JSON.stringify(payload)),
  );
  const record: PasskeyRecord = { credentialId, prfSalt: b64(prfSalt), iv: b64(iv), ciphertext: b64(ciphertext) };
  window.localStorage.setItem(LOGIN_KEY, JSON.stringify(record));
}

export async function loginWithPasskey(): Promise<LoginPayload> {
  if (isEmbedded()) throw new Error(EMBEDDED_PASSKEY_MESSAGE);
  const raw = window.localStorage.getItem(LOGIN_KEY);
  if (!raw) throw new Error("Nessuna passkey di accesso su questo dispositivo.");
  const record = JSON.parse(raw) as PasskeyRecord;
  const secret = await prfAssert(record.credentialId, unb64(record.prfSalt));
  if (!secret) throw new Error("Accesso con passkey non riuscito.");
  const key = await keyFromPrf(secret);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(record.iv) }, key, unb64(record.ciphertext));
  return JSON.parse(dec.decode(plain)) as LoginPayload;
}

/**
 * Propone al gestore di password del sistema (Windows Credential Manager,
 * 1Password, Bitwarden, iCloud Keychain…) di salvare le credenziali.
 */
export async function offerCredentialSave(email: string, password: string): Promise<void> {
  try {
    const C = (window as unknown as { PasswordCredential?: new (d: unknown) => Credential })
      .PasswordCredential;
    if (!C || !navigator.credentials?.store) return;
    const cred = new C({ id: email, password, name: email });
    await navigator.credentials.store(cred);
  } catch {
    /* il gestore può rifiutare: non è un errore applicativo */
  }
}
