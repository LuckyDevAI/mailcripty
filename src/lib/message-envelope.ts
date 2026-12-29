import "@/lib/zod-config";
import { z } from "zod";

/** Impronta della chiave (keyId) che accompagna una busta v2; assente nelle buste a tre campi. */
export const envelopeKeyId = z.string().regex(/^[0-9a-f]{64}$/).optional();
