import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/studi-legali")({
  beforeLoad: () => {
    throw redirect({ to: "/professionisti", statusCode: 301 });
  },
});
