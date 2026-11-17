/** Only a single attachment gets an inline composer preview. */
export function singleAttachment<T>(files: readonly T[]): T | undefined {
  return files.length === 1 ? files[0] : undefined;
}

/** Never render active formats (HTML/SVG) as an image or document. */
export function attachmentPreviewKind(type: string): "image" | "pdf" | "file" {
  if (/^image\/(?:jpeg|png|gif|webp|avif|bmp)$/i.test(type)) return "image";
  return type.toLowerCase() === "application/pdf" ? "pdf" : "file";
}