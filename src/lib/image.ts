/**
 * Shrinks a photo before it is stored. Photos live inside the synced family
 * data, so an original from the camera would slow down every change.
 */
export async function photoToDataUrl(file: File, size: number): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const crop = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.min(size, crop);
    canvas.getContext("2d")!.drawImage(
      img,
      (img.naturalWidth - crop) / 2, (img.naturalHeight - crop) / 2, crop, crop,
      0, 0, canvas.width, canvas.height
    );
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}
