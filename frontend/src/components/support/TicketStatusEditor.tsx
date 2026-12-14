import { useRef, useState } from "react";
import { ChevronDown, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/support/StatusBadge";
import { CloseTicketForm, type ClosureNotificationInput } from "@/components/support/CloseTicketDialog";

type TicketStatus = "Open" | "Pending" | "Closed";

export function TicketStatusEditor({ ticketId, status, label, disabled, onConfirm }: {
  ticketId: string;
  status: TicketStatus;
  label: string;
  disabled: boolean;
  onConfirm: (status: TicketStatus, note: string, closureNotification?: ClosureNotificationInput) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [nextStatus, setNextStatus] = useState(status);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const isClosing = nextStatus === "Closed" && status !== "Closed";

  async function confirm() {
    if (inFlight.current || disabled || nextStatus === status || nextStatus === "Closed" || !note.trim()) return;
    inFlight.current = true;
    setSaving(true);
    setError("");
    try {
      await onConfirm(nextStatus, note.trim());
      setOpen(false);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not update the ticket. Please try again.");
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  async function confirmClose(closureNotification: ClosureNotificationInput) {
    if (inFlight.current || disabled || !isClosing || !note.trim()) return false;
    inFlight.current = true;
    setSaving(true);
    setError("");
    try {
      await onConfirm("Closed", note.trim(), closureNotification);
      return true;
    } catch (closeError) {
      setError(closeError instanceof Error ? closeError.message : "Could not close the ticket. Please try again.");
      return false;
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return (
    <span onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
      <Dialog open={open} onOpenChange={(value) => {
        if (inFlight.current) return;
        if (value) {
          setNextStatus(status);
          setNote("");
          setError("");
        }
        setOpen(value);
      }}>
        <DialogTrigger asChild>
          <button type="button" disabled={disabled} aria-label={`Change status for ${ticketId}`}
            className="inline-flex items-center gap-1 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-default">
            <StatusBadge status={status} label={label} />
            {!disabled && <ChevronDown className="h-3 w-3 text-muted-foreground" />}
          </button>
        </DialogTrigger>
        <DialogContent className="flex max-h-[92dvh] w-[calc(100vw-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl" showCloseButton={!saving}>
          <div className="shrink-0 space-y-4 border-b px-5 py-5 pr-12 sm:px-6">
            <DialogHeader>
              <DialogTitle>Update status · {ticketId}</DialogTitle>
              <DialogDescription>Choose a status and record an internal note.</DialogDescription>
            </DialogHeader>
            <div className="flex flex-wrap gap-2" role="group" aria-label="New ticket status">
              {(["Open", "Pending", "Closed"] as const).map((value) => (
                <Button key={value} type="button" size="sm" variant={nextStatus === value ? "default" : "outline"}
                  aria-pressed={nextStatus === value} disabled={saving} onClick={() => setNextStatus(value)}>
                  {value}
                </Button>
              ))}
            </div>
          </div>
          {error && <p role="alert" className="mx-5 mt-4 text-sm text-destructive sm:mx-6">{error}</p>}
          {isClosing ? (
            <CloseTicketForm open={open} ticketId={ticketId} note={note} onNoteChange={setNote}
              isSaving={saving} onClose={() => setOpen(false)} onConfirm={confirmClose} showHeader={false} />
          ) : (
            <>
              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
                <Textarea aria-label="Reason for status change" placeholder="Add an internal note (required)"
                  className="min-h-36 resize-y" value={note} onChange={(event) => setNote(event.target.value)} disabled={saving} />
              </div>
              <div className="flex shrink-0 justify-end gap-2 border-t px-5 py-4 sm:px-6">
                <Button type="button" variant="outline" size="sm" disabled={saving} onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="button" size="sm" disabled={saving || disabled || nextStatus === status || !note.trim()} onClick={() => void confirm()}>
                  {saving && <LoaderCircle className="mr-2 h-3 w-3 animate-spin" />}
                  {saving ? "Saving..." : "Confirm change"}
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </span>
  );
}
