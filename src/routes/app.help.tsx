import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Card } from "@/components/app/ui";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export const Route = createFileRoute("/app/help")({
  head: () => pageHead("Help and Support", "Find answers to SmartLock access and credential questions."), component: Help });

const faqs = [
  ["My QR code was rejected as expired", "Resident codes change every minute for security. Open My Access Pass and let the code refresh, then scan again."],
  ["I lost my phone", "Sign in from another device, open My Access Pass and tap “Report lost”. Your pass stops working right away; your administrator can issue a new one."],
  ["How do I let a guest in?", "Go to Visitors & Passes → New visitor pass. Choose the time window and share the QR code with your guest."],
  ["Why can't I see the scanner?", "The scanner is available to security guards and administrators only."],
  ["The camera won't start", "Allow camera access for this site in your browser settings. You can also type the code using manual entry."],
  ["Is a door actually unlocked?", "Only when a physical controller is registered and connected. Devices in Simulation Mode, or entrances without a device, never operate a lock — the result shows this clearly."],
];

function Help() {
  return (
    <div className="max-w-3xl">
      <PageHeader title="Help & Support" description="Answers to common questions." />
      <Card>
        <Accordion type="single" collapsible>
          {faqs.map(([q = "", a = ""]) => (
            <AccordionItem key={q} value={q}><AccordionTrigger className="text-left">{q}</AccordionTrigger><AccordionContent className="text-muted-foreground">{a}</AccordionContent></AccordionItem>
          ))}
        </Accordion>
      </Card>
      <Card title="Still need help?" className="mt-6">
        <p className="text-sm text-muted-foreground">Contact your property office or your SmartLock administrator. Check Notifications for messages about your account.</p>
      </Card>
    </div>
  );
}
