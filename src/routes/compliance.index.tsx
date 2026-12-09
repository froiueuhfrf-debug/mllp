import { createFileRoute } from "@tanstack/react-router";
import { ClientHome } from "@/modules/compliance/screens/client/ClientPages";

export const Route = createFileRoute("/compliance/")({
  component: ClientHome,
});
