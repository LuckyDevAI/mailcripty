import { auth, defineMcp } from "@lovable.dev/mcp-js";
import mailboxSummary from "./tools/mailbox-summary";
import listRecentMail from "./tools/list-recent-mail";
import { listCalendarEvents, createCalendarEvent } from "./tools/calendar";

const projectRef = import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset";

export default defineMcp({
  name: "mailcripty",
  title: "MailCripty",
  version: "0.1.0",
  instructions:
    "Strumenti MailCripty per l'utente collegato: riepilogo della casella, elenco email recenti (il contenuto cifrato end-to-end non è mai accessibile), lettura e creazione di eventi del calendario.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [mailboxSummary, listRecentMail, listCalendarEvents, createCalendarEvent],
});
