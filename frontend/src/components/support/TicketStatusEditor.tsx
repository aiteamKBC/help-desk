import { useRef, useState } from "react";
import { ChevronDown, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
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
      <Popover open={open} onOpenChange={(value) => {
        if (inFlight.current) return;
        if (value) {
          setNextStatus(status);
          setNote("");
          setError("");
        }
        setOpen(value);
      }}>
        <PopoverTrigger asChild>
          <button type="button" disabled={disabled} aria-label={`Change status for ${ticketId}`}
            className="inline-flex items-center gap-1 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-default">
            <StatusBadge status={status} label={label} />
            {!disabled && <ChevronDown className="h-3 w-3 text-muted-foreground" />}
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className={`${isClosing ? "w-[min(44rem,calc(100vw-2rem))] max-h-[85vh] overflow-y-auto" : "w-[min(32rem,calc(100vw-2rem))]"} space-y-4 rounded-2xl p-5`} aria-label={`Update status for ${ticketId}`}>
          <div className="text-sm font-semibold">Update status · {ticketId}</div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="New ticket status">
            {(["Open", "Pending", "Closed"] as const).map((value) => (
              <Button key={value} type="button" size="sm" variant={nextStatus === value ? "default" : "outline"}
                aria-pressed={nextStatus === value} disabled={saving} onClick={() => setNextStatus(value)}>
                {value}
              </Button>
            ))}
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {isClosing ? (
            <CloseTicketForm open={open} ticketId={ticketId} note={note} onNoteChange={setNote}
              isSaving={saving} onClose={() => setOpen(false)} onConfirm={confirmClose} showHeader={false} />
          ) : (
            <>
              <Textarea aria-label="Reason for status change" placeholder="Add an internal note (required)"
                className="min-h-36 resize-y" value={note} onChange={(event) => setNote(event.target.value)} disabled={saving} />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" size="sm" disabled={saving} onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="button" size="sm" disabled={saving || disabled || nextStatus === status || !note.trim()} onClick={() => void confirm()}>
                  {saving && <LoaderCircle className="mr-2 h-3 w-3 animate-spin" />}
                  {saving ? "Saving..." : "Confirm change"}
                </Button>
              </div>
            </>
          )}
        </PopoverContent>
      </Popover>
    </span>
  );
}
