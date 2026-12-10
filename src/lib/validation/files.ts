/**
 * Client-side file validation guards aligned with Eleven Academy backend rules:
 * - Images: .jpg, .jpeg, .png, .webp only (SVG strictly rejected)
 * - Documents / submissions: rejects dangerous executable types & enforces size limits
 */

const ALLOWED_IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const ALLOWED_GALLERY_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
const BLOCKED_DOC_EXT = new Set([".svg", ".exe", ".bat", ".cmd", ".sh", ".ps1", ".msi"]);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_DOC_BYTES = 25 * 1024 * 1024; // 25 MB

function getExtension(fileName: string): string {
  const idx = fileName.lastIndexOf(".");
  return idx >= 0 ? fileName.slice(idx).toLowerCase() : "";
}

export function validateImageUpload(
  file: File,
  allowGif = false
): string | null {
  const ext = getExtension(file.name);
  const allowed = allowGif ? ALLOWED_GALLERY_EXT : ALLOWED_IMAGE_EXT;

  if (!allowed.has(ext) || file.type === "image/svg+xml") {
    return "Only JPG, PNG, and WEBP image files are allowed (SVG is not permitted).";
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return "Image file size must not exceed 5 MB.";
  }

  return null;
}

export function validateDocumentUpload(file: File): string | null {
  const ext = getExtension(file.name);

  if (BLOCKED_DOC_EXT.has(ext) || file.type === "image/svg+xml") {
    return `File type "${ext || file.type}" is not allowed for security reasons.`;
  }

  if (file.size > MAX_DOC_BYTES) {
    return "File size must not exceed 25 MB.";
  }

  return null;
}
