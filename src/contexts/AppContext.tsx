import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  collection,
  onSnapshot,
  query,
  limit,
  orderBy,
  enableNetwork,
  type Timestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  testConnection,
  handleFirestoreError,
  isOfflineError,
  OperationType,
} from '../lib/firebase';
import { ensureSchoolProfile, updateUserLanguage } from '../lib/firestoreService';
import {
  formatRolesLabel,
  isAdminRoles,
  normalizeRoles,
  setActiveRole,
  type AccessRole,
} from '../lib/accessControl';
import {
  captureInviteFromUrl,
  clearPendingInvite,
  emailToMemberId,
  linkMemberUidIfNeeded,
  lookupMySchoolMembership,
  readPendingInvite,
  redeemSchoolInvite,
  type MemberDirectoryEntry,
  type SchoolInvite,
  type SchoolJoinRequest,
  type SchoolMember,
  type SharedSchool,
} from '../lib/schoolMembership';
import type { AnnouncementCategory, SchoolAnnouncement } from '../lib/announcementStore';
import { TRANSLATIONS, type Translations } from '../i18n/translations';
import type {
  Language,
  SchoolProfile,
  SchoolClass,
  Teacher,
  Subject,
  Student,
  AttendanceRecord,
  TimetableSlot,
  Exam,
  ExamResult,
  SmsLog,
  ExamBudget,
  DutyLetter,
} from '../types/models';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface AppContextValue {
  user: User | null;
  schoolId: string | null;
  isSchoolOwner: boolean;
  isUnlinkedAccount: boolean;
  claimNewSchoolOwner: () => void;
  membership: MemberDirectoryEntry | null;
  serverRole: AccessRole;
  serverRoles: AccessRole[];
  assignedClassId: string;
  assignedStream: string;
  assignedSubjectCodes: string[];
  sharedSchool: SharedSchool | null;
  schoolMembers: SchoolMember[];
  schoolInvites: SchoolInvite[];
  joinRequests: SchoolJoinRequest[];
  sharedAnnouncement: SchoolAnnouncement | null;
  refreshMembership: () => Promise<void>;
  syncError: string | null;
  authReady: boolean;
  dataLoading: boolean;
  language: Language;
  t: Translations;
  profile: SchoolProfile | null;
  classes: SchoolClass[];
  teachers: Teacher[];
  subjects: Subject[];
  students: Student[];
  attendanceRecords: AttendanceRecord[];
  timetableSlots: TimetableSlot[];
  exams: Exam[];
  examResults: ExamResult[];
  smsLogs: SmsLog[];
  examBudgets: ExamBudget[];
  dutyLetters: DutyLetter[];
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  setLanguage: (lang: Language) => Promise<void>;
  notify: (text: string, tone?: 'success' | 'error' | 'info') => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
}

const LANG_STORAGE_KEY = 'ema_ussts_language';

