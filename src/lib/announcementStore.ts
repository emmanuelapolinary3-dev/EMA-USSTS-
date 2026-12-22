import { doc, getDoc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export type AnnouncementCategory = 'ANNOUNCEMENT' | 'URGENT' | 'EVENT' | 'EXAM';

export interface SchoolAnnouncement {
  id: string;
  title: string;
  message: string;
  category: AnnouncementCategory;
  /** High-resolution data URI (WebP/JPEG up to 1600px wide) stored in IndexedDB. */
  imageDataUrl?: string;
  imageName?: string;
  updatedAt: string;
}

const DB_NAME = 'ema_ussts_announcements_db';
const DB_VERSION = 1;
const STORE_NAME = 'announcements';
const FALLBACK_PREFIX = 'ema_announcement_fallback_';
const EVENT_NAME = 'ema-announcement-change';

function keyFor(userId?: string | null): string {
  return `active_${userId || 'default'}`;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () => reject(req.error || new Error('Failed to open announcement store'));
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
  });
}

function emitChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  }
}

export function subscribeAnnouncement(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const handler = () => callback();
  window.addEventListener(EVENT_NAME, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(EVENT_NAME, handler);
    window.removeEventListener('storage', handler);
  };
}

export async function getAnnouncement(userId?: string | null): Promise<SchoolAnnouncement | null> {
  const key = keyFor(userId);
  try {
    const db = await openDb();
    const record = await new Promise<SchoolAnnouncement | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve(req.result as SchoolAnnouncement | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (record) return record;
  } catch {
    // Fallback below
  }

  try {
    const raw = window.localStorage.getItem(FALLBACK_PREFIX + key);
    return raw ? (JSON.parse(raw) as SchoolAnnouncement) : null;
  } catch {
    return null;
  }
}

export async function saveAnnouncement(
  userId: string | null | undefined,
  data: Omit<SchoolAnnouncement, 'id' | 'updatedAt'>
): Promise<SchoolAnnouncement> {
  const key = keyFor(userId);
  const record: SchoolAnnouncement = {
    id: key,
    title: data.title.trim().slice(0, 120),
    message: data.message.trim().slice(0, 1200),
    category: data.category,
    imageDataUrl: data.imageDataUrl,
    imageName: data.imageName,
    updatedAt: new Date().toISOString(),
  };

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).put(record, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
    // Clear any stale fallback copy
    try {
      window.localStorage.removeItem(FALLBACK_PREFIX + key);
    } catch {
      // ignore
    }
  } catch {
    // Store in localStorage if IndexedDB is blocked (private browsing, etc.)
    window.localStorage.setItem(FALLBACK_PREFIX + key, JSON.stringify(record));
  }

  emitChange();
  return record;
}

export async function deleteAnnouncement(userId?: string | null): Promise<void> {
  const key = keyFor(userId);
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // ignore
  }
  try {
    window.localStorage.removeItem(FALLBACK_PREFIX + key);
  } catch {
    // ignore
  }
  emitChange();
}

const SHARED_ANNOUNCEMENT_MAX_LEN = 760000;

/**
 * Ensures an announcement image data URL fits cleanly inside Firestore's 1MB document limit
 * so it syncs across every teacher's and parent's phone while remaining crisp.
 */
export async function fitAnnouncementImageForCloud(dataUrl: string): Promise<string> {
  if (dataUrl.length <= SHARED_ANNOUNCEMENT_MAX_LEN) return dataUrl;
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error('Could not re-encode announcement image.'));
    img.onload = () => {
      const steps: Array<{ maxDim: number; quality: number }> = [
        { maxDim: 1280, quality: 0.78 },
        { maxDim: 1100, quality: 0.72 },
        { maxDim: 960, quality: 0.66 },
        { maxDim: 800, quality: 0.6 },
      ];
      for (const step of steps) {
        const longest = Math.max(img.width, img.height);
        const ratio = longest > step.maxDim ? step.maxDim / longest : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * ratio));
        canvas.height = Math.max(1, Math.round(img.height * ratio));
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        let candidate = canvas.toDataURL('image/webp', step.quality);
        if (!candidate.startsWith('data:image/webp')) {
          candidate = canvas.toDataURL('image/jpeg', step.quality);
        }
        if (candidate.length <= SHARED_ANNOUNCEMENT_MAX_LEN) {
          resolve(candidate);
          return;
        }
      }
      resolve(dataUrl.slice(0, SHARED_ANNOUNCEMENT_MAX_LEN));
    };
    img.src = dataUrl;
  });
}

