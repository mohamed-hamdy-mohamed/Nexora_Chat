export const previewSize = 256;
export const outputSize = 512;
export const minZoom = 1;
export const maxZoom = 3;

export type Offset = {
  x: number;
  y: number;
};

export function coverScale(image: HTMLImageElement, zoom: number) {
  return (
    Math.max(
      previewSize / image.naturalWidth,
      previewSize / image.naturalHeight,
    ) * zoom
  );
}

export function clampOffset(image: HTMLImageElement, zoom: number, offset: Offset) {
  const scale = coverScale(image, zoom);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  return {
    x: Math.min(0, Math.max(previewSize - width, offset.x)),
    y: Math.min(0, Math.max(previewSize - height, offset.y)),
  };
}

export function centeredOffset(image: HTMLImageElement, zoom: number) {
  const scale = coverScale(image, zoom);
  return clampOffset(image, zoom, {
    x: (previewSize - image.naturalWidth * scale) / 2,
    y: (previewSize - image.naturalHeight * scale) / 2,
  });
}

export function zoomAroundCenter(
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

export function clampZoom(zoom: number) {
  return Math.min(maxZoom, Math.max(minZoom, zoom));
}

export function pointerDistance(points: { x: number; y: number }[]) {
  if (points.length < 2) return 0;
  return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
}

export function panByKey(
  image: HTMLImageElement,
  zoom: number,
  offset: Offset,
  key: string,
  step: number,
) {
  if (key === "ArrowLeft") {
    return clampOffset(image, zoom, { x: offset.x - step, y: offset.y });
  }
  if (key === "ArrowRight") {
    return clampOffset(image, zoom, { x: offset.x + step, y: offset.y });
  }
  if (key === "ArrowUp") {
    return clampOffset(image, zoom, { x: offset.x, y: offset.y - step });
  }
  if (key === "ArrowDown") {
    return clampOffset(image, zoom, { x: offset.x, y: offset.y + step });
  }
  return null;
}

export function exportCrop(
  image: HTMLImageElement,
  zoom: number,
  offset: Offset,
  background: string,
) {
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
  context.fillStyle = background;
  context.fillRect(0, 0, outputSize, outputSize);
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
