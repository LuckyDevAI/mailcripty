const crypto = require("node:crypto");

/**
 * Firme degli aggiornamenti: due ruoli, ciascuno con chiavi proprie.
 *  - release / releasePq  : chi prepara il pacchetto;
 *  - approval / approvalPq: chiavi conservate offline, usate da chi approva la pubblicazione.
 * release e approval sono Ed25519; i ruoli Pq sono ML-DSA-87 (FIPS 204), resistenti ai computer
 * quantistici. Serve una firma valida per OGNI ruolo configurato: la firma post-quantistica si
 * aggiunge a quella classica, non la sostituisce. Un ruolo senza chiavi non è ancora attivo.
 * Più chiavi nello stesso ruolo servono solo alla rotazione. Le chiavi sono fissate nell'app
 * (update-keys.json): quelle inviate dal server non vengono mai usate.
 */
const PQ_CONTEXT = "mailcripty-desktop-update";
// Intestazione SPKI fissa di una chiave ML-DSA-87, seguita da 2592 byte di chiave.
const PQ_SPKI_PREFIX = Buffer.from("30820a32300b060960864801650304031303820a2100", "hex");

const fromB64 = (value) => Buffer.from(String(value), "base64");

function verifyEd25519(message, signatureB64, spki) {
  try {
    const key = crypto.createPublicKey({ key: fromB64(spki), format: "der", type: "spki" });
    if (key.asymmetricKeyType !== "ed25519") return false;
    return crypto.verify(null, Buffer.from(message, "utf8"), key, fromB64(signatureB64));
  } catch {
    return false;
  }
}

function verifyMlDsa(message, signatureB64, spki) {
  try {
    const { ml_dsa87 } = require("./vendor/ml-dsa.cjs");
    const der = fromB64(spki);
    const signature = fromB64(signatureB64);
    if (signature.length !== ml_dsa87.lengths.signature) return false;
    if (!der.subarray(0, PQ_SPKI_PREFIX.length).equals(PQ_SPKI_PREFIX)) return false;
    return ml_dsa87.verify(
      new Uint8Array(signature),
      new Uint8Array(Buffer.from(message, "utf8")),
      new Uint8Array(der.subarray(PQ_SPKI_PREFIX.length)),
      { context: new Uint8Array(Buffer.from(PQ_CONTEXT, "utf8")) },
    );
  } catch {
    return false;
  }
}

function verifyUpdateSignatures(message, signatures, keys) {
  const { release = [], approval = [], releasePq = [], approvalPq = [] } = keys;
  // La stessa chiave in entrambi i ruoli annullerebbe la doppia firma.
  if (!release.length || release.some((k) => approval.includes(k))) return false;
  if (releasePq.some((k) => approvalPq.includes(k))) return false;
  const list = (Array.isArray(signatures) ? signatures : [signatures]).filter(Boolean);
  const signedBy = (role, verify) => role.some((spki) => list.some((sig) => verify(message, sig, spki)));
  return (
    signedBy(release, verifyEd25519) &&
    (!approval.length || signedBy(approval, verifyEd25519)) &&
    (!releasePq.length || signedBy(releasePq, verifyMlDsa)) &&
    (!approvalPq.length || signedBy(approvalPq, verifyMlDsa))
  );
}

module.exports = { verifyUpdateSignatures };
