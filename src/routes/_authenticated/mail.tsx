import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/mail")({
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/mailcripty", search: search as never, replace: true });
  },
});
