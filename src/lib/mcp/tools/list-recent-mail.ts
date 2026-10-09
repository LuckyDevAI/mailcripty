import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_recent_mail",
  title: "Email recenti",
  description:
    "Elenca le ultime email in arrivo (mittente, data, letta/non letta). L'oggetto compare solo per le email non cifrate: quelle cifrate restano illeggibili per l'assistente.",
  inputSchema: {
    limit: z.number().int().min(1).max(50).default(20).describe("Quante email elencare (max 50)."),
    unreadOnly: z.boolean().default(false).describe("Solo le non lette."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ limit, unreadOnly }, ctx) => {
    const sb = supabaseForUser(ctx);
    let q = sb
      .from("messages")
      .select("id, sender_email, recipient_email, created_at, read_at, is_encrypted, plain_subject, has_attachments")
      .eq("recipient_id", ctx.getUserId())
      .is("deleted_at", null)
      .eq("is_spam", false)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (unreadOnly) q = q.is("read_at", null);
    const { data, error } = await q;
    if (error) throw new ToolError(error.message);
    const emails = (data ?? []).map((m) => ({
      id: String(m.id),
      from: String(m.sender_email),
      to: String(m.recipient_email),
      receivedAt: String(m.created_at),
      unread: !m.read_at,
      encrypted: Boolean(m.is_encrypted),
      subject: m.is_encrypted ? null : (m.plain_subject as string | null),
      hasAttachments: Boolean(m.has_attachments),
    }));
    return { content: [{ type: "text", text: JSON.stringify(emails) }], structuredContent: { emails } };
  },
});
