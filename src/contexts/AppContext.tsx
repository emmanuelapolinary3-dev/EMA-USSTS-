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
} from 'firebase/firestore';
import { auth, db, googleProvider, testConnection, handleFirestoreError, OperationType } from '../lib/firebase';
import { ensureSchoolProfile, updateUserLanguage } from '../lib/firestoreService';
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

  useEffect(() => {
    document.documentElement.lang = language === 'SW' ? 'sw' : 'en';
    try {
      localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // Ignore storage access errors
    }
  }, [language]);

  useEffect(() => {
    testConnection();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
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
        setDataLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const uid = user?.uid;
    if (!authReady || !uid) return;

    setDataLoading(true);
    let active = true;
    const initialLoaded = {
      profile: false,
      classes: false,
      teachers: false,
      subjects: false,
      students: false,
    };

    const markLoaded = (key: keyof typeof initialLoaded) => {
      initialLoaded[key] = true;
      if (active && Object.values(initialLoaded).every(Boolean)) {
        setDataLoading(false);
      }
    };

    // Ensure root profile document exists for new Google users
    ensureSchoolProfile(uid, getInitialLanguage()).catch((err) => {
      console.error('ensureSchoolProfile error:', err);
    });

    const profilePath = `users/${uid}`;
    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as SchoolProfile;
          setProfile(data);
          if (data.language === 'SW' || data.language === 'EN') {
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
    );

    const classesPath = `users/${uid}/classes`;
    const unsubClasses = onSnapshot(
      query(collection(db, 'users', uid, 'classes'), orderBy('name'), limit(200)),
      (snap) => {
        const list: SchoolClass[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SchoolClass, 'id'>),
        }));
        setClasses(list);
        markLoaded('classes');
      },
      (error) => {
        markLoaded('classes');
        handleFirestoreError(error, OperationType.LIST, classesPath);
      }
    );

    const teachersPath = `users/${uid}/teachers`;
    const unsubTeachers = onSnapshot(
      query(collection(db, 'users', uid, 'teachers'), orderBy('fullName'), limit(300)),
      (snap) => {
        const list: Teacher[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Teacher, 'id'>),
        }));
        setTeachers(list);
        markLoaded('teachers');
      },
      (error) => {
        markLoaded('teachers');
        handleFirestoreError(error, OperationType.LIST, teachersPath);
      }
    );

    const subjectsPath = `users/${uid}/subjects`;
    const unsubSubjects = onSnapshot(
      query(collection(db, 'users', uid, 'subjects'), orderBy('name'), limit(300)),
      (snap) => {
        const list: Subject[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Subject, 'id'>),
        }));
        setSubjects(list);
        markLoaded('subjects');
      },
      (error) => {
        markLoaded('subjects');
        handleFirestoreError(error, OperationType.LIST, subjectsPath);
      }
    );

    const studentsPath = `users/${uid}/students`;
    const unsubStudents = onSnapshot(
      query(collection(db, 'users', uid, 'students'), orderBy('fullName'), limit(1500)),
      (snap) => {
        const list: Student[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Student, 'id'>),
        }));
        setStudents(list);
        markLoaded('students');
      },
      (error) => {
        markLoaded('students');
        handleFirestoreError(error, OperationType.LIST, studentsPath);
      }
    );

    // Phase B live collections
    const attendancePath = `users/${uid}/attendance`;
    const unsubAttendance = onSnapshot(
      query(collection(db, 'users', uid, 'attendance'), orderBy('dateKey', 'desc'), limit(200)),
      (snap) => {
        setAttendanceRecords(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AttendanceRecord, 'id'>) }))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, attendancePath);
      }
    );

    const timetablePath = `users/${uid}/timetable`;
    const unsubTimetable = onSnapshot(
      query(collection(db, 'users', uid, 'timetable'), limit(600)),
      (snap) => {
        setTimetableSlots(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TimetableSlot, 'id'>) }))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, timetablePath);
      }
    );

    const examsPath = `users/${uid}/exams`;
    const unsubExams = onSnapshot(
      query(collection(db, 'users', uid, 'exams'), orderBy('createdAt', 'desc'), limit(200)),
      (snap) => {
        setExams(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Exam, 'id'>) })));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, examsPath);
      }
    );

    const resultsPath = `users/${uid}/examResults`;
    const unsubResults = onSnapshot(
      query(collection(db, 'users', uid, 'examResults'), limit(2000)),
      (snap) => {
        setExamResults(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExamResult, 'id'>) }))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, resultsPath);
      }
    );

    const smsPath = `users/${uid}/smsLogs`;
    const unsubSms = onSnapshot(
      query(collection(db, 'users', uid, 'smsLogs'), orderBy('createdAt', 'desc'), limit(300)),
      (snap) => {
        setSmsLogs(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SmsLog, 'id'>) })));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, smsPath);
      }
    );

    // Phase C live collections
    const budgetsPath = `users/${uid}/examBudgets`;
    const unsubBudgets = onSnapshot(
      query(collection(db, 'users', uid, 'examBudgets'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        setExamBudgets(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExamBudget, 'id'>) }))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, budgetsPath);
      }
    );

    const dutyLettersPath = `users/${uid}/dutyLetters`;
    const unsubDutyLetters = onSnapshot(
      query(collection(db, 'users', uid, 'dutyLetters'), orderBy('createdAt', 'desc'), limit(300)),
      (snap) => {
        setDutyLetters(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DutyLetter, 'id'>) }))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, dutyLettersPath);
      }
    );

    return () => {
      active = false;
      unsubProfile();
      unsubClasses();
      unsubTeachers();
      unsubSubjects();
      unsubStudents();
      unsubAttendance();
      unsubTimetable();
      unsubExams();
      unsubResults();
      unsubSms();
      unsubBudgets();
      unsubDutyLetters();
    };
  }, [authReady, user?.uid]);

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
      if (user?.uid && profile) {
        try {
          await updateUserLanguage(user.uid, nextLang);
        } catch (error) {
          console.error('Failed to persist language preference:', error);
        }
      }
    },
    [user?.uid, profile]
  );

  const t = useMemo(() => TRANSLATIONS[language], [language]);

  const value = useMemo<AppContextValue>(
    () => ({
      user,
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
