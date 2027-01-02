export const SEARCH_INDEX_MAX_ENTRIES = 2000;
export const SEARCH_INDEX_BODY_CHARS = 16000;
export function searchIndexEligible(date: string, now = new Date()): boolean {
  const cutoff = new Date(now);
  cutoff.setUTCMonth(cutoff.getUTCMonth()-24);
  const value=Date.parse(date);
  return Number.isFinite(value) && value>=cutoff.getTime();
}
