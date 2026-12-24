import type { Timestamp } from 'firebase/firestore';

export type SchoolLevel = 'PRIMARY' | 'O_LEVEL' | 'A_LEVEL';
export type AcademicTerm = 'TERM_1' | 'TERM_2';
export type Language = 'SW' | 'EN';
export type Gender = 'M' | 'F';
export type EmploymentType = 'PERMANENT' | 'CONTRACT';

export const TEACHER_ROLE_CODES = [
  'CLASS_TEACHER',
  'SUBJECT_TEACHER',
  'ACADEMIC',
  'TEACHER_ON_DUTY',
  'DISCIPLINE',
  'COUNSELOR',
  'MAINTENANCE',
  'ACCOUNTANT',
  'STOREKEEPER',
  'EXAM_CONSTRUCTOR',
  'EXAM_SUPERVISOR',
  'EXAM_INVIGILATOR',
  'EXAM_MARKER',
  'LAB_TECHNICIAN',
] as const;

export type TeacherRole = (typeof TEACHER_ROLE_CODES)[number];

export interface SchoolProfile {
  userId: string;
  schoolName: string;
  schoolShortName?: string;
  schoolLevel: SchoolLevel;
  region?: string;
  academicYear: number;
  currentTerm: AcademicTerm;
  language: Language;
  paidRoleCodes?: string[];
  selectedExamBudgetId?: string;
  savedStreams?: string[];
  unitedStreams?: string[];
  schoolLogoBase64?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SchoolClass {
  id: string;
  userId: string;
  name: string;
  level: SchoolLevel;
  stream?: string;
  classTeacher?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Teacher {
  id: string;
  userId: string;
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
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Subject {
  id: string;
  userId: string;
  name: string;
  code: string;
  level: SchoolLevel;
  classId?: string;
  className?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Student {
  id: string;
  userId: string;
  admissionNo: string;
  fullName: string;
  gender: Gender;
  classId: string;
  className: string;
  stream?: string;
  parentPhone?: string;
  subjectCodes?: string[];
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export const FIELD_LIMITS = {
  schoolName: 100,
  schoolShortName: 15,
  region: 60,
  academicYearMin: 2020,
  academicYearMax: 2050,
  savedStreamsMax: 120,
  unitedStreamsMax: 120,
  paidRoleCodesMax: 30,
  selectedExamBudgetId: 128,
  schoolLogoBase64: 245000,
  className: 40,
  stream: 20,
  classTeacher: 60,
  teacherFullName: 80,
  teacherShortCode: 12,
  subjectSummary: 120,
  phone: 30,
  dutyDate: 20,
  subjectName: 60,
  subjectCode: 12,
  admissionNo: 30,
  studentFullName: 80,
  studentSubjectCodesMax: 25,
  // Phase B limits
  examTitle: 80,
  resultGrade: 4,
  resultDivision: 15,
  resultRemarks: 100,
  resultScoresMax: 20,
  smsMessage: 600,
  room: 30,
  attendanceNote: 120,
  // Phase C limits
  prepItemsMax: 40,
  markingItemsMax: 40,
  invigilationItemsMax: 50,
  payeesMax: 50,
  dutiesText: 2000,
  referenceNo: 60,
  termOrPeriod: 80,
  signedByTitle: 60,
  signedByName: 80,
} as const;

export const DEFAULT_PAID_ROLE_CODES: readonly TeacherRole[] = [
  'EXAM_CONSTRUCTOR',
  'EXAM_SUPERVISOR',
  'EXAM_INVIGILATOR',
  'EXAM_MARKER',
  'LAB_TECHNICIAN',
];

// -------------------- PHASE B SCHEMAS --------------------

export const ATTENDANCE_TYPES = [
  'MORNING_PREPO',
  'EVENING_PREPO',
  'EMERGENCY_ROLLCALL',
  'CLASS_MORNING',
  'CLASS_EVENING',
  'SUBJECT_ATTENDANCE',
] as const;
export type AttendanceType = (typeof ATTENDANCE_TYPES)[number];

export const ATTENDANCE_STATUSES = ['PRESENT', 'EXCUSED', 'ABSENT', 'LATE'] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export interface AttendanceRecord {
  id: string;
  userId: string;
  dateKey: string; // YYYY-MM-DD (10 chars)
  classId: string;
  className: string;
  stream?: string;
  attendanceType?: AttendanceType;
  statuses: Record<string, AttendanceStatus>;
  notes?: Record<string, string>;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  excusedCount?: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export const DAYS_OF_WEEK = ['MON', 'TUE', 'WED', 'THU', 'FRI'] as const;
export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];

export const STANDARD_PERIODS: ReadonlyArray<{
  periodNumber: number;
  startTime: string;
  endTime: string;
}> = [
  { periodNumber: 1, startTime: '08:00', endTime: '08:40' },
  { periodNumber: 2, startTime: '08:40', endTime: '09:20' },
  { periodNumber: 3, startTime: '09:20', endTime: '10:00' },
  { periodNumber: 4, startTime: '10:00', endTime: '10:40' },
  { periodNumber: 5, startTime: '11:00', endTime: '11:40' },
  { periodNumber: 6, startTime: '11:40', endTime: '12:20' },
  { periodNumber: 7, startTime: '12:20', endTime: '13:00' },
  { periodNumber: 8, startTime: '13:00', endTime: '13:40' },
];

export interface TimetableSlot {
  id: string;
  userId: string;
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
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type ExamStatus = 'DRAFT' | 'PUBLISHED';

export interface Exam {
  id: string;
  userId: string;
  title: string;
  term: AcademicTerm;
  year: number;
  schoolLevel: SchoolLevel;
  classId: string;
  className: string;
  status: ExamStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ExamResult {
  id: string;
  userId: string;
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
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type SmsType = 'RESULT_REPORT' | 'GENERAL';

export interface SmsLog {
  id: string;
  userId: string;
  recipientName: string;
  recipientPhone: string;
  message: string;
  smsType: SmsType;
  studentId?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

// -------------------- PHASE C SCHEMAS --------------------

export type PaperOption = 'PAPER_1' | 'PAPER_2' | 'BOTH';
export type InvigilationRoleStatus = 'Supervisor' | 'Invigilator';
export type DutyLetterStatus = 'DRAFT' | 'ISSUED';

export interface BudgetPayeeItem {
  teacherId: string;
  teacherName: string;
  teacherPhone: string;
  detail: string;
  amount: number;
  qty: number;
  unitCost: number;
}

export interface PrepItem {
  subjectId: string;
  subjectName: string;
  paperOption: PaperOption;
  markingSchemeCount: number;
  unitCost: number;
  totalCost: number;
  teacherId: string;
  teacherName: string;
  teacherPhone: string;
  hasPayOverride?: boolean;
  payQty?: number;
  payUnitCost?: number;
  payTotalCost?: number;
}

export interface MarkingItem {
  subjectId: string;
  subjectName: string;
  scriptsCount: number;
  unitCost: number;
  totalCost: number;
  approximatedCost: number;
  teacherId: string;
  teacherName: string;
  teacherPhone: string;
  extraMarkers?: BudgetPayeeItem[];
  hasPayOverride?: boolean;
  payScriptsCount?: number;
  payUnitCost?: number;
  payTotalCost?: number;
}

export interface InvigilationItem {
  teacherId: string;
  teacherName: string;
  teacherPhone: string;
  roleStatus: InvigilationRoleStatus;
  cost: number;
  hasPayOverride?: boolean;
  payQty?: number;
  payUnitCost?: number;
  payCost?: number;
}

export interface ExamBudget {
  id: string;
  userId: string;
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
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface DutyLetter {
  id: string;
  userId: string;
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
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export const PRESET_CLASSES: Array<{ name: string; level: SchoolLevel }> = [
  { name: 'FORM ONE', level: 'O_LEVEL' },
  { name: 'FORM TWO', level: 'O_LEVEL' },
  { name: 'FORM THREE', level: 'O_LEVEL' },
  { name: 'FORM FOUR', level: 'O_LEVEL' },
  { name: 'FORM FIVE', level: 'A_LEVEL' },
  { name: 'FORM SIX', level: 'A_LEVEL' },
];

export const STREAM_LETTERS: readonly string[] = Array.from({ length: 26 }, (_, i) =>
  String.fromCharCode(65 + i)
);

export const ALEVEL_COMBINATIONS: readonly string[] = [
  'PCM',
  'PCB',
  'PGM',
  'CBG',
  'CBN',
  'HGK',
  'HKL',
  'HGL',
  'HGE',
  'EGM',
  'ECA',
  'KLF',
  'KSL',
];

export const PRESET_SUBJECTS: Array<{ name: string; code: string; level: SchoolLevel }> = [
  { name: 'Mathematics', code: 'MATH', level: 'O_LEVEL' },
  { name: 'English Language', code: 'ENG', level: 'O_LEVEL' },
  { name: 'Kiswahili', code: 'KISW', level: 'O_LEVEL' },
  { name: 'Civics', code: 'CIV', level: 'O_LEVEL' },
  { name: 'History', code: 'HIST', level: 'O_LEVEL' },
  { name: 'Geography', code: 'GEO', level: 'O_LEVEL' },
  { name: 'Biology', code: 'BIO', level: 'O_LEVEL' },
  { name: 'Physics', code: 'PHY', level: 'O_LEVEL' },
  { name: 'Chemistry', code: 'CHEM', level: 'O_LEVEL' },
  { name: 'Book-Keeping', code: 'BK', level: 'O_LEVEL' },
  { name: 'Commerce', code: 'COMM', level: 'O_LEVEL' },
  { name: 'Information & Computer Studies', code: 'ICS', level: 'O_LEVEL' },
  { name: 'General Studies', code: 'GS', level: 'A_LEVEL' },
  { name: 'Basic Applied Mathematics', code: 'BAM', level: 'A_LEVEL' },
  { name: 'Advanced Mathematics', code: 'ADV', level: 'A_LEVEL' },
  { name: 'Economics', code: 'ECON', level: 'A_LEVEL' },
];

export type AppRoute =
  | 'dashboard'
  | 'settings'
  | 'students'
  | 'subjects'
  | 'teachers'
  | 'subject-teachers'
  // Phase B routes
  | 'attendance'
  | 'timetable'
  | 'exams'
  | 'results'
  | 'results-analysis'
  | 'report-cards'
  | 'certificates'
  | 'exam-timetable'
  | 'parent-sms'
  // Phase C routes
  | 'head-portal'
  | 'academic-portal'
  | 'exam-budget'
  | 'exam-payments'
  | 'budget-letters'
  | 'duty-letters';

export const PHASE_B_ROUTES: readonly AppRoute[] = [
  'attendance',
  'timetable',
  'exams',
  'results',
  'results-analysis',
  'report-cards',
  'certificates',
  'exam-timetable',
  'parent-sms',
];

export const PHASE_C_ROUTES: readonly AppRoute[] = [
  'head-portal',
  'academic-portal',
  'exam-budget',
  'exam-payments',
  'budget-letters',
  'duty-letters',
];
