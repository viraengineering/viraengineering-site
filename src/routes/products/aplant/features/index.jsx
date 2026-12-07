import { createFileRoute, redirect } from "@tanstack/react-router";

// Redirects to the modules section of the Aplant overview.
export const Route = createFileRoute("/products/aplant/features/")({
  beforeLoad: () => {
    throw redirect({ to: "/products/aplant", hash: "modules" });
  },
});
