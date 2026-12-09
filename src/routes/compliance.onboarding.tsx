import { createFileRoute } from "@tanstack/react-router";
import { ClientOnboarding } from "@/modules/compliance/screens/client/ClientPages";

export const Route = createFileRoute("/compliance/onboarding")({
  component: ClientOnboarding,
});
