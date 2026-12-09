import { createFileRoute } from "@tanstack/react-router";
import NotificationsPage from "@/modules/compliance/screens/shared/NotificationsPage";

export const Route = createFileRoute("/compliance/notifications")({
  component: NotificationsPage,
});
