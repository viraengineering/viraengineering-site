import { createFileRoute, redirect } from "@tanstack/react-router";

// Redirects to the sectors on /industries.
export const Route = createFileRoute("/applications")({
  beforeLoad: () => {
    throw redirect({ to: "/industries" });
  },
});
