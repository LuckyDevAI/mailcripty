import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

const toJson = (e: Record<string, unknown>) => ({
  id: String(e["id"]),
  title: String(e["title"]),
  startsAt: String(e["starts_at"]),
  endsAt: (e["ends_at"] as string | null) ?? null,
  allDay: Boolean(e["all_day"]),
  location: (e["location"] as string | null) ?? null,
  description: (e["description"] as string | null) ?? null,
});

export const listCalendarEvents = defineTool({
  name: "list_calendar_events",
  title: "Eventi del calendario",
  description: "Elenca gli eventi del calendario dell'utente in un intervallo di date.",
  inputSchema: {
    from: z.string().datetime().optional().describe("Inizio intervallo ISO 8601 (default: adesso)."),
    to: z.string().datetime().optional().describe("Fine intervallo ISO 8601 (default: +30 giorni)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ from, to }, ctx) => {
    const start = from ?? new Date().toISOString();
    const end = to ?? new Date(Date.now() + 30 * 864e5).toISOString();
    const { data, error } = await supabaseForUser(ctx)
      .from("calendar_events")
      .select("id, title, starts_at, ends_at, all_day, location, description")
      .eq("user_id", ctx.getUserId())
      .gte("starts_at", start)
      .lte("starts_at", end)
      .order("starts_at")
      .limit(200);
    if (error) throw new ToolError(error.message);
    const events = (data ?? []).map(toJson);
    return { content: [{ type: "text", text: JSON.stringify(events) }], structuredContent: { events } };
  },
});

export const createCalendarEvent = defineTool({
  name: "create_calendar_event",
  title: "Crea evento",
  description: "Aggiunge un evento al calendario dell'utente.",
  inputSchema: {
    title: z.string().trim().min(1).max(200),
    startsAt: z.string().datetime().describe("Inizio ISO 8601."),
    endsAt: z.string().datetime().optional(),
    allDay: z.boolean().default(false),
    location: z.string().trim().max(200).optional(),
    description: z.string().trim().max(2000).optional(),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  handler: async (a, ctx) => {
    const { data, error } = await supabaseForUser(ctx)
      .from("calendar_events")
      .insert({
        user_id: ctx.getUserId(),
        title: a.title,
        starts_at: a.startsAt,
        ends_at: a.endsAt ?? null,
        all_day: a.allDay,
        location: a.location ?? null,
        description: a.description ?? null,
      })
      .select("id, title, starts_at, ends_at, all_day, location, description")
      .single();
    if (error) throw new ToolError(error.message);
    const event = toJson(data);
    return { content: [{ type: "text", text: `Evento creato: ${event.title}` }], structuredContent: { event } };
  },
});
