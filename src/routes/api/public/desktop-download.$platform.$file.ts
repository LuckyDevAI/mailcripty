import { createFileRoute } from "@tanstack/react-router";

// Basta il tempo di avviare il download: ogni nuovo download ripassa dal controllo.
const SIGNED_URL_SECONDS = 60;

const unavailable = () =>
  new Response("Versione non disponibile", { status: 404, headers: { "cache-control": "no-store" } });

/** Scarica un pacchetto desktop solo se la sua versione è pubblicata in questo momento. */
export const Route = createFileRoute("/api/public/desktop-download/$platform/$file")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin
          .from("desktop_packages")
          .select("object_path, desktop_releases!inner(is_published)")
          .eq("platform", params.platform)
          .eq("desktop_releases.is_published", true);
        if (error) return new Response("Servizio non disponibile", { status: 503 });
        const pkg = data.find((row) => row.object_path.split("/").pop() === params.file);
        if (!pkg) return unavailable();
        const { data: signed } = await supabaseAdmin.storage
          .from("desktop-releases")
          .createSignedUrl(pkg.object_path, SIGNED_URL_SECONDS);
        if (!signed?.signedUrl) return unavailable();
        return new Response(null, {
          status: 302,
          headers: { location: signed.signedUrl, "cache-control": "no-store" },
        });
      },
    },
  },
});
