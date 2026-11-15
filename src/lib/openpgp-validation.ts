import { readKey } from "openpgp";
import { wkdLocalPart } from "./mail-interoperability";

/** Do not reinterpret a WebCrypto JWK as a transferable OpenPGP certificate. */
export async function validateWkdKey(bytes: Uint8Array<ArrayBuffer>, address: string): Promise<void> {
  if (bytes.length < 64 || bytes.length > 262144) throw new Error("Invalid key size");
  const key = await readKey({ binaryKey: bytes });
  if (key.isPrivate()) throw new Error("Private key not allowed");
  const target = wkdLocalPart(address);
  const users = await key.verifyAllUsers();
  const user = key.users.find((entry, index) =>
    entry.userID?.email && wkdLocalPart(entry.userID.email) === target && users[index]?.valid === true,
  );
  if (!user?.userID?.email) throw new Error("Missing verified address identity");
  await key.verifyPrimaryKey(new Date(), user.userID);
  // Require a usable encryption subkey, not a signing-only or expired certificate.
  await key.getEncryptionKey(undefined, new Date(), user.userID);
}