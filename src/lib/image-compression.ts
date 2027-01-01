import imageCompression from "browser-image-compression";

export interface CompressedImageResult {
  blob: Blob;
  mime: string;
  size: number;
  width: number;
  height: number;
  label: string;
}

function readDimensionsFromBlob(
  blob: Blob
): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth || 800;
      const height = img.naturalHeight || 600;
      URL.revokeObjectURL(url);
      resolve({ width, height });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ width: 800, height: 600 });
    };
    img.src = url;
  });
}

/**
 * Resizes photo to ~400 KB max and strips EXIF location/device metadata
 * by keeping `preserveExif: false` and re-encoding through browser canvas.
 */
export async function compressAndStripExif(
  file: File
): Promise<CompressedImageResult> {
  if (file.type === "image/svg+xml") {
    const dims = await readDimensionsFromBlob(file);
    return {
      blob: file,
      mime: file.type,
      size: file.size,
      width: dims.width,
      height: dims.height,
      label: file.name || "memory.svg",
    };
  }

  const compressed = await imageCompression(file, {
    maxSizeMB: 0.4,
    maxWidthOrHeight: 1600,
    useWebWorker: true,
    preserveExif: false,
    initialQuality: 0.85,
  });

  const dims = await readDimensionsFromBlob(compressed);

  return {
    blob: compressed,
    mime: compressed.type || file.type || "image/jpeg",
    size: compressed.size,
    width: dims.width,
    height: dims.height,
    label: file.name || "memory.jpg",
  };
}
