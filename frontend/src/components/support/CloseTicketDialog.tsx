import { useEffect, useRef, useState, type DragEvent } from "react";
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
  images?: File[];
}

export const MAX_CLOSURE_IMAGE_BYTES = 3 * 1024 * 1024;
export const MAX_CLOSURE_IMAGES = 5;
export const MAX_CLOSURE_IMAGES_TOTAL_BYTES = 10 * 1024 * 1024;
const CLOSURE_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

interface SelectedClosureImage {
  id: number;
  file: File;
  preview: string;
}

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
  const [images, setImages] = useState<SelectedClosureImage[]>([]);
  const [previewImageId, setPreviewImageId] = useState<number | null>(null);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [imageError, setImageError] = useState("");
  const nextImageId = useRef(0);
  const previewReaders = useRef(new Map<number, FileReader>());
  const trimmedNote = note.trim();
  const selectedPreview = images.find((image) => image.id === previewImageId);

  useEffect(() => {
    const readers = previewReaders.current;
    return () => {
      readers.forEach((reader) => { if (reader.readyState === FileReader.LOADING) reader.abort(); });
      readers.clear();
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    setSendEmail(false);
    setDraft(null);
    setSubject("");
    setMessage("");
    setDraftError("");
    previewReaders.current.forEach((reader) => { if (reader.readyState === FileReader.LOADING) reader.abort(); });
    previewReaders.current.clear();
    setImages([]);
    setPreviewImageId(null);
    setIsDraggingImage(false);
    setImageError("");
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

  async function confirm() {
    if (!trimmedNote || !emailReady) return;
    const didClose = await onConfirm({ send: sendEmail, subject: subject.trim(), message: message.trim(), ...(images.length ? { images: images.map((image) => image.file) } : {}) });
    if (didClose) onClose();
  }

  function addImages(files: File[]) {
    if (!files.length || isSaving) return;
    if (images.length + files.length > MAX_CLOSURE_IMAGES) {
      setImageError(`Choose up to ${MAX_CLOSURE_IMAGES} images.`);
      return;
    }
    if (files.some((file) => !CLOSURE_IMAGE_TYPES.includes(file.type))) {
      setImageError("Choose PNG, JPEG, WebP, or GIF images only.");
      return;
    }
    if (files.some((file) => !file.size || file.size >= MAX_CLOSURE_IMAGE_BYTES)) {
      setImageError("Each image must be smaller than 3 MB.");
      return;
    }
    if ([...images.map((image) => image.file), ...files].reduce((sum, file) => sum + file.size, 0) > MAX_CLOSURE_IMAGES_TOTAL_BYTES) {
      setImageError("Images must be 10 MB or less in total.");
      return;
    }

    const added = files.map((file) => ({ id: ++nextImageId.current, file, preview: "" }));
    setImages((current) => [...current, ...added]);
    setImageError("");
    added.forEach((image) => {
      const reader = new FileReader();
      previewReaders.current.set(image.id, reader);
      reader.onload = () => {
        const preview = typeof reader.result === "string" ? reader.result : "";
        setImages((current) => current.map((item) => item.id === image.id ? { ...item, preview } : item));
        previewReaders.current.delete(image.id);
      };
      reader.onerror = () => previewReaders.current.delete(image.id);
      reader.readAsDataURL(image.file);
    });
  }

  function removeImage(id: number) {
    const reader = previewReaders.current.get(id);
    if (reader?.readyState === FileReader.LOADING) reader.abort();
    previewReaders.current.delete(id);
    setImages((current) => current.filter((image) => image.id !== id));
    if (previewImageId === id) setPreviewImageId(null);
    setImageError("");
  }

  function dropImages(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDraggingImage(false);
    addImages(Array.from(event.dataTransfer.files));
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
            <Label htmlFor={`close-image-${ticketId}`}>Closure evidence images (optional)</Label>
            <div
              role="group"
              aria-label="Closure image drop zone"
              onDragEnter={(event) => { event.preventDefault(); setIsDraggingImage(true); }}
              onDragOver={(event) => { event.preventDefault(); setIsDraggingImage(true); }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDraggingImage(false);
              }}
              onDrop={dropImages}
              className={`space-y-3 rounded-xl border-2 border-dashed p-4 transition-colors ${isDraggingImage ? "border-primary bg-primary/10" : "border-primary/30 bg-primary/5"}`}
            >
              <div className="flex flex-wrap items-center gap-3">
                <input id={`close-image-${ticketId}`} type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple className="peer sr-only" disabled={isSaving} aria-describedby={`close-image-help-${ticketId}`} onChange={(event) => { addImages(Array.from(event.target.files || [])); event.target.value = ""; }} />
                <label htmlFor={`close-image-${ticketId}`} className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-disabled:cursor-not-allowed peer-disabled:opacity-50">
                  <ImagePlus className="h-4 w-4" /> Choose images
                </label>
                <span role="status" aria-live="polite" className={images.length ? "flex items-center gap-2 text-sm font-semibold text-emerald-700" : "text-sm text-muted-foreground"}>
                  {images.length ? <><CheckCircle2 className="h-4 w-4" /> {images.length} {images.length === 1 ? "image" : "images"} selected</> : "Drop images here or choose files"}
                </span>
              </div>
              <p id={`close-image-help-${ticketId}`} className="text-xs text-muted-foreground">Up to 5 PNG, JPEG, WebP, or GIF images. Each under 3 MB; 10 MB total. Saved on the ticket and attached to the email if you send one.</p>
              {imageError ? <p role="alert" className="text-sm text-destructive">{imageError}</p> : null}
            </div>
            {images.length ? (
              <div className="space-y-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  {images.map((image) => (
                    <div key={image.id} className="flex min-w-0 items-center gap-2 rounded-xl border bg-background p-2">
                      <button type="button" onClick={() => setPreviewImageId(image.id)} disabled={!image.preview || isSaving}
                        aria-label={`Preview ${image.file.name}`} className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-secondary/40 disabled:cursor-wait">
                        {image.preview ? <img src={image.preview} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="m-auto h-6 w-6 text-muted-foreground" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold" title={image.file.name}>{image.file.name}</div>
                        <div className="text-[11px] text-muted-foreground">{image.file.size >= 1024 * 1024 ? `${(image.file.size / (1024 * 1024)).toFixed(1)} MB` : `${Math.ceil(image.file.size / 1024)} KB`}</div>
                      </div>
                      <Button type="button" variant="ghost" size="sm" onClick={() => removeImage(image.id)} disabled={isSaving}
                        aria-label={`Remove ${image.file.name}`} className="shrink-0 px-2">Remove</Button>
                    </div>
                  ))}
                </div>
                {selectedPreview?.preview ? (
                  <div className="rounded-xl border bg-secondary/20 p-3">
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <span className="min-w-0 truncate text-sm font-semibold" title={selectedPreview.file.name}>{selectedPreview.file.name}</span>
                      <Button type="button" variant="ghost" size="sm" onClick={() => setPreviewImageId(null)} aria-label="Close image preview">Close preview</Button>
                    </div>
                    <img src={selectedPreview.preview} alt={`Preview of ${selectedPreview.file.name}`} className="max-h-72 w-full rounded-lg object-contain" />
                  </div>
                ) : null}
              </div>
            ) : null}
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
                        <div className="space-y-3 bg-white p-5"><div className="text-sm"><span className="font-semibold">Subject:</span> {subject}</div><div className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{message}</div>{images.length ? <div className="text-sm"><span className="font-semibold">Attachments:</span> {images.map((image) => image.file.name).join(", ")}</div> : null}<div className="rounded-xl border bg-slate-50 p-3 text-xs text-muted-foreground">Ticket details and the Kent Business College footer are added automatically.</div></div>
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
          <Button type="button" variant="destructive" onClick={() => void confirm()} disabled={isSaving || !trimmedNote || !emailReady}>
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
