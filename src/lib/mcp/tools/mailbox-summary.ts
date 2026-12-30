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
    const [counts, bytes] = await Promise.all([
      sb.rpc("my_mail_counts"),
      sb.rpc("mailbox_storage_bytes" as never),
    ]);
    if (counts.error) throw new ToolError(counts.error.message);
    const row = (counts.data as Record<string, number>[] | null)?.[0];
    const summary = {
      inbox: Number(row?.["inbox"] ?? 0),
      unread: Number(row?.["unread"] ?? 0),
      trash: Number(row?.["trash"] ?? 0),
      storageBytes: Number(bytes.data ?? 0),
    };
    return { content: [{ type: "text", text: JSON.stringify(summary) }], structuredContent: summary };
  },
});
