/** Unica fonte dei limiti pubblici e dei controlli: il server li riapplica a ogni caricamento. */
export const MB = 1024 * 1024;
export const GB = 1024 * MB;

export type PlanLimitTier = "free" | "top" | "pro";
export type PlanLimits = {
  storageBytes: number;
  aliases: number;
  externalAttachmentBytes: number;
  encryptedAttachmentBytes: number;
};

export const PLAN_LIMITS: Record<PlanLimitTier, PlanLimits> = {
  free: {
    storageBytes: 10 * GB,
    aliases: 0,
    externalAttachmentBytes: 25 * MB,
    encryptedAttachmentBytes: 25 * MB,
  },
  top: {
    storageBytes: 15 * GB,
    aliases: 4,
    externalAttachmentBytes: 25 * MB,
    encryptedAttachmentBytes: 25 * MB,
  },
  pro: {
    storageBytes: 40 * GB,
    aliases: 10,
    externalAttachmentBytes: 25 * MB,
    encryptedAttachmentBytes: 100 * MB,
  },
};

export const MAX_ATTACHMENT_COUNT = 10;
export const ATTACHMENT_CHUNK_BYTES = 5 * MB;
export const ATTACHMENT_CHUNK_OVERHEAD_BYTES = 16;
export const MAX_ATTACHMENT_PARTS = 20;
export const SECURE_LINK_EXPIRY_DAYS = [7, 15, 30] as const;
export const DEFAULT_SECURE_LINK_EXPIRY_DAYS = 15;
export type SecureLinkExpiryDays = (typeof SECURE_LINK_EXPIRY_DAYS)[number];

export function attachmentLimit(tier: PlanLimitTier, delivery: "internal" | "secure" | "external"): number {
  return delivery === "external"
    ? PLAN_LIMITS[tier].externalAttachmentBytes
    : PLAN_LIMITS[tier].encryptedAttachmentBytes;
}

export function attachmentPartCount(sizeBytes: number): number {
  if (!Number.isSafeInteger(sizeBytes) || sizeBytes < 0) throw new Error("Dimensione allegato non valida");
  return Math.max(1, Math.ceil(sizeBytes / ATTACHMENT_CHUNK_BYTES));
}

export function isSecureLinkExpiryDays(value: number): value is SecureLinkExpiryDays {
  return (SECURE_LINK_EXPIRY_DAYS as readonly number[]).includes(value);
}
