import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { StatusBadge } from "@/components/app/ui";
import { reasonLabel, fmtDate, HARDWARE_LABELS } from "@/lib/format";

export type EventRow = {
  id: string; created_at: string; decision: string; reason_code: string; subject_label: string; subject_kind: string;
  method: string; verification_reference: string; hardware_status: string; note: string | null;
  access_points: { name: string } | null; actor: { full_name: string } | null;
};

export const EVENT_SELECT = "id,created_at,decision,reason_code,subject_label,subject_kind,method,verification_reference,hardware_status,note,access_points(name),actor:profiles!access_events_actor_user_id_fkey(full_name)";

export function EventTable({ rows, tz }: { rows: EventRow[]; tz?: string | undefined }) {
  const [sel, setSel] = useState<EventRow | null>(null);
  return (
    <>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow><TableHead>Decision</TableHead><TableHead>Person</TableHead><TableHead>Entrance</TableHead><TableHead className="hidden md:table-cell">Reason</TableHead><TableHead>Time</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((e) => (
              <TableRow key={e.id} className="cursor-pointer" onClick={() => setSel(e)}>
                <TableCell>
                  <span className="flex items-center gap-1.5">
                    {e.decision === "granted" ? <CheckCircle2 className="h-4 w-4 text-success" /> : <XCircle className="h-4 w-4 text-destructive" />}
                    <StatusBadge status={e.decision} />
                  </span>
                </TableCell>
                <TableCell className="max-w-[220px] truncate">{e.subject_label}</TableCell>
                <TableCell>{e.access_points?.name ?? "—"}</TableCell>
                <TableCell className="hidden text-muted-foreground md:table-cell">{reasonLabel(e.reason_code)}</TableCell>
                <TableCell className="whitespace-nowrap text-muted-foreground">{fmtDate(e.created_at, tz)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Sheet open={!!sel} onOpenChange={(o) => !o && setSel(null)}>
        <SheetContent>
          <SheetHeader><SheetTitle>Access event</SheetTitle></SheetHeader>
          {sel && (
            <dl className="mt-6 space-y-3 px-4 text-sm">
              {[
                ["Decision", <StatusBadge key="d" status={sel.decision} />],
                ["Reason", reasonLabel(sel.reason_code)],
                ["Person", sel.subject_label],
                ["Type", sel.subject_kind],
                ["Method", sel.method.replace(/_/g, " ")],
                ["Entrance", sel.access_points?.name ?? "—"],
                ["Operator", sel.actor?.full_name ?? "—"],
                ["Lock", HARDWARE_LABELS[sel.hardware_status] ?? sel.hardware_status],
                ["Time", fmtDate(sel.created_at, tz)],
                ["Reference", <span key="r" className="font-mono text-xs">{sel.verification_reference}</span>],
                ...(sel.note ? [["Note", sel.note] as const] : []),
              ].map(([k, v]) => (
                <div key={k as string} className="flex justify-between gap-4 border-b pb-2"><dt className="text-muted-foreground">{k}</dt><dd className="text-right">{v}</dd></div>
              ))}
            </dl>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
