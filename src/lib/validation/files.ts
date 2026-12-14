/**
 * Client-side file validation guards aligned with Eleven Academy backend rules:
 * - Images: .jpg, .jpeg, .png, .webp only (SVG strictly rejected; optional .gif for gallery)
 * - Documents / submissions: strict extension allowlist rejecting active web/executable formats
 */

const ALLOWED_IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const ALLOWED_GALLERY_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
const ALLOWED_DOC_EXT = new Set([
  ".pdf",
  ".doc",
  ".docx",
  ".ppt",
  ".pptx",
  ".xls",
  ".xlsx",
  ".txt",
  ".md",
  ".csv",
  ".zip",
  ".rar",
  ".7z",
  ".py",
  ".js",
  ".ts",
  ".tsx",
  ".jsx",
  ".cs",
  ".java",
  ".cpp",
  ".c",
  ".h",
  ".json",
  ".yaml",
  ".yml",
  ".sql",
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
]);

const BLOCKED_MIME_TYPES = new Set([
  "image/svg+xml",
  "text/html",
  "application/xhtml+xml",
  "application/xml",
  "text/xml",
]);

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

  if (!allowed.has(ext) || BLOCKED_MIME_TYPES.has(file.type)) {
    return allowGif
      ? "Only JPG, PNG, WEBP, and GIF image files are allowed (SVG is not permitted)."
      : "Only JPG, PNG, and WEBP image files are allowed (SVG is not permitted).";
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return "Image file size must not exceed 5 MB.";
  }

  return null;
}

export function validateDocumentUpload(file: File): string | null {
  const ext = getExtension(file.name);

  if (!ALLOWED_DOC_EXT.has(ext) || BLOCKED_MIME_TYPES.has(file.type)) {
    return `File type "${ext || file.type || "unknown"}" is not allowed for security reasons.`;
  }

  if (file.size > MAX_DOC_BYTES) {
    return "File size must not exceed 25 MB.";
  }

  return null;
}
