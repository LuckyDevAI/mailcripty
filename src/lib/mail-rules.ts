/** Regole automatiche stile Gmail: condizioni (tutte in AND) e azioni. */
export type MailRuleAction = "archive" | "trash" | "folder" | "none";

export type MailRule = {
  id: string;
  name: string;
  enabled: boolean;
  from_contains: string;
  to_contains: string;
  subject_contains: string;
  body_contains: string;
  has_attachments: boolean;
  action: MailRuleAction;
  folder_id: string | null;
  mark_read: boolean;
  star: boolean;
  never_spam: boolean;
};

export type RuleMail = {
  from: string;
  to: string;
  subject: string;
  body: string;
  hasAttachments: boolean;
};

/** Old rules may reference a foreign/deleted folder: retain only safe actions. */
export function rulesForOwnedFolders(rules: MailRule[], folderIds: ReadonlySet<string>): MailRule[] {
  return rules.map((rule) => rule.folder_id && !folderIds.has(rule.folder_id)
    ? { ...rule, folder_id: null, action: rule.action === "folder" ? "none" : rule.action }
    : rule);
}

/** Più termini separati da virgola valgono come "uno qualsiasi". */
function containsAny(haystack: string, needle: string) {
  const terms = needle
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  if (terms.length === 0) return true;
  const h = haystack.toLowerCase();
  return terms.some((t) => h.includes(t));
}

export function ruleHasCondition(r: Pick<MailRule, "from_contains" | "to_contains" | "subject_contains" | "body_contains" | "has_attachments">) {
  return Boolean(
    r.from_contains.trim() || r.to_contains.trim() || r.subject_contains.trim() || r.body_contains.trim() || r.has_attachments,
  );
}

export function ruleMatches(rule: MailRule, mail: RuleMail) {
  if (!rule.enabled || !ruleHasCondition(rule)) return false;
  if (rule.has_attachments && !mail.hasAttachments) return false;
  return (
    containsAny(mail.from, rule.from_contains) &&
    containsAny(mail.to, rule.to_contains) &&
    containsAny(mail.subject, rule.subject_contains) &&
    containsAny(mail.body, rule.body_contains)
  );
}

export type RuleEffect = {
  archived: boolean;
  trashed: boolean;
  folderId: string | null;
  markRead: boolean;
  star: boolean;
  neverSpam: boolean;
};

/** Combina tutte le regole che corrispondono; la prima azione di spostamento vince. */
export function applyRules(rules: MailRule[], mail: RuleMail): RuleEffect | null {
  const matched = rules.filter((r) => ruleMatches(r, mail));
  if (matched.length === 0) return null;
  const effect: RuleEffect = { archived: false, trashed: false, folderId: null, markRead: false, star: false, neverSpam: false };
  let moved = false;
  for (const r of matched) {
    if (!moved && r.action !== "none") {
      if (r.action === "archive") effect.archived = true;
      if (r.action === "trash") effect.trashed = true;
      if (r.action === "folder" && r.folder_id) effect.folderId = r.folder_id;
      moved = r.action !== "folder" || Boolean(r.folder_id);
    }
    effect.markRead ||= r.mark_read;
    effect.star ||= r.star;
    effect.neverSpam ||= r.never_spam;
  }
  return effect;
}

/** Campi da scrivere sul messaggio. */
export function effectToUpdate(effect: RuleEffect, nowIso: string) {
  const u: Record<string, unknown> = {};
  if (effect.trashed) u["deleted_at"] = nowIso;
  if (effect.archived) u["archived_at"] = nowIso;
  if (effect.folderId) u["folder_id"] = effect.folderId;
  if (effect.markRead) u["read_at"] = nowIso;
  if (effect.star) u["is_starred"] = true;
  if (effect.neverSpam) u["is_spam"] = false;
  return u;
}
