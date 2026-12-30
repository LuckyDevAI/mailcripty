const crypto = require("node:crypto");

/**
 * Firme degli aggiornamenti: due ruoli con chiavi Ed25519 separate.
 *  - release : chiave usata quando si prepara il pacchetto;
 *  - approval: chiave conservata offline, usata da chi approva la pubblicazione.
 * Serve una firma valida per OGNI ruolo configurato, quindi una sola chiave rubata non basta.
 * Più chiavi nello stesso ruolo servono solo alla rotazione. Le chiavi sono fissate nell'app
 * (update-keys.json): quelle inviate dal server non vengono mai usate.
 */
function verifyWithKey(message, signatureB64, spki) {
  try {
    const key = crypto.createPublicKey({ key: Buffer.from(spki, "base64"), format: "der", type: "spki" });
    if (key.asymmetricKeyType !== "ed25519") return false;
    return crypto.verify(null, Buffer.from(message, "utf8"), key, Buffer.from(String(signatureB64), "base64"));
  } catch {
    return false;
  }
}

function verifyUpdateSignatures(message, signatures, keys) {
  const release = keys.release ?? [];
  const approval = keys.approval ?? [];
  // La stessa chiave in entrambi i ruoli annullerebbe la doppia firma.
  if (!release.length || release.some((k) => approval.includes(k))) return false;
  const list = (Array.isArray(signatures) ? signatures : [signatures]).filter(Boolean);
  const signedBy = (role) => role.some((spki) => list.some((sig) => verifyWithKey(message, sig, spki)));
  return signedBy(release) && (approval.length === 0 || signedBy(approval));
}

module.exports = { verifyUpdateSignatures };
