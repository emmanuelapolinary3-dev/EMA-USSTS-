import nationalEmblemImg from '../assets/tanzania-coat-of-arms.png';
import { FIELD_LIMITS } from '../types/models';

export const APP_EMBLEM_URL = '/src/assets/images/ema_app_emblem_1797864492421.jpg';
export const NATIONAL_EMBLEM_URL = nationalEmblemImg;

/**
 * Resolves a stored school logo value into a valid img src.
 * Handles data URIs, http(s) URLs, and raw Base64 (JPEG if starting with /9j/, else PNG).
 */
export function resolveSchoolLogoSrc(raw?: string | null): string {
  const cleaned = (raw || '').trim();
  if (!cleaned) return APP_EMBLEM_URL;
  if (cleaned.startsWith('data:image/') || cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
    return cleaned;
  }
  const compact = cleaned.replace(/\s+/g, '');
  const mime = compact.startsWith('/9j/') ? 'image/jpeg' : 'image/png';
  return `data:${mime};base64,${compact}`;
}

export async function resizeImageToBase64(
  file: File,
  maxDimension = 200,
  maxChars = FIELD_LIMITS.schoolLogoBase64
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const ratio = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * ratio));
        const height = Math.max(1, Math.round(img.height * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        let result = canvas.toDataURL('image/png');
        if (result.length > maxChars) {
          for (const quality of [0.85, 0.72, 0.58, 0.45]) {
            result = canvas.toDataURL('image/jpeg', quality);
            if (result.length <= maxChars) break;
          }
        }

        if (result.length > maxChars) {
          reject(new Error(`Image exceeds ${maxChars} Base64 characters even after compression.`));
          return;
        }
        resolve(result);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function formatCsvRow(values: string[]): string {
  return values
    .map((val) => {
      const escaped = String(val ?? '').replace(/"/g, '""');
      return /[",\n]/.test(escaped) ? `"${escaped}"` : escaped;
    })
    .join(',');
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    const next = normalized[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field.trim());
        field = '';
      } else if (ch === '\n') {
        row.push(field.trim());
        if (row.some((c) => c.length > 0)) {
          rows.push(row);
        }
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }
  row.push(field.trim());
  if (row.some((c) => c.length > 0)) {
    rows.push(row);
  }
  return rows;
}
