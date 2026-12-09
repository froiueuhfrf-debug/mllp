import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { ModuleTabs, type ModuleTab } from "@/components/ModuleTabs";
import { AuthProvider, useAuth } from "@/modules/compliance/lib/auth";
import { Spinner } from "@/modules/compliance/components/ui";
import { ClientGate } from "@/modules/compliance/screens/client/ClientPages";
import "@/modules/compliance/app.css";

const TABS: ModuleTab[] = [
  { to: "/compliance", label: "Dashboard", exact: true },
  { to: "/compliance/requests", label: "Requests" },
  { to: "/compliance/onboarding", label: "Firm details" },
  { to: "/compliance/notifications", label: "Notifications" },
  { to: "/compliance/profile", label: "Profile" },
];

// Compliance module: the client side of Manager Compliance only, data kept in this browser.
export const Route = createFileRoute("/compliance")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Compliance — Manager Edu" },
      { name: "description", content: "Request and track compliance services for your firm." },
      { property: "og:title", content: "Compliance — Manager Edu" },
      { property: "og:description", content: "Request and track compliance services for your firm." },
    ],
  }),
  component: ComplianceRoute,
});

function ComplianceRoute() {
  return (
    <AppShell title="Compliance">
      <div className="space-y-6">
        <ModuleTabs label="Compliance pages" tabs={TABS} />
        <div className="compliance-module">
          <AuthProvider>
            <SignedInClient />
          </AuthProvider>
        </div>
      </div>
    </AppShell>
  );
}

// The client pages expect a signed-in client; wait until the demo client profile has loaded.
function SignedInClient() {
  const { user, loading } = useAuth();
  if (loading || !user) return <Spinner />;
  return <ClientGate />;
}
