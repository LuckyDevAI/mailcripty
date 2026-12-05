import { createFileRoute, redirect } from "@tanstack/react-router";

/** Indirizzo breve delle impostazioni: le preferenze vivono nella pagina account. */
export const Route = createFileRoute("/impostazioni")({
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
});
