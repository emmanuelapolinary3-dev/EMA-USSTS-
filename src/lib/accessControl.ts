import type { AppRoute } from '../types/models';

export type AccessRole =
  | 'HEAD_OF_SCHOOL'
  | 'ACADEMIC'
  | 'CLASS_TEACHER'
  | 'SUBJECT_TEACHER'
  | 'PARENT_STUDENT';

export type LockedPortal = 'head-portal' | 'academic-portal';

const DEFAULT_SECRET_KEY = 'USSTS';
const ROLE_STORAGE_KEY = 'ema_active_access_role';
const HEAD_KEY_HASH_STORAGE = 'ema_portal_key_hash_head';
const ACADEMIC_KEY_HASH_STORAGE = 'ema_portal_key_hash_academic';
const UNLOCK_HEAD_SESSION = 'ema_unlocked_head_portal';
const UNLOCK_ACADEMIC_SESSION = 'ema_unlocked_academic_portal';
const ACCESS_EVENT = 'ema-access-change';

const ALL_ROUTES: readonly AppRoute[] = [
  'dashboard',
  'students',
  'subjects',
  'teachers',
  'subject-teachers',
  'settings',
  'attendance',
  'timetable',
  'exams',
  'results',
  'results-analysis',
  'report-cards',
  'certificates',
  'exam-timetable',
  'parent-sms',
  'head-portal',
  'academic-portal',
  'exam-budget',
  'exam-payments',
  'budget-letters',
  'duty-letters',
];

export const ROLE_ALLOWED_ROUTES: Record<AccessRole, ReadonlySet<AppRoute>> = {
  HEAD_OF_SCHOOL: new Set<AppRoute>(ALL_ROUTES),
  ACADEMIC: new Set<AppRoute>(ALL_ROUTES),
  // Mwalimu wa darasa zima: TV muhtasari, tangazo (dashboard) na attendance ya mkondo pekee
  CLASS_TEACHER: new Set<AppRoute>([
    'dashboard',
    'attendance',
  ]),
  // Mwalimu wa somo: TV muhtasari, tangazo (dashboard), somo lake na kuita/kupakua matokeo
  SUBJECT_TEACHER: new Set<AppRoute>([
    'dashboard',
    'subjects',
    'exams',
    'results',
    'results-analysis',
  ]),
  PARENT_STUDENT: new Set<AppRoute>([
    'dashboard',
    'timetable',
    'results',
    'report-cards',
  ]),
};

export const ROLE_META: Record<
  AccessRole,
  { sw: string; en: string; descSw: string; descEn: string; requiresKey?: LockedPortal }
> = {
  HEAD_OF_SCHOOL: {
    sw: 'Mkuu wa Shule',
    en: 'Head of School',
    descSw: 'Anaona icon na kurasa zote, na anaweza kufuta au kubadili wajibu wa walimu.',
    descEn: 'Full access to all icons, pages, member removal and role management.',
    requiresKey: 'head-portal',
  },
  ACADEMIC: {
    sw: 'Taaluma',
    en: 'Academic Master',
    descSw: 'Anaona icon na kurasa zote, na anaweza kufuta au kubadili wajibu wa walimu.',
    descEn: 'Full access to all icons, pages, member removal and role management.',
    requiresKey: 'academic-portal',
  },
  CLASS_TEACHER: {
    sw: 'Mwalimu wa Darasa',
    en: 'Class Teacher',
    descSw: 'TV muhtasari, tangazo na mahudhurio ya mkondo/darasa lake pekee.',
    descEn: 'Summary TV display, announcement, and attendance for assigned class/stream only.',
  },
  SUBJECT_TEACHER: {
    sw: 'Mwalimu wa Somo',
    en: 'Subject Teacher',
    descSw: 'TV muhtasari, tangazo, somo lake pekee, kuita matokeo na kuyapakua.',
    descEn: 'Summary TV display, announcement, assigned subject(s), marks and downloadable results.',
  },
  PARENT_STUDENT: {
    sw: 'Mzazi / Mwanafunzi',
    en: 'Parent / Student',
    descSw: 'Dashboard, matangazo, ratiba, matokeo na ripoti za wanafunzi.',
    descEn: 'Dashboard, announcements, timetable, results & report cards.',
  },
};

export const ACCESS_ROLE_ORDER: readonly AccessRole[] = [
  'HEAD_OF_SCHOOL',
  'ACADEMIC',
  'CLASS_TEACHER',
  'SUBJECT_TEACHER',
  'PARENT_STUDENT',
];

const ROLE_PRIORITY: Record<AccessRole, number> = {
  HEAD_OF_SCHOOL: 1,
  ACADEMIC: 2,
  CLASS_TEACHER: 3,
  SUBJECT_TEACHER: 4,
  PARENT_STUDENT: 5,
};

export function normalizeRoles(
  primaryRole: AccessRole,
  roles?: readonly AccessRole[] | null
): AccessRole[] {
  const valid = new Set<AccessRole>();
  if (roles && roles.length > 0) {
    for (const r of roles) {
      if (r in ROLE_ALLOWED_ROUTES) valid.add(r);
    }
  }
  if (valid.size === 0 && primaryRole in ROLE_ALLOWED_ROUTES) {
    valid.add(primaryRole);
  }
  return Array.from(valid).sort((a, b) => ROLE_PRIORITY[a] - ROLE_PRIORITY[b]);
}

