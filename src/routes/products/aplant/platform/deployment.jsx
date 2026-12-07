import { createFileRoute, redirect } from "@tanstack/react-router";

// Redirects to the deployment section of the platform page.
export const Route = createFileRoute("/products/aplant/platform/deployment")({
  beforeLoad: () => {
    throw redirect({ to: "/products/aplant/platform", hash: "deployment" });
  },
});
