/** Inserts a Cloudinary transformation after `/upload/`. */
export function cloudinaryUrl(url: string, transformation: string) {
  const marker = "/upload/";
  const index = url.indexOf(marker);
  if (index === -1) return url;

  const insertAt = index + marker.length;
  return `${url.slice(0, insertAt)}${transformation}/${url.slice(insertAt)}`;
}
