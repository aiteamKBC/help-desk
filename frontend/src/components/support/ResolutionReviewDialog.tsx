import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ClosureEvidencePicker } from "@/components/support/ClosureEvidencePicker";
import { MAX_CLOSURE_EVIDENCE_IMAGE_MB, meetsClosureEvidenceRequirement } from "@/lib/closureEvidence";

export function ResolutionReviewDialog({ ticketId, action, onClose, onConfirm }: {
  ticketId: string;
  action: "request" | "return";
  onClose: () => void;
  onConfirm: (note: string, images: File[]) => Promise<void>;
}) {
  const [note, setNote] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const markingFixed = action === "request";
  const actionLabel = markingFixed ? "Mark as fixed" : "Reject fix";
  const canConfirm = markingFixed ? meetsClosureEvidenceRequirement(note, images) : Boolean(note.trim());

  async function confirm() {
    if (saving || !canConfirm) return;
    setSaving(true);
    setError("");
    try {
      await onConfirm(note.trim(), images);
      onClose();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not update the review.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{actionLabel} · {ticketId}</DialogTitle>
          <DialogDescription>
            {markingFixed ? "Send the ticket to the reviewer. Add an evidence image or describe the fix in at least 50 characters." : "The ticket will show Needs rework. Explain what still needs to be fixed."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="resolution-review-note">{markingFixed ? "Fix note" : "Rejection reason"}</Label>
          <Textarea id="resolution-review-note" rows={4} maxLength={5000} value={note} disabled={saving} required={!markingFixed}
            onChange={(event) => setNote(event.target.value)} />
        </div>
        {markingFixed && (
          <ClosureEvidencePicker files={images} onChange={setImages} label="Fix evidence images (optional)" disabled={saving}
            maxImageMb={MAX_CLOSURE_EVIDENCE_IMAGE_MB} />
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <Button type="button" variant="outline" disabled={saving} onClick={onClose}>Cancel</Button>
          <Button type="button" variant={markingFixed ? "default" : "destructive"} disabled={saving || !canConfirm} onClick={() => void confirm()}>
            {saving && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
            {actionLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
