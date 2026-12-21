export const MAX_PDF_MB = process.env.VERCEL === '1' || process.env.NEXT_PUBLIC_VERCEL_ENV ? 4 : 5;
export const MAX_PDF_BYTES = MAX_PDF_MB * 1024 * 1024;
export const PDF_SIZE_ERROR = `ไฟล์ต้องมีขนาดไม่เกิน ${MAX_PDF_MB} MB`;
