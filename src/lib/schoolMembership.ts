import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { normalizeRoles, primaryRoleFromRoles, type AccessRole } from './accessControl';

export type MemberStatus = 'ACTIVE' | 'REVOKED';
export type JoinRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type SelfRequestRole = 'CLASS_TEACHER' | 'SUBJECT_TEACHER' | 'PARENT_STUDENT';

export interface SharedSchool {
  schoolId: string;
  ownerUid: string;
  ownerEmail: string;
  schoolName: string;
  joinCode: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SchoolMember {
  id: string;
  schoolId: string;
  ownerUid: string;
  email: string;
  displayName: string;
  role: AccessRole;
  roles?: AccessRole[];
  status: MemberStatus;
  memberUid?: string;
  assignedClassId?: string;
  assignedStream?: string;
  assignedSubjectCodes?: string[];
  inviteToken?: string;
  addedByUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface MemberDirectoryEntry {
  emailId: string;
  email: string;
  schoolId: string;
  ownerUid: string;
  schoolName: string;
  role: AccessRole;
  roles?: AccessRole[];
  assignedClassId?: string;
  assignedStream?: string;
  assignedSubjectCodes?: string[];
  status: MemberStatus;
  updatedAt?: Timestamp | null;
}

export interface SchoolJoinRequest {
  id: string;
  schoolId: string;
  email: string;
  displayName: string;
  requestedRole: SelfRequestRole;
  status: JoinRequestStatus;
  requesterUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SchoolInvite {
  id: string;
  token: string;
  schoolId: string;
  ownerUid: string;
  schoolName: string;
  label: string;
  role: AccessRole;
  roles: AccessRole[];
  assignedClassId?: string;
  assignedStream?: string;
  assignedSubjectCodes?: string[];
  maxUses: number;
  usedCount: number;
  active: boolean;
  createdByUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PendingInviteParams {
  schoolId: string;
  token: string;
}

const PENDING_INVITE_STORAGE_KEY = 'ema_pending_invite_v1';
const INVITE_BASE_URL_STORAGE_KEY = 'ema_invite_base_url_v1';

export function isPreviewHost(urlOrHost?: string): boolean {
  if (!urlOrHost) return false;
  const lower = urlOrHost.toLowerCase();
  return lower.includes('ais-dev-') || lower.includes('ais-pre-') || lower.includes('aistudio');
}

export function normalizeInviteBaseUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLocal)) {
      return null;
    }
    if (!parsed.hostname || (!parsed.hostname.includes('.') && !isLocal)) {
      return null;
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    return `${parsed.origin}${cleanPath}`;
  } catch {
    return null;
  }
}

export function getInviteBaseUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const saved = window.localStorage.getItem(INVITE_BASE_URL_STORAGE_KEY) || '';
    const normalized = normalizeInviteBaseUrl(saved);
    return normalized || '';
  } catch {
    return '';
  }
}

