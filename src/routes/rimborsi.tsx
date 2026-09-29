import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/rimborsi")({
  // La politica di rimborso è una sezione delle Condizioni di utilizzo.
  beforeLoad: () => {
    throw redirect({ to: "/condizioni", hash: "rimborsi" });
  },
});
