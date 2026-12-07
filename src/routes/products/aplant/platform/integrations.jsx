import { createFileRoute, redirect } from "@tanstack/react-router";

// Redirects to the integrations section of the platform page.
export const Route = createFileRoute("/products/aplant/platform/integrations")({
  beforeLoad: () => {
    throw redirect({ to: "/products/aplant/platform", hash: "integrations" });
  },
});
