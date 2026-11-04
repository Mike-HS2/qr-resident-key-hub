import { createFileRoute } from "@tanstack/react-router";
import { AuthShell } from "@/components/AuthShell";
import { SetPasswordForm } from "@/components/SetPasswordForm";

export const Route = createFileRoute("/accept-invite")({
  head: () => ({
    meta: [
      { title: "Accept invitation — SmartLock" },
      { name: "description", content: "Accept your SmartLock invitation and set your password." },
      { property: "og:title", content: "Accept invitation — SmartLock" },
      { property: "og:description", content: "Accept your SmartLock invitation and set your password." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AuthShell title="Welcome to SmartLock" subtitle="You've been invited by your property administrator. Set a password to activate your account.">
      <SetPasswordForm cta="Activate account" />
    </AuthShell>
  ),
});
