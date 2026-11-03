import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { Copy, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function VisitorQr({ token, name }: { token: string; name: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(token);
      toast.success("Code copied");
    } catch {
      toast.error("Couldn't copy the code. Select the code below to copy it manually.");
    }
  }
  return (
    <div className="rounded-2xl border bg-card p-6 text-center">
      <div className="text-xs uppercase tracking-wider text-muted-foreground">Visitor pass</div>
      <div className="font-display text-lg font-semibold">{name}</div>
      <div className="mx-auto mt-4 w-full max-w-[240px]"><QRCodeSVG value={token} size={240} level="M" className="h-auto w-full" /></div>
      <p className="mt-3 text-xs text-muted-foreground">Share this code with your visitor. For security it is shown only now — you can generate a new one later, which replaces this one.</p>
      <div className="no-print mt-4 flex justify-center gap-2">
        <Button size="sm" variant="outline" onClick={copy}><Copy className="mr-1 h-4 w-4" />Copy code</Button>
        <Button size="sm" variant="outline" onClick={() => window.print()}><Printer className="mr-1 h-4 w-4" />Print</Button>
      </div>
      <p className="no-print mt-3 break-all select-all font-mono text-xs text-muted-foreground">{token}</p>
    </div>
  );
}
