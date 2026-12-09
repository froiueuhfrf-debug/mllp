import { createFileRoute } from "@tanstack/react-router";
import { ClientRequests } from "@/modules/compliance/screens/client/ClientPages";

export const Route = createFileRoute("/compliance/requests")({
  component: ClientRequests,
});
