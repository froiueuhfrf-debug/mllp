import { createFileRoute } from "@tanstack/react-router";
import { ClientProfile } from "@/modules/compliance/screens/client/ClientPages";

export const Route = createFileRoute("/compliance/profile")({
  component: ClientProfile,
});
