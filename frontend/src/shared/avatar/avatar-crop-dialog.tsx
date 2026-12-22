import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { ZoomIn, ZoomOut } from "lucide-react";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/api-error";
import { Button, Spinner } from "@/shared/components";
import {
  centeredOffset,
  clampOffset,
  clampZoom,
  coverScale,
  exportCrop,
  maxZoom,
  minZoom,
  panByKey,
  pointerDistance,
  zoomAroundCenter,
  type Offset,
} from "./avatar-crop-export";
import "./avatar-crop-dialog.css";

type AvatarCropDialogProps = {
  file: File | null;
  name: string;
  isSaving: boolean;
  progress: number | null;
  onCancel: () => void;
  onConfirm: (file: Blob) => void;
};

export function AvatarCropDialog({
  file,
  name,
  isSaving,
  progress,
  onCancel,
  onConfirm,
}: AvatarCropDialogProps) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(minZoom);
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 });
  const previewRef = useRef<HTMLDivElement>(null);
  const onCancelRef = useRef(onCancel);
  const zoomRef = useRef(zoom);
  const offsetRef = useRef(offset);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const pinchRef = useRef<{ distance: number; zoom: number } | null>(null);
  onCancelRef.current = onCancel;
  zoomRef.current = zoom;
  offsetRef.current = offset;

  useEffect(() => {
    if (!file) {
      setImage(null);
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    const nextImage = new Image();
    nextImage.onload = () => {
      setImage(nextImage);
      setZoom(minZoom);
      setOffset(centeredOffset(nextImage, minZoom));
    };
    nextImage.onerror = () => {
      toast.error("Could not read that image.");
      onCancelRef.current();
    };
    nextImage.src = objectUrl;
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  function applyZoom(nextZoom: number) {
    if (!image || isSaving) return;
    const clamped = clampZoom(nextZoom);
    const nextOffset = zoomAroundCenter(
      image,
      zoomRef.current,
      offsetRef.current,
      clamped,
    );
    zoomRef.current = clamped;
    offsetRef.current = nextOffset;
    setOffset(nextOffset);
    setZoom(clamped);
  }

  async function save() {
    if (!image || isSaving) return;
    try {
      const background = previewRef.current
        ? getComputedStyle(previewRef.current).backgroundColor
        : "#d7e2ee";
      await onConfirm(await exportCrop(image, zoom, offset, background));
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  const scale = image ? coverScale(image, zoom) : 1;
  const zoomProgress = `${((zoom - minZoom) / (maxZoom - minZoom)) * 100}%`;

  return (
    <Dialog.Root
      open={file != null}
      disablePointerDismissal={isSaving}
      onOpenChange={(open) => {
        if (!open && !isSaving) onCancel();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[calc(var(--z-modal)+3)] bg-overlay motion-safe:transition-opacity motion-safe:duration-150 motion-safe:ease-[var(--motion-ease)] data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup
          className="fixed top-1/2 left-1/2 z-[calc(var(--z-modal)+3)] w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-surface p-5 text-foreground shadow-xl outline-none motion-safe:transition-opacity motion-safe:duration-150 motion-safe:ease-[var(--motion-ease)] data-ending-style:opacity-0 data-starting-style:opacity-0"
          onKeyDown={(event) => {
            if (event.key === "Escape" && !isSaving) onCancel();
          }}
        >
          <Dialog.Title className="font-heading text-base font-semibold">
            Crop photo
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-muted-foreground">
            Drag to reposition. Your photo appears as a circle.
          </Dialog.Description>
          <div
            ref={previewRef}
            role="application"
            aria-label={`Drag to reposition the photo for ${name}`}
            tabIndex={0}
            className="relative mx-auto mt-4 size-64 overflow-hidden bg-secondary outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            style={{ touchAction: "none" }}
            onPointerDown={(event) => {
              if (!image || isSaving) return;
              if (event.pointerType === "mouse" && event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              pointersRef.current.set(event.pointerId, {
                x: event.clientX,
                y: event.clientY,
              });
              if (pointersRef.current.size >= 2) {
                dragRef.current = null;
                const distance = pointerDistance([...pointersRef.current.values()]);
                pinchRef.current =
                  distance > 0 ? { distance, zoom: zoomRef.current } : null;
                return;
              }
              dragRef.current = {
                pointerId: event.pointerId,
                startX: event.clientX,
                startY: event.clientY,
                originX: offset.x,
                originY: offset.y,
              };
            }}
            onPointerMove={(event) => {
              if (!image || !pointersRef.current.has(event.pointerId)) return;
              pointersRef.current.set(event.pointerId, {
                x: event.clientX,
                y: event.clientY,
              });
              const pinch = pinchRef.current;
              if (pinch && pointersRef.current.size >= 2) {
                const distance = pointerDistance([...pointersRef.current.values()]);
                if (distance > 0) applyZoom(pinch.zoom * (distance / pinch.distance));
                return;
              }
              const drag = dragRef.current;
              if (!drag || drag.pointerId !== event.pointerId) return;
              setOffset(
                clampOffset(image, zoom, {
                  x: drag.originX + event.clientX - drag.startX,
                  y: drag.originY + event.clientY - drag.startY,
                }),
              );
            }}
            onPointerUp={(event) => {
              pointersRef.current.delete(event.pointerId);
              if (pointersRef.current.size < 2) pinchRef.current = null;
              if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
            }}
            onPointerCancel={(event) => {
              pointersRef.current.delete(event.pointerId);
              pinchRef.current = null;
              dragRef.current = null;
            }}
            onKeyDown={(event) => {
              if (!image || isSaving) return;
              const next = panByKey(image, zoom, offset, event.key, event.shiftKey ? 24 : 8);
              if (!next) return;
              event.preventDefault();
              setOffset(next);
            }}
          >
            {image ? (
              <img
                alt={name}
                src={image.src}
                draggable={false}
                className="absolute max-w-none select-none"
                style={{
                  width: image.naturalWidth * scale,
                  height: image.naturalHeight * scale,
                  left: offset.x,
                  top: offset.y,
                }}
              />
            ) : (
              <span role="status" className="sr-only">
                Loading photo
              </span>
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_999px_rgb(10_16_36_/_0.4)] ring-1 ring-white/70"
            />
          </div>
          <label className="mt-4 flex flex-col gap-2 text-sm font-medium">
            Zoom
            <span className="flex items-center gap-2">
              <ZoomOut aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <input
                type="range"
                min={minZoom}
                max={maxZoom}
                step={0.01}
                value={zoom}
                disabled={!image || isSaving}
                aria-valuemin={minZoom}
                aria-valuemax={maxZoom}
                aria-valuenow={zoom}
                className="avatar-crop-zoom"
                style={{ "--crop-zoom-progress": zoomProgress } as CSSProperties}
                onChange={(event) => applyZoom(Number(event.currentTarget.value))}
                onKeyDown={(event) => {
                  const delta =
                    event.key === "ArrowRight" || event.key === "ArrowUp"
                      ? 0.01
                      : event.key === "ArrowLeft" || event.key === "ArrowDown"
                        ? -0.01
                        : 0;
                  if (!delta) return;
                  event.preventDefault();
                  applyZoom(zoomRef.current + delta);
                }}
              />
              <ZoomIn aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            </span>
          </label>
          {isSaving ? (
            <p role="status" className="mt-3 text-sm text-muted-foreground">
              {progress == null ? "Saving photo…" : `Uploading ${progress}%`}
            </p>
          ) : null}
          <div className="mt-4 flex justify-end gap-2">
            <Dialog.Close
              disabled={isSaving}
              render={<Button type="button" variant="secondary" size="sm" />}
            >
              Cancel
            </Dialog.Close>
            <Button
              type="button"
              size="sm"
              disabled={!image || isSaving}
              onClick={() => {
                void save();
              }}
            >
              {isSaving ? <Spinner size="sm" label="" /> : null}
              Save photo
            </Button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
