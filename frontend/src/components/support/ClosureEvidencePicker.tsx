import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ClipboardPaste, Expand, ImagePlus, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EvidenceImagePreview } from "@/components/support/EvidenceImagePreview";
import { closureImageAccept, MAX_DEFAULT_EVIDENCE_IMAGE_MB, validateClosureEvidenceImages } from "@/lib/closureEvidence";
import { cn } from "@/lib/utils";

const clipboardImageExtensions: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

function EvidencePreviewButton({ file, disabled, onPreview }: {
  file: File;
  disabled: boolean;
  onPreview: (src: string, trigger: HTMLButtonElement) => void;
}) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    const reader = new FileReader();
    reader.onload = () => setSrc(typeof reader.result === "string" ? reader.result : "");
    reader.readAsDataURL(file);
    return () => {
      reader.onload = null;
      if (reader.readyState === FileReader.LOADING) reader.abort();
    };
  }, [file]);

  return (
    <button type="button" disabled={!src || disabled} onClick={(event) => onPreview(src, event.currentTarget)}
      aria-label={`Preview ${file.name}`} aria-haspopup="dialog"
      className="flex min-w-0 flex-1 items-center gap-2 rounded-md text-left hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50">
      <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-md bg-muted">
        {src ? <img src={src} alt="" className="size-full object-contain" /> : <ImagePlus className="size-5 text-muted-foreground" />}
      </span>
      <span className="min-w-0 flex-1 truncate text-xs font-medium" title={file.name}>{file.name}</span>
      <Expand className="mr-1 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </button>
  );
}

export function ClosureEvidencePicker({ files, onChange, label, disabled, focusOnMount, children, maxImageMb = MAX_DEFAULT_EVIDENCE_IMAGE_MB, dropZoneLabel = "Closure image drop zone" }: {
  files: File[];
  onChange: (files: File[]) => void;
  label: string;
  disabled: boolean;
  focusOnMount?: boolean;
  children?: ReactNode;
  maxImageMb?: number;
  dropZoneLabel?: string;
}) {
  const id = useId();
  const picker = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const dropZone = useRef<HTMLDivElement>(null);
  const pasteCount = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [uploadError, setUploadError] = useState<{ message: string; maxImageMb: number }>();
  const [preview, setPreview] = useState<{ file: File; src: string } | null>(null);
  const previewTrigger = useRef<HTMLButtonElement | null>(null);
  const error = validateClosureEvidenceImages(files, maxImageMb)
    || (uploadError?.maxImageMb === maxImageMb ? uploadError.message : "");

  useEffect(() => {
    if (focusOnMount) dropZone.current?.focus();
  }, [focusOnMount]);

  const addFiles = useCallback((added: File[]) => {
    if (disabled || !added.length) return;
    const selection = [...files, ...added];
    const validationError = validateClosureEvidenceImages(selection, maxImageMb);
    setUploadError(validationError ? { message: validationError, maxImageMb } : undefined);
    if (!validationError) onChange(selection);
  }, [disabled, files, maxImageMb, onChange]);

  useEffect(() => {
    if (disabled) return;
    const pasteTarget = picker.current?.closest<HTMLElement>('[role="dialog"]') ?? picker.current;
    if (!pasteTarget) return;

    function pasteImages(event: ClipboardEvent) {
      const clipboard = event.clipboardData;
      if (!clipboard) return;
      const clipboardFiles = Array.from(clipboard.files || []);
      const images = clipboardFiles.length
        ? clipboardFiles.filter((file) => file.type.startsWith("image/"))
        : Array.from(clipboard.items || []).flatMap((item) => {
            if (item.kind !== "file" || !item.type.startsWith("image/")) return [];
            const file = item.getAsFile();
            return file ? [file] : [];
          });
      if (!images.length) return;
      event.preventDefault();
      event.stopPropagation();
      addFiles(images.map((file) => {
        const extension = clipboardImageExtensions[file.type];
        if (!extension) return file;
        pasteCount.current += 1;
        return new File([file], `Screenshot-${pasteCount.current}.${extension}`, { type: file.type });
      }));
    }

    pasteTarget.addEventListener("paste", pasteImages);
    return () => pasteTarget.removeEventListener("paste", pasteImages);
  }, [addFiles, disabled]);

  return (
    <div ref={picker} className="space-y-3">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <input ref={input} id={id} type="file" accept={closureImageAccept} multiple className="hidden" disabled={disabled}
        onChange={(event) => {
          addFiles(Array.from(event.target.files || []));
          event.target.value = "";
        }} />
      <div ref={dropZone} role="group" aria-label={dropZoneLabel} aria-describedby={`${id}-help`}
        tabIndex={0} onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
            setDragging(false);
          }
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          addFiles(Array.from(event.dataTransfer.files || []));
        }}
        className={cn(
          "flex flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 py-5 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          dragging ? "border-primary bg-primary/10" : "border-primary/25 bg-primary/5",
        )}>
        <ClipboardPaste className="size-6 text-primary" aria-hidden="true" />
        <div className="text-sm font-semibold">Paste or drop screenshots here</div>
        <p className="text-xs text-muted-foreground">Press Ctrl+V or ⌘V anywhere in this window to paste a copied image.</p>
        <Button type="button" size="sm" className="mt-1 gap-2" onClick={() => input.current?.click()} disabled={disabled}>
          <Upload className="size-4" aria-hidden="true" /> Upload images
        </Button>
        <p id={`${id}-help`} className="text-xs text-muted-foreground">Up to 5 PNG, JPEG, WebP or GIF images. Under {maxImageMb} MB each, 10 MB total.</p>
      </div>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      {files.length ? (
        <div className="space-y-2">
          <p role="status" className="text-xs font-medium text-muted-foreground">
            {files.length} {files.length === 1 ? "image" : "images"} selected
          </p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {files.map((file, index) => (
              <li key={`${file.name}-${file.lastModified}-${index}`} className="flex min-w-0 items-center gap-2 rounded-lg border bg-background p-2">
                <EvidencePreviewButton file={file} disabled={disabled} onPreview={(src, trigger) => {
                  previewTrigger.current = trigger;
                  setPreview({ file, src });
                }} />
                <Button type="button" variant="ghost" size="icon" onClick={() => {
                  onChange(files.filter((_, position) => position !== index));
                  if (preview?.file === file) setPreview(null);
                  setUploadError(undefined);
                }} disabled={disabled} aria-label={`Remove ${file.name}`} className="size-8 shrink-0">
                  <X className="size-4" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {preview && files.includes(preview.file) && (
        <EvidenceImagePreview src={preview.src} fileName={preview.file.name} onClose={() => setPreview(null)}
          onRestoreFocus={() => previewTrigger.current?.focus()} />
      )}
      {children}
    </div>
  );
}
