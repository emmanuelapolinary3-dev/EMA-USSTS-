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
import type { AccessRole } from './accessControl';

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
  status: MemberStatus;
  memberUid?: string;
  assignedClassId?: string;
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

export async function lookupMySchoolMembership(
  userEmail: string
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
    // Non-fatal: login still succeeds even if link update races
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

    // Pick preferredJoinCode if unused, otherwise add short UID suffix so two schools never collide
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
  status: MemberStatus;
  assignedClassId?: string;
  isExisting: boolean;
}): Promise<void> {
  const email = normalizeEmail(params.email);
  const emailId = emailToMemberId(email);
  const schoolName = (params.schoolName || 'EMA School').trim().slice(0, 100);
  const displayName = (params.displayName || email.split('@')[0] || 'Member').trim().slice(0, 80);
  const memberRef = doc(db, 'schools', params.schoolId, 'members', emailId);
  const dirRef = doc(db, 'memberDirectory', emailId);
  const path = `schools/${params.schoolId}/members/${emailId}`;

  try {
    const batch = writeBatch(db);
    if (params.isExisting) {
      const updatePayload: Record<string, unknown> = {
        displayName,
        role: params.role,
        status: params.status,
        updatedAt: serverTimestamp(),
      };
      if (params.assignedClassId?.trim()) {
        updatePayload.assignedClassId = params.assignedClassId.trim().slice(0, 128);
      }
      batch.update(memberRef, updatePayload);
      batch.set(
        dirRef,
        {
          emailId,
          email,
          schoolId: params.schoolId,
          ownerUid: params.schoolId,
          schoolName,
          role: params.role,
          status: params.status,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      const createPayload: Record<string, unknown> = {
        schoolId: params.schoolId,
        ownerUid: params.schoolId,
        email,
        displayName,
        role: params.role,
        status: params.status,
        addedByUid: params.addedByUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (params.assignedClassId?.trim()) {
        createPayload.assignedClassId = params.assignedClassId.trim().slice(0, 128);
      }
      batch.set(memberRef, createPayload);
      batch.set(dirRef, {
        emailId,
        email,
        schoolId: params.schoolId,
        ownerUid: params.schoolId,
        schoolName,
        role: params.role,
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
  existingMember: boolean;
}): Promise<void> {
  const email = normalizeEmail(params.request.email);
  const emailId = emailToMemberId(email);
  const schoolName = (params.schoolName || 'EMA School').trim().slice(0, 100);
  const path = `schools/${params.schoolId}/joinRequests/${emailId}`;

  try {
    const batch = writeBatch(db);
    const memberRef = doc(db, 'schools', params.schoolId, 'members', emailId);
    const dirRef = doc(db, 'memberDirectory', emailId);
    const reqRef = doc(db, 'schools', params.schoolId, 'joinRequests', emailId);

    if (params.existingMember) {
      batch.update(memberRef, {
        displayName: params.request.displayName.trim().slice(0, 80),
        role: params.assignedRole,
        status: 'ACTIVE',
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(memberRef, {
        schoolId: params.schoolId,
        ownerUid: params.schoolId,
        email,
        displayName: params.request.displayName.trim().slice(0, 80),
        role: params.assignedRole,
        status: 'ACTIVE',
        memberUid: params.request.requesterUid,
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
      role: params.assignedRole,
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