export function primaryRoleFromRoles(roles: readonly AccessRole[]): AccessRole {
  const normalized = normalizeRoles('PARENT_STUDENT', roles);
  return normalized[0] || 'PARENT_STUDENT';
}

export function hasRole(roles: readonly AccessRole[], target: AccessRole): boolean {
  return roles.includes(target);
}

export function isAdminRoles(roles: readonly AccessRole[]): boolean {
  return roles.includes('HEAD_OF_SCHOOL') || roles.includes('ACADEMIC');
}

export function canRolesAccessRoute(roles: readonly AccessRole[], route: AppRoute): boolean {
  if (roles.length === 0) return route === 'dashboard';
  return roles.some((r) => ROLE_ALLOWED_ROUTES[r]?.has(route));
}

export function formatRolesLabel(roles: readonly AccessRole[], language: 'SW' | 'EN'): string {
  const unique = Array.from(new Set(roles));
  if (unique.length === 0) return language === 'SW' ? ROLE_META.PARENT_STUDENT.sw : ROLE_META.PARENT_STUDENT.en;
  return unique
    .map((r) => (language === 'SW' ? ROLE_META[r].sw : ROLE_META[r].en))
    .join(' + ');
}

function emitAccessChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ACCESS_EVENT));
  }
}

export function subscribeAccessChange(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const handler = () => cb();
  window.addEventListener(ACCESS_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(ACCESS_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

export function getActiveRole(): AccessRole {
  try {
    const raw = window.localStorage.getItem(ROLE_STORAGE_KEY) as AccessRole | null;
    if (raw && raw in ROLE_ALLOWED_ROUTES) return raw;
  } catch {
    // ignore
  }
  return 'HEAD_OF_SCHOOL';
}

export function setActiveRole(role: AccessRole): void {
  try {
    window.localStorage.setItem(ROLE_STORAGE_KEY, role);
  } catch {
    // ignore
  }
  emitAccessChange();
}

export function canAccessRoute(role: AccessRole, route: AppRoute): boolean {
  return ROLE_ALLOWED_ROUTES[role].has(route);
}

export function isLockedPortal(route: AppRoute): route is LockedPortal {
  return route === 'head-portal' || route === 'academic-portal';
}

function sessionKeyFor(portal: LockedPortal): string {
  return portal === 'head-portal' ? UNLOCK_HEAD_SESSION : UNLOCK_ACADEMIC_SESSION;
}

function hashStorageKeyFor(portal: LockedPortal): string {
  return portal === 'head-portal' ? HEAD_KEY_HASH_STORAGE : ACADEMIC_KEY_HASH_STORAGE;
}

export function isPortalUnlocked(portal: LockedPortal): boolean {
  try {
    return window.sessionStorage.getItem(sessionKeyFor(portal)) === '1';
  } catch {
    return false;
  }
}

export function unlockPortal(portal: LockedPortal): void {
  try {
    window.sessionStorage.setItem(sessionKeyFor(portal), '1');
  } catch {
    // ignore
  }
  emitAccessChange();
}

export function lockAllPortals(): void {
  try {
    window.sessionStorage.removeItem(UNLOCK_HEAD_SESSION);
    window.sessionStorage.removeItem(UNLOCK_ACADEMIC_SESSION);
  } catch {
    // ignore
  }
  emitAccessChange();
}

async function sha256Hex(value: string): Promise<string> {
  const normalized = value.trim().toUpperCase();
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(`ema_ussts_v1:${normalized}`);
    const digest = await window.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h = 5381;
  for (let i = 0; i < normalized.length; i++) {
    h = (h * 33) ^ normalized.charCodeAt(i);
  }
  return `fb_${(h >>> 0).toString(16)}`;
}

async function getExpectedHash(portal: LockedPortal): Promise<string> {
  try {
    const stored = window.localStorage.getItem(hashStorageKeyFor(portal));
    if (stored) return stored;
  } catch {
    // ignore
  }
  return sha256Hex(DEFAULT_SECRET_KEY);
}

export async function verifyPortalKey(portal: LockedPortal, input: string): Promise<boolean> {
  if (!input.trim()) return false;
  const expected = await getExpectedHash(portal);
  const actual = await sha256Hex(input);
  return actual === expected;
}

export async function isUsingDefaultKey(portal: LockedPortal): Promise<boolean> {
  try {
    return !window.localStorage.getItem(hashStorageKeyFor(portal));
  } catch {
    return true;
  }
}

export async function updatePortalKey(
  portal: LockedPortal,
  currentInput: string,
  newInput: string
): Promise<{ ok: true } | { ok: false; reason: 'wrong_current' | 'too_short' }> {
  const validCurrent = await verifyPortalKey(portal, currentInput);
  if (!validCurrent) return { ok: false, reason: 'wrong_current' };

  const cleanedNew = newInput.trim();
  if (cleanedNew.length < 4) return { ok: false, reason: 'too_short' };

  const newHash = await sha256Hex(cleanedNew);
  try {
    window.localStorage.setItem(hashStorageKeyFor(portal), newHash);
  } catch {
    // ignore
  }
  return { ok: true };
}
