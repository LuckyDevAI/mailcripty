/** Exact MIME From address only: trusting a sender never trusts the entire domain. */
export function normalizeImageSender(value: string): string | null {
  const address = (value.match(/<([^<>]+)>/)?.[1] ?? value).trim().toLowerCase();
  return address.length <= 320 && /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(address) ? address : null;
}

export function senderImagesAllowed(sender: string, allowedSenders: readonly string[]): boolean {
  const address = normalizeImageSender(sender);
  return address !== null && allowedSenders.includes(address);
}

export function safeMailWebUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}