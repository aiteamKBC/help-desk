import { useEffect, useRef, useState } from "react";
import { ImagePlus, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { closureImageAccept, validateClosureEvidenceImages } from "@/lib/closureEvidence";

interface ClosureHistoryItem {
  id: number;
  eventType: string;
  actorLabel: string | null;
  payload: Record<string, unknown>;
  createdAt: string;
}

interface ClosureTicketDetail {
  ticket: {
    id: string;
    status: string;
    statusReason: string;
    closedAt: string | null;
    isArchived?: boolean;
    resolvedBy?: { name?: string; resolvedAt?: string };
  };
  history: ClosureHistoryItem[];
  attachments?: Array<{
    id: number;
    name: string;
    mimeType: string | null;
    storageUrl: string | null;
    metadata: Record<string, unknown>;
  }>;
}

function textValue(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function formatDate(value: string) {
  return new Date(value).toLocaleString([], {
    year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

function getClosureDetails(detail: ClosureTicketDetail) {
  const history = [...detail.history].sort((a, b) => b.id - a.id);
  const closeIndex = history.findIndex((item) => item.eventType === "status_changed" && item.payload.to === "Closed");
  const closeEvent = closeIndex >= 0 ? history[closeIndex] : null;
  const nearbyEvents = closeEvent ? history.slice(0, closeIndex).reverse() : [];
  const closeTime = closeEvent ? new Date(closeEvent.createdAt).getTime() : 0;
  const matchesClosure = (item: ClosureHistoryItem) => (
    item.eventType !== "status_changed"
    && item.actorLabel === closeEvent?.actorLabel
    && new Date(item.createdAt).getTime() - closeTime <= 60_000
    && new Date(item.createdAt).getTime() >= closeTime
  );
  const closeEvents = nearbyEvents.filter(matchesClosure);
  const noteEvent = closeEvents.find((item) => item.eventType === "internal_note");
  const reasonEvent = closeEvents.find((item) => item.eventType === "status_reason_changed");
  const emailEvent = closeEvents.find((item) => item.eventType === "closure_email_requested" || item.eventType === "closure_email_skipped");

  return {
    closedBy: textValue(detail.ticket.resolvedBy?.name) || textValue(closeEvent?.actorLabel) || "Unknown",
    closedAt: detail.ticket.closedAt || detail.ticket.resolvedBy?.resolvedAt || closeEvent?.createdAt || "",
    reason: textValue(reasonEvent?.payload.to) || detail.ticket.statusReason || "No reason recorded",
    note: textValue(noteEvent?.payload.note),
    email: emailEvent?.eventType === "closure_email_requested" ? "Closure email queued" : emailEvent ? "No closure email requested" : "No closure email record",
    emailSubject: emailEvent?.eventType === "closure_email_requested" ? textValue(emailEvent.payload.subject) : "",
    emailMessage: emailEvent?.eventType === "closure_email_requested" ? textValue(emailEvent.payload.message) : "",
  };
}

export function TicketClosureDetailsDialog({ ticketId, onClose, loadTicket, onViewActivity, onAddEvidence }: {
  ticketId: string;
  onClose: () => void;
  loadTicket: (ticketId: string) => Promise<ClosureTicketDetail>;
  onViewActivity: (ticketId: string) => void;
  onAddEvidence?: (ticketId: string, images: File[], note: string) => Promise<ClosureTicketDetail>;
}) {
  const [detail, setDetail] = useState<ClosureTicketDetail | null>(null);
  const [error, setError] = useState("");
  const [addingEvidence, setAddingEvidence] = useState(false);
  const [images, setImages] = useState<File[]>([]);
  const [note, setNote] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const loadTicketRef = useRef(loadTicket);
  loadTicketRef.current = loadTicket;

  useEffect(() => {
    let cancelled = false;
    loadTicketRef.current(ticketId).then((result) => {
      if (!cancelled) setDetail(result);
    }).catch((loadError) => {
      if (!cancelled) setError(loadError instanceof Error ? loadError.message : "Could not load closure details.");
    });
    return () => { cancelled = true; };
  }, [ticketId]);

  const closure = detail?.ticket.status === "Closed" ? getClosureDetails(detail) : null;
  const closureEvidence = detail?.attachments?.filter((attachment) => {
    const source = textValue(attachment.metadata?.source).toLowerCase();
    return source === "closure_evidence" || source === "closure_email";
  }) || [];

  function resetEvidenceForm() {
    setAddingEvidence(false);
    setImages([]);
    setNote("");
    setSaveError("");
  }

  async function saveEvidence() {
    if (!onAddEvidence || saving || !images.length) return;
    setSaving(true);
    setSaveError("");
    try {
      setDetail(await onAddEvidence(ticketId, images, note.trim()));
      resetEvidenceForm();
    } catch (saveFailure) {
      setSaveError(saveFailure instanceof Error ? saveFailure.message : "Could not save closure evidence.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="max-h-[90vh] w-[calc(100vw-2rem)] overflow-y-auto sm:max-w-2xl" onClick={(event) => event.stopPropagation()}>
        <DialogHeader>
          <DialogTitle>Ticket resolution · {ticketId}</DialogTitle>
          <DialogDescription>Review the support reply and the evidence recorded for this ticket.</DialogDescription>
        </DialogHeader>
        {!detail && !error ? <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground"><LoaderCircle className="h-4 w-4 animate-spin" /> Loading closure details...</div> : null}
        {error ? <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{error}</p> : null}
        {detail && !closure ? <p className="text-sm text-muted-foreground">This ticket is no longer closed.</p> : null}
        {closure ? (
          <div className="space-y-4 text-sm">
            {closure.emailMessage ? (
              <section className="space-y-3 rounded-xl border border-primary/25 bg-primary/5 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <h3 className="text-base font-semibold">Reply to requester</h3>
                  <span className="text-xs font-medium text-muted-foreground">{closure.email}</span>
                </div>
                {closure.emailSubject ? <div className="break-words font-medium">{closure.emailSubject}</div> : null}
                <p className="whitespace-pre-wrap break-words leading-6">{closure.emailMessage}</p>
              </section>
            ) : null}
            <section className="rounded-xl border bg-secondary/25 p-4">
              <h3 className="text-base font-semibold">Resolution evidence{closureEvidence.length ? ` (${closureEvidence.length})` : ""}</h3>
              {closureEvidence.length ? (
                <div className="mt-3 space-y-3">
                  {closureEvidence.map((attachment) => (
                    <div key={attachment.id} className="space-y-2 rounded-lg border bg-background p-3">
                      {textValue(attachment.metadata?.note) ? (
                        <p className="whitespace-pre-wrap break-words leading-6">{textValue(attachment.metadata.note)}</p>
                      ) : null}
                      {(attachment.mimeType || "").startsWith("image/") && attachment.storageUrl ? (
                        <div className="flex min-h-36 items-center justify-center overflow-hidden rounded-lg border bg-secondary/20">
                          <img src={attachment.storageUrl} alt={attachment.name} className="max-h-80 w-full object-contain" />
                        </div>
                      ) : null}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="min-w-0 break-all font-medium" title={attachment.name}>{attachment.name}</span>
                        {attachment.storageUrl ? <a href={attachment.storageUrl} target="_blank" rel="noopener noreferrer" className="shrink-0 font-medium text-primary underline">Open full size</a> : null}
                      </div>
                    </div>
                  ))}
                </div>
              ) : <div className="mt-1 text-muted-foreground">No closure evidence attached.</div>}
              {onAddEvidence && !detail?.ticket.isArchived && (
                addingEvidence ? (
                  <form className="mt-4 space-y-3 border-t pt-4" onSubmit={(event) => {
                    event.preventDefault();
                    void saveEvidence();
                  }}>
                    <div className="space-y-1">
                      <Label htmlFor="closed-ticket-evidence-images">Evidence images</Label>
                      <Input id="closed-ticket-evidence-images" type="file" accept={closureImageAccept} multiple disabled={saving}
                        aria-describedby="closed-ticket-evidence-help" onChange={(event) => {
                          const files = Array.from(event.target.files || []);
                          const validationError = validateClosureEvidenceImages(files);
                          setSaveError(validationError);
                          setImages(validationError ? [] : files);
                          if (validationError) event.target.value = "";
                        }} />
                      <p id="closed-ticket-evidence-help" className="text-xs text-muted-foreground">
                        Up to 5 PNG, JPEG, WebP, or GIF images per upload. Each under 3 MB, 10 MB total.
                      </p>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="closed-ticket-evidence-note">Internal evidence note (optional)</Label>
                      <Textarea id="closed-ticket-evidence-note" value={note} maxLength={5000} disabled={saving}
                        onChange={(event) => setNote(event.target.value)} placeholder="Describe what was fixed or verified." />
                    </div>
                    {saveError ? <p role="alert" className="text-destructive">{saveError}</p> : null}
                    <div className="flex flex-wrap gap-2">
                      <Button type="submit" size="sm" disabled={saving || !images.length}>{saving ? "Saving evidence…" : "Save evidence"}</Button>
                      <Button type="button" size="sm" variant="ghost" disabled={saving} onClick={resetEvidenceForm}>Cancel</Button>
                    </div>
                  </form>
                ) : (
                  <Button type="button" size="sm" variant="outline" className="mt-3 gap-2" onClick={() => setAddingEvidence(true)}>
                    <ImagePlus className="h-4 w-4" /> Add closure evidence
                  </Button>
                )
              )}
            </section>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border bg-secondary/25 p-3"><div className="text-xs text-muted-foreground">Closed by</div><div className="mt-1 font-medium">{closure.closedBy}</div></div>
              <div className="rounded-xl border bg-secondary/25 p-3"><div className="text-xs text-muted-foreground">Closed at</div><div className="mt-1 font-medium">{closure.closedAt ? formatDate(closure.closedAt) : "Unknown"}</div></div>
            </div>
            <div className="rounded-xl border bg-secondary/25 p-3"><div className="text-xs text-muted-foreground">Status reason</div><div className="mt-1 font-medium">{closure.reason}</div></div>
            <div className="rounded-xl border bg-secondary/25 p-3"><div className="text-xs text-muted-foreground">Internal closing note</div><div className="mt-2 whitespace-pre-wrap break-words leading-6">{closure.note || "No closing note recorded."}</div></div>
            {!closure.emailMessage ? <p className="text-xs text-muted-foreground">{closure.email}</p> : null}
          </div>
        ) : null}
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" disabled={saving} onClick={onClose}>Close</Button>
          {detail ? <Button type="button" disabled={saving} onClick={() => { onClose(); onViewActivity(ticketId); }}>View full activity</Button> : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
