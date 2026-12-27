const MAX_SIDE = 1280;

/**
 * Draws the picture onto a canvas and saves it as a JPEG. That shrinks it for slow connections
 * and drops everything but the pixels, including the location the phone may have stored.
 */
export async function toJpeg(source: Blob | HTMLVideoElement): Promise<Blob> {
  const image =
    source instanceof Blob ? await createImageBitmap(source) : source;
  const width = image instanceof HTMLVideoElement ? image.videoWidth : image.width;
  const height = image instanceof HTMLVideoElement ? image.videoHeight : image.height;
  if (!width || !height) throw new Error("The camera has not started yet.");
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  if (image instanceof ImageBitmap) image.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
  if (!blob) throw new Error("Could not save the photo. Try again.");
  return blob;
}
