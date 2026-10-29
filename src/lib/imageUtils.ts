/**
 * Image processing utilities for client-side uploads
 * Automatically resizes and compresses high-resolution photos so they stay lightweight
 * and avoid browser localStorage quota issues while maintaining retina crispness.
 */

export async function compressAndReadFile(
  file: File,
  maxWidth = 1100,
  maxHeight = 1100,
  quality = 0.8,
): Promise<string> {
  return new Promise((resolve, reject) => {
    // If SVG or tiny animated GIF, preserve raw format without rasterization
    if (file.type === "image/svg+xml" || (file.type === "image/gif" && file.size < 500 * 1024)) {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
      return;
    }

    const fallbackReader = () => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = (e) => {
        resolve(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    };

    // In non-browser environments or environments without canvas/Image
    if (
      typeof document === "undefined" ||
      !document.createElement ||
      typeof Image === "undefined"
    ) {
      fallbackReader();
      return;
    }

    // Ensure working 2D canvas context is available (e.g. test environments like jsdom lack 2D canvas)
    try {
      const testCanvas = document.createElement("canvas");
      if (
        !testCanvas ||
        typeof testCanvas.getContext !== "function" ||
        !testCanvas.getContext("2d")
      ) {
        fallbackReader();
        return;
      }
    } catch {
      fallbackReader();
      return;
    }

    let objectUrl = "";
    try {
      if (typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
        objectUrl = URL.createObjectURL(file);
      }
    } catch {
      // Ignore URL creation failures and fall back to FileReader
    }

    const img = new Image();
    img.crossOrigin = "anonymous";

    const cleanUp = () => {
      if (objectUrl && typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
        try {
          URL.revokeObjectURL(objectUrl);
        } catch {
          // ignore
        }
      }
    };

    // Safety timeout in case image decoding or onload is stalled/unsupported in the environment
    const decodeTimer = setTimeout(() => {
      cleanUp();
      fallbackReader();
    }, 1500);

    img.onload = () => {
      clearTimeout(decodeTimer);
      try {
        let { width, height } = img;
        if (!width || !height) {
          cleanUp();
          fallbackReader();
          return;
        }

        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d", { willReadFrequently: false });

        if (!ctx || typeof canvas.toDataURL !== "function") {
          cleanUp();
          fallbackReader();
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        cleanUp();

        // High-compression export:
        // Try webp first (compresses RGB and transparency down to ~35-65KB)
        let dataUrl = "";
        try {
          dataUrl = canvas.toDataURL("image/webp", quality);
        } catch {
          dataUrl = "";
        }

        // Verify webp output (some older engines return png for unsupported webp)
        if (!dataUrl || !dataUrl.startsWith("data:image/webp")) {
          try {
            dataUrl = canvas.toDataURL("image/jpeg", quality);
          } catch {
            dataUrl = canvas.toDataURL("image/png");
          }
        }

        // Second pass if payload is still unusually large (> 280KB) to prevent localStorage quota issues
        if (dataUrl && dataUrl.length > 280000 && width > 600) {
          try {
            const secondaryCanvas = document.createElement("canvas");
            secondaryCanvas.width = Math.round(width * 0.7);
            secondaryCanvas.height = Math.round(height * 0.7);
            const sCtx = secondaryCanvas.getContext("2d");
            if (sCtx) {
              sCtx.drawImage(canvas, 0, 0, secondaryCanvas.width, secondaryCanvas.height);
              const smaller = secondaryCanvas.toDataURL("image/webp", 0.72);
              if (smaller && smaller.startsWith("data:image/webp")) {
                dataUrl = smaller;
              } else {
                dataUrl = secondaryCanvas.toDataURL("image/jpeg", 0.72);
              }
            }
          } catch {
            // Keep first pass
          }
        }

        resolve(dataUrl);
      } catch (err) {
        cleanUp();
        console.warn("[ImageUtils] Canvas compression failed, using fallback:", err);
        fallbackReader();
      }
    };

    img.onerror = () => {
      clearTimeout(decodeTimer);
      cleanUp();
      fallbackReader();
    };

    if (objectUrl) {
      img.src = objectUrl;
    } else {
      // Load via FileReader if URL.createObjectURL was not available
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = (e) => {
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  });
}

/**
 * Process multiple files sequentially, reporting progress
 */
export async function processMultipleImageFiles(
  files: FileList | File[],
  onProgress?: (current: number, total: number) => void,
): Promise<string[]> {
  const fileArray = Array.from(files).filter(
    (file) =>
      file.type.startsWith("image/") ||
      /\.(jpg|jpeg|jfif|pjpeg|pjp|png|webp|svg|gif|avif|bmp|tiff|heic|heif|ico)$/i.test(
        file.name,
      ) ||
      (!file.type && file.size > 0 && file.size < 50 * 1024 * 1024),
  );

  const results: string[] = [];
  const total = fileArray.length;

  for (let i = 0; i < total; i++) {
    const file = fileArray[i];
    if (onProgress) {
      onProgress(i + 1, total);
    }
    try {
      const dataUrl = await compressAndReadFile(file);
      if (dataUrl) {
        results.push(dataUrl);
      }
    } catch (err) {
      console.error(`[ImageUtils] Failed to read ${file.name}:`, err);
    }
  }

  return results;
}
