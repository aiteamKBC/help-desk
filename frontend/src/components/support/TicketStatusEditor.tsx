import { useRef, useState } from "react";
import { ChevronDown, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/support/StatusBadge";
import { CloseTicketForm, type ClosureNotificationInput } from "@/components/support/CloseTicketDialog";
import { ClosureEvidencePicker } from "@/components/support/ClosureEvidencePicker";

type TicketStatus = "Open" | "Pending" | "Closed";

export function TicketStatusEditor({ ticketId, status, label, disabled, onConfirm, onSaveEvidence, pendingReviewerName, onMarkFixed, onViewReview }: {
  ticketId: string;
  status: TicketStatus;
  label: string;
  disabled: boolean;
  onConfirm: (status: TicketStatus, note: string, closureNotification?: ClosureNotificationInput) => Promise<void>;
  onSaveEvidence?: (images: File[], note: string) => Promise<void>;
  pendingReviewerName?: string;
  onMarkFixed?: () => void;
  onViewReview?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [nextStatus, setNextStatus] = useState(status);
  const [note, setNote] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const isClosing = nextStatus === "Closed" && status !== "Closed";
  const canChangeStatus = !disabled && !pendingReviewerName;
  const canOpen = !disabled || Boolean(onMarkFixed || onViewReview);
  const canSaveEvidence = canChangeStatus && Boolean(onSaveEvidence) && status !== "Closed" && nextStatus === status;

  async function confirm() {
    if (inFlight.current || disabled || nextStatus === "Closed") return;
    if (canSaveEvidence ? !images.length && !note.trim() : nextStatus === status || !note.trim()) return;
    inFlight.current = true;
    setSaving(true);
    setError("");
    try {
      if (canSaveEvidence && onSaveEvidence) {
        await onSaveEvidence(images, note.trim());
      } else {
        await onConfirm(nextStatus, note.trim());
      }
      setOpen(false);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not update the ticket. Please try again.");
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  async function confirmClose(closureNotification: ClosureNotificationInput) {
    if (inFlight.current || disabled || !isClosing || pendingReviewerName) return false;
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
          setImages([]);
          setError("");
        }
        setOpen(value);
      }}>
        <DialogTrigger asChild>
          <button type="button" disabled={!canOpen} aria-label={`${disabled && canOpen ? "Fix actions" : "Change status"} for ${ticketId}`}
            className="inline-flex items-center gap-1 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-default">
            <StatusBadge status={status} label={label} />
            {canOpen && <ChevronDown className="h-3 w-3 text-muted-foreground" />}
          </button>
        </DialogTrigger>
        <DialogContent className="flex max-h-[92dvh] w-[calc(100vw-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl" showCloseButton={!saving}>
          <div className="shrink-0 space-y-4 border-b px-5 py-5 pr-12 sm:px-6">
            <DialogHeader>
              <DialogTitle>Update status · {ticketId}</DialogTitle>
              <DialogDescription>
                {pendingReviewerName ? `Fixed · Awaiting review by ${pendingReviewerName}` : disabled ? "Mark the ticket fixed to send it for review." : onSaveEvidence && status !== "Closed" ? "Change the status or save an internal note or evidence." : "Choose a status and record an internal note."}
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-wrap gap-2" role="group" aria-label="New ticket status">
              {onMarkFixed && (
                <Button type="button" size="sm" disabled={saving} onClick={() => { setOpen(false); onMarkFixed(); }}>Mark as fixed</Button>
              )}
              {onViewReview && (
                <Button type="button" size="sm" onClick={() => { setOpen(false); onViewReview(); }}>View fix</Button>
              )}
              {canChangeStatus && (["Open", "Pending", "Closed"] as const).map((value) => (
                <Button key={value} type="button" size="sm" variant={nextStatus === value ? "default" : "outline"}
                  aria-pressed={nextStatus === value} disabled={saving} onClick={() => {
                    setNextStatus(value);
                    setError("");
                  }}>
                  {status === "Closed" && value === "Open" ? "Reopen" : value}
                </Button>
              ))}
            </div>
          </div>
          {error && <p role="alert" className="mx-5 mt-4 text-sm text-destructive sm:mx-6">{error}</p>}
          {isClosing ? (
            <CloseTicketForm open={open} ticketId={ticketId} note={note} onNoteChange={setNote}
              isSaving={saving} onClose={() => setOpen(false)} onConfirm={confirmClose} showHeader={false} />
          ) : canChangeStatus ? (
            <>
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
                <Textarea aria-label={canSaveEvidence ? "Internal note" : "Reason for status change"}
                  placeholder={canSaveEvidence ? "Describe what you fixed or verified (optional)" : "Add an internal note (required)"}
                  className="min-h-36 resize-y" value={note} maxLength={canSaveEvidence ? 5000 : undefined}
                  onChange={(event) => setNote(event.target.value)} disabled={saving} />
                {canSaveEvidence && (
                  <ClosureEvidencePicker files={images} onChange={setImages} label="Progress evidence images"
                    dropZoneLabel="Progress evidence image drop zone" disabled={saving || disabled} />
                )}
              </div>
              <div className="flex shrink-0 justify-end gap-2 border-t px-5 py-4 sm:px-6">
                <Button type="button" variant="outline" size="sm" disabled={saving} onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="button" size="sm"
                  disabled={saving || disabled || (canSaveEvidence ? !images.length && !note.trim() : nextStatus === status || !note.trim())}
                  onClick={() => void confirm()}>
                  {saving && <LoaderCircle className="mr-2 h-3 w-3 animate-spin" />}
                  {saving ? "Saving..." : canSaveEvidence ? (note.trim() && !images.length ? "Save note" : "Save evidence") : "Confirm change"}
                </Button>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </span>
  );
}
