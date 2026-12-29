import { useEffect, useState } from "react";
import { LoaderCircle, Mail, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ClosureEvidencePicker } from "@/components/support/ClosureEvidencePicker";
import { closureEvidenceRequirement, getClosureNoteLength, MAX_CLOSURE_EVIDENCE_IMAGE_MB, MAX_DEFAULT_EVIDENCE_IMAGE_MB, meetsClosureEvidenceRequirement, MIN_CLOSURE_NOTE_LENGTH, validateClosureEvidenceImages } from "@/lib/closureEvidence";

export interface ClosureNotificationInput {
  send: boolean;
  subject: string;
  message: string;
  images?: File[];
}

interface ClosureEmailDraft {
  available: boolean;
  maxImageMb?: number;
  recipients: Array<{ type: string; name: string; email: string }>;
  subject: string;
  message: string;
  previewHtml: string;
}

export function CloseTicketForm({
  open,
  ticketId,
  note,
  onNoteChange,
  isSaving,
  onClose,
  onConfirm,
  showHeader = true,
  approvingReview = false,
}: {
  open: boolean;
  ticketId: string;
  note: string;
  onNoteChange: (value: string) => void;
  isSaving: boolean;
  onClose: () => void;
  onConfirm: (notification: ClosureNotificationInput) => Promise<boolean>;
  showHeader?: boolean;
  approvingReview?: boolean;
}) {
  const [sendEmail, setSendEmail] = useState(false);
  const [draft, setDraft] = useState<ClosureEmailDraft | null>(null);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [isLoadingDraft, setIsLoadingDraft] = useState(false);
  const [draftError, setDraftError] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const trimmedNote = note.trim();

  useEffect(() => {
    if (!open) return;
    setSendEmail(false);
    setDraft(null);
    setSubject("");
    setMessage("");
    setDraftError("");
    setImages([]);
  }, [open, ticketId]);

  useEffect(() => {
    if (!open || !sendEmail) return;
    let cancelled = false;
    setIsLoadingDraft(true);
    setDraftError("");
    fetch(`/api/admin/tickets/${encodeURIComponent(ticketId)}/closure-email-draft`, { credentials: "same-origin" })
      .then(async (response) => {
        const payload = await response.json().catch(() => null) as (ClosureEmailDraft & { message?: string }) | null;
        if (!response.ok || !payload) throw new Error(payload?.message || "Could not prepare the closure email.");
        if (cancelled) return;
        setDraft(payload);
        setSubject(payload.subject || "");
        setMessage(payload.message || "");
        if (!payload.available) setDraftError("This ticket has no valid notification recipient.");
      })
      .catch((error) => !cancelled && setDraftError(error instanceof Error ? error.message : "Could not prepare the closure email."))
      .finally(() => !cancelled && setIsLoadingDraft(false));
    return () => { cancelled = true; };
  }, [open, sendEmail, ticketId]);

  const emailReady = !sendEmail || Boolean(draft?.available && subject.trim() && message.trim());
  const maxImageMb = sendEmail && draft ? (draft.maxImageMb ?? MAX_DEFAULT_EVIDENCE_IMAGE_MB) : MAX_CLOSURE_EVIDENCE_IMAGE_MB;
  const canClose = (approvingReview || meetsClosureEvidenceRequirement(trimmedNote, images)) && emailReady && !validateClosureEvidenceImages(images, maxImageMb);
  const closeLabel = approvingReview ? "Approve & close" : "Close ticket";

  async function confirm() {
    if (isSaving || !canClose) return;
    const didClose = await onConfirm({ send: sendEmail, subject: subject.trim(), message: message.trim(), ...(images.length ? { images } : {}) });
    if (didClose) onClose();
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {showHeader ? <DialogHeader className="shrink-0 border-b px-5 py-5 pr-12 sm:px-6">
          <DialogTitle>{approvingReview ? "Approve and close" : "Close Ticket"} {ticketId}</DialogTitle>
          <DialogDescription>{approvingReview ? "Confirm the fix and choose whether to email the requester." : "Record the internal reason, then choose whether the requester should receive an email."}</DialogDescription>
      </DialogHeader> : null}

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-3">
              <Label htmlFor={`close-note-${ticketId}`}>Internal note</Label>
              <span id={`close-note-count-${ticketId}`} className="text-xs tabular-nums text-muted-foreground">
                {approvingReview ? "Optional" : `${getClosureNoteLength(note)} / ${MIN_CLOSURE_NOTE_LENGTH} characters${images.length ? " (optional)" : " minimum"}`}
              </span>
            </div>
            <Textarea id={`close-note-${ticketId}`} className="min-h-36 resize-y" value={note} onChange={(event) => onNoteChange(event.target.value)}
              placeholder="Describe what you fixed or verified..." disabled={isSaving}
              aria-describedby={`close-evidence-requirement-${ticketId} close-note-count-${ticketId}`} />
            <p id={`close-evidence-requirement-${ticketId}`} className="text-sm font-medium">{approvingReview ? "The fix submitted for review is already recorded on this ticket." : closureEvidenceRequirement}</p>
            <p className="text-xs text-muted-foreground">Visible to support staff only. It is never copied into the email.</p>
          </div>

          {open ? (
            <div className="rounded-2xl border p-4">
              <ClosureEvidencePicker key={ticketId} files={images} onChange={setImages}
                label="Closure evidence images (optional)" disabled={isSaving} maxImageMb={maxImageMb}>
                <p className="text-xs text-muted-foreground">Selected images are saved on the ticket and included if you send a closure email.</p>
              </ClosureEvidencePicker>
            </div>
          ) : null}

          <div className="rounded-2xl border p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 font-semibold"><Mail className="h-4 w-4" /> Send closure email</div>
                <p className="mt-1 text-xs text-muted-foreground">Off by default. No email is sent unless you turn this on.</p>
              </div>
              <Switch checked={sendEmail} onCheckedChange={setSendEmail} disabled={isSaving} aria-label="Send closure email" />
            </div>

            {sendEmail ? (
              <div className="mt-4 space-y-4 border-t pt-4">
                {isLoadingDraft ? <div className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="h-4 w-4 animate-spin" /> Preparing email...</div> : null}
                {draft?.recipients?.length ? (
                  <div>
                    <Label>To</Label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {draft.recipients.map((recipient) => <span key={`${recipient.type}-${recipient.email}`} className="rounded-full border bg-secondary/30 px-3 py-1 text-xs">{recipient.name} &lt;{recipient.email}&gt;</span>)}
                    </div>
                  </div>
                ) : null}
                {draftError ? <p className="text-sm text-destructive">{draftError}</p> : null}
                {draft?.available ? (
                  <Tabs defaultValue="edit">
                    <TabsList><TabsTrigger value="edit">Edit</TabsTrigger><TabsTrigger value="preview">Preview</TabsTrigger></TabsList>
                    <TabsContent value="edit" className="space-y-3 pt-2">
                      <div><Label htmlFor={`close-subject-${ticketId}`}>Subject</Label><Input id={`close-subject-${ticketId}`} className="mt-1" value={subject} maxLength={200} onChange={(event) => setSubject(event.target.value)} disabled={isSaving} /></div>
                      <div><Label htmlFor={`close-message-${ticketId}`}>Message to requester</Label><Textarea id={`close-message-${ticketId}`} className="mt-1 min-h-52 resize-y" value={message} maxLength={5000} onChange={(event) => setMessage(event.target.value)} disabled={isSaving} /></div>
                    </TabsContent>
                    <TabsContent value="preview" className="pt-2">
                      <div className="overflow-hidden rounded-2xl border bg-slate-50">
                        <div className="border-b bg-emerald-50 px-5 py-4"><div className="text-xs font-bold uppercase tracking-wide text-emerald-700">Resolved</div><div className="mt-1 text-xl font-bold">Ticket closed</div></div>
                        <div className="space-y-3 bg-white p-5"><div className="text-sm"><span className="font-semibold">Subject:</span> {subject}</div><div className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{message}</div>{images.length ? <div className="text-sm"><span className="font-semibold">Attachments:</span> {images.map((image) => image.name).join(", ")}</div> : null}<div className="rounded-xl border bg-slate-50 p-3 text-xs text-muted-foreground">Ticket details and the Kent Business College footer are added automatically.</div></div>
                      </div>
                    </TabsContent>
                  </Tabs>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        <DialogFooter className="shrink-0 gap-2 border-t px-5 py-4 sm:px-6">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>Cancel</Button>
          <Button type="button" variant="destructive" onClick={() => void confirm()} disabled={isSaving || !canClose}>
            {isSaving ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <X className="mr-2 h-4 w-4" />}
            {sendEmail ? `${closeLabel} & queue email` : `${closeLabel} without email`}
          </Button>
        </DialogFooter>
    </div>
  );
}

export function CloseTicketDialog({
  open,
  onOpenChange,
  ticketId,
  note,
  onNoteChange,
  isSaving,
  onConfirm,
  approvingReview,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ticketId: string;
  note: string;
  onNoteChange: (value: string) => void;
  isSaving: boolean;
  onConfirm: (notification: ClosureNotificationInput) => Promise<boolean>;
  approvingReview?: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !isSaving && onOpenChange(nextOpen)}>
      <DialogContent className="flex max-h-[92dvh] w-[calc(100vw-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl">
        <CloseTicketForm open={open} ticketId={ticketId} note={note} onNoteChange={onNoteChange}
          isSaving={isSaving} onClose={() => onOpenChange(false)} onConfirm={onConfirm} approvingReview={approvingReview} />
      </DialogContent>
    </Dialog>
  );
}
