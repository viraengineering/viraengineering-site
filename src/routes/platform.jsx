import { createFileRoute, redirect } from "@tanstack/react-router";

// Redirects to the Aplant platform page.
export const Route = createFileRoute("/platform")({
  beforeLoad: () => {
    throw redirect({ to: "/products/aplant/platform" });
  },
});
