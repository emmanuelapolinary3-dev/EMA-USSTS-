import {
  doc,
  collection,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  deleteField,
  serverTimestamp,
  writeBatch,
  arrayUnion,
  type DocumentData,
} from 'firebase/firestore';
import { db, handleFirestoreError, isOfflineError, OperationType } from './firebase';
import {
  FIELD_LIMITS,
  type SchoolLevel,
  type AcademicTerm,
  type Language,
  type Gender,
  type EmploymentType,
  type TeacherRole,
  type SchoolProfile,
  type AttendanceType,
  type AttendanceStatus,
  type DayOfWeek,
  type ExamStatus,
  type SmsType,
  type BudgetPayeeItem,
  type PrepItem,
  type MarkingItem,
  type InvigilationItem,
  type DutyLetterStatus,
} from '../types/models';

const clamp = (value: string, max: number): string => value.trim().slice(0, max);

const cleanStringArray = (items: string[] | undefined, maxCount: number, maxLen = 24): string[] => {
  if (!Array.isArray(items)) return [];
  const unique: string[] = [];
  for (const raw of items) {
    const trimmed = raw.trim().slice(0, maxLen);
    if (trimmed && !unique.includes(trimmed)) {
      unique.push(trimmed);
      if (unique.length >= maxCount) break;
    }
  }
  return unique;
};

// -------------------- SCHOOL PROFILE (/users/{userId}) --------------------

export interface UpsertProfileInput {
  schoolName: string;
  schoolShortName?: string;
  schoolLevel: SchoolLevel;
  region?: string;
  academicYear: number;
  currentTerm: AcademicTerm;
  language: Language;
  savedStreams?: string[];
  unitedStreams?: string[];
  schoolLogoBase64?: string;
}

