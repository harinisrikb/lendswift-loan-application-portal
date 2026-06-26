/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

interface CompressionResult {
  compressedBlob: Blob;
  compressedSize: number;
  originalSize: number;
  compressRatio: number;
}

/**
 * Compresses an image file (JPG/PNG) using standard Canvas API according to Page 31.
 * - Accept the uploaded File object.
 * - Create an Image element and load the file via URL.createObjectURL.
 * - Create a Canvas element with the target dimensions (max 1200px width, maintaining aspect ratio).
 * - Draw the image onto the canvas using drawImage.
 * - Export the canvas as a JPEG blob using canvas.toBlob with quality parameter 0.7.
 * - If the resulting blob is still larger than 2MB, recursively reduce quality by 0.1 until it fits or quality reaches 0.3.
 */
export function compressImage(file: File): Promise<CompressionResult> {
  return new Promise((resolve, reject) => {
    const originalSize = file.size;

    // Check if the file is an image
    if (!file.type.startsWith("image/")) {
      reject(new Error("File is not a valid image format"));
      return;
    }

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      // Clean up object URL
      URL.revokeObjectURL(objectUrl);

      // Target max dimension
      const MAX_WIDTH = 1200;
      let width = img.width;
      let height = img.height;

      // Adjust dimensions while maintaining aspect ratio
      if (width > MAX_WIDTH) {
        height = Math.round((height * MAX_WIDTH) / width);
        width = MAX_WIDTH;
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Unable to obtain 2D canvas context"));
        return;
      }

      // Draw the loaded image onto canvas
      ctx.drawImage(img, 0, 0, width, height);

      let quality = 0.7;

      const attemptBlobGeneration = (currentQuality: number) => {
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error("Canvas conversion to Blob failed"));
              return;
            }

            // Standard requirement check: If > 2MB and quality > 0.3, recursively scale down quality
            if (blob.size > 2097152 && currentQuality > 0.35) { // 2MB = 2 * 1024 * 1024
              attemptBlobGeneration(currentQuality - 0.1);
            } else {
              resolve({
                compressedBlob: blob,
                compressedSize: blob.size,
                originalSize,
                compressRatio: Math.round(((originalSize - blob.size) / originalSize) * 100)
              });
            }
          },
          "image/jpeg",
          currentQuality
        );
      };

      // Trigger initial compression step with Quality = 0.7
      attemptBlobGeneration(quality);
    };

    img.onerror = (e) => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Failed to load image element for compression"));
    };

    img.src = objectUrl;
  });
}

/**
 * Converts a File or Blob into a base64 encoded data string for local storage saves.
 */
export function convertBlobToBase64(blob: Blob | File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      resolve(reader.result as string);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
