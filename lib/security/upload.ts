/**
 * Upload validation for admin CMS images. Public forms never accept files.
 * Checks: size limit, extension allow-list, declared MIME allow-list, and file signature
 * (magic bytes) agreement. SVG is deliberately excluded (scriptable).
 */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const TYPES = {
  "image/png": { ext: ["png"], sig: (b: Uint8Array) => b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  "image/jpeg": { ext: ["jpg", "jpeg"], sig: (b: Uint8Array) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/webp": {
    ext: ["webp"],
    sig: (b: Uint8Array) =>
      b.length > 12 &&
      String.fromCharCode(b[0]!, b[1]!, b[2]!, b[3]!) === "RIFF" &&
      String.fromCharCode(b[8]!, b[9]!, b[10]!, b[11]!) === "WEBP",
  },
} as const;

export type AllowedMime = keyof typeof TYPES;

export type UploadCheck = { ok: true; mime: AllowedMime; ext: string } | { ok: false; reason: string };

export function validateUpload(fileName: string, declaredMime: string, bytes: Uint8Array): UploadCheck {
  if (bytes.length === 0) return { ok: false, reason: "empty_file" };
  if (bytes.length > MAX_UPLOAD_BYTES) return { ok: false, reason: "too_large" };
  const ext = fileName.toLowerCase().split(".").pop() ?? "";
  const spec = TYPES[declaredMime as AllowedMime];
  if (!spec) return { ok: false, reason: "type_not_allowed" };
  if (!(spec.ext as readonly string[]).includes(ext)) return { ok: false, reason: "extension_mismatch" };
  if (!spec.sig(bytes)) return { ok: false, reason: "signature_mismatch" };
  return { ok: true, mime: declaredMime as AllowedMime, ext };
}
