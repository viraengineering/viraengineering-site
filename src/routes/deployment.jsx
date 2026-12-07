import { createFileRoute, redirect } from "@tanstack/react-router";

// Redirects to the deployment section of the Aplant platform page.
export const Route = createFileRoute("/deployment")({
  beforeLoad: () => {
    throw redirect({ to: "/products/aplant/platform", hash: "deployment" });
  },
});