export function setInviteBaseUrl(raw: string): { ok: true; baseUrl: string } | { ok: false } {
  const normalized = normalizeInviteBaseUrl(raw);
  if (normalized === null) return { ok: false };
  if (typeof window !== 'undefined') {
    try {
      if (normalized) {
        window.localStorage.setItem(INVITE_BASE_URL_STORAGE_KEY, normalized);
      } else {
        window.localStorage.removeItem(INVITE_BASE_URL_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }
  return { ok: true, baseUrl: normalized };
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase().slice(0, 120);
}

/**
 * Deterministic email -> Firestore doc ID matching firestore.rules:
 * authEmailLower().replace('[^a-z0-9]', '_')
 */
export function emailToMemberId(email: string): string {
  return normalizeEmail(email)
    .replace(/[^a-z0-9]/g, '_')
    .slice(0, 128);
}

export function normalizeJoinCode(code: string): string {
  return code
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
}

export function normalizeSubjectCodes(codes?: readonly string[]): string[] {
  if (!codes || codes.length === 0) return [];
  const seen = new Set<string>();
  for (const raw of codes) {
    const clean = raw.trim().toUpperCase().slice(0, 12);
    if (clean) seen.add(clean);
  }
  return Array.from(seen).slice(0, 20);
}

export function generateInviteToken(length = 28): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = new Uint8Array(length);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export function buildInviteUrl(schoolId: string, token: string, customBaseUrl?: string): string {
  if (typeof window === 'undefined') return '';
  const override = customBaseUrl !== undefined ? normalizeInviteBaseUrl(customBaseUrl) : getInviteBaseUrl();
  let baseStr = override || `${window.location.origin}${window.location.pathname.replace(/\/+$/, '')}`;
  // AI Studio dev preview URLs (ais-dev-) are private to the owner; switch to the shareable URL (ais-pre-) for teachers
  if (!override && baseStr.includes('://ais-dev-')) {
    baseStr = baseStr.replace('://ais-dev-', '://ais-pre-');
  }
  const url = new URL(`${baseStr}/`);
  url.search = '';
  url.searchParams.set('joinSchool', schoolId);
  url.searchParams.set('invite', token);
  url.hash = '/dashboard';
  return url.toString();
}

const INVITE_TTL_MS = 24 * 60 * 60 * 1000;

function extractInviteFromLocation(): PendingInviteParams | null {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    let schoolId = searchParams.get('joinSchool')?.trim() || '';
    let token = searchParams.get('invite')?.trim() || '';
    // Also check query params if a chat app or redirect moved them after the hash (#/dashboard?joinSchool=...&invite=...)
    if ((!schoolId || !token) && window.location.hash.includes('?')) {
      const hashQuery = window.location.hash.slice(window.location.hash.indexOf('?') + 1);
      const hashParams = new URLSearchParams(hashQuery);
      if (!schoolId) schoolId = hashParams.get('joinSchool')?.trim() || '';
      if (!token) token = hashParams.get('invite')?.trim() || '';
    }
    if (schoolId.length >= 1 && token.length >= 16) {
      return { schoolId, token };
    }
  } catch {
    // ignore
  }
  return null;
}

export function captureInviteFromUrl(): PendingInviteParams | null {
  if (typeof window === 'undefined') return null;
  const fromUrl = extractInviteFromLocation();
  if (fromUrl) {
    const wrapped = JSON.stringify({ ...fromUrl, savedAt: Date.now() });
    try {
      window.localStorage.setItem(PENDING_INVITE_STORAGE_KEY, wrapped);
    } catch {
      // ignore
    }
    try {
      window.sessionStorage.setItem(PENDING_INVITE_STORAGE_KEY, wrapped);
    } catch {
      // ignore
    }
    return fromUrl;
  }
  return readPendingInvite();
}

export function readPendingInvite(): PendingInviteParams | null {
  if (typeof window === 'undefined') return null;
  const stores: Storage[] = [];
  try {
    stores.push(window.localStorage);
  } catch {
    // ignore
  }
  try {
    stores.push(window.sessionStorage);
  } catch {
    // ignore
  }
  for (const store of stores) {
    try {
      const raw = store.getItem(PENDING_INVITE_STORAGE_KEY);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Partial<PendingInviteParams & { savedAt?: number }>;
      if (parsed.savedAt && Date.now() - parsed.savedAt > INVITE_TTL_MS) {
        store.removeItem(PENDING_INVITE_STORAGE_KEY);
        continue;
      }
      if (parsed.schoolId && parsed.token && parsed.token.length >= 16) {
        return { schoolId: parsed.schoolId, token: parsed.token };
      }
    } catch {
      // ignore
    }
  }
  return null;
}

export function clearPendingInvite(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PENDING_INVITE_STORAGE_KEY);
  } catch {
    // ignore
  }
  try {
    window.sessionStorage.removeItem(PENDING_INVITE_STORAGE_KEY);
  } catch {
    // ignore
  }
  try {
    const url = new URL(window.location.href);
    let changed = false;
    if (url.searchParams.has('invite') || url.searchParams.has('joinSchool')) {
      url.searchParams.delete('invite');
      url.searchParams.delete('joinSchool');
      changed = true;
    }
    if (url.hash.includes('?')) {
      url.hash = url.hash.slice(0, url.hash.indexOf('?'));
      changed = true;
    }
    if (changed) {
      window.history.replaceState({}, '', url.toString());
    }
  } catch {
    // ignore
  }
}

