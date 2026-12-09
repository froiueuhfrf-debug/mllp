import { createFileRoute } from "@tanstack/react-router";
import AssignmentDetail from "@/modules/compliance/screens/shared/AssignmentDetail";

export const Route = createFileRoute("/compliance/request/$id")({
  component: AssignmentDetail,
});
