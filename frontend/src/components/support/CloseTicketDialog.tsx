import { useEffect, useState } from "react";
import { CheckCircle2, ImagePlus, LoaderCircle, Mail, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

export interface ClosureNotificationInput {
  send: boolean;
  subject: string;
  message: string;
  image?: File;
}

export const MAX_CLOSURE_IMAGE_BYTES = 3 * 1024 * 1024;
const CLOSURE_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

interface ClosureEmailDraft {
  available: boolean;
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
}: {
  open: boolean;
  ticketId: string;
  note: string;
  onNoteChange: (value: string) => void;
  isSaving: boolean;
  onClose: () => void;
  onConfirm: (notification: ClosureNotificationInput) => Promise<boolean>;
  showHeader?: boolean;
}) {
  const [sendEmail, setSendEmail] = useState(false);
  const [draft, setDraft] = useState<ClosureEmailDraft | null>(null);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [isLoadingDraft, setIsLoadingDraft] = useState(false);
  const [draftError, setDraftError] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [imageError, setImageError] = useState("");
  const trimmedNote = note.trim();

  useEffect(() => {
    if (!open) return;
    setSendEmail(false);
    setDraft(null);
    setSubject("");
    setMessage("");
    setDraftError("");
    setImage(null);
    setImageError("");
  }, [open, ticketId]);

  useEffect(() => {
    if (!image) {
      setImagePreview("");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImagePreview(typeof reader.result === "string" ? reader.result : "");
    reader.readAsDataURL(image);
    return () => reader.abort();
  }, [image]);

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

  async function confirm() {
    if (!trimmedNote || !emailReady || imageError) return;
    const didClose = await onConfirm({ send: sendEmail, subject: subject.trim(), message: message.trim(), ...(image ? { image } : {}) });
    if (didClose) onClose();
  }

  function selectImage(file: File | null) {
    if (!file) return;
    setImage(null);
    if (!CLOSURE_IMAGE_TYPES.includes(file.type)) {
      setImageError("Choose a PNG, JPEG, WebP, or GIF image.");
      return;
    }
    if (!file.size || file.size >= MAX_CLOSURE_IMAGE_BYTES) {
      setImageError("Choose an image smaller than 3 MB.");
      return;
    }
    setImage(file);
    setImageError("");
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {showHeader ? <DialogHeader className="shrink-0 border-b px-5 py-5 pr-12 sm:px-6">
          <DialogTitle>Close Ticket {ticketId}</DialogTitle>
          <DialogDescription>Record the internal reason, then choose whether the requester should receive an email.</DialogDescription>
      </DialogHeader> : null}

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="space-y-2">
            <Label htmlFor={`close-note-${ticketId}`}>Internal note *</Label>
            <Textarea id={`close-note-${ticketId}`} className="min-h-36 resize-y" value={note} onChange={(event) => onNoteChange(event.target.value)}
              placeholder="Add the internal reason for closing this ticket..." disabled={isSaving} />
            <p className="text-xs text-muted-foreground">Visible to support staff only. It is never copied into the email.</p>
          </div>

          <div className="space-y-2 rounded-2xl border p-4">
            <Label htmlFor={`close-image-${ticketId}`}>Closure evidence image (optional)</Label>
            <div className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
              <div className="flex flex-wrap items-center gap-3">
                <input id={`close-image-${ticketId}`} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="peer sr-only" disabled={isSaving} aria-describedby={`close-image-help-${ticketId}`} onChange={(event) => { selectImage(event.target.files?.[0] || null); event.target.value = ""; }} />
                <label htmlFor={`close-image-${ticketId}`} className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-disabled:cursor-not-allowed peer-disabled:opacity-50">
                  <ImagePlus className="h-4 w-4" /> {image ? "Change image" : "Choose image"}
                </label>
                <span role="status" aria-live="polite" className={image ? "flex items-center gap-2 text-sm font-semibold text-emerald-700" : "text-sm text-muted-foreground"}>
                  {image ? <><CheckCircle2 className="h-4 w-4" /> Image selected</> : "No image selected"}
                </span>
              </div>
              <p id={`close-image-help-${ticketId}`} className="text-xs text-muted-foreground">PNG, JPEG, WebP, or GIF. Smaller than 3 MB. Saved on the ticket for support staff. Also attached to the closure email if you send one.</p>
              {imageError ? <p role="alert" className="text-sm text-destructive">{imageError}</p> : null}
              {image ? <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-background p-3">
                {imagePreview ? <img src={imagePreview} alt="Selected closure evidence preview" className="h-16 w-16 rounded object-cover" /> : <ImagePlus className="h-8 w-8 text-muted-foreground" />}
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{image.name}</p><p className="text-xs text-muted-foreground">Ready to save as closure evidence{sendEmail ? " and attach to the email" : ""}</p></div>
                <Button type="button" variant="ghost" size="sm" onClick={() => { setImage(null); setImageError(""); }} disabled={isSaving} aria-label="Remove image">Remove</Button>
              </div> : null}
            </div>
          </div>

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
                        <div className="space-y-3 bg-white p-5"><div className="text-sm"><span className="font-semibold">Subject:</span> {subject}</div><div className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{message}</div>{image ? <div className="text-sm"><span className="font-semibold">Attachment:</span> {image.name}</div> : null}<div className="rounded-xl border bg-slate-50 p-3 text-xs text-muted-foreground">Ticket details and the Kent Business College footer are added automatically.</div></div>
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
          <Button type="button" variant="destructive" onClick={() => void confirm()} disabled={isSaving || !trimmedNote || !emailReady || Boolean(imageError)}>
            {isSaving ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <X className="mr-2 h-4 w-4" />}
            {sendEmail ? "Close ticket & queue email" : "Close ticket without email"}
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
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ticketId: string;
  note: string;
  onNoteChange: (value: string) => void;
  isSaving: boolean;
  onConfirm: (notification: ClosureNotificationInput) => Promise<boolean>;
}) {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !isSaving && onOpenChange(nextOpen)}>
      <DialogContent className="flex max-h-[92dvh] w-[calc(100vw-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl">
        <CloseTicketForm open={open} ticketId={ticketId} note={note} onNoteChange={onNoteChange}
          isSaving={isSaving} onClose={() => onOpenChange(false)} onConfirm={onConfirm} />
      </DialogContent>
    </Dialog>
  );
}
