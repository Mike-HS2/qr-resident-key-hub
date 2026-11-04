import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/unauthorized")({
  head: () => ({
    meta: [
      { title: "Access restricted — SmartLock" },
      { name: "description", content: "You don't have permission to view this page." },
      { property: "og:title", content: "Access restricted — SmartLock" },
      { property: "og:description", content: "You don't have permission to view this page." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-md text-center">
        <ShieldAlert className="mx-auto h-12 w-12 text-destructive" />
        <h1 className="mt-4 font-display text-2xl font-semibold">Access restricted</h1>
        <p className="mt-2 text-sm text-muted-foreground">Your role doesn't include permission for this page. Contact your property administrator if you think this is a mistake.</p>
        <Button className="mt-6" asChild><Link to="/app">Back to dashboard</Link></Button>
      </div>
    </div>
  ),
});