export async function ensureSchoolProfile(
  userId: string,
  defaultLanguage: Language = 'SW'
): Promise<void> {
  const path = `users/${userId}`;
  try {
    const ref = doc(db, 'users', userId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const currentYear = Math.min(
        FIELD_LIMITS.academicYearMax,
        Math.max(FIELD_LIMITS.academicYearMin, new Date().getFullYear())
      );
      await setDoc(ref, {
        userId,
        schoolName: 'EMA School',
        schoolLevel: 'O_LEVEL',
        academicYear: currentYear,
        currentTerm: 'TERM_1',
        language: defaultLanguage,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    if (isOfflineError(error)) {
      console.warn('ensureSchoolProfile skipped while offline:', path);
      return;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSchoolProfile(
  userId: string,
  existingProfile: SchoolProfile | null,
  input: UpsertProfileInput
): Promise<void> {
  const path = `users/${userId}`;
  const schoolName = clamp(input.schoolName, FIELD_LIMITS.schoolName);
  const academicYear = Math.min(
    FIELD_LIMITS.academicYearMax,
    Math.max(FIELD_LIMITS.academicYearMin, Math.round(input.academicYear))
  );

  try {
    const ref = doc(db, 'users', userId);
    if (!existingProfile) {
      const payload: DocumentData = {
        userId,
        schoolName,
        schoolLevel: input.schoolLevel,
        academicYear,
        currentTerm: input.currentTerm,
        language: input.language,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (input.schoolShortName?.trim()) {
        payload.schoolShortName = clamp(input.schoolShortName, FIELD_LIMITS.schoolShortName);
      }
      if (input.region?.trim()) {
        payload.region = clamp(input.region, FIELD_LIMITS.region);
      }
      if (input.savedStreams?.length) {
        payload.savedStreams = cleanStringArray(input.savedStreams, FIELD_LIMITS.savedStreamsMax);
      }
      if (input.unitedStreams?.length) {
        payload.unitedStreams = cleanStringArray(input.unitedStreams, FIELD_LIMITS.unitedStreamsMax);
      }
      if (input.schoolLogoBase64) {
        payload.schoolLogoBase64 = input.schoolLogoBase64.slice(0, FIELD_LIMITS.schoolLogoBase64);
      }
      await setDoc(ref, payload);
    } else {
      // Never update userId or createdAt
      const payload: DocumentData = {
        schoolName,
        schoolLevel: input.schoolLevel,
        academicYear,
        currentTerm: input.currentTerm,
        language: input.language,
        updatedAt: serverTimestamp(),
      };
      if (input.schoolShortName !== undefined) {
        payload.schoolShortName = input.schoolShortName.trim()
          ? clamp(input.schoolShortName, FIELD_LIMITS.schoolShortName)
          : deleteField();
      }
      if (input.region !== undefined) {
        payload.region = input.region.trim()
          ? clamp(input.region, FIELD_LIMITS.region)
          : deleteField();
      }
      if (input.savedStreams !== undefined) {
        payload.savedStreams = cleanStringArray(input.savedStreams, FIELD_LIMITS.savedStreamsMax);
      }
      if (input.unitedStreams !== undefined) {
        payload.unitedStreams = cleanStringArray(input.unitedStreams, FIELD_LIMITS.unitedStreamsMax);
      }
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, existingProfile ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function updateUserLanguage(userId: string, language: Language): Promise<void> {
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      language,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateSchoolLogo(userId: string, logoBase64: string): Promise<void> {
  const path = `users/${userId}`;
  try {
    // Prompt specifically requires reset to set schoolLogoBase64 to ""
    const safeLogo = logoBase64 ? logoBase64.slice(0, FIELD_LIMITS.schoolLogoBase64) : '';
    await updateDoc(doc(db, 'users', userId), {
      schoolLogoBase64: safeLogo,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateSavedAndUnitedStreams(
  userId: string,
  savedStreams: string[],
  unitedStreams: string[]
): Promise<void> {
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      savedStreams: cleanStringArray(savedStreams, FIELD_LIMITS.savedStreamsMax),
      unitedStreams: cleanStringArray(unitedStreams, FIELD_LIMITS.unitedStreamsMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addStreamToSaved(
  userId: string,
  stream: string,
  currentSaved: string[] = []
): Promise<void> {
  const cleaned = clamp(stream, FIELD_LIMITS.stream);
  if (!cleaned) return;
  if (currentSaved.includes(cleaned)) return;
  if (currentSaved.length >= FIELD_LIMITS.savedStreamsMax) return;
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      savedStreams: arrayUnion(cleaned),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// -------------------- CLASSES (/users/{userId}/classes) --------------------

export interface ClassInput {
  name: string;
  level: SchoolLevel;
  stream?: string;
  classTeacher?: string;
}

export async function createClass(userId: string, input: ClassInput): Promise<string> {
  const path = `users/${userId}/classes`;
  const payload: DocumentData = {
    userId,
    name: clamp(input.name, FIELD_LIMITS.className),
    level: input.level,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.stream?.trim()) payload.stream = clamp(input.stream, FIELD_LIMITS.stream);
  if (input.classTeacher?.trim()) {
    payload.classTeacher = clamp(input.classTeacher, FIELD_LIMITS.classTeacher);
  }
  try {
    const docRef = await addDoc(collection(db, 'users', userId, 'classes'), payload);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateClass(
  userId: string,
  classId: string,
  input: ClassInput
): Promise<void> {
  const path = `users/${userId}/classes/${classId}`;
  const payload: DocumentData = {
    name: clamp(input.name, FIELD_LIMITS.className),
    level: input.level,
    stream: input.stream?.trim() ? clamp(input.stream, FIELD_LIMITS.stream) : deleteField(),
    classTeacher: input.classTeacher?.trim()
      ? clamp(input.classTeacher, FIELD_LIMITS.classTeacher)
      : deleteField(),
    updatedAt: serverTimestamp(),
  };
  try {
    await updateDoc(doc(db, 'users', userId, 'classes', classId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteClass(userId: string, classId: string): Promise<void> {
  const path = `users/${userId}/classes/${classId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'classes', classId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -------------------- TEACHERS (/users/{userId}/teachers) --------------------

export interface TeacherInput {
  fullName: string;
  shortCode: string;
  role?: TeacherRole;
  employmentType?: EmploymentType;
  assignedClassId?: string;
  assignedClassName?: string;
  subjectSummary?: string;
  phone?: string;
  dutyStartDate?: string;
  dutyEndDate?: string;
}

export async function createTeacher(userId: string, input: TeacherInput): Promise<string> {
  const path = `users/${userId}/teachers`;
  const payload: DocumentData = {
    userId,
    fullName: clamp(input.fullName, FIELD_LIMITS.teacherFullName),
    shortCode: clamp(input.shortCode.toUpperCase(), FIELD_LIMITS.teacherShortCode),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.role) payload.role = input.role;
  if (input.employmentType) payload.employmentType = input.employmentType;
  if (input.assignedClassId?.trim()) payload.assignedClassId = input.assignedClassId.trim();
  if (input.assignedClassName?.trim()) {
    payload.assignedClassName = clamp(input.assignedClassName, FIELD_LIMITS.className);
  }
  if (input.subjectSummary?.trim()) {
    payload.subjectSummary = clamp(input.subjectSummary, FIELD_LIMITS.subjectSummary);
  }
  if (input.phone?.trim()) payload.phone = clamp(input.phone, FIELD_LIMITS.phone);
  if (input.dutyStartDate?.trim()) {
    payload.dutyStartDate = clamp(input.dutyStartDate, FIELD_LIMITS.dutyDate);
  }
  if (input.dutyEndDate?.trim()) {
    payload.dutyEndDate = clamp(input.dutyEndDate, FIELD_LIMITS.dutyDate);
  }

  try {
    const docRef = await addDoc(collection(db, 'users', userId, 'teachers'), payload);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTeacher(
  userId: string,
  teacherId: string,
  input: TeacherInput
): Promise<void> {
  const path = `users/${userId}/teachers/${teacherId}`;
  const payload: DocumentData = {
    fullName: clamp(input.fullName, FIELD_LIMITS.teacherFullName),
    shortCode: clamp(input.shortCode.toUpperCase(), FIELD_LIMITS.teacherShortCode),
    updatedAt: serverTimestamp(),
  };
  payload.role = input.role ? input.role : deleteField();
  payload.employmentType = input.employmentType ? input.employmentType : deleteField();
  payload.assignedClassId = input.assignedClassId?.trim()
    ? input.assignedClassId.trim()
    : deleteField();
  payload.assignedClassName = input.assignedClassName?.trim()
    ? clamp(input.assignedClassName, FIELD_LIMITS.className)
    : deleteField();
  payload.subjectSummary = input.subjectSummary?.trim()
    ? clamp(input.subjectSummary, FIELD_LIMITS.subjectSummary)
    : deleteField();
  payload.phone = input.phone?.trim() ? clamp(input.phone, FIELD_LIMITS.phone) : deleteField();
  payload.dutyStartDate = input.dutyStartDate?.trim()
    ? clamp(input.dutyStartDate, FIELD_LIMITS.dutyDate)
    : deleteField();
  payload.dutyEndDate = input.dutyEndDate?.trim()
    ? clamp(input.dutyEndDate, FIELD_LIMITS.dutyDate)
    : deleteField();

  try {
    await updateDoc(doc(db, 'users', userId, 'teachers', teacherId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function assignTeacherToDuty(
  userId: string,
  teacherId: string,
  dutyStartDate: string,
  dutyEndDate: string
): Promise<void> {
  const path = `users/${userId}/teachers/${teacherId}`;
  const payload: DocumentData = {
    role: 'TEACHER_ON_DUTY',
    dutyStartDate: dutyStartDate.trim() ? clamp(dutyStartDate, FIELD_LIMITS.dutyDate) : deleteField(),
    dutyEndDate: dutyEndDate.trim() ? clamp(dutyEndDate, FIELD_LIMITS.dutyDate) : deleteField(),
    updatedAt: serverTimestamp(),
  };
  try {
    await updateDoc(doc(db, 'users', userId, 'teachers', teacherId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeTeacherFromDuty(
  userId: string,
  teacherId: string
): Promise<void> {
  const path = `users/${userId}/teachers/${teacherId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'teachers', teacherId), {
      role: 'SUBJECT_TEACHER',
      dutyStartDate: deleteField(),
      dutyEndDate: deleteField(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTeacher(userId: string, teacherId: string): Promise<void> {
  const path = `users/${userId}/teachers/${teacherId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'teachers', teacherId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -------------------- SUBJECTS (/users/{userId}/subjects) --------------------

export interface SubjectInput {
  name: string;
  code: string;
  level: SchoolLevel;
  classId?: string;
  className?: string;
}

export async function createSubject(userId: string, input: SubjectInput): Promise<string> {
  const path = `users/${userId}/subjects`;
  const payload: DocumentData = {
    userId,
    name: clamp(input.name, FIELD_LIMITS.subjectName),
    code: clamp(input.code.toUpperCase(), FIELD_LIMITS.subjectCode),
    level: input.level,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.classId?.trim()) payload.classId = input.classId.trim();
  if (input.className?.trim()) payload.className = clamp(input.className, FIELD_LIMITS.className);
  try {
    const docRef = await addDoc(collection(db, 'users', userId, 'subjects'), payload);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSubject(
  userId: string,
  subjectId: string,
  input: SubjectInput
): Promise<void> {
  const path = `users/${userId}/subjects/${subjectId}`;
  const payload: DocumentData = {
    name: clamp(input.name, FIELD_LIMITS.subjectName),
    code: clamp(input.code.toUpperCase(), FIELD_LIMITS.subjectCode),
    level: input.level,
    classId: input.classId?.trim() ? input.classId.trim() : deleteField(),
    className: input.className?.trim()
      ? clamp(input.className, FIELD_LIMITS.className)
      : deleteField(),
    updatedAt: serverTimestamp(),
  };
  try {
    await updateDoc(doc(db, 'users', userId, 'subjects', subjectId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSubject(userId: string, subjectId: string): Promise<void> {
  const path = `users/${userId}/subjects/${subjectId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'subjects', subjectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function batchDeleteSubjects(userId: string, subjectIds: string[]): Promise<void> {
  const path = `users/${userId}/subjects`;
  try {
    const CHUNK = 400;
    for (let i = 0; i < subjectIds.length; i += CHUNK) {
      const batch = writeBatch(db);
      for (const id of subjectIds.slice(i, i + CHUNK)) {
        batch.delete(doc(db, 'users', userId, 'subjects', id));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -------------------- STUDENTS (/users/{userId}/students) --------------------

export interface StudentInput {
  admissionNo: string;
  fullName: string;
  gender: Gender;
  classId: string;
  className: string;
  stream?: string;
  parentPhone?: string;
  subjectCodes?: string[];
}

function cleanSubjectCodes(codes?: string[]): string[] {
  if (!Array.isArray(codes)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of codes) {
    const clean = String(raw || '')
      .trim()
      .toUpperCase()
      .slice(0, FIELD_LIMITS.subjectCode);
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
      if (out.length >= FIELD_LIMITS.studentSubjectCodesMax) break;
    }
  }
  return out;
}

async function assertClassExists(userId: string, classId: string): Promise<void> {
  const ref = doc(db, 'users', userId, 'classes', classId);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    throw new Error(`Referenced class ${classId} does not exist under /users/${userId}/classes.`);
  }
}

export async function createStudent(userId: string, input: StudentInput): Promise<string> {
  const path = `users/${userId}/students`;
  try {
    await assertClassExists(userId, input.classId);
    const payload: DocumentData = {
      userId,
      admissionNo: clamp(input.admissionNo, FIELD_LIMITS.admissionNo),
      fullName: clamp(input.fullName, FIELD_LIMITS.studentFullName),
      gender: input.gender,
      classId: input.classId,
      className: clamp(input.className, FIELD_LIMITS.className),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.stream?.trim()) payload.stream = clamp(input.stream, FIELD_LIMITS.stream);
    if (input.parentPhone?.trim()) {
      payload.parentPhone = clamp(input.parentPhone, FIELD_LIMITS.phone);
    }
    const cleanedSubjects = cleanSubjectCodes(input.subjectCodes);
    if (cleanedSubjects.length > 0) {
      payload.subjectCodes = cleanedSubjects;
    }
    const docRef = await addDoc(collection(db, 'users', userId, 'students'), payload);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateStudent(
  userId: string,
  studentId: string,
  input: StudentInput
): Promise<void> {
  const path = `users/${userId}/students/${studentId}`;
  try {
    await assertClassExists(userId, input.classId);
    const payload: DocumentData = {
      admissionNo: clamp(input.admissionNo, FIELD_LIMITS.admissionNo),
      fullName: clamp(input.fullName, FIELD_LIMITS.studentFullName),
      gender: input.gender,
      classId: input.classId,
      className: clamp(input.className, FIELD_LIMITS.className),
      stream: input.stream?.trim() ? clamp(input.stream, FIELD_LIMITS.stream) : deleteField(),
      parentPhone: input.parentPhone?.trim()
        ? clamp(input.parentPhone, FIELD_LIMITS.phone)
        : deleteField(),
      updatedAt: serverTimestamp(),
    };
    if (input.subjectCodes !== undefined) {
      const cleanedSubjects = cleanSubjectCodes(input.subjectCodes);
      payload.subjectCodes = cleanedSubjects.length > 0 ? cleanedSubjects : deleteField();
    }
    await updateDoc(doc(db, 'users', userId, 'students', studentId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStudent(userId: string, studentId: string): Promise<void> {
  const path = `users/${userId}/students/${studentId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'students', studentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function batchMoveStudents(
  userId: string,
  studentIds: string[],
  targetClassId: string,
  targetClassName: string,
  targetStream?: string
): Promise<void> {
  const path = `users/${userId}/students`;
  try {
    await assertClassExists(userId, targetClassId);
    const CHUNK = 400;
    for (let i = 0; i < studentIds.length; i += CHUNK) {
      const batch = writeBatch(db);
      for (const id of studentIds.slice(i, i + CHUNK)) {
        batch.update(doc(db, 'users', userId, 'students', id), {
          classId: targetClassId,
          className: clamp(targetClassName, FIELD_LIMITS.className),
          stream: targetStream?.trim() ? clamp(targetStream, FIELD_LIMITS.stream) : deleteField(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function batchAssignStudentSubjects(
  userId: string,
  updates: Array<{ id: string; subjectCodes: string[] }>
): Promise<void> {
  const path = `users/${userId}/students`;
  try {
    const CHUNK = 400;
    for (let i = 0; i < updates.length; i += CHUNK) {
      const batch = writeBatch(db);
      for (const item of updates.slice(i, i + CHUNK)) {
        const cleaned = cleanSubjectCodes(item.subjectCodes);
        batch.update(doc(db, 'users', userId, 'students', item.id), {
          subjectCodes: cleaned.length > 0 ? cleaned : deleteField(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function batchDeleteStudents(userId: string, studentIds: string[]): Promise<void> {
  const path = `users/${userId}/students`;
  try {
    const CHUNK = 400;
    for (let i = 0; i < studentIds.length; i += CHUNK) {
      const batch = writeBatch(db);
      for (const id of studentIds.slice(i, i + CHUNK)) {
        batch.delete(doc(db, 'users', userId, 'students', id));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function batchCreateStudents(
  userId: string,
  rows: StudentInput[]
): Promise<number> {
  const path = `users/${userId}/students`;
  try {
    // Verify each distinct classId exists once before committing
    const distinctClassIds = Array.from(new Set(rows.map((r) => r.classId)));
    for (const cid of distinctClassIds) {
      await assertClassExists(userId, cid);
    }

    const CHUNK = 400;
    for (let i = 0; i < rows.length; i += CHUNK) {
      const batch = writeBatch(db);
      for (const input of rows.slice(i, i + CHUNK)) {
        const ref = doc(collection(db, 'users', userId, 'students'));
        const payload: DocumentData = {
          userId,
          admissionNo: clamp(input.admissionNo, FIELD_LIMITS.admissionNo),
          fullName: clamp(input.fullName, FIELD_LIMITS.studentFullName),
          gender: input.gender,
          classId: input.classId,
          className: clamp(input.className, FIELD_LIMITS.className),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (input.stream?.trim()) payload.stream = clamp(input.stream, FIELD_LIMITS.stream);
        if (input.parentPhone?.trim()) {
          payload.parentPhone = clamp(input.parentPhone, FIELD_LIMITS.phone);
        }
        const cleanedSubjects = cleanSubjectCodes(input.subjectCodes);
        if (cleanedSubjects.length > 0) {
          payload.subjectCodes = cleanedSubjects;
        }
        batch.set(ref, payload);
      }
      await batch.commit();
    }
    return rows.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// -------------------- PHASE B: SHARED INTEGRITY HELPERS --------------------

async function assertSubDocExists(
  userId: string,
  subCollection: 'classes' | 'subjects' | 'teachers' | 'exams' | 'students',
  docId: string
): Promise<void> {
  const ref = doc(db, 'users', userId, subCollection, docId);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    throw new Error(
      `Referenced ${subCollection} document ${docId} does not exist under /users/${userId}/${subCollection}.`
    );
  }
}

// -------------------- ATTENDANCE (/users/{userId}/attendance) --------------------

export interface AttendanceInput {
  dateKey: string; // YYYY-MM-DD (10 chars)
  classId: string;
  className: string;
  stream?: string;
  attendanceType?: AttendanceType;
  statuses: Record<string, AttendanceStatus>;
  notes?: Record<string, string>;
}

function buildAttendanceCounts(statuses: Record<string, AttendanceStatus>) {
  let presentCount = 0;
  let absentCount = 0;
  let lateCount = 0;
  let excusedCount = 0;
  for (const status of Object.values(statuses)) {
    if (status === 'PRESENT') presentCount++;
    else if (status === 'ABSENT') absentCount++;
    else if (status === 'LATE') lateCount++;
    else if (status === 'EXCUSED') excusedCount++;
  }
  return { presentCount, absentCount, lateCount, excusedCount };
}

function cleanNotesMap(notes?: Record<string, string>): Record<string, string> | undefined {
  if (!notes) return undefined;
  const cleaned: Record<string, string> = {};
  for (const [key, val] of Object.entries(notes)) {
    const trimmed = String(val || '').trim().slice(0, FIELD_LIMITS.attendanceNote);
    if (trimmed) cleaned[key] = trimmed;
  }
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

export async function createAttendanceRecord(
  userId: string,
  input: AttendanceInput
): Promise<string> {
  const path = `users/${userId}/attendance`;
  try {
    await assertSubDocExists(userId, 'classes', input.classId);
    const counts = buildAttendanceCounts(input.statuses);
    const cleanedNotes = cleanNotesMap(input.notes);
    const payload: DocumentData = {
      userId,
      dateKey: input.dateKey.trim().slice(0, 10),
      classId: input.classId,
      className: clamp(input.className, FIELD_LIMITS.className),
      statuses: input.statuses,
      presentCount: counts.presentCount,
      absentCount: counts.absentCount,
      lateCount: counts.lateCount,
      excusedCount: counts.excusedCount,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.stream?.trim()) payload.stream = clamp(input.stream, FIELD_LIMITS.stream);
    if (input.attendanceType) payload.attendanceType = input.attendanceType;
    if (cleanedNotes) payload.notes = cleanedNotes;
    const docRef = await addDoc(collection(db, 'users', userId, 'attendance'), payload);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAttendanceRecord(
  userId: string,
  recordId: string,
  input: AttendanceInput
): Promise<void> {
  const path = `users/${userId}/attendance/${recordId}`;
  try {
    await assertSubDocExists(userId, 'classes', input.classId);
    const counts = buildAttendanceCounts(input.statuses);
    const cleanedNotes = cleanNotesMap(input.notes);
    const payload: DocumentData = {
      dateKey: input.dateKey.trim().slice(0, 10),
      classId: input.classId,
      className: clamp(input.className, FIELD_LIMITS.className),
      stream: input.stream?.trim() ? clamp(input.stream, FIELD_LIMITS.stream) : deleteField(),
      attendanceType: input.attendanceType ? input.attendanceType : deleteField(),
      statuses: input.statuses,
      notes: cleanedNotes ? cleanedNotes : deleteField(),
      presentCount: counts.presentCount,
      absentCount: counts.absentCount,
      lateCount: counts.lateCount,
      excusedCount: counts.excusedCount,
      updatedAt: serverTimestamp(),
    };
    await updateDoc(doc(db, 'users', userId, 'attendance', recordId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAttendanceRecord(userId: string, recordId: string): Promise<void> {
  const path = `users/${userId}/attendance/${recordId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'attendance', recordId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -------------------- TIMETABLE (/users/{userId}/timetable) --------------------

export interface TimetableSlotInput {
  classId: string;
  className: string;
  dayOfWeek: DayOfWeek;
  periodNumber: number;
  startTime: string;
  endTime: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  teacherId: string;
  teacherName: string;
  room?: string;
}

export async function createTimetableSlot(
  userId: string,
  input: TimetableSlotInput
): Promise<string> {
  const path = `users/${userId}/timetable`;
  try {
    await Promise.all([
      assertSubDocExists(userId, 'classes', input.classId),
      assertSubDocExists(userId, 'subjects', input.subjectId),
      assertSubDocExists(userId, 'teachers', input.teacherId),
    ]);
    const payload: DocumentData = {
      userId,
      classId: input.classId,
      className: clamp(input.className, FIELD_LIMITS.className),
      dayOfWeek: input.dayOfWeek,
      periodNumber: Math.max(1, Math.min(10, Math.round(input.periodNumber))),
      startTime: clamp(input.startTime, 10),
      endTime: clamp(input.endTime, 10),
      subjectId: input.subjectId,
      subjectCode: clamp(input.subjectCode.toUpperCase(), FIELD_LIMITS.subjectCode),
      subjectName: clamp(input.subjectName, FIELD_LIMITS.subjectName),
      teacherId: input.teacherId,
      teacherName: clamp(input.teacherName, FIELD_LIMITS.teacherFullName),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.room?.trim()) payload.room = clamp(input.room, FIELD_LIMITS.room);
    const docRef = await addDoc(collection(db, 'users', userId, 'timetable'), payload);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTimetableSlot(
  userId: string,
  slotId: string,
  input: TimetableSlotInput
): Promise<void> {
  const path = `users/${userId}/timetable/${slotId}`;
  try {
    await Promise.all([
      assertSubDocExists(userId, 'classes', input.classId),
      assertSubDocExists(userId, 'subjects', input.subjectId),
      assertSubDocExists(userId, 'teachers', input.teacherId),
    ]);
    const payload: DocumentData = {
      classId: input.classId,
      className: clamp(input.className, FIELD_LIMITS.className),
      dayOfWeek: input.dayOfWeek,
      periodNumber: Math.max(1, Math.min(10, Math.round(input.periodNumber))),
      startTime: clamp(input.startTime, 10),
      endTime: clamp(input.endTime, 10),
      subjectId: input.subjectId,
      subjectCode: clamp(input.subjectCode.toUpperCase(), FIELD_LIMITS.subjectCode),
      subjectName: clamp(input.subjectName, FIELD_LIMITS.subjectName),
      teacherId: input.teacherId,
      teacherName: clamp(input.teacherName, FIELD_LIMITS.teacherFullName),
      room: input.room?.trim() ? clamp(input.room, FIELD_LIMITS.room) : deleteField(),
      updatedAt: serverTimestamp(),
    };
    await updateDoc(doc(db, 'users', userId, 'timetable', slotId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTimetableSlot(userId: string, slotId: string): Promise<void> {
  const path = `users/${userId}/timetable/${slotId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'timetable', slotId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function replaceClassTimetable(
  userId: string,
  existingSlotIds: string[],
  newSlots: TimetableSlotInput[]
): Promise<number> {
  const path = `users/${userId}/timetable`;
  try {
    const classIds = Array.from(new Set(newSlots.map((s) => s.classId)));
    const subjectIds = Array.from(new Set(newSlots.map((s) => s.subjectId)));
    const teacherIds = Array.from(new Set(newSlots.map((s) => s.teacherId)));
    await Promise.all([
      ...classIds.map((id) => assertSubDocExists(userId, 'classes', id)),
      ...subjectIds.map((id) => assertSubDocExists(userId, 'subjects', id)),
      ...teacherIds.map((id) => assertSubDocExists(userId, 'teachers', id)),
    ]);

    const CHUNK = 350;
    for (let i = 0; i < existingSlotIds.length; i += CHUNK) {
      const batch = writeBatch(db);
      for (const id of existingSlotIds.slice(i, i + CHUNK)) {
        batch.delete(doc(db, 'users', userId, 'timetable', id));
      }
      await batch.commit();
    }

    for (let i = 0; i < newSlots.length; i += CHUNK) {
      const batch = writeBatch(db);
      for (const input of newSlots.slice(i, i + CHUNK)) {
        const ref = doc(collection(db, 'users', userId, 'timetable'));
        const payload: DocumentData = {
          userId,
          classId: input.classId,
          className: clamp(input.className, FIELD_LIMITS.className),
          dayOfWeek: input.dayOfWeek,
          periodNumber: Math.max(1, Math.min(10, Math.round(input.periodNumber))),
          startTime: clamp(input.startTime, 10),
          endTime: clamp(input.endTime, 10),
          subjectId: input.subjectId,
          subjectCode: clamp(input.subjectCode.toUpperCase(), FIELD_LIMITS.subjectCode),
          subjectName: clamp(input.subjectName, FIELD_LIMITS.subjectName),
          teacherId: input.teacherId,
          teacherName: clamp(input.teacherName, FIELD_LIMITS.teacherFullName),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (input.room?.trim()) payload.room = clamp(input.room, FIELD_LIMITS.room);
        batch.set(ref, payload);
      }
      await batch.commit();
    }
    return newSlots.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// -------------------- EXAMS (/users/{userId}/exams) --------------------

export interface ExamInput {
  title: string;
  term: 'TERM_1' | 'TERM_2';
  year: number;
  schoolLevel: SchoolLevel;
  classId: string;
  className: string;
  status: ExamStatus;
}

export async function createExam(userId: string, input: ExamInput): Promise<string> {
  const path = `users/${userId}/exams`;
  try {
    await assertSubDocExists(userId, 'classes', input.classId);
    const payload: DocumentData = {
      userId,
      title: clamp(input.title, FIELD_LIMITS.examTitle),
      term: input.term,
      year: Math.min(
        FIELD_LIMITS.academicYearMax,
        Math.max(FIELD_LIMITS.academicYearMin, Math.round(input.year))
      ),
      schoolLevel: input.schoolLevel,
      classId: input.classId,
      className: clamp(input.className, FIELD_LIMITS.className),
      status: input.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const docRef = await addDoc(collection(db, 'users', userId, 'exams'), payload);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateExam(
  userId: string,
  examId: string,
  input: ExamInput
): Promise<void> {
  const path = `users/${userId}/exams/${examId}`;
  try {
    await assertSubDocExists(userId, 'classes', input.classId);
    await updateDoc(doc(db, 'users', userId, 'exams', examId), {
      title: clamp(input.title, FIELD_LIMITS.examTitle),
      term: input.term,
      year: Math.min(
        FIELD_LIMITS.academicYearMax,
        Math.max(FIELD_LIMITS.academicYearMin, Math.round(input.year))
      ),
      schoolLevel: input.schoolLevel,
      classId: input.classId,
      className: clamp(input.className, FIELD_LIMITS.className),
      status: input.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateExamStatus(
  userId: string,
  examId: string,
  status: ExamStatus
): Promise<void> {
  const path = `users/${userId}/exams/${examId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'exams', examId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteExam(
  userId: string,
  examId: string,
  relatedResultIds: string[] = []
): Promise<void> {
  const path = `users/${userId}/exams/${examId}`;
  try {
    const CHUNK = 350;
    for (let i = 0; i < relatedResultIds.length; i += CHUNK) {
      const batch = writeBatch(db);
      for (const rid of relatedResultIds.slice(i, i + CHUNK)) {
        batch.delete(doc(db, 'users', userId, 'examResults', rid));
      }
      await batch.commit();
    }
    await deleteDoc(doc(db, 'users', userId, 'exams', examId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -------------------- EXAM RESULTS (/users/{userId}/examResults) --------------------

export interface ExamResultUpsertItem {
  existingId?: string;
  examId: string;
  studentId: string;
  studentName: string;
  admissionNo: string;
  gender: Gender;
  classId: string;
  scores: Record<string, number>;
  totalMarks: number;
  average: number;
  grade: string;
  points: number;
  division: string;
  position: number;
  remarks?: string;
}

function clampScoresMap(scores: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  let count = 0;
  for (const [k, v] of Object.entries(scores)) {
    if (count >= FIELD_LIMITS.resultScoresMax) break;
    const key = k.trim().toUpperCase().slice(0, FIELD_LIMITS.subjectCode);
    if (!key || typeof v !== 'number' || Number.isNaN(v)) continue;
    out[key] = Math.max(0, Math.min(100, Math.round(v)));
    count++;
  }
  return out;
}

export async function batchUpsertExamResults(
  userId: string,
  examId: string,
  items: ExamResultUpsertItem[]
): Promise<number> {
  const path = `users/${userId}/examResults`;
  try {
    await assertSubDocExists(userId, 'exams', examId);
    const studentIds = Array.from(new Set(items.map((i) => i.studentId)));
    await Promise.all(studentIds.map((sid) => assertSubDocExists(userId, 'students', sid)));

    const CHUNK = 350;
    for (let i = 0; i < items.length; i += CHUNK) {
      const batch = writeBatch(db);
      for (const item of items.slice(i, i + CHUNK)) {
        const scores = clampScoresMap(item.scores);
        const safeAvg = Math.max(0, Math.min(100, Math.round(item.average * 10) / 10));
        if (item.existingId) {
          const ref = doc(db, 'users', userId, 'examResults', item.existingId);
          const payload: DocumentData = {
            examId: item.examId,
            studentId: item.studentId,
            studentName: clamp(item.studentName, FIELD_LIMITS.studentFullName),
            admissionNo: clamp(item.admissionNo, FIELD_LIMITS.admissionNo),
            gender: item.gender,
            classId: item.classId,
            scores,
            totalMarks: Math.max(0, Math.round(item.totalMarks)),
            average: safeAvg,
            grade: clamp(item.grade, FIELD_LIMITS.resultGrade),
            points: Math.max(0, Math.round(item.points)),
            division: clamp(item.division, FIELD_LIMITS.resultDivision),
            position: Math.max(1, Math.round(item.position)),
            remarks: item.remarks?.trim()
              ? clamp(item.remarks, FIELD_LIMITS.resultRemarks)
              : deleteField(),
            updatedAt: serverTimestamp(),
          };
          batch.update(ref, payload);
        } else {
          const ref = doc(collection(db, 'users', userId, 'examResults'));
          const payload: DocumentData = {
            userId,
            examId: item.examId,
            studentId: item.studentId,
            studentName: clamp(item.studentName, FIELD_LIMITS.studentFullName),
            admissionNo: clamp(item.admissionNo, FIELD_LIMITS.admissionNo),
            gender: item.gender,
            classId: item.classId,
            scores,
            totalMarks: Math.max(0, Math.round(item.totalMarks)),
            average: safeAvg,
            grade: clamp(item.grade, FIELD_LIMITS.resultGrade),
            points: Math.max(0, Math.round(item.points)),
            division: clamp(item.division, FIELD_LIMITS.resultDivision),
            position: Math.max(1, Math.round(item.position)),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (item.remarks?.trim()) {
            payload.remarks = clamp(item.remarks, FIELD_LIMITS.resultRemarks);
          }
          batch.set(ref, payload);
        }
      }
      await batch.commit();
    }
    return items.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteExamResult(userId: string, resultId: string): Promise<void> {
  const path = `users/${userId}/examResults/${resultId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'examResults', resultId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -------------------- SMS LOGS (/users/{userId}/smsLogs) --------------------

export interface SmsLogInput {
  recipientName: string;
  recipientPhone: string;
  message: string;
  smsType: SmsType;
  studentId?: string;
}

export async function createSmsLog(userId: string, input: SmsLogInput): Promise<string> {
  const path = `users/${userId}/smsLogs`;
  try {
    const payload: DocumentData = {
      userId,
      recipientName: clamp(input.recipientName, FIELD_LIMITS.studentFullName),
      recipientPhone: clamp(input.recipientPhone, FIELD_LIMITS.phone),
      message: clamp(input.message, FIELD_LIMITS.smsMessage),
      smsType: input.smsType,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.studentId?.trim()) payload.studentId = input.studentId.trim();
    const docRef = await addDoc(collection(db, 'users', userId, 'smsLogs'), payload);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteSmsLog(userId: string, logId: string): Promise<void> {
  const path = `users/${userId}/smsLogs/${logId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'smsLogs', logId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -------------------- PHASE C: ROOT SETTINGS SYNC --------------------

export async function updatePaidRoleCodes(
  userId: string,
  paidRoleCodes: string[]
): Promise<void> {
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      paidRoleCodes: cleanStringArray(paidRoleCodes, FIELD_LIMITS.paidRoleCodesMax, 40),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateSelectedExamBudgetId(
  userId: string,
  selectedExamBudgetId: string
): Promise<void> {
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      selectedExamBudgetId: clamp(selectedExamBudgetId, FIELD_LIMITS.selectedExamBudgetId),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// -------------------- EXAM BUDGETS (/users/{userId}/examBudgets) --------------------

const safeInt = (value: unknown): number => {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.round(num));
};

function sanitizePayee(item: BudgetPayeeItem): Record<string, string | number> {
  return {
    teacherId: clamp(item.teacherId || '', 128),
    teacherName: clamp(item.teacherName || '', FIELD_LIMITS.teacherFullName),
    teacherPhone: clamp(item.teacherPhone || '', FIELD_LIMITS.phone),
    detail: clamp(item.detail || '', 120),
    amount: safeInt(item.amount),
    qty: safeInt(item.qty),
    unitCost: safeInt(item.unitCost),
  };
}

function sanitizePayeeList(list?: BudgetPayeeItem[]): Array<Record<string, string | number>> {
  if (!Array.isArray(list)) return [];
  return list.slice(0, FIELD_LIMITS.payeesMax).map(sanitizePayee);
}

function sanitizePrepItem(item: PrepItem): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {
    subjectId: clamp(item.subjectId || '', 128),
    subjectName: clamp(item.subjectName || '', FIELD_LIMITS.subjectName),
    paperOption:
      item.paperOption === 'PAPER_1' || item.paperOption === 'PAPER_2' || item.paperOption === 'BOTH'
        ? item.paperOption
        : 'PAPER_1',
    markingSchemeCount: safeInt(item.markingSchemeCount),
    unitCost: safeInt(item.unitCost),
    totalCost: safeInt(item.totalCost),
    teacherId: clamp(item.teacherId || '', 128),
    teacherName: clamp(item.teacherName || '', FIELD_LIMITS.teacherFullName),
    teacherPhone: clamp(item.teacherPhone || '', FIELD_LIMITS.phone),
  };
  if (item.hasPayOverride !== undefined) out.hasPayOverride = Boolean(item.hasPayOverride);
  if (item.hasPayOverride) {
    if (item.payQty !== undefined) out.payQty = safeInt(item.payQty);
    if (item.payUnitCost !== undefined) out.payUnitCost = safeInt(item.payUnitCost);
    if (item.payTotalCost !== undefined) out.payTotalCost = safeInt(item.payTotalCost);
  }
  return out;
}

function sanitizeMarkingItem(item: MarkingItem): DocumentData {
  const out: DocumentData = {
    subjectId: clamp(item.subjectId || '', 128),
    subjectName: clamp(item.subjectName || '', FIELD_LIMITS.subjectName),
    scriptsCount: safeInt(item.scriptsCount),
    unitCost: safeInt(item.unitCost),
    totalCost: safeInt(item.totalCost),
    approximatedCost: safeInt(item.approximatedCost),
    teacherId: clamp(item.teacherId || '', 128),
    teacherName: clamp(item.teacherName || '', FIELD_LIMITS.teacherFullName),
    teacherPhone: clamp(item.teacherPhone || '', FIELD_LIMITS.phone),
  };
  if (Array.isArray(item.extraMarkers) && item.extraMarkers.length > 0) {
    out.extraMarkers = sanitizePayeeList(item.extraMarkers);
  }
  if (item.hasPayOverride !== undefined) out.hasPayOverride = Boolean(item.hasPayOverride);
  if (item.hasPayOverride) {
    if (item.payScriptsCount !== undefined) out.payScriptsCount = safeInt(item.payScriptsCount);
    if (item.payUnitCost !== undefined) out.payUnitCost = safeInt(item.payUnitCost);
    if (item.payTotalCost !== undefined) out.payTotalCost = safeInt(item.payTotalCost);
  }
  return out;
}

function sanitizeInvigilationItem(item: InvigilationItem): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {
    teacherId: clamp(item.teacherId || '', 128),
    teacherName: clamp(item.teacherName || '', FIELD_LIMITS.teacherFullName),
    teacherPhone: clamp(item.teacherPhone || '', FIELD_LIMITS.phone),
    roleStatus: item.roleStatus === 'Supervisor' ? 'Supervisor' : 'Invigilator',
    cost: safeInt(item.cost),
  };
  if (item.hasPayOverride !== undefined) out.hasPayOverride = Boolean(item.hasPayOverride);
  if (item.hasPayOverride) {
    if (item.payQty !== undefined) out.payQty = safeInt(item.payQty);
    if (item.payUnitCost !== undefined) out.payUnitCost = safeInt(item.payUnitCost);
    if (item.payCost !== undefined) out.payCost = safeInt(item.payCost);
  }
  return out;
}

export interface ExamBudgetInput {
  examTitle: string;
  schoolLevel: SchoolLevel;
  classId: string;
  className: string;
  prepItems: PrepItem[];
  prepTotal: number;
  productionCopiesCount: number;
  productionUnitCost: number;
  productionTotal: number;
  productionApprox: number;
  productionPayees?: BudgetPayeeItem[];
  compilationStudentsCount: number;
  compilationUnitCost: number;
  compilationTotal: number;
  compilationApprox: number;
  compilationPayees?: BudgetPayeeItem[];
  markingItems: MarkingItem[];
  markingTotal: number;
  markingApproxTotal: number;
  invigilationItems: InvigilationItem[];
  invigilationTotal: number;
  labPracticalCost: number;
  labTechnicianId?: string;
  labTechnicianName?: string;
  labPayees?: BudgetPayeeItem[];
  grandTotal: number;
}

export async function createExamBudget(
  userId: string,
  input: ExamBudgetInput
): Promise<string> {
  const path = `users/${userId}/examBudgets`;
  try {
    const payload: DocumentData = {
      userId,
      examTitle: clamp(input.examTitle, FIELD_LIMITS.examTitle),
      schoolLevel: input.schoolLevel,
      classId: clamp(input.classId, 128),
      className: clamp(input.className, FIELD_LIMITS.className),
      prepItems: input.prepItems.slice(0, FIELD_LIMITS.prepItemsMax).map(sanitizePrepItem),
      prepTotal: safeInt(input.prepTotal),
      productionCopiesCount: safeInt(input.productionCopiesCount),
      productionUnitCost: safeInt(input.productionUnitCost),
      productionTotal: safeInt(input.productionTotal),
      productionApprox: safeInt(input.productionApprox),
      compilationStudentsCount: safeInt(input.compilationStudentsCount),
      compilationUnitCost: safeInt(input.compilationUnitCost),
      compilationTotal: safeInt(input.compilationTotal),
      compilationApprox: safeInt(input.compilationApprox),
      markingItems: input.markingItems.slice(0, FIELD_LIMITS.markingItemsMax).map(sanitizeMarkingItem),
      markingTotal: safeInt(input.markingTotal),
      markingApproxTotal: safeInt(input.markingApproxTotal),
      invigilationItems: input.invigilationItems
        .slice(0, FIELD_LIMITS.invigilationItemsMax)
        .map(sanitizeInvigilationItem),
      invigilationTotal: safeInt(input.invigilationTotal),
      labPracticalCost: safeInt(input.labPracticalCost),
      grandTotal: safeInt(input.grandTotal),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.productionPayees?.length) {
      payload.productionPayees = sanitizePayeeList(input.productionPayees);
    }
    if (input.compilationPayees?.length) {
      payload.compilationPayees = sanitizePayeeList(input.compilationPayees);
    }
    if (input.labTechnicianId?.trim()) {
      payload.labTechnicianId = clamp(input.labTechnicianId, 128);
    }
    if (input.labTechnicianName?.trim()) {
      payload.labTechnicianName = clamp(input.labTechnicianName, FIELD_LIMITS.teacherFullName);
    }
    if (input.labPayees?.length) {
      payload.labPayees = sanitizePayeeList(input.labPayees);
    }
    const docRef = await addDoc(collection(db, 'users', userId, 'examBudgets'), payload);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateExamBudget(
  userId: string,
  budgetId: string,
  input: ExamBudgetInput
): Promise<void> {
  const path = `users/${userId}/examBudgets/${budgetId}`;
  try {
    const payload: DocumentData = {
      examTitle: clamp(input.examTitle, FIELD_LIMITS.examTitle),
      schoolLevel: input.schoolLevel,
      classId: clamp(input.classId, 128),
      className: clamp(input.className, FIELD_LIMITS.className),
      prepItems: input.prepItems.slice(0, FIELD_LIMITS.prepItemsMax).map(sanitizePrepItem),
      prepTotal: safeInt(input.prepTotal),
      productionCopiesCount: safeInt(input.productionCopiesCount),
      productionUnitCost: safeInt(input.productionUnitCost),
      productionTotal: safeInt(input.productionTotal),
      productionApprox: safeInt(input.productionApprox),
      productionPayees: input.productionPayees?.length
        ? sanitizePayeeList(input.productionPayees)
        : deleteField(),
      compilationStudentsCount: safeInt(input.compilationStudentsCount),
      compilationUnitCost: safeInt(input.compilationUnitCost),
      compilationTotal: safeInt(input.compilationTotal),
      compilationApprox: safeInt(input.compilationApprox),
      compilationPayees: input.compilationPayees?.length
        ? sanitizePayeeList(input.compilationPayees)
        : deleteField(),
      markingItems: input.markingItems.slice(0, FIELD_LIMITS.markingItemsMax).map(sanitizeMarkingItem),
      markingTotal: safeInt(input.markingTotal),
      markingApproxTotal: safeInt(input.markingApproxTotal),
      invigilationItems: input.invigilationItems
        .slice(0, FIELD_LIMITS.invigilationItemsMax)
        .map(sanitizeInvigilationItem),
      invigilationTotal: safeInt(input.invigilationTotal),
      labPracticalCost: safeInt(input.labPracticalCost),
      labTechnicianId: input.labTechnicianId?.trim()
        ? clamp(input.labTechnicianId, 128)
        : deleteField(),
      labTechnicianName: input.labTechnicianName?.trim()
        ? clamp(input.labTechnicianName, FIELD_LIMITS.teacherFullName)
        : deleteField(),
      labPayees: input.labPayees?.length ? sanitizePayeeList(input.labPayees) : deleteField(),
      grandTotal: safeInt(input.grandTotal),
      updatedAt: serverTimestamp(),
    };
    await updateDoc(doc(db, 'users', userId, 'examBudgets', budgetId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteExamBudget(userId: string, budgetId: string): Promise<void> {
  const path = `users/${userId}/examBudgets/${budgetId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'examBudgets', budgetId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -------------------- DUTY LETTERS (/users/{userId}/dutyLetters) --------------------

export interface DutyLetterInput {
  teacherId?: string;
  teacherName: string;
  teacherPhone?: string;
  role: TeacherRole;
  referenceNo?: string;
  effectiveDate: string;
  termOrPeriod?: string;
  dutiesText: string;
  signedByTitle?: string;
  signedByName?: string;
  status: DutyLetterStatus;
}

export async function createDutyLetter(
  userId: string,
  input: DutyLetterInput
): Promise<string> {
  const path = `users/${userId}/dutyLetters`;
  try {
    const payload: DocumentData = {
      userId,
      teacherName: clamp(input.teacherName, FIELD_LIMITS.teacherFullName),
      role: input.role,
      effectiveDate: clamp(input.effectiveDate, FIELD_LIMITS.dutyDate),
      dutiesText: clamp(input.dutiesText, FIELD_LIMITS.dutiesText),
      status: input.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.teacherId?.trim()) payload.teacherId = clamp(input.teacherId, 128);
    if (input.teacherPhone?.trim()) payload.teacherPhone = clamp(input.teacherPhone, FIELD_LIMITS.phone);
    if (input.referenceNo?.trim()) {
      payload.referenceNo = clamp(input.referenceNo, FIELD_LIMITS.referenceNo);
    }
    if (input.termOrPeriod?.trim()) {
      payload.termOrPeriod = clamp(input.termOrPeriod, FIELD_LIMITS.termOrPeriod);
    }
    if (input.signedByTitle?.trim()) {
      payload.signedByTitle = clamp(input.signedByTitle, FIELD_LIMITS.signedByTitle);
    }
    if (input.signedByName?.trim()) {
      payload.signedByName = clamp(input.signedByName, FIELD_LIMITS.signedByName);
    }
    const docRef = await addDoc(collection(db, 'users', userId, 'dutyLetters'), payload);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateDutyLetter(
  userId: string,
  letterId: string,
  input: DutyLetterInput
): Promise<void> {
  const path = `users/${userId}/dutyLetters/${letterId}`;
  try {
    const payload: DocumentData = {
      teacherName: clamp(input.teacherName, FIELD_LIMITS.teacherFullName),
      role: input.role,
      effectiveDate: clamp(input.effectiveDate, FIELD_LIMITS.dutyDate),
      dutiesText: clamp(input.dutiesText, FIELD_LIMITS.dutiesText),
      status: input.status,
      teacherId: input.teacherId?.trim() ? clamp(input.teacherId, 128) : deleteField(),
      teacherPhone: input.teacherPhone?.trim()
        ? clamp(input.teacherPhone, FIELD_LIMITS.phone)
        : deleteField(),
      referenceNo: input.referenceNo?.trim()
        ? clamp(input.referenceNo, FIELD_LIMITS.referenceNo)
        : deleteField(),
      termOrPeriod: input.termOrPeriod?.trim()
        ? clamp(input.termOrPeriod, FIELD_LIMITS.termOrPeriod)
        : deleteField(),
      signedByTitle: input.signedByTitle?.trim()
        ? clamp(input.signedByTitle, FIELD_LIMITS.signedByTitle)
        : deleteField(),
      signedByName: input.signedByName?.trim()
        ? clamp(input.signedByName, FIELD_LIMITS.signedByName)
        : deleteField(),
      updatedAt: serverTimestamp(),
    };
    await updateDoc(doc(db, 'users', userId, 'dutyLetters', letterId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateDutyLetterStatus(
  userId: string,
  letterId: string,
  status: DutyLetterStatus
): Promise<void> {
  const path = `users/${userId}/dutyLetters/${letterId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'dutyLetters', letterId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDutyLetter(userId: string, letterId: string): Promise<void> {
  const path = `users/${userId}/dutyLetters/${letterId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'dutyLetters', letterId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function batchDeleteDutyLetters(userId: string, letterIds: string[]): Promise<void> {
  const path = `users/${userId}/dutyLetters`;
  try {
    const CHUNK = 350;
    for (let i = 0; i < letterIds.length; i += CHUNK) {
      const batch = writeBatch(db);
      for (const id of letterIds.slice(i, i + CHUNK)) {
        batch.delete(doc(db, 'users', userId, 'dutyLetters', id));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}


