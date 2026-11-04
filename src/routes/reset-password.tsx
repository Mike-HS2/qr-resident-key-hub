import { createFileRoute } from "@tanstack/react-router";
import { AuthShell } from "@/components/AuthShell";
import { SetPasswordForm } from "@/components/SetPasswordForm";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password — SmartLock" },
      { name: "description", content: "Set a new password for your SmartLock account." },
      { property: "og:title", content: "Choose a new password — SmartLock" },
      { property: "og:description", content: "Set a new password for your SmartLock account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AuthShell title="Choose a new password">
      <SetPasswordForm cta="Update password" />
    </AuthShell>
  ),
});
