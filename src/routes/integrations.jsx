import { createFileRoute, redirect } from "@tanstack/react-router";

// Redirects to the integrations section of the Aplant platform page.
export const Route = createFileRoute("/integrations")({
  beforeLoad: () => {
    throw redirect({ to: "/products/aplant/platform", hash: "integrations" });
  },
});
