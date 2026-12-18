import { useRef, useState } from "react";
import { X, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const zoomLevels = [1, 1.5, 2, 3, 4, 6, 8];

export function EvidenceImagePreview({ src, fileName, onClose, onRestoreFocus }: {
  src: string;
  fileName: string;
  onClose: () => void;
  onRestoreFocus: () => void;
}) {
  const [zoomIndex, setZoomIndex] = useState(0);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const drag = useRef<{ pointerId: number; x: number; y: number; left: number; top: number } | null>(null);
  const zoom = zoomLevels[zoomIndex];
  const zoomed = zoomIndex > 0;
  const fitWidth = dimensions
    ? `min(100cqw, ${100 * dimensions.width / dimensions.height}cqh, ${dimensions.width}px)`
    : undefined;

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent aria-describedby={undefined} showCloseButton={false}
        className="flex h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-none flex-col gap-0 overflow-hidden rounded-xl p-0 sm:h-[94dvh] sm:w-[96vw]"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onRestoreFocus();
        }}>
        <div className="flex shrink-0 items-center justify-between gap-3 border-b px-3 py-2 sm:px-4">
          <DialogTitle className="min-w-0 truncate text-sm leading-normal sm:text-base" title={fileName}>{fileName}</DialogTitle>
          <DialogClose asChild>
            <Button type="button" variant="ghost" size="icon" className="size-9 shrink-0" aria-label="Close preview">
              <X className="size-5" aria-hidden="true" />
            </Button>
          </DialogClose>
        </div>
        <div className="flex shrink-0 items-center justify-center gap-2 border-b px-3 py-2" role="group" aria-label="Image zoom">
          <Button type="button" variant="outline" size="icon" className="size-9" aria-label="Zoom out" disabled={!zoomed}
            onClick={() => setZoomIndex(zoomIndex - 1)}>
            <ZoomOut className="size-4" aria-hidden="true" />
          </Button>
          <span aria-live="polite" className="min-w-12 text-center text-sm tabular-nums">{zoom}×</span>
          <Button type="button" variant="outline" size="icon" className="size-9" aria-label="Zoom in"
            disabled={!dimensions || failed || zoomIndex === zoomLevels.length - 1} onClick={() => setZoomIndex(zoomIndex + 1)}>
            <ZoomIn className="size-4" aria-hidden="true" />
          </Button>
          <Button type="button" variant="outline" size="sm" className="h-9" disabled={!zoomed} onClick={() => setZoomIndex(0)}>Fit</Button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto overscroll-contain bg-muted/60 [container-type:size] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          role="region" aria-label="Image preview area" tabIndex={0}
          onPointerDown={(event) => {
            if (!zoomed || event.pointerType !== "mouse" || event.button !== 0 || !(event.target instanceof HTMLImageElement)) return;
            const viewport = event.currentTarget;
            drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, left: viewport.scrollLeft, top: viewport.scrollTop };
            viewport.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            const start = drag.current;
            if (start?.pointerId !== event.pointerId) return;
            event.currentTarget.scrollLeft = start.left + start.x - event.clientX;
            event.currentTarget.scrollTop = start.top + start.y - event.clientY;
          }}
          onLostPointerCapture={() => { drag.current = null; }}>
          <div className="grid min-h-full w-max min-w-full place-items-center">
            {failed ? (
              <p role="alert" className="px-4 text-center text-sm text-muted-foreground">This image could not be opened.</p>
            ) : (
              <img src={src} alt={`Preview of ${fileName}`} draggable={false}
                className={cn("block h-auto max-w-none select-none", zoomed && "cursor-grab active:cursor-grabbing")}
                style={{ width: fitWidth ? `calc(${fitWidth} * ${zoom})` : 0 }}
                onLoad={(event) => {
                  const { naturalWidth, naturalHeight } = event.currentTarget;
                  if (naturalWidth && naturalHeight) setDimensions({ width: naturalWidth, height: naturalHeight });
                }}
                onError={() => setFailed(true)} />
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
