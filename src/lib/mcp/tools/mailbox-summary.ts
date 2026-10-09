import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "mailbox_summary",
  title: "Riepilogo posta",
  description: "Conta le email ricevute, non lette, nel cestino e lo spazio usato dalla casella dell'utente.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_args, ctx) => {
    const sb = supabaseForUser(ctx);
    const uid = ctx.getUserId();
    const base = () => sb.from("messages").select("id", { count: "exact", head: true }).eq("recipient_id", uid);
    const [inbox, unread, trash, bytes] = await Promise.all([
      base().is("deleted_at", null).is("archived_at", null).eq("is_spam", false),
      base().is("deleted_at", null).is("read_at", null).eq("is_spam", false),
      base().not("deleted_at", "is", null),
      sb.rpc("mailbox_storage_bytes" as never),
    ]);
    const err = inbox.error ?? unread.error ?? trash.error;
    if (err) throw new ToolError(err.message);
    const summary = {
      inbox: inbox.count ?? 0,
      unread: unread.count ?? 0,
      trash: trash.count ?? 0,
      storageBytes: Number(bytes.data ?? 0),
    };
    return { content: [{ type: "text", text: JSON.stringify(summary) }], structuredContent: summary };
  },
});
