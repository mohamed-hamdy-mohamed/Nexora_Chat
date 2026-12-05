import { useEffect, useRef, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/api-error";
import { Button, Spinner } from "@/shared/components";

const previewSize = 256;
const outputSize = 512;
const minZoom = 1;
const maxZoom = 3;

type AvatarCropDialogProps = {
  file: File | null;
  name: string;
  isSaving: boolean;
  progress: number | null;
  onCancel: () => void;
  onConfirm: (file: Blob) => void;
};

type Offset = {
  x: number;
  y: number;
};

function coverScale(image: HTMLImageElement, zoom: number) {
  return (
    Math.max(
      previewSize / image.naturalWidth,
      previewSize / image.naturalHeight,
    ) * zoom
  );
}

function clampOffset(image: HTMLImageElement, zoom: number, offset: Offset) {
  const scale = coverScale(image, zoom);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  return {
    x: Math.min(0, Math.max(previewSize - width, offset.x)),
    y: Math.min(0, Math.max(previewSize - height, offset.y)),
  };
}

function centeredOffset(image: HTMLImageElement, zoom: number) {
  const scale = coverScale(image, zoom);
  return clampOffset(image, zoom, {
    x: (previewSize - image.naturalWidth * scale) / 2,
    y: (previewSize - image.naturalHeight * scale) / 2,
  });
}

function zoomAroundCenter(
  image: HTMLImageElement,
  zoom: number,
  offset: Offset,
  nextZoom: number,
) {
  const center = previewSize / 2;
  const scale = coverScale(image, zoom);
  const nextScale = coverScale(image, nextZoom);
  return clampOffset(image, nextZoom, {
    x: center - ((center - offset.x) / scale) * nextScale,
    y: center - ((center - offset.y) / scale) * nextScale,
  });
}

function exportCrop(image: HTMLImageElement, zoom: number, offset: Offset) {
  const scale = coverScale(image, zoom);
  const sourceX = -offset.x / scale;
  const sourceY = -offset.y / scale;
  const sourceSize = previewSize / scale;
  const canvas = document.createElement("canvas");
  canvas.width = outputSize;
  canvas.height = outputSize;
  const context = canvas.getContext("2d");
  if (!context || sourceSize <= 0) {
    return Promise.reject(new Error("Could not create the photo."));
  }

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceSize,
    sourceSize,
    0,
    0,
    outputSize,
    outputSize,
  );

  const toBlob = (type: string) =>
    new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), type, 0.85);
    });

  return toBlob("image/webp").then(async (webp) => {
    if (webp && webp.type === "image/webp") return webp;
    const jpeg = await toBlob("image/jpeg");
    if (jpeg) return jpeg;
    throw new Error("Could not create the photo.");
  });
}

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
  const onCancelRef = useRef(onCancel);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);
  onCancelRef.current = onCancel;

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

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  function moveBy(dx: number, dy: number) {
    if (!image || isSaving) return;
    setOffset((current) =>
      clampOffset(image, zoom, { x: current.x + dx, y: current.y + dy }),
    );
  }

  async function save() {
    if (!image || isSaving) return;
    try {
      const blob = await exportCrop(image, zoom, offset);
      await onConfirm(blob);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  const scale = image ? coverScale(image, zoom) : 1;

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
            if (event.key === "Escape") event.stopPropagation();
          }}
        >
          <Dialog.Title className="font-heading text-base font-semibold">
            Crop photo
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-muted-foreground">
            Drag to reposition {name}. The photo is saved as a square.
          </Dialog.Description>
          <div
            role="application"
            aria-label={`Drag to reposition the photo for ${name}`}
            tabIndex={0}
            className="relative mx-auto mt-4 size-64 touch-none overflow-hidden rounded-full bg-secondary outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            onPointerDown={(event) => {
              if (!image || isSaving || event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              dragRef.current = {
                pointerId: event.pointerId,
                startX: event.clientX,
                startY: event.clientY,
                originX: offset.x,
                originY: offset.y,
              };
            }}
            onPointerMove={(event) => {
              const drag = dragRef.current;
              if (!image || !drag || drag.pointerId !== event.pointerId) return;
              setOffset(
                clampOffset(image, zoom, {
                  x: drag.originX + event.clientX - drag.startX,
                  y: drag.originY + event.clientY - drag.startY,
                }),
              );
            }}
            onPointerUp={() => {
              dragRef.current = null;
            }}
            onPointerCancel={() => {
              dragRef.current = null;
            }}
            onKeyDown={(event) => {
              const step = event.shiftKey ? 24 : 8;
              if (event.key === "ArrowLeft") moveBy(-step, 0);
              else if (event.key === "ArrowRight") moveBy(step, 0);
              else if (event.key === "ArrowUp") moveBy(0, -step);
              else if (event.key === "ArrowDown") moveBy(0, step);
              else return;
              event.preventDefault();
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
          </div>
          <label className="mt-4 flex flex-col gap-2 text-sm font-medium">
            Zoom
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
              onChange={(event) => {
                if (!image) return;
                const nextZoom = Number(event.currentTarget.value);
                setOffset((current) =>
                  zoomAroundCenter(image, zoom, current, nextZoom),
                );
                setZoom(nextZoom);
              }}
            />
          </label>
          {isSaving ? (
            <p role="status" className="mt-3 text-sm text-muted-foreground">
              {progress == null ? "Saving photo…" : `Uploading ${progress}%`}
            </p>
          ) : null}
          <div className="mt-4 flex justify-end gap-2">
            <Dialog.Close
              disabled={isSaving}
              render={
                <Button type="button" variant="secondary" size="sm" />
              }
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