export async function lookupMySchoolMembership(
  userEmail: string,
  onError?: (err: unknown) => void
): Promise<MemberDirectoryEntry | null> {
  const email = normalizeEmail(userEmail);
  if (!email) return null;
  const emailId = emailToMemberId(email);
  const path = `memberDirectory/${emailId}`;
  try {
    const snap = await getDoc(doc(db, 'memberDirectory', emailId));
    if (!snap.exists()) return null;
    const data = snap.data() as MemberDirectoryEntry;
    if (data.email !== email || data.status !== 'ACTIVE') return null;
    return data;
  } catch (error) {
    console.warn('lookupMySchoolMembership warning:', path, error);
    onError?.(error);
    return null;
  }
}

export async function linkMemberUidIfNeeded(
  schoolId: string,
  userEmail: string,
  userUid: string
): Promise<void> {
  const emailId = emailToMemberId(userEmail);
  const path = `schools/${schoolId}/members/${emailId}`;
  try {
    const ref = doc(db, 'schools', schoolId, 'members', emailId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const data = snap.data() as Omit<SchoolMember, 'id'>;
    if (data.status === 'ACTIVE' && data.memberUid !== userUid) {
      await updateDoc(ref, {
        memberUid: userUid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    console.warn('linkMemberUidIfNeeded warning:', path, error);
  }
}

export async function getSharedSchool(schoolId: string): Promise<SharedSchool | null> {
  const path = `schools/${schoolId}`;
  try {
    const snap = await getDoc(doc(db, 'schools', schoolId));
    if (!snap.exists()) return null;
    return snap.data() as SharedSchool;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function ensureSharedSchoolSetup(params: {
  ownerUid: string;
  ownerEmail: string;
  schoolName: string;
  preferredJoinCode?: string;
}): Promise<SharedSchool> {
  const ownerEmail = normalizeEmail(params.ownerEmail);
  const schoolName = (params.schoolName || 'EMA School').trim().slice(0, 100);
  const schoolPath = `schools/${params.ownerUid}`;

  try {
    const schoolRef = doc(db, 'schools', params.ownerUid);
    const existingSnap = await getDoc(schoolRef);
    if (existingSnap.exists()) {
      return existingSnap.data() as SharedSchool;
    }

    const baseCode = normalizeJoinCode(params.preferredJoinCode || 'USSTS');
    const fallbackCode = normalizeJoinCode(
      `${baseCode.slice(0, 14)}_${params.ownerUid.slice(0, 6).toUpperCase()}`
    );

    let chosenCode = baseCode.length >= 3 ? baseCode : fallbackCode;
    const codeSnap = await getDoc(doc(db, 'schoolCodes', chosenCode));
    if (codeSnap.exists() && (codeSnap.data()?.schoolId as string) !== params.ownerUid) {
      chosenCode = fallbackCode;
    }

    const batch = writeBatch(db);
    const schoolPayload = {
      schoolId: params.ownerUid,
      ownerUid: params.ownerUid,
      ownerEmail,
      schoolName,
      joinCode: chosenCode,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    batch.set(schoolRef, schoolPayload);
    batch.set(doc(db, 'schoolCodes', chosenCode), {
      joinCode: chosenCode,
      schoolId: params.ownerUid,
      schoolName,
      ownerUid: params.ownerUid,
      active: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      schoolId: params.ownerUid,
      ownerUid: params.ownerUid,
      ownerEmail,
      schoolName,
      joinCode: chosenCode,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, schoolPath);
  }
}

export async function updateSharedSchoolCode(params: {
  schoolId: string;
  oldCode: string;
  newCode: string;
  schoolName: string;
}): Promise<{ ok: true; joinCode: string } | { ok: false; reason: 'invalid' | 'taken' }> {
  const nextCode = normalizeJoinCode(params.newCode);
  const prevCode = normalizeJoinCode(params.oldCode);
  if (nextCode.length < 3 || nextCode.length > 24) {
    return { ok: false, reason: 'invalid' };
  }
  const schoolName = (params.schoolName || 'EMA School').trim().slice(0, 100);
  const path = `schoolCodes/${nextCode}`;

  try {
    if (nextCode !== prevCode) {
      const existing = await getDoc(doc(db, 'schoolCodes', nextCode));
      if (existing.exists() && (existing.data()?.schoolId as string) !== params.schoolId) {
        return { ok: false, reason: 'taken' };
      }
    }

    const batch = writeBatch(db);
    batch.update(doc(db, 'schools', params.schoolId), {
      schoolName,
      joinCode: nextCode,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'schoolCodes', nextCode), {
      joinCode: nextCode,
      schoolId: params.schoolId,
      schoolName,
      ownerUid: params.schoolId,
      active: true,
      updatedAt: serverTimestamp(),
    });
    if (prevCode && prevCode !== nextCode) {
      batch.delete(doc(db, 'schoolCodes', prevCode));
    }
    await batch.commit();
    return { ok: true, joinCode: nextCode };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertSchoolMember(params: {
  schoolId: string;
  schoolName: string;
  addedByUid: string;
  email: string;
  displayName: string;
  role: AccessRole;
  roles?: AccessRole[];
  status: MemberStatus;
  assignedClassId?: string;
  assignedStream?: string;
  assignedSubjectCodes?: string[];
  isExisting: boolean;
}): Promise<void> {
  const email = normalizeEmail(params.email);
  const emailId = emailToMemberId(email);
  const schoolName = (params.schoolName || 'EMA School').trim().slice(0, 100);
  const displayName = (params.displayName || email.split('@')[0] || 'Member').trim().slice(0, 80);
  const normalizedRoles = normalizeRoles(params.role, params.roles);
  const primaryRole = primaryRoleFromRoles(normalizedRoles);
  const cleanClassId = (params.assignedClassId || '').trim().slice(0, 128);
  const cleanStream = (params.assignedStream || '').trim().slice(0, 20);
  const cleanSubjects = normalizeSubjectCodes(params.assignedSubjectCodes);

  const memberRef = doc(db, 'schools', params.schoolId, 'members', emailId);
  const dirRef = doc(db, 'memberDirectory', emailId);
  const path = `schools/${params.schoolId}/members/${emailId}`;

  try {
    const batch = writeBatch(db);
    if (params.isExisting) {
      batch.update(memberRef, {
        displayName,
        role: primaryRole,
        roles: normalizedRoles,
        status: params.status,
        assignedClassId: cleanClassId,
        assignedStream: cleanStream,
        assignedSubjectCodes: cleanSubjects,
        updatedAt: serverTimestamp(),
      });
      batch.set(
        dirRef,
        {
          emailId,
          email,
          schoolId: params.schoolId,
          ownerUid: params.schoolId,
          schoolName,
          role: primaryRole,
          roles: normalizedRoles,
          assignedClassId: cleanClassId,
          assignedStream: cleanStream,
          assignedSubjectCodes: cleanSubjects,
          status: params.status,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      batch.set(memberRef, {
        schoolId: params.schoolId,
        ownerUid: params.schoolId,
        email,
        displayName,
        role: primaryRole,
        roles: normalizedRoles,
        status: params.status,
        assignedClassId: cleanClassId,
        assignedStream: cleanStream,
        assignedSubjectCodes: cleanSubjects,
        addedByUid: params.addedByUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(dirRef, {
        emailId,
        email,
        schoolId: params.schoolId,
        ownerUid: params.schoolId,
        schoolName,
        role: primaryRole,
        roles: normalizedRoles,
        assignedClassId: cleanClassId,
        assignedStream: cleanStream,
        assignedSubjectCodes: cleanSubjects,
        status: params.status,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      params.isExisting ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function removeSchoolMember(params: {
  schoolId: string;
  email: string;
}): Promise<void> {
  const emailId = emailToMemberId(params.email);
  const path = `schools/${params.schoolId}/members/${emailId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'schools', params.schoolId, 'members', emailId));
    batch.delete(doc(db, 'memberDirectory', emailId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==================== DIRECT INVITE LINKS ====================

export async function createSchoolInvite(params: {
  schoolId: string;
  schoolName: string;
  createdByUid: string;
  label: string;
  roles: AccessRole[];
  assignedClassId?: string;
  assignedStream?: string;
  assignedSubjectCodes?: string[];
  maxUses: number;
}): Promise<{ invite: SchoolInvite; url: string }> {
  const token = generateInviteToken(28);
  const normalizedRoles = normalizeRoles('SUBJECT_TEACHER', params.roles);
  const primaryRole = primaryRoleFromRoles(normalizedRoles);
  const schoolName = (params.schoolName || 'EMA School').trim().slice(0, 100);
  const label = (params.label || 'Kiungo cha Mwalimu').trim().slice(0, 80);
  const cleanClassId = (params.assignedClassId || '').trim().slice(0, 128);
  const cleanStream = (params.assignedStream || '').trim().slice(0, 20);
  const cleanSubjects = normalizeSubjectCodes(params.assignedSubjectCodes);
  const maxUses = Math.max(1, Math.min(200, Math.round(params.maxUses || 1)));
  const path = `schools/${params.schoolId}/invites/${token}`;

  try {
    await setDoc(doc(db, 'schools', params.schoolId, 'invites', token), {
      token,
      schoolId: params.schoolId,
      ownerUid: params.schoolId,
      schoolName,
      label,
      role: primaryRole,
      roles: normalizedRoles,
      assignedClassId: cleanClassId,
      assignedStream: cleanStream,
      assignedSubjectCodes: cleanSubjects,
      maxUses,
      usedCount: 0,
      active: true,
      createdByUid: params.createdByUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    invite: {
      id: token,
      token,
      schoolId: params.schoolId,
      ownerUid: params.schoolId,
      schoolName,
      label,
      role: primaryRole,
      roles: normalizedRoles,
      assignedClassId: cleanClassId,
      assignedStream: cleanStream,
      assignedSubjectCodes: cleanSubjects,
      maxUses,
      usedCount: 0,
      active: true,
      createdByUid: params.createdByUid,
    },
    url: buildInviteUrl(params.schoolId, token),
  };
}

export async function toggleSchoolInviteActive(params: {
  schoolId: string;
  token: string;
  active: boolean;
}): Promise<void> {
  const path = `schools/${params.schoolId}/invites/${params.token}`;
  try {
    await updateDoc(doc(db, 'schools', params.schoolId, 'invites', params.token), {
      active: params.active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSchoolInvite(params: {
  schoolId: string;
  token: string;
}): Promise<void> {
  const path = `schools/${params.schoolId}/invites/${params.token}`;
  try {
    await deleteDoc(doc(db, 'schools', params.schoolId, 'invites', params.token));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function redeemSchoolInvite(params: {
  schoolId: string;
  token: string;
  userUid: string;
  email: string;
  displayName: string;
}): Promise<
  | { ok: true; schoolName: string; roles: AccessRole[] }
  | { ok: false; reason: 'not_found' | 'expired' | 'owner' | 'already_member' | 'revoked' }
> {
  if (params.schoolId === params.userUid) {
    return { ok: false, reason: 'owner' };
  }
  const email = normalizeEmail(params.email);
  const emailId = emailToMemberId(email);
  const inviteRef = doc(db, 'schools', params.schoolId, 'invites', params.token);
  const memberRef = doc(db, 'schools', params.schoolId, 'members', emailId);
  const dirRef = doc(db, 'memberDirectory', emailId);
  const path = `schools/${params.schoolId}/invites/${params.token}`;

  try {
    // Check if user already belongs to a school (or was revoked)
    const existingDir = await getDoc(dirRef);
    if (existingDir.exists()) {
      const dirData = existingDir.data() as MemberDirectoryEntry;
      if (dirData.status === 'ACTIVE') {
        return { ok: false, reason: 'already_member' };
      }
      if (dirData.status === 'REVOKED') {
        return { ok: false, reason: 'revoked' };
      }
    }

    const inviteSnap = await getDoc(inviteRef);
    if (!inviteSnap.exists()) return { ok: false, reason: 'not_found' };
    const invite = inviteSnap.data() as SchoolInvite;

    if (!invite.active || invite.usedCount >= invite.maxUses) {
      return { ok: false, reason: 'expired' };
    }

    // Preserve exact role/roles order and scope values stored on the invite so server equality checks always pass
    const roles: AccessRole[] =
      Array.isArray(invite.roles) && invite.roles.length > 0 ? invite.roles : [invite.role];
    const primaryRole: AccessRole = invite.role;
    const cleanClassId = typeof invite.assignedClassId === 'string' ? invite.assignedClassId : '';
    const cleanStream = typeof invite.assignedStream === 'string' ? invite.assignedStream : '';
    const cleanSubjects = Array.isArray(invite.assignedSubjectCodes)
      ? invite.assignedSubjectCodes
      : [];
    const displayName = (params.displayName || email.split('@')[0] || 'Mwalimu').trim().slice(0, 80);
    const nextUsed = invite.usedCount + 1;
    const stillActive = nextUsed < invite.maxUses;

    const batch = writeBatch(db);
    batch.set(memberRef, {
      schoolId: params.schoolId,
      ownerUid: params.schoolId,
      email,
      displayName,
      role: primaryRole,
      roles,
      status: 'ACTIVE',
      memberUid: params.userUid,
      assignedClassId: cleanClassId,
      assignedStream: cleanStream,
      assignedSubjectCodes: cleanSubjects,
      inviteToken: params.token,
      addedByUid: params.userUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(dirRef, {
      emailId,
      email,
      schoolId: params.schoolId,
      ownerUid: params.schoolId,
      schoolName: invite.schoolName,
      role: primaryRole,
      roles,
      assignedClassId: cleanClassId,
      assignedStream: cleanStream,
      assignedSubjectCodes: cleanSubjects,
      status: 'ACTIVE',
      updatedAt: serverTimestamp(),
    });
    batch.update(inviteRef, {
      usedCount: nextUsed,
      active: stillActive,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    return { ok: true, schoolName: invite.schoolName, roles };
  } catch (error) {
    console.error('redeemSchoolInvite failed:', path, error);
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ==================== JOIN REQUESTS (BY SCHOOL CODE) ====================

export async function submitJoinRequestByCode(params: {
  joinCode: string;
  requesterUid: string;
  email: string;
  displayName: string;
  requestedRole: SelfRequestRole;
}): Promise<{ ok: true; schoolName: string } | { ok: false; reason: 'invalid' | 'not_found' }> {
  const code = normalizeJoinCode(params.joinCode);
  if (code.length < 3) return { ok: false, reason: 'invalid' };
  const email = normalizeEmail(params.email);
  const emailId = emailToMemberId(email);
  const displayName = (params.displayName || email.split('@')[0] || 'User').trim().slice(0, 80);

  try {
    const codeSnap = await getDoc(doc(db, 'schoolCodes', code));
    if (!codeSnap.exists()) return { ok: false, reason: 'not_found' };
    const codeData = codeSnap.data() as {
      schoolId: string;
      schoolName: string;
      active: boolean;
    };
    if (!codeData.active || !codeData.schoolId) {
      return { ok: false, reason: 'not_found' };
    }

    const reqRef = doc(db, 'schools', codeData.schoolId, 'joinRequests', emailId);
    await setDoc(reqRef, {
      schoolId: codeData.schoolId,
      email,
      displayName,
      requestedRole: params.requestedRole,
      status: 'PENDING',
      requesterUid: params.requesterUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ok: true, schoolName: codeData.schoolName };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `schoolCodes/${code}`);
  }
}

export async function approveJoinRequest(params: {
  schoolId: string;
  schoolName: string;
  adminUid: string;
  request: SchoolJoinRequest;
  assignedRole: AccessRole;
  assignedRoles?: AccessRole[];
  assignedClassId?: string;
  assignedStream?: string;
  assignedSubjectCodes?: string[];
  existingMember: boolean;
}): Promise<void> {
  const email = normalizeEmail(params.request.email);
  const emailId = emailToMemberId(email);
  const schoolName = (params.schoolName || 'EMA School').trim().slice(0, 100);
  const normalizedRoles = normalizeRoles(params.assignedRole, params.assignedRoles);
  const primaryRole = primaryRoleFromRoles(normalizedRoles);
  const cleanClassId = (params.assignedClassId || '').trim().slice(0, 128);
  const cleanStream = (params.assignedStream || '').trim().slice(0, 20);
  const cleanSubjects = normalizeSubjectCodes(params.assignedSubjectCodes);
  const path = `schools/${params.schoolId}/joinRequests/${emailId}`;

  try {
    const batch = writeBatch(db);
    const memberRef = doc(db, 'schools', params.schoolId, 'members', emailId);
    const dirRef = doc(db, 'memberDirectory', emailId);
    const reqRef = doc(db, 'schools', params.schoolId, 'joinRequests', emailId);

    if (params.existingMember) {
      batch.update(memberRef, {
        displayName: params.request.displayName.trim().slice(0, 80),
        role: primaryRole,
        roles: normalizedRoles,
        status: 'ACTIVE',
        assignedClassId: cleanClassId,
        assignedStream: cleanStream,
        assignedSubjectCodes: cleanSubjects,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(memberRef, {
        schoolId: params.schoolId,
        ownerUid: params.schoolId,
        email,
        displayName: params.request.displayName.trim().slice(0, 80),
        role: primaryRole,
        roles: normalizedRoles,
        status: 'ACTIVE',
        memberUid: params.request.requesterUid,
        assignedClassId: cleanClassId,
        assignedStream: cleanStream,
        assignedSubjectCodes: cleanSubjects,
        addedByUid: params.adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(dirRef, {
      emailId,
      email,
      schoolId: params.schoolId,
      ownerUid: params.schoolId,
      schoolName,
      role: primaryRole,
      roles: normalizedRoles,
      assignedClassId: cleanClassId,
      assignedStream: cleanStream,
      assignedSubjectCodes: cleanSubjects,
      status: 'ACTIVE',
      updatedAt: serverTimestamp(),
    });

    batch.update(reqRef, {
      status: 'APPROVED',
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function rejectJoinRequest(params: {
  schoolId: string;
  email: string;
}): Promise<void> {
  const emailId = emailToMemberId(params.email);
  const path = `schools/${params.schoolId}/joinRequests/${emailId}`;
  try {
    await updateDoc(doc(db, 'schools', params.schoolId, 'joinRequests', emailId), {
      status: 'REJECTED',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteJoinRequest(params: {
  schoolId: string;
  email: string;
}): Promise<void> {
  const emailId = emailToMemberId(params.email);
  const path = `schools/${params.schoolId}/joinRequests/${emailId}`;
  try {
    await deleteDoc(doc(db, 'schools', params.schoolId, 'joinRequests', emailId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
