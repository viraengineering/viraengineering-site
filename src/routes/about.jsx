import { createFileRoute, redirect } from "@tanstack/react-router";

// Redirects to the Company page.
export const Route = createFileRoute("/about")({
  beforeLoad: () => {
    throw redirect({ to: "/company" });
  },
});