const getInitialLanguage = (): Language => {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'EN' || saved === 'SW') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'SW';
};

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [membershipResolved, setMembershipResolved] = useState(false);
  const [membershipTick, setMembershipTick] = useState(0);
  const [schoolId, setSchoolId] = useState<string | null>(null);
  const [membership, setMembership] = useState<MemberDirectoryEntry | null>(null);
  const [serverRole, setServerRole] = useState<AccessRole>('HEAD_OF_SCHOOL');
  const [serverRoles, setServerRoles] = useState<AccessRole[]>(['HEAD_OF_SCHOOL']);
  const [assignedClassId, setAssignedClassId] = useState('');
  const [assignedStream, setAssignedStream] = useState('');
  const [assignedSubjectCodes, setAssignedSubjectCodes] = useState<string[]>([]);
  const [sharedSchool, setSharedSchool] = useState<SharedSchool | null>(null);
  const [schoolMembers, setSchoolMembers] = useState<SchoolMember[]>([]);
  const [schoolInvites, setSchoolInvites] = useState<SchoolInvite[]>([]);
  const [joinRequests, setJoinRequests] = useState<SchoolJoinRequest[]>([]);
  const [sharedAnnouncement, setSharedAnnouncement] = useState<SchoolAnnouncement | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [claimedOwnerUid, setClaimedOwnerUid] = useState<string | null>(null);
  const [language, setLanguageState] = useState<Language>(getInitialLanguage);
  const [profile, setProfile] = useState<SchoolProfile | null>(null);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [timetableSlots, setTimetableSlots] = useState<TimetableSlot[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [examResults, setExamResults] = useState<ExamResult[]>([]);
  const [smsLogs, setSmsLogs] = useState<SmsLog[]>([]);
  const [examBudgets, setExamBudgets] = useState<ExamBudget[]>([]);
  const [dutyLetters, setDutyLetters] = useState<DutyLetter[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (text: string, tone: 'success' | 'error' | 'info' = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3800);
    },
    [dismissToast]
  );

  const refreshMembership = useCallback(async () => {
    try {
      await enableNetwork(db);
    } catch {
      // ignore if network enable fails transiently
    }
    setSyncError(null);
    setMembershipTick((prev) => prev + 1);
  }, []);

  const claimNewSchoolOwner = useCallback(() => {
    if (!user?.uid) return;
    try {
      localStorage.setItem(`ema_new_school_owner_${user.uid}`, '1');
    } catch {
      // ignore storage errors
    }
    setClaimedOwnerUid(user.uid);
    void ensureSchoolProfile(user.uid, getInitialLanguage()).catch((err) => {
      console.error('ensureSchoolProfile error:', err);
    });
  }, [user?.uid]);

  useEffect(() => {
    // Capture invite token immediately on initial page load (even before Google sign-in)
    captureInviteFromUrl();
  }, []);

  useEffect(() => {
    document.documentElement.lang = language === 'SW' ? 'sw' : 'en';
    try {
      localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // Ignore storage access errors
    }
  }, [language]);

  const clearSchoolState = useCallback(() => {
    setProfile(null);
    setClasses([]);
    setTeachers([]);
    setSubjects([]);
    setStudents([]);
    setAttendanceRecords([]);
    setTimetableSlots([]);
    setExams([]);
    setExamResults([]);
    setSmsLogs([]);
    setExamBudgets([]);
    setDutyLetters([]);
    setSharedSchool(null);
    setSchoolMembers([]);
    setSchoolInvites([]);
    setJoinRequests([]);
    setSharedAnnouncement(null);
  }, []);

  useEffect(() => {
    let active = true;
    void testConnection().then((online) => {
      if (!active || online) return;
      setSyncError('firestore (offline — backend unreachable)');
    });
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        try {
          const claimed = localStorage.getItem(`ema_new_school_owner_${currentUser.uid}`) === '1';
          setClaimedOwnerUid(claimed ? currentUser.uid : null);
        } catch {
          setClaimedOwnerUid(null);
        }
      } else {
        setClaimedOwnerUid(null);
        setSchoolId(null);
        setMembership(null);
        setServerRole('HEAD_OF_SCHOOL');
        setServerRoles(['HEAD_OF_SCHOOL']);
        setAssignedClassId('');
        setAssignedStream('');
        setAssignedSubjectCodes([]);
        setMembershipResolved(false);
        clearSchoolState();
        setDataLoading(false);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [clearSchoolState]);

  // Step 1: Redeem any pending direct invite link, then resolve which shared school this Gmail belongs to
  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    setMembershipResolved(false);
    setSyncError(null);
    setDataLoading(true);

    const captureErr = (label: string, err: unknown) => {
      const code = (err as { code?: string })?.code || '';
      const rawMsg = err instanceof Error ? err.message : String(err);
      const shortReason = code || (rawMsg.includes('permission') ? 'permission-denied' : rawMsg.slice(0, 120));
      setSyncError(`${label} (${shortReason})`);
    };

    const resolve = async () => {
      const email = user.email;
      let entry = email
        ? await lookupMySchoolMembership(email, (err) => captureErr('memberDirectory', err))
        : null;
      if (!active) return;

      // Auto-redeem direct invite link if present and user isn't already linked to a school
      const pending = captureInviteFromUrl() || readPendingInvite();
      if (pending && email && (!entry || entry.status !== 'ACTIVE')) {
        try {
          const res = await redeemSchoolInvite({
            schoolId: pending.schoolId,
            token: pending.token,
            userUid: user.uid,
            email,
            displayName: user.displayName || email.split('@')[0] || 'Mwalimu',
          });
          if (res.ok) {
            clearPendingInvite();
            const label = formatRolesLabel(res.roles, getInitialLanguage());
            notify(
              getInitialLanguage() === 'SW'
                ? `Umejiunga na ${res.schoolName} kama: ${label}`
                : `Joined ${res.schoolName} as: ${label}`,
              'success'
            );
            entry = await lookupMySchoolMembership(email);
          } else if (res.reason === 'owner') {
            clearPendingInvite();
            notify(
              getInitialLanguage() === 'SW'
                ? 'Hii ni akaunti ya mmiliki wa shule. Fungua link hii kwa akaunti ya Gmail ya mwalimu.'
                : 'This is the school owner account. Open this link with a teacher Gmail account.',
              'info'
            );
          } else if (res.reason === 'already_member') {
            clearPendingInvite();
            notify(
              getInitialLanguage() === 'SW'
                ? 'Akaunti hii tayari imeunganishwa kwenye shule.'
                : 'This Gmail account is already linked to a school.',
              'info'
            );
          } else if (res.reason === 'revoked') {
            clearPendingInvite();
            notify(
              getInitialLanguage() === 'SW'
                ? 'Akaunti hii ilisitishwa na utawala. Wasiliana na Mkuu wa Shule au Taaluma akurejeshe.'
                : 'This account was revoked. Contact your Head of School or Academic Master to restore access.',
              'error'
            );
          } else if (res.reason === 'expired') {
            clearPendingInvite();
            notify(
              getInitialLanguage() === 'SW'
                ? 'Kiungo hiki cha mwaliko kimeisha muda au kimetumika tayari.'
                : 'This invite link has expired or reached its usage limit.',
              'error'
            );
          } else if (res.reason === 'not_found') {
            clearPendingInvite();
            notify(
              getInitialLanguage() === 'SW'
                ? 'Kiungo hiki cha mwaliko hakipo au kimezimwa.'
                : 'This invite link is invalid or inactive.',
              'error'
            );
          }
        } catch (err) {
          console.error('Invite redemption failed:', err);
          captureErr('invite', err);
          notify(
            getInitialLanguage() === 'SW'
              ? 'Imeshindwa kutumia kiungo cha mwaliko. Hakikisha unatumia Gmail iliyothibitishwa na jaribu tena.'
              : 'Could not redeem invite link. Ensure your Gmail is verified and try again.',
            'error'
          );
        }
      } else if (pending && entry && entry.status === 'ACTIVE') {
        clearPendingInvite();
        notify(
          getInitialLanguage() === 'SW'
            ? `Tayari umeunganishwa na ${entry.schoolName}.`
            : `You are already connected to ${entry.schoolName}.`,
          'info'
        );
      }

      if (!active) return;

      if (entry && entry.schoolId && entry.schoolId !== user.uid && entry.status === 'ACTIVE') {
        const resolvedRoles = normalizeRoles(entry.role, entry.roles);
        setMembership(entry);
        setSchoolId(entry.schoolId);
        setServerRole(resolvedRoles[0] || entry.role);
        setServerRoles(resolvedRoles);
        setAssignedClassId(entry.assignedClassId || '');
        setAssignedStream(entry.assignedStream || '');
        setAssignedSubjectCodes(entry.assignedSubjectCodes || []);
        setActiveRole(resolvedRoles[0] || entry.role);
        if (email) {
          void linkMemberUidIfNeeded(entry.schoolId, email, user.uid);
        }
      } else {
        setMembership(null);
        setSchoolId(user.uid);
        setServerRole('HEAD_OF_SCHOOL');
        setServerRoles(['HEAD_OF_SCHOOL']);
        setAssignedClassId('');
        setAssignedStream('');
        setAssignedSubjectCodes([]);
      }
      setMembershipResolved(true);
    };

    void resolve();
    return () => {
      active = false;
    };
  }, [authReady, user?.uid, user?.email, user?.displayName, membershipTick, notify]);

  // Step 1b: Keep a linked member's roles, scopes, and revocation status synced in real time
  useEffect(() => {
    if (!authReady || !user?.email || !membershipResolved || !schoolId || schoolId === user.uid) {
      return;
    }
    const emailId = emailToMemberId(user.email);
    const memberDocRef = doc(db, 'schools', schoolId, 'members', emailId);
    const unsub = onSnapshot(
      memberDocRef,
      (snap) => {
        if (!snap.exists()) {
          // Member was removed by Head/Academic
          setMembership(null);
          setSchoolId(user.uid);
          setServerRole('HEAD_OF_SCHOOL');
          setServerRoles(['HEAD_OF_SCHOOL']);
          setAssignedClassId('');
          setAssignedStream('');
          setAssignedSubjectCodes([]);
          notify(
            getInitialLanguage() === 'SW'
              ? 'Umeondolewa kwenye mfumo wa pamoja wa shule.'
              : 'You have been removed from the shared school workspace.',
            'info'
          );
          return;
        }
        const data = snap.data() as Omit<SchoolMember, 'id'>;
        if (data.status !== 'ACTIVE') {
          setMembership(null);
          setSchoolId(user.uid);
          setServerRole('HEAD_OF_SCHOOL');
          setServerRoles(['HEAD_OF_SCHOOL']);
          setAssignedClassId('');
          setAssignedStream('');
          setAssignedSubjectCodes([]);
          notify(
            getInitialLanguage() === 'SW'
              ? 'Ufikiaji wako umesitishwa na utawala wa shule.'
              : 'Your access has been revoked by school administration.',
            'info'
          );
          return;
        }
        const nextRoles = normalizeRoles(data.role, data.roles);
        setServerRole(nextRoles[0] || data.role);
        setServerRoles(nextRoles);
        setAssignedClassId(data.assignedClassId || '');
        setAssignedStream(data.assignedStream || '');
        setAssignedSubjectCodes(data.assignedSubjectCodes || []);
        setActiveRole(nextRoles[0] || data.role);
      },
      (err) => {
        console.warn('own membership listener warning:', err);
      }
    );
    return unsub;
  }, [authReady, user?.uid, user?.email, membershipResolved, schoolId, notify]);

  // Step 2: Subscribe ONLY to collections allowed by the user's server-enforced role(s)
  useEffect(() => {
    if (!authReady || !user || !membershipResolved || !schoolId) return;

    const ownerMode = schoolId === user.uid;
    const isAdmin = ownerMode || isAdminRoles(serverRoles);
    const hasClassRole = isAdmin || serverRoles.includes('CLASS_TEACHER');
    const hasSubjectRole = isAdmin || serverRoles.includes('SUBJECT_TEACHER');
    const hasParentRole = serverRoles.includes('PARENT_STUDENT');
    const isTeachingStaffOrAdmin = hasClassRole || hasSubjectRole;
    const needsSubjects = isAdmin || hasSubjectRole || hasParentRole;
    const needsExams = isAdmin || hasSubjectRole || hasParentRole;
    const needsTimetable = isAdmin || hasParentRole;

    setDataLoading(true);
    clearSchoolState();
    let active = true;
    const initialLoaded = {
      profile: false,
      classes: false,
      subjects: !needsSubjects,
      students: false,
      teachers: !isTeachingStaffOrAdmin,
    };

    const markLoaded = (key: keyof typeof initialLoaded) => {
      initialLoaded[key] = true;
      if (active && Object.values(initialLoaded).every(Boolean)) {
        setDataLoading(false);
      }
    };

    // Do not auto-create an empty "EMA School" profile doc for unlinked teachers opening their own UID workspace
    if (ownerMode && claimedOwnerUid === user.uid) {
      ensureSchoolProfile(schoolId, getInitialLanguage()).catch((err) => {
        console.error('ensureSchoolProfile error:', err);
      });
    }

    const unsubs: Array<() => void> = [];

    const recordSnapshotError = (label: string, error: unknown) => {
      if (isOfflineError(error)) {
        setSyncError(`${label} (offline)`);
        return;
      }
      const code = (error as { code?: string })?.code || '';
      const rawMsg = error instanceof Error ? error.message : String(error);
      const shortReason = code || (rawMsg.includes('permission') ? 'permission-denied' : rawMsg.slice(0, 100));
      setSyncError(`${label} (${shortReason})`);
    };

    const clearOfflineBanner = (fromCache: boolean) => {
      if (!fromCache) {
        setSyncError((prev) => (prev && prev.includes('offline') ? null : prev));
      }
    };

    const profilePath = `users/${schoolId}`;
    unsubs.push(
      onSnapshot(
        doc(db, 'users', schoolId),
        (snap) => {
          clearOfflineBanner(snap.metadata.fromCache);
          if (snap.exists()) {
            const data = snap.data() as SchoolProfile;
            setProfile(data);
            if (ownerMode && (data.language === 'SW' || data.language === 'EN')) {
              setLanguageState(data.language);
            }
          } else {
            setProfile(null);
          }
          markLoaded('profile');
        },
        (error) => {
          markLoaded('profile');
          recordSnapshotError('profile', error);
          if (!isOfflineError(error)) {
            handleFirestoreError(error, OperationType.GET, profilePath);
          }
        }
      )
    );

    const classesPath = `users/${schoolId}/classes`;
    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', schoolId, 'classes'), orderBy('name'), limit(200)),
        (snap) => {
          clearOfflineBanner(snap.metadata.fromCache);
          setClasses(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SchoolClass, 'id'>) }))
          );
          markLoaded('classes');
        },
        (error) => {
          markLoaded('classes');
          recordSnapshotError('classes', error);
          if (!isOfflineError(error)) {
            handleFirestoreError(error, OperationType.LIST, classesPath);
          }
        }
      )
    );

    if (isTeachingStaffOrAdmin) {
      const teachersPath = `users/${schoolId}/teachers`;
      unsubs.push(
        onSnapshot(
          query(collection(db, 'users', schoolId, 'teachers'), orderBy('fullName'), limit(300)),
          (snap) => {
            setTeachers(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Teacher, 'id'>) }))
            );
            markLoaded('teachers');
          },
          (error) => {
            markLoaded('teachers');
            recordSnapshotError('teachers', error);
            if (!isOfflineError(error)) {
              handleFirestoreError(error, OperationType.LIST, teachersPath);
            }
          }
        )
      );
    }

    if (needsSubjects) {
      const subjectsPath = `users/${schoolId}/subjects`;
      unsubs.push(
        onSnapshot(
          query(collection(db, 'users', schoolId, 'subjects'), orderBy('name'), limit(300)),
          (snap) => {
            setSubjects(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Subject, 'id'>) }))
            );
            markLoaded('subjects');
          },
          (error) => {
            markLoaded('subjects');
            recordSnapshotError('subjects', error);
            if (!isOfflineError(error)) {
              handleFirestoreError(error, OperationType.LIST, subjectsPath);
            }
          }
        )
      );
    }

    const studentsPath = `users/${schoolId}/students`;
    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', schoolId, 'students'), orderBy('fullName'), limit(1500)),
        (snap) => {
          setStudents(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Student, 'id'>) }))
          );
          markLoaded('students');
        },
        (error) => {
          markLoaded('students');
          recordSnapshotError('students', error);
          if (!isOfflineError(error)) {
            handleFirestoreError(error, OperationType.LIST, studentsPath);
          }
        }
      )
    );

    if (hasClassRole) {
      const attendancePath = `users/${schoolId}/attendance`;
      unsubs.push(
        onSnapshot(
          query(collection(db, 'users', schoolId, 'attendance'), orderBy('dateKey', 'desc'), limit(200)),
          (snap) => {
            setAttendanceRecords(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AttendanceRecord, 'id'>) }))
            );
          },
          (error) => {
            recordSnapshotError('attendance', error);
            if (!isOfflineError(error)) {
              handleFirestoreError(error, OperationType.LIST, attendancePath);
            }
          }
        )
      );
    }

    if (needsTimetable) {
      const timetablePath = `users/${schoolId}/timetable`;
      unsubs.push(
        onSnapshot(
          query(collection(db, 'users', schoolId, 'timetable'), limit(600)),
          (snap) => {
            setTimetableSlots(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TimetableSlot, 'id'>) }))
            );
          },
          (error) => {
            recordSnapshotError('timetable', error);
            if (!isOfflineError(error)) {
              handleFirestoreError(error, OperationType.LIST, timetablePath);
            }
          }
        )
      );
    }

    if (needsExams) {
      const examsPath = `users/${schoolId}/exams`;
      unsubs.push(
        onSnapshot(
          query(collection(db, 'users', schoolId, 'exams'), orderBy('createdAt', 'desc'), limit(200)),
          (snap) => {
            setExams(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Exam, 'id'>) })));
          },
          (error) => {
            recordSnapshotError('exams', error);
            if (!isOfflineError(error)) {
              handleFirestoreError(error, OperationType.LIST, examsPath);
            }
          }
        )
      );

      const resultsPath = `users/${schoolId}/examResults`;
      unsubs.push(
        onSnapshot(
          query(collection(db, 'users', schoolId, 'examResults'), limit(2000)),
          (snap) => {
            setExamResults(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExamResult, 'id'>) }))
            );
          },
          (error) => {
            recordSnapshotError('examResults', error);
            if (!isOfflineError(error)) {
              handleFirestoreError(error, OperationType.LIST, resultsPath);
            }
          }
        )
      );
    }

    if (hasClassRole) {
      const smsPath = `users/${schoolId}/smsLogs`;
      unsubs.push(
        onSnapshot(
          query(collection(db, 'users', schoolId, 'smsLogs'), orderBy('createdAt', 'desc'), limit(300)),
          (snap) => {
            setSmsLogs(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SmsLog, 'id'>) })));
          },
          (error) => {
            recordSnapshotError('smsLogs', error);
            if (!isOfflineError(error)) {
              handleFirestoreError(error, OperationType.LIST, smsPath);
            }
          }
        )
      );
    }

    if (isAdmin) {
      const budgetsPath = `users/${schoolId}/examBudgets`;
      unsubs.push(
        onSnapshot(
          query(collection(db, 'users', schoolId, 'examBudgets'), orderBy('createdAt', 'desc'), limit(150)),
          (snap) => {
            setExamBudgets(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExamBudget, 'id'>) }))
            );
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, budgetsPath);
          }
        )
      );

      const dutyLettersPath = `users/${schoolId}/dutyLetters`;
      unsubs.push(
        onSnapshot(
          query(collection(db, 'users', schoolId, 'dutyLetters'), orderBy('createdAt', 'desc'), limit(300)),
          (snap) => {
            setDutyLetters(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DutyLetter, 'id'>) }))
            );
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, dutyLettersPath);
          }
        )
      );

      unsubs.push(
        onSnapshot(
          doc(db, 'schools', schoolId),
          (snap) => {
            setSharedSchool(snap.exists() ? (snap.data() as SharedSchool) : null);
          },
          (error) => {
            console.warn('sharedSchool listener warning:', error);
          }
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'schools', schoolId, 'members'), limit(200)),
          (snap) => {
            const list = snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<SchoolMember, 'id'>),
            }));
            list.sort((a, b) => a.displayName.localeCompare(b.displayName));
            setSchoolMembers(list);
          },
          (error) => {
            console.warn('schoolMembers listener warning:', error);
          }
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'schools', schoolId, 'invites'), limit(100)),
          (snap) => {
            const list = snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<SchoolInvite, 'id'>),
            }));
            setSchoolInvites(list);
          },
          (error) => {
            console.warn('schoolInvites listener warning:', error);
          }
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'schools', schoolId, 'joinRequests'), limit(100)),
          (snap) => {
            const list = snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<SchoolJoinRequest, 'id'>),
            }));
            setJoinRequests(list);
          },
          (error) => {
            console.warn('joinRequests listener warning:', error);
          }
        )
      );
    }

    // Shared school announcement (live on every member's dashboard)
    unsubs.push(
      onSnapshot(
        doc(db, 'users', schoolId, 'announcements', 'active'),
        (snap) => {
          if (snap.exists()) {
            const raw = snap.data() as {
              title?: string;
              message?: string;
              category?: AnnouncementCategory;
              imageDataUrl?: string;
              imageName?: string;
              updatedAt?: Timestamp | null;
            };
            const tsIso =
              raw.updatedAt && typeof raw.updatedAt.toDate === 'function'
                ? raw.updatedAt.toDate().toISOString()
                : new Date().toISOString();
            setSharedAnnouncement({
              id: snap.id,
              title: raw.title || '',
              message: raw.message || '',
              category: raw.category || 'ANNOUNCEMENT',
              imageDataUrl: raw.imageDataUrl,
              imageName: raw.imageName,
              updatedAt: tsIso,
            });
          } else {
            setSharedAnnouncement(null);
          }
        },
        (error) => {
          console.warn('announcement listener warning:', error);
        }
      )
    );

    return () => {
      active = false;
      for (const unsub of unsubs) {
        unsub();
      }
    };
  }, [authReady, user?.uid, membershipResolved, schoolId, claimedOwnerUid, serverRoles.join(','), clearSchoolState]);

  const isSchoolOwner = Boolean(user?.uid && schoolId === user.uid);
  const hasOwnSchoolData = Boolean(
    sharedSchool ||
      classes.length > 0 ||
      students.length > 0 ||
      teachers.length > 0 ||
      (profile && profile.schoolName && profile.schoolName !== 'EMA School')
  );
  const isUnlinkedAccount = Boolean(
    user?.uid &&
      membershipResolved &&
      !dataLoading &&
      !membership &&
      isSchoolOwner &&
      !hasOwnSchoolData &&
      claimedOwnerUid !== user.uid
  );

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Google Sign-In error:', error);
      throw error;
    }
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
  }, []);

  const setLanguage = useCallback(
    async (nextLang: Language) => {
      setLanguageState(nextLang);
      const canEditSchool =
        Boolean(user?.uid && schoolId) &&
        (schoolId === user?.uid || isAdminRoles(serverRoles));
      if (canEditSchool && schoolId && profile) {
        try {
          await updateUserLanguage(schoolId, nextLang);
        } catch (error) {
          console.error('Failed to persist language preference:', error);
        }
      }
    },
    [user?.uid, schoolId, serverRoles, profile]
  );

  const t = useMemo(() => TRANSLATIONS[language], [language]);

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      schoolId,
      isSchoolOwner,
      isUnlinkedAccount,
      claimNewSchoolOwner,
      membership,
      serverRole,
      serverRoles,
      assignedClassId,
      assignedStream,
      assignedSubjectCodes,
      sharedSchool,
      schoolMembers,
      schoolInvites,
      joinRequests,
      sharedAnnouncement,
      refreshMembership,
      syncError,
      authReady,
      dataLoading,
      language,
      t,
      profile,
      classes,
      teachers,
      subjects,
      students,
      attendanceRecords,
      timetableSlots,
      exams,
      examResults,
      smsLogs,
      examBudgets,
      dutyLetters,
      signInWithGoogle,
      signOut,
      setLanguage,
      notify,
      toasts,
      dismissToast,
    }),
    [
      user,
      schoolId,
      isSchoolOwner,
      isUnlinkedAccount,
      claimNewSchoolOwner,
      membership,
      serverRole,
      serverRoles,
      assignedClassId,
      assignedStream,
      assignedSubjectCodes,
      sharedSchool,
      schoolMembers,
      schoolInvites,
      joinRequests,
      sharedAnnouncement,
      refreshMembership,
      syncError,
      authReady,
      dataLoading,
      language,
      t,
      profile,
      classes,
      teachers,
      subjects,
      students,
      attendanceRecords,
      timetableSlots,
      exams,
      examResults,
      smsLogs,
      examBudgets,
      dutyLetters,
      signInWithGoogle,
      signOut,
      setLanguage,
      notify,
      toasts,
      dismissToast,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
