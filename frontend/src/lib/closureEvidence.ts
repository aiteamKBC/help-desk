export const MAX_DEFAULT_EVIDENCE_IMAGE_MB = 3;
export const MAX_CLOSURE_EVIDENCE_IMAGE_MB = 5;
const MAX_CLOSURE_IMAGES = 5;
const MAX_CLOSURE_IMAGES_TOTAL_BYTES = 10 * 1024 * 1024;
const CLOSURE_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

export const closureImageAccept = CLOSURE_IMAGE_TYPES.join(",");
export const MIN_CLOSURE_NOTE_LENGTH = 50;
export const closureEvidenceRequirement = `Attach a closure evidence image or write an internal note of at least ${MIN_CLOSURE_NOTE_LENGTH} characters.`;

export function getClosureNoteLength(note: string): number {
  return Array.from(note.trim().replace(/\s+/g, " ")).length;
}

export function meetsClosureEvidenceRequirement(note: string, images?: File[]): boolean {
  return Boolean(images?.length) || getClosureNoteLength(note) >= MIN_CLOSURE_NOTE_LENGTH;
}

export function validateClosureEvidenceImages(files: File[], maxImageMb = MAX_DEFAULT_EVIDENCE_IMAGE_MB): string {
  if (files.length > MAX_CLOSURE_IMAGES) {
    return `Choose up to ${MAX_CLOSURE_IMAGES} images.`;
  }
  if (files.some((file) => !CLOSURE_IMAGE_TYPES.includes(file.type))) {
    return "Choose PNG, JPEG, WebP, or GIF images only.";
  }
  if (files.some((file) => !file.size || file.size >= maxImageMb * 1024 * 1024)) {
    return `Each image must be smaller than ${maxImageMb} MB.`;
  }
  if (files.reduce((sum, file) => sum + file.size, 0) > MAX_CLOSURE_IMAGES_TOTAL_BYTES) {
    return "Images must be 10 MB or less in total.";
  }
  return "";
}