export async function saveSharedAnnouncement(
  schoolId: string,
  updatedByUid: string,
  data: Omit<SchoolAnnouncement, 'id' | 'updatedAt'>
): Promise<SchoolAnnouncement> {
  const path = `users/${schoolId}/announcements/active`;
  const ref = doc(db, 'users', schoolId, 'announcements', 'active');
  const title = data.title.trim().slice(0, 120);
  const message = data.message.trim().slice(0, 1200);
  const safeImage = data.imageDataUrl
    ? await fitAnnouncementImageForCloud(data.imageDataUrl)
    : undefined;

  try {
    const snap = await getDoc(ref);
    const base: Record<string, unknown> = {
      userId: schoolId,
      title,
      message,
      category: data.category,
      updatedByUid,
      updatedAt: serverTimestamp(),
    };
    if (safeImage) base.imageDataUrl = safeImage;
    if (data.imageName) base.imageName = data.imageName.trim().slice(0, 120);

    if (snap.exists()) {
      await setDoc(
        ref,
        {
          ...base,
          createdAt: snap.data()?.createdAt || serverTimestamp(),
        }
      );
    } else {
      await setDoc(ref, {
        ...base,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  return saveAnnouncement(schoolId, {
    title,
    message,
    category: data.category,
    imageDataUrl: safeImage,
    imageName: data.imageName?.trim().slice(0, 120),
  });
}

export async function deleteSharedAnnouncement(schoolId: string): Promise<void> {
  const path = `users/${schoolId}/announcements/active`;
  try {
    await deleteDoc(doc(db, 'users', schoolId, 'announcements', 'active'));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
  await deleteAnnouncement(schoolId);
}

/**
 * Keeps uploaded announcement posters ultra-sharp (up to 1600px wide HD)
 * while converting oversized camera photos into fast, crisp WebP/JPEG data URLs.
 */
export async function compressAnnouncementImage(
  file: File,
  maxDimension = 1600
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const longest = Math.max(img.width, img.height);
        const ratio = longest > maxDimension ? maxDimension / longest : 1;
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
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        // Prefer WebP for sharper HD text on posters at smaller size; fall back to JPEG
        let result = canvas.toDataURL('image/webp', 0.88);
        if (!result.startsWith('data:image/webp')) {
          result = canvas.toDataURL('image/jpeg', 0.88);
        }
        resolve(result);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function dataUrlToFile(dataUrl: string, baseName: string): File | null {
  try {
    const parts = dataUrl.split(',');
    if (parts.length < 2) return null;
    const mimeMatch = parts[0].match(/data:([^;]+);base64/);
    const mime = mimeMatch?.[1] || 'image/jpeg';
    const ext = mime.includes('webp') ? 'webp' : mime.includes('png') ? 'png' : 'jpg';
    const binary = atob(parts[1]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const cleanName = baseName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40) || 'tangazo';
    return new File([bytes], `${cleanName}.${ext}`, { type: mime });
  } catch {
    return null;
  }
}

export function downloadAnnouncementImage(announcement: SchoolAnnouncement): boolean {
  if (!announcement.imageDataUrl) return false;
  const mimeMatch = announcement.imageDataUrl.match(/data:([^;]+);base64/);
  const mime = mimeMatch?.[1] || 'image/jpeg';
  const ext = mime.includes('webp') ? 'webp' : mime.includes('png') ? 'png' : 'jpg';
  const cleanTitle = (announcement.title || 'tangazo-shule')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);

  const link = document.createElement('a');
  link.href = announcement.imageDataUrl;
  link.download = `${cleanTitle || 'tangazo-shule'}.${ext}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}

export type ShareResult = 'shared' | 'copied' | 'downloaded' | 'cancelled' | 'unsupported';

/**
 * Shares the announcement natively (with the HD image File attached on supported devices
 * like Android/iPhone/modern Chrome/Edge so it goes directly to WhatsApp, Telegram, etc.).
 * Gracefully falls back to clipboard copy + image download on older desktop browsers.
 */
export async function shareAnnouncement(
  announcement: SchoolAnnouncement,
  schoolName: string
): Promise<ShareResult> {
  const headline = announcement.title || schoolName;
  const bodyLines = [
    announcement.title ? `*${announcement.title}*` : '',
    announcement.message || '',
    `— ${schoolName}`,
  ].filter(Boolean);
  const shareText = bodyLines.join('\n\n');

  const nav = navigator as Navigator & {
    share?: (data: ShareData) => Promise<void>;
    canShare?: (data: ShareData) => boolean;
  };

  if (typeof nav.share === 'function') {
    if (announcement.imageDataUrl) {
      const file = dataUrlToFile(announcement.imageDataUrl, announcement.title || 'tangazo');
      if (file && (!nav.canShare || nav.canShare({ files: [file] }))) {
        try {
          await nav.share({ title: headline, text: shareText, files: [file] });
          return 'shared';
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
        }
      }
    }

    try {
      await nav.share({ title: headline, text: shareText });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
    }
  }

  let copied = false;
  if (shareText && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(shareText);
      copied = true;
    } catch {
      // ignore
    }
  }

  if (announcement.imageDataUrl) {
    downloadAnnouncementImage(announcement);
    return copied ? 'copied' : 'downloaded';
  }
  return copied ? 'copied' : 'unsupported';
}
