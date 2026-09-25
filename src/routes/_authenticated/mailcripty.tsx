import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/mailcripty")({
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/dashboard", search: search as never, replace: true });
  },
});
