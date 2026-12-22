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
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, googleProvider, testConnection, handleFirestoreError, OperationType } from '../lib/firebase';
import { ensureSchoolProfile, updateUserLanguage } from '../lib/firestoreService';
import { setActiveRole, type AccessRole } from '../lib/accessControl';
import {
  linkMemberUidIfNeeded,
  lookupMySchoolMembership,
  type MemberDirectoryEntry,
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
  membership: MemberDirectoryEntry | null;
  serverRole: AccessRole;
  sharedSchool: SharedSchool | null;
  schoolMembers: SchoolMember[];
  joinRequests: SchoolJoinRequest[];
  sharedAnnouncement: SchoolAnnouncement | null;
  refreshMembership: () => Promise<void>;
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
  const [sharedSchool, setSharedSchool] = useState<SharedSchool | null>(null);
  const [schoolMembers, setSchoolMembers] = useState<SchoolMember[]>([]);
  const [joinRequests, setJoinRequests] = useState<SchoolJoinRequest[]>([]);
  const [sharedAnnouncement, setSharedAnnouncement] = useState<SchoolAnnouncement | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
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
      }, 3600);
    },
    [dismissToast]
  );

  const refreshMembership = useCallback(async () => {
    setMembershipTick((prev) => prev + 1);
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
    setJoinRequests([]);
    setSharedAnnouncement(null);
  }, []);

  useEffect(() => {
    testConnection();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setSchoolId(null);
        setMembership(null);
        setServerRole('HEAD_OF_SCHOOL');
        setMembershipResolved(false);
        clearSchoolState();
        setDataLoading(false);
      }
    });
    return unsubscribe;
  }, [clearSchoolState]);

  // Step 1: Resolve which shared school workspace this verified Gmail belongs to
  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    setMembershipResolved(false);
    setDataLoading(true);

    const resolve = async () => {
      const email = user.email;
      const entry = email ? await lookupMySchoolMembership(email) : null;
      if (!active) return;

      if (entry && entry.schoolId && entry.schoolId !== user.uid && entry.status === 'ACTIVE') {
        setMembership(entry);
        setSchoolId(entry.schoolId);
        setServerRole(entry.role);
        setActiveRole(entry.role);
        if (email) {
          void linkMemberUidIfNeeded(entry.schoolId, email, user.uid);
        }
      } else {
        setMembership(null);
        setSchoolId(user.uid);
        setServerRole('HEAD_OF_SCHOOL');
      }
      setMembershipResolved(true);
    };

    void resolve();
    return () => {
      active = false;
    };
  }, [authReady, user?.uid, user?.email, membershipTick]);

  // Step 2: Subscribe ONLY to collections allowed by the user's server-enforced role
  useEffect(() => {
    if (!authReady || !user || !membershipResolved || !schoolId) return;

    const ownerMode = schoolId === user.uid;
    const isAdmin = ownerMode || serverRole === 'HEAD_OF_SCHOOL' || serverRole === 'ACADEMIC';
    const isClassTeacherOrAdmin = isAdmin || serverRole === 'CLASS_TEACHER';
    const isTeachingStaffOrAdmin =
      isAdmin || serverRole === 'CLASS_TEACHER' || serverRole === 'SUBJECT_TEACHER';

    setDataLoading(true);
    clearSchoolState();
    let active = true;
    const initialLoaded = {
      profile: false,
      classes: false,
      subjects: false,
      students: false,
      teachers: !isTeachingStaffOrAdmin,
    };

    const markLoaded = (key: keyof typeof initialLoaded) => {
      initialLoaded[key] = true;
      if (active && Object.values(initialLoaded).every(Boolean)) {
        setDataLoading(false);
      }
    };

    if (ownerMode) {
      ensureSchoolProfile(schoolId, getInitialLanguage()).catch((err) => {
        console.error('ensureSchoolProfile error:', err);
      });
    }

    const unsubs: Array<() => void> = [];

    const profilePath = `users/${schoolId}`;
    unsubs.push(
      onSnapshot(
        doc(db, 'users', schoolId),
        (snap) => {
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
          handleFirestoreError(error, OperationType.GET, profilePath);
        }
      )
    );

    const classesPath = `users/${schoolId}/classes`;
    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', schoolId, 'classes'), orderBy('name'), limit(200)),
        (snap) => {
          setClasses(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SchoolClass, 'id'>) }))
          );
          markLoaded('classes');
        },
        (error) => {
          markLoaded('classes');
          handleFirestoreError(error, OperationType.LIST, classesPath);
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
            handleFirestoreError(error, OperationType.LIST, teachersPath);
          }
        )
      );
    }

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
          handleFirestoreError(error, OperationType.LIST, subjectsPath);
        }
      )
    );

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
          handleFirestoreError(error, OperationType.LIST, studentsPath);
        }
      )
    );

    if (isClassTeacherOrAdmin) {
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
            handleFirestoreError(error, OperationType.LIST, attendancePath);
          }
        )
      );
    }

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
          handleFirestoreError(error, OperationType.LIST, timetablePath);
        }
      )
    );

    const examsPath = `users/${schoolId}/exams`;
    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', schoolId, 'exams'), orderBy('createdAt', 'desc'), limit(200)),
        (snap) => {
          setExams(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Exam, 'id'>) })));
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, examsPath);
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
          handleFirestoreError(error, OperationType.LIST, resultsPath);
        }
      )
    );

    if (isClassTeacherOrAdmin) {
      const smsPath = `users/${schoolId}/smsLogs`;
      unsubs.push(
        onSnapshot(
          query(collection(db, 'users', schoolId, 'smsLogs'), orderBy('createdAt', 'desc'), limit(300)),
          (snap) => {
            setSmsLogs(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SmsLog, 'id'>) })));
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, smsPath);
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

      // Shared school collaboration header, members, and pending join requests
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
  }, [authReady, user?.uid, membershipResolved, schoolId, serverRole, clearSchoolState]);

  const isSchoolOwner = Boolean(user?.uid && schoolId === user.uid);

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
        (schoolId === user?.uid || serverRole === 'HEAD_OF_SCHOOL' || serverRole === 'ACADEMIC');
      if (canEditSchool && schoolId && profile) {
        try {
          await updateUserLanguage(schoolId, nextLang);
        } catch (error) {
          console.error('Failed to persist language preference:', error);
        }
      }
    },
    [user?.uid, schoolId, serverRole, profile]
  );

  const t = useMemo(() => TRANSLATIONS[language], [language]);

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      schoolId,
      isSchoolOwner,
      membership,
      serverRole,
      sharedSchool,
      schoolMembers,
      joinRequests,
      sharedAnnouncement,
      refreshMembership,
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
      membership,
      serverRole,
      sharedSchool,
      schoolMembers,
      joinRequests,
      sharedAnnouncement,
      refreshMembership,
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
