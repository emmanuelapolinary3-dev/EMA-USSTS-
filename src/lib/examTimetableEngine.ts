import type { SchoolClass, Student, Subject } from '../types/models';

export type OLevelFormKey = 'F1' | 'F2' | 'F3' | 'F4';

export type SubjectWeightTier = 'HEAVY' | 'MEDIUM' | 'LIGHT';

export type NectaCategory =
  | 'CORE_OPEN'
  | 'STEM_HEAVY'
  | 'LANGUAGE'
  | 'HUMANITIES'
  | 'BUSINESS'
  | 'RELIGION'
  | 'OPTIONAL';

export interface SubjectNectaMeta {
  nectaCode: string;
  weight: SubjectWeightTier;
  durationMinutes: number;
  durationLabel: string; // e.g. '3:00', '2:30'
  category: NectaCategory;
  paperLabel: string; // e.g. 'Paper 1'
  isCoreStem: boolean;
}

export interface SessionTemplate {
  id: string;
  labelSw: string;
  labelEn: string;
  startTime: string;
  endTime: string;
}

export interface ExamTimetableConfig {
  title: string;
  startDate: string; // YYYY-MM-DD
  skipWeekends: boolean;
  mode: 'aligned' | 'compact';
  allowParallelDisjoint: boolean;
  enforceF13DisjointRule: boolean;
  enforceF4Exclusions: boolean;
  enforceWeightBalance: boolean;
  enforceNectaFormat: boolean;
  showNectaCodes: boolean;
  examSeries: 'FTNA' | 'CSEE' | 'SCHOOL';
  sessions: SessionTemplate[];
}

export interface FormGroup {
  key: OLevelFormKey;
  labelSw: string;
  labelEn: string;
  shortLabel: string;
  classIds: string[];
  classNames: string[];
  studentCount: number;
  studentsWithSubjectsCount: number;
}

export interface SubjectPaperInfo {
  code: string;
  name: string;
  registeredStudents: number;
  source: 'student-reg' | 'class-subject' | 'olevel-default';
  excludedReason?: 'F4_HTM' | 'F4_BUSINESS' | 'NO_STUDENTS' | 'MANUAL';
  included: boolean;
  nectaMeta: SubjectNectaMeta;
}

export interface ExamSlot {
  index: number;
  dayIndex: number;
  sessionOrder: number; // 0 = morning, 1 = afternoon, 2 = late
  dateKey: string; // YYYY-MM-DD
  sessionId: string;
  sessionLabelSw: string;
  sessionLabelEn: string;
  startTime: string;
  endTime: string;
}

export interface ScheduledPaper {
  id: string;
  formKey: OLevelFormKey;
  subjectCode: string;
  subjectName: string;
  slotIndex: number;
  studentCount: number;
  isParallelCohort: boolean;
  nectaCode: string;
  weight: SubjectWeightTier;
  durationMinutes: number;
  durationLabel: string;
}

export interface TimetableConflict {
  formKey: OLevelFormKey;
  slotIndex: number;
  dateKey: string;
  sessionId: string;
  subjectA: string;
  subjectB: string;
  overlapStudents: number;
  reason: 'STUDENT_OVERLAP' | 'ASSUMED_CONFLICT' | 'F4_FORBIDDEN';
}

export interface ParallelPairInfo {
  formKey: OLevelFormKey;
  slotIndex: number;
  dateKey: string;
  sessionId: string;
  subjects: string[];
  ruleBasedDisjoint: boolean;
  studentOverlap: number;
}

export interface RegistrationWarning {
  formKey: OLevelFormKey;
  studentName: string;
  admissionNo: string;
  subjectA: string;
  subjectB: string;
  reason: 'F13_PHY_HIST' | 'F13_CHEM_HIST' | 'F4_HTM' | 'F4_BUSINESS';
}

export interface DoubleHeavyDayWarning {
  formKey: OLevelFormKey;
  dayIndex: number;
  dateKey: string;
  subjects: string[];
}

export interface HeavySpacingNote {
  formKey: OLevelFormKey;
  dateA: string;
  dateB: string;
  subjectA: string;
  subjectB: string;
}

export interface ExamTimetableAudit {
  totalPapers: number;
  totalDays: number;
  totalPaperCopies: number;
  conflictCount: number;
  conflicts: TimetableConflict[];
  parallelPairs: ParallelPairInfo[];
  f4ExcludedPapers: Array<{ code: string; name: string; reason: 'F4_HTM' | 'F4_BUSINESS' }>;
  registrationWarnings: RegistrationWarning[];
  // Weight & NECTA format quality metrics
  heavyCount: number;
  mediumCount: number;
  lightCount: number;
  heavyInMorningCount: number;
  heavyInAfternoonCount: number;
  doubleHeavyDays: DoubleHeavyDayWarning[];
  consecutiveCoreStemWarnings: HeavySpacingNote[];
  openingDayAligned: boolean;
  balanceScore: number; // 0..100
}

export const NECTA_STANDARD_SESSIONS: SessionTemplate[] = [
  { id: 'S1', labelSw: 'Asubuhi', labelEn: 'Morning', startTime: '08:00', endTime: '11:00' },
  { id: 'S2', labelSw: 'Mchana', labelEn: 'Afternoon', startTime: '14:00', endTime: '17:00' },
];

export const SCHOOL_COMPACT_SESSIONS: SessionTemplate[] = [
  { id: 'S1', labelSw: 'Asubuhi', labelEn: 'Morning', startTime: '08:00', endTime: '10:30' },
  { id: 'S2', labelSw: 'Mchana', labelEn: 'Afternoon', startTime: '11:00', endTime: '13:30' },
];

export const DEFAULT_SESSIONS: SessionTemplate[] = NECTA_STANDARD_SESSIONS;

export const FORM_META: Record<
  OLevelFormKey,
  { labelSw: string; labelEn: string; shortLabel: string; order: number }
> = {
  F1: { labelSw: 'Kidato cha Kwanza', labelEn: 'Form One', shortLabel: 'FORM I', order: 1 },
  F2: { labelSw: 'Kidato cha Pili', labelEn: 'Form Two', shortLabel: 'FORM II', order: 2 },
  F3: { labelSw: 'Kidato cha Tatu', labelEn: 'Form Three', shortLabel: 'FORM III', order: 3 },
  F4: { labelSw: 'Kidato cha Nne', labelEn: 'Form Four', shortLabel: 'FORM IV', order: 4 },
};

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}:${String(m).padStart(2, '0')}`;
}

export function getWeightLabel(weight: SubjectWeightTier, isSw: boolean): string {
  if (weight === 'HEAVY') return isSw ? 'Juu' : 'Heavy';
  if (weight === 'MEDIUM') return isSw ? 'Kati' : 'Medium';
  return isSw ? 'Chini' : 'Light';
}

export function detectFormKey(className: string): OLevelFormKey | null {
  const norm = className.toUpperCase().replace(/[^A-Z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (/\b(FORM\s*ONE|FORM\s*1|FORM\s*I|F1|KIDATO\s*CHA\s*KWANZA|KIDATO\s*1)\b/.test(norm)) {
    return 'F1';
  }
  if (/\b(FORM\s*TWO|FORM\s*2|FORM\s*II|F2|KIDATO\s*CHA\s*PILI|KIDATO\s*2)\b/.test(norm)) {
    return 'F2';
  }
  if (/\b(FORM\s*THREE|FORM\s*3|FORM\s*III|F3|KIDATO\s*CHA\s*TATU|KIDATO\s*3)\b/.test(norm)) {
    return 'F3';
  }
  if (/\b(FORM\s*FOUR|FORM\s*4|FORM\s*IV|F4|KIDATO\s*CHA\s*NNE|KIDATO\s*4)\b/.test(norm)) {
    return 'F4';
  }
  return null;
}

export function isHistoriaTanzaniaMaadili(code: string, name: string): boolean {
  const c = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const n = name.toUpperCase();
  if (['HTM', 'HTMA', 'HISTTZ', 'HSTM', 'HTZ', 'THE', 'TZHIST', 'MAADILI', '071'].includes(c)) {
    return true;
  }
  if (
    n.includes('MAADILI') ||
    n.includes('HISTORIA YA TANZANIA') ||
    n.includes('TANZANIA HISTORY') ||
    (n.includes('ETHICS') && n.includes('HISTORY'))
  ) {
    return true;
  }
  return false;
}

export function isBusinessStudies(code: string, name: string): boolean {
  const c = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const n = name.toUpperCase();
  if (['BUS', 'BST', 'BSTD', 'BS', 'BSTUD', 'BSTUDY', 'BIZ', '063'].includes(c)) {
    return true;
  }
  if (n.includes('BUSINESS STUD') || n === 'BUSINESS' || n.includes('MASOMO YA BIASHARA')) {
    return true;
  }
  return false;
}

export function isPhysicsSubject(code: string, name: string): boolean {
  const c = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const n = name.toUpperCase();
  return c === 'PHY' || c === 'PHYS' || c === '031' || n.includes('PHYSICS') || n.includes('FIZIKIA');
}

export function isChemistrySubject(code: string, name: string): boolean {
  const c = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const n = name.toUpperCase();
  return c === 'CHEM' || c === 'CHM' || c === '032' || n.includes('CHEMISTRY') || n.includes('KEMIA');
}

export function isRegularHistorySubject(code: string, name: string): boolean {
  if (isHistoriaTanzaniaMaadili(code, name)) return false;
  const c = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const n = name.toUpperCase();
  return c === 'HIST' || c === 'HIS' || c === 'HST' || c === '012' || n === 'HISTORY' || n === 'HISTORIA';
}

export function isBiologySubject(code: string, name: string): boolean {
  const c = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const n = name.toUpperCase();
  return c === 'BIO' || c === 'BIOL' || c === '033' || n.includes('BIOLOGY') || n.includes('BAIOLOJIA');
}

export function isMathSubject(code: string, name: string): boolean {
  const c = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const n = name.toUpperCase();
  if (c === 'ADDMATH' || c === 'AMATH' || c === '042' || n.includes('ADDITIONAL MATH')) {
    return false;
  }
  return (
    c === 'MATH' ||
    c === 'BMATH' ||
    c === 'MTH' ||
    c === '041' ||
    n.includes('BASIC MATH') ||
    n.includes('HISABATI') ||
    n === 'MATHEMATICS'
  );
}

/**
 * Resolve official Tanzania NECTA CSEE/FTNA subject code, duration, weight tier,
 * and scheduling category from school subject code & name.
 */
export function resolveSubjectNectaMeta(
  code: string,
  name: string,
  weightOverride?: SubjectWeightTier
): SubjectNectaMeta {
  const c = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const n = name.toUpperCase();

  let base: Omit<SubjectNectaMeta, 'durationLabel'> = {
    nectaCode: '—',
    weight: 'MEDIUM',
    durationMinutes: 150,
    category: 'OPTIONAL',
    paperLabel: 'Paper 1',
    isCoreStem: false,
  };

  if (isHistoriaTanzaniaMaadili(code, name)) {
    base = {
      nectaCode: '071',
      weight: 'MEDIUM',
      durationMinutes: 150,
      category: 'HUMANITIES',
      paperLabel: 'Mtihani',
      isCoreStem: false,
    };
  } else if (isBusinessStudies(code, name)) {
    base = {
      nectaCode: '063',
      weight: 'MEDIUM',
      durationMinutes: 150,
      category: 'BUSINESS',
      paperLabel: 'Paper 1',
      isCoreStem: false,
    };
  } else if (isMathSubject(code, name)) {
    base = {
      nectaCode: '041',
      weight: 'HEAVY',
      durationMinutes: 180,
      category: 'STEM_HEAVY',
      paperLabel: '041',
      isCoreStem: true,
    };
  } else if (c === 'ADDMATH' || c === 'AMATH' || c === '042' || n.includes('ADDITIONAL MATH')) {
    base = {
      nectaCode: '042',
      weight: 'HEAVY',
      durationMinutes: 180,
      category: 'STEM_HEAVY',
      paperLabel: '042',
      isCoreStem: true,
    };
  } else if (isPhysicsSubject(code, name)) {
    base = {
      nectaCode: '031',
      weight: 'HEAVY',
      durationMinutes: 180,
      category: 'STEM_HEAVY',
      paperLabel: '031/1',
      isCoreStem: true,
    };
  } else if (isChemistrySubject(code, name)) {
    base = {
      nectaCode: '032',
      weight: 'HEAVY',
      durationMinutes: 180,
      category: 'STEM_HEAVY',
      paperLabel: '032/1',
      isCoreStem: true,
    };
  } else if (isBiologySubject(code, name)) {
    base = {
      nectaCode: '033',
      weight: 'HEAVY',
      durationMinutes: 180,
      category: 'STEM_HEAVY',
      paperLabel: '033/1',
      isCoreStem: true,
    };
  } else if (c === 'CIV' || c === '011' || n.includes('CIVICS') || n.includes('URAIA')) {
    base = {
      nectaCode: '011',
      weight: 'MEDIUM',
      durationMinutes: 180,
      category: 'CORE_OPEN',
      paperLabel: '011',
      isCoreStem: false,
    };
  } else if (isRegularHistorySubject(code, name)) {
    base = {
      nectaCode: '012',
      weight: 'MEDIUM',
      durationMinutes: 180,
      category: 'HUMANITIES',
      paperLabel: '012',
      isCoreStem: false,
    };
  } else if (c === 'GEO' || c === 'GEOG' || c === '013' || n.includes('GEOGRAPHY') || n.includes('JIOGRAFIA')) {
    base = {
      nectaCode: '013',
      weight: 'MEDIUM',
      durationMinutes: 180,
      category: 'CORE_OPEN',
      paperLabel: '013',
      isCoreStem: false,
    };
  } else if (c === 'KISW' || c === 'KIS' || c === '021' || n.includes('KISWAHILI')) {
    base = {
      nectaCode: '021',
      weight: 'MEDIUM',
      durationMinutes: 180,
      category: 'LANGUAGE',
      paperLabel: '021',
      isCoreStem: false,
    };
  } else if (c === 'ENG' || c === 'ENGL' || c === '022' || n.includes('ENGLISH LANGUAGE') || n === 'ENGLISH') {
    base = {
      nectaCode: '022',
      weight: 'MEDIUM',
      durationMinutes: 180,
      category: 'LANGUAGE',
      paperLabel: '022',
      isCoreStem: false,
    };
  } else if (c === 'LIT' || c === '024' || n.includes('LITERATURE')) {
    base = {
      nectaCode: '024',
      weight: 'MEDIUM',
      durationMinutes: 180,
      category: 'LANGUAGE',
      paperLabel: '024',
      isCoreStem: false,
    };
  } else if (c === 'BK' || c === 'BKP' || c === '062' || n.includes('BOOK KEEPING') || n.includes('BOOKKEEPING') || n.includes('BOOK-KEEPING')) {
    base = {
      nectaCode: '062',
      weight: 'HEAVY',
      durationMinutes: 180,
      category: 'BUSINESS',
      paperLabel: '062',
      isCoreStem: false,
    };
  } else if (c === 'COMM' || c === 'COM' || c === '061' || n.includes('COMMERCE')) {
    base = {
      nectaCode: '061',
      weight: 'HEAVY',
      durationMinutes: 180,
      category: 'BUSINESS',
      paperLabel: '061',
      isCoreStem: false,
    };
  } else if (c === 'ECON' || c === 'ECO' || n.includes('ECONOMICS')) {
    base = {
      nectaCode: '—',
      weight: 'HEAVY',
      durationMinutes: 180,
      category: 'BUSINESS',
      paperLabel: 'Paper 1',
      isCoreStem: false,
    };
  } else if (c === 'ICS' || c === 'CS' || c === 'COMP' || c === '036' || n.includes('COMPUTER')) {
    base = {
      nectaCode: '036',
      weight: 'MEDIUM',
      durationMinutes: 180,
      category: 'OPTIONAL',
      paperLabel: '036/1',
      isCoreStem: false,
    };
  } else if (c === 'AGRI' || c === 'AGR' || c === '034' || n.includes('AGRICULTUR') || n.includes('KILIMO')) {
    base = {
      nectaCode: '034',
      weight: 'MEDIUM',
      durationMinutes: 180,
      category: 'OPTIONAL',
      paperLabel: '034/1',
      isCoreStem: false,
    };
  } else if (c === 'ENGSC' || c === '035' || n.includes('ENGINEERING SCIENCE')) {
    base = {
      nectaCode: '035',
      weight: 'HEAVY',
      durationMinutes: 180,
      category: 'STEM_HEAVY',
      paperLabel: '035/1',
      isCoreStem: true,
    };
  } else if (c === 'FN' || c === 'FHN' || c === '051' || n.includes('FOOD') || n.includes('NUTRITION')) {
    base = {
      nectaCode: '051',
      weight: 'MEDIUM',
      durationMinutes: 180,
      category: 'OPTIONAL',
      paperLabel: '051/1',
      isCoreStem: false,
    };
  } else if (c === 'EDK' || c === 'IRE' || c === '015' || n.includes('KIISLAMU') || n.includes('ISLAMIC')) {
    base = {
      nectaCode: '015',
      weight: 'LIGHT',
      durationMinutes: 180,
      category: 'RELIGION',
      paperLabel: '015',
      isCoreStem: false,
    };
  } else if (c === 'BIBLE' || c === 'BKW' || c === 'CRE' || c === '014' || n.includes('BIBLE') || n.includes('BIBLIA')) {
    base = {
      nectaCode: '014',
      weight: 'LIGHT',
      durationMinutes: 180,
      category: 'RELIGION',
      paperLabel: '014',
      isCoreStem: false,
    };
  } else if (c === 'FR' || c === 'FRE' || c === '023' || n.includes('FRENCH') || n.includes('KIFARANSA')) {
    base = {
      nectaCode: '023',
      weight: 'LIGHT',
      durationMinutes: 180,
      category: 'LANGUAGE',
      paperLabel: '023',
      isCoreStem: false,
    };
  } else if (c === 'ARA' || c === 'ARB' || c === '025' || n.includes('ARABIC') || n.includes('KIARABU')) {
    base = {
      nectaCode: '025',
      weight: 'LIGHT',
      durationMinutes: 180,
      category: 'LANGUAGE',
      paperLabel: '025',
      isCoreStem: false,
    };
  } else if (c === 'CHI' || c === '026' || n.includes('CHINESE') || n.includes('KICHINA')) {
    base = {
      nectaCode: '026',
      weight: 'LIGHT',
      durationMinutes: 180,
      category: 'LANGUAGE',
      paperLabel: '026',
      isCoreStem: false,
    };
  } else if (
    c === 'ART' ||
    c === 'FA' ||
    c === 'MUS' ||
    c === 'PE' ||
    c === 'SPORTS' ||
    c === 'TA' ||
    n.includes('FINE ART') ||
    n.includes('MUSIC') ||
    n.includes('PHYSICAL ED') ||
    n.includes('THEATRE') ||
    n.includes('TEXTILE') ||
    n.includes('DRESS')
  ) {
    base = {
      nectaCode: '081',
      weight: 'LIGHT',
      durationMinutes: 150,
      category: 'OPTIONAL',
      paperLabel: 'Paper 1',
      isCoreStem: false,
    };
  }

  const finalWeight = weightOverride || base.weight;
  return {
    ...base,
    weight: finalWeight,
    durationLabel: formatDuration(base.durationMinutes),
  };
}

export function isF13DisjointCurriculumPair(
  formKey: OLevelFormKey,
  subA: { code: string; name: string },
  subB: { code: string; name: string }
): boolean {
  if (formKey === 'F4') return false;
  const aHist = isRegularHistorySubject(subA.code, subA.name);
  const bHist = isRegularHistorySubject(subB.code, subB.name);
  const aPhy = isPhysicsSubject(subA.code, subA.name);
  const bPhy = isPhysicsSubject(subB.code, subB.name);
  const aChem = isChemistrySubject(subA.code, subA.name);
  const bChem = isChemistrySubject(subB.code, subB.name);

  if ((aPhy && bHist) || (bPhy && aHist)) return true;
  if ((aChem && bHist) || (bChem && aHist)) return true;
  return false;
}

export function buildExamSlots(
  startDate: string,
  totalSlotsNeeded: number,
  sessions: SessionTemplate[],
  skipWeekends: boolean
): ExamSlot[] {
  const safeSessions = sessions.length > 0 ? sessions : DEFAULT_SESSIONS;
  const slots: ExamSlot[] = [];
  const start = new Date(`${startDate || new Date().toISOString().slice(0, 10)}T12:00:00`);
  if (Number.isNaN(start.getTime())) {
    start.setTime(Date.now());
  }

  let dayCursor = new Date(start.getTime());
  let dayIdx = 0;

  while (slots.length < Math.max(totalSlotsNeeded, safeSessions.length)) {
    const dow = dayCursor.getDay();
    if (skipWeekends && (dow === 0 || dow === 6)) {
      dayCursor.setDate(dayCursor.getDate() + 1);
      continue;
    }
    const y = dayCursor.getFullYear();
    const m = String(dayCursor.getMonth() + 1).padStart(2, '0');
    const d = String(dayCursor.getDate()).padStart(2, '0');
    const dateKey = `${y}-${m}-${d}`;

    safeSessions.forEach((ses, sesOrder) => {
      slots.push({
        index: slots.length,
        dayIndex: dayIdx,
        sessionOrder: sesOrder,
        dateKey,
        sessionId: ses.id,
        sessionLabelSw: ses.labelSw,
        sessionLabelEn: ses.labelEn,
        startTime: ses.startTime,
        endTime: ses.endTime,
      });
    });
    dayIdx += 1;
    dayCursor.setDate(dayCursor.getDate() + 1);
    if (dayIdx > 70) break;
  }

  return slots;
}

export interface FormAnalysisContext {
  forms: FormGroup[];
  papersByForm: Record<OLevelFormKey, SubjectPaperInfo[]>;
  subjectNameMap: Record<string, string>;
  subjectMetaMap: Record<string, SubjectNectaMeta>;
  overlapMatrix: Record<OLevelFormKey, Record<string, Record<string, number>>>;
  registrationWarnings: RegistrationWarning[];
  f4ExcludedPapers: Array<{ code: string; name: string; reason: 'F4_HTM' | 'F4_BUSINESS' }>;
}

export function analyzeOLevelFormsAndRegistration(params: {
  classes: SchoolClass[];
  students: Student[];
  subjects: Subject[];
  enforceF13DisjointRule: boolean;
  enforceF4Exclusions: boolean;
  manualOverrides?: Record<string, boolean>; // key = `${formKey}:${code}`
  weightOverrides?: Record<string, SubjectWeightTier>; // key = subjectCode
}): FormAnalysisContext {
  const {
    classes,
    students,
    subjects,
    enforceF13DisjointRule,
    enforceF4Exclusions,
    manualOverrides = {},
    weightOverrides = {},
  } = params;

  const subjectNameMap: Record<string, string> = {};
  for (const sub of subjects) {
    const code = sub.code.toUpperCase();
    if (!subjectNameMap[code]) {
      subjectNameMap[code] = sub.name;
    }
  }

  const subjectMetaMap: Record<string, SubjectNectaMeta> = {};
  const ensureMeta = (code: string, name: string): SubjectNectaMeta => {
    const up = code.toUpperCase();
    if (!subjectMetaMap[up]) {
      subjectMetaMap[up] = resolveSubjectNectaMeta(up, name, weightOverrides[up]);
    }
    return subjectMetaMap[up];
  };

  // Group O-Level classes by form key
  const grouped = new Map<OLevelFormKey, SchoolClass[]>();
  for (const cls of classes) {
    if (cls.level !== 'O_LEVEL') continue;
    const fk = detectFormKey(cls.name);
    if (!fk) continue;
    const list = grouped.get(fk) || [];
    list.push(cls);
    grouped.set(fk, list);
  }

  const orderedKeys = (['F1', 'F2', 'F3', 'F4'] as OLevelFormKey[]).filter((k) =>
    grouped.has(k)
  );

  const forms: FormGroup[] = [];
  const papersByForm: Record<OLevelFormKey, SubjectPaperInfo[]> = {
    F1: [],
    F2: [],
    F3: [],
    F4: [],
  };
  const overlapMatrix: Record<OLevelFormKey, Record<string, Record<string, number>>> = {
    F1: {},
    F2: {},
    F3: {},
    F4: {},
  };
  const registrationWarnings: RegistrationWarning[] = [];
  const f4ExcludedPapers: Array<{ code: string; name: string; reason: 'F4_HTM' | 'F4_BUSINESS' }> =
    [];

  // Unique O-Level subjects as fallback
  const oLevelUniqueSubjects = new Map<string, Subject>();
  for (const sub of subjects) {
    if (sub.level === 'O_LEVEL') {
      const code = sub.code.toUpperCase();
      if (!oLevelUniqueSubjects.has(code)) {
        oLevelUniqueSubjects.set(code, sub);
      }
    }
  }

  for (const fk of orderedKeys) {
    const formClasses = grouped.get(fk) || [];
    const classIdsSet = new Set(formClasses.map((c) => c.id));
    const formStudents = students.filter((st) => classIdsSet.has(st.classId));
    const withSubs = formStudents.filter((st) => (st.subjectCodes || []).length > 0);

    forms.push({
      key: fk,
      labelSw: FORM_META[fk].labelSw,
      labelEn: FORM_META[fk].labelEn,
      shortLabel: FORM_META[fk].shortLabel,
      classIds: Array.from(classIdsSet),
      classNames: formClasses.map((c) => (c.stream ? `${c.name} ${c.stream}` : c.name)),
      studentCount: formStudents.length,
      studentsWithSubjectsCount: withSubs.length,
    });

    // Count student registrations & pairwise overlaps
    const regCountByCode = new Map<string, number>();
    const matrix: Record<string, Record<string, number>> = {};

    for (const st of withSubs) {
      const codes = Array.from(new Set((st.subjectCodes || []).map((c) => c.toUpperCase())));
      for (let i = 0; i < codes.length; i++) {
        const a = codes[i];
        regCountByCode.set(a, (regCountByCode.get(a) || 0) + 1);
        if (!matrix[a]) matrix[a] = {};
        for (let j = i + 1; j < codes.length; j++) {
          const b = codes[j];
          if (!matrix[b]) matrix[b] = {};
          matrix[a][b] = (matrix[a][b] || 0) + 1;
          matrix[b][a] = (matrix[b][a] || 0) + 1;
        }
      }

      // Detect curriculum registration warnings on real student records
      if (enforceF13DisjointRule && fk !== 'F4') {
        const phyCode = codes.find((c) => isPhysicsSubject(c, subjectNameMap[c] || c));
        const chemCode = codes.find((c) => isChemistrySubject(c, subjectNameMap[c] || c));
        const histCode = codes.find((c) => isRegularHistorySubject(c, subjectNameMap[c] || c));
        if (phyCode && histCode) {
          registrationWarnings.push({
            formKey: fk,
            studentName: st.fullName,
            admissionNo: st.admissionNo,
            subjectA: phyCode,
            subjectB: histCode,
            reason: 'F13_PHY_HIST',
          });
        }
        if (chemCode && histCode) {
          registrationWarnings.push({
            formKey: fk,
            studentName: st.fullName,
            admissionNo: st.admissionNo,
            subjectA: chemCode,
            subjectB: histCode,
            reason: 'F13_CHEM_HIST',
          });
        }
      }

      if (enforceF4Exclusions && fk === 'F4') {
        for (const c of codes) {
          const nm = subjectNameMap[c] || c;
          if (isHistoriaTanzaniaMaadili(c, nm)) {
            registrationWarnings.push({
              formKey: fk,
              studentName: st.fullName,
              admissionNo: st.admissionNo,
              subjectA: c,
              subjectB: nm,
              reason: 'F4_HTM',
            });
          } else if (isBusinessStudies(c, nm)) {
            registrationWarnings.push({
              formKey: fk,
              studentName: st.fullName,
              admissionNo: st.admissionNo,
              subjectA: c,
              subjectB: nm,
              reason: 'F4_BUSINESS',
            });
          }
        }
      }
    }
    overlapMatrix[fk] = matrix;

    // Candidate subjects for this form
    const classSubjectsMap = new Map<string, Subject>();
    for (const sub of subjects) {
      if (sub.classId && classIdsSet.has(sub.classId)) {
        classSubjectsMap.set(sub.code.toUpperCase(), sub);
      }
    }

    const candidateCodes = new Set<string>();
    const hasStudentReg = withSubs.length > 0;

    if (hasStudentReg) {
      for (const code of regCountByCode.keys()) candidateCodes.add(code);
    }
    for (const code of classSubjectsMap.keys()) candidateCodes.add(code);
    if (!hasStudentReg && classSubjectsMap.size === 0) {
      for (const code of oLevelUniqueSubjects.keys()) candidateCodes.add(code);
    }

    const papers: SubjectPaperInfo[] = [];
    for (const code of Array.from(candidateCodes).sort()) {
      const name =
        classSubjectsMap.get(code)?.name ||
        oLevelUniqueSubjects.get(code)?.name ||
        subjectNameMap[code] ||
        code;
      subjectNameMap[code] = name;
      const nectaMeta = ensureMeta(code, name);
      const regCount = regCountByCode.get(code) || 0;
      const source: SubjectPaperInfo['source'] =
        regCount > 0
          ? 'student-reg'
          : classSubjectsMap.has(code)
            ? 'class-subject'
            : 'olevel-default';

      let excludedReason: SubjectPaperInfo['excludedReason'];
      if (enforceF4Exclusions && fk === 'F4') {
        if (isHistoriaTanzaniaMaadili(code, name)) {
          excludedReason = 'F4_HTM';
        } else if (isBusinessStudies(code, name)) {
          excludedReason = 'F4_BUSINESS';
        }
      }
      if (!excludedReason && hasStudentReg && regCount === 0) {
        excludedReason = 'NO_STUDENTS';
      }

      const overrideKey = `${fk}:${code}`;
      const hasOverride = Object.prototype.hasOwnProperty.call(manualOverrides, overrideKey);
      const included = hasOverride ? manualOverrides[overrideKey] : !excludedReason;

      if (!included && !excludedReason && hasOverride) {
        excludedReason = 'MANUAL';
      }

      if (fk === 'F4' && (excludedReason === 'F4_HTM' || excludedReason === 'F4_BUSINESS')) {
        f4ExcludedPapers.push({ code, name, reason: excludedReason });
      }

      papers.push({
        code,
        name,
        registeredStudents: hasStudentReg ? regCount : formStudents.length,
        source,
        excludedReason,
        included,
        nectaMeta,
      });
    }

    papersByForm[fk] = papers;
  }

  return {
    forms,
    papersByForm,
    subjectNameMap,
    subjectMetaMap,
    overlapMatrix,
    registrationWarnings,
    f4ExcludedPapers,
  };
}

function pairConflictsInForm(
  formKey: OLevelFormKey,
  codeA: string,
  codeB: string,
  ctx: FormAnalysisContext,
  config: ExamTimetableConfig
): boolean {
  if (codeA === codeB) return false;
  const subA = { code: codeA, name: ctx.subjectNameMap[codeA] || codeA };
  const subB = { code: codeB, name: ctx.subjectNameMap[codeB] || codeB };

  // Explicit Form 1-3 rule: PHY/CHEM vs HIST are disjoint cohorts!
  const ruleDisjoint =
    config.enforceF13DisjointRule && isF13DisjointCurriculumPair(formKey, subA, subB);

  const overlap = ctx.overlapMatrix[formKey]?.[codeA]?.[codeB] || 0;
  const form = ctx.forms.find((f) => f.key === formKey);
  const hasFullStudentReg =
    form &&
    form.studentsWithSubjectsCount > 0 &&
    form.studentsWithSubjectsCount >= Math.max(1, Math.floor(form.studentCount * 0.5));

  if (!config.allowParallelDisjoint) {
    return true;
  }

  if (ruleDisjoint) {
    return false;
  }

  if (hasFullStudentReg) {
    return overlap > 0;
  }

  return true;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function getPlacementPriority(code: string, ctx: FormAnalysisContext, config: ExamTimetableConfig): number {
  const meta =
    ctx.subjectMetaMap[code.toUpperCase()] ||
    resolveSubjectNectaMeta(code, ctx.subjectNameMap[code] || code);

  // Place NECTA opening papers (Civics/Geo) first, then Heavy STEM morning anchors,
  // then Languages/Humanities (including History which pairs nicely with PHY/CHEM in F1–F3), then Light papers.
  if (config.enforceNectaFormat && meta.category === 'CORE_OPEN') return 0;
  if (meta.weight === 'HEAVY' && meta.isCoreStem) return 1;
  if (meta.weight === 'HEAVY') return 2;
  if (
    config.enforceF13DisjointRule &&
    config.allowParallelDisjoint &&
    isRegularHistorySubject(code, ctx.subjectNameMap[code] || code)
  ) {
    return 3; // Place HIST right after PHY/CHEM so it pairs smoothly in parallel!
  }
  if (meta.weight === 'MEDIUM') return 4;
  return 5;
}

export function generateOLevelExamTimetable(
  ctx: FormAnalysisContext,
  config: ExamTimetableConfig,
  seed = 1
): { slots: ExamSlot[]; scheduled: ScheduledPaper[]; audit: ExamTimetableAudit } {
  const formKeys = ctx.forms.map((f) => f.key);
  const includedByForm: Record<OLevelFormKey, SubjectPaperInfo[]> = {
    F1: ctx.papersByForm.F1.filter((p) => p.included),
    F2: ctx.papersByForm.F2.filter((p) => p.included),
    F3: ctx.papersByForm.F3.filter((p) => p.included),
    F4: ctx.papersByForm.F4.filter((p) => p.included),
  };

  const safeSessions = config.sessions.length > 0 ? config.sessions : DEFAULT_SESSIONS;
  const sessionsPerDay = safeSessions.length;
  const MAX_SLOTS = 90;

  const assigned: Record<OLevelFormKey, Map<string, number>> = {
    F1: new Map(),
    F2: new Map(),
    F3: new Map(),
    F4: new Map(),
  };

  const getMeta = (code: string): SubjectNectaMeta =>
    ctx.subjectMetaMap[code.toUpperCase()] ||
    resolveSubjectNectaMeta(code, ctx.subjectNameMap[code] || code);

  const canPlace = (fk: OLevelFormKey, code: string, slotIdx: number): boolean => {
    for (const [otherCode, otherSlot] of assigned[fk].entries()) {
      if (otherSlot !== slotIdx) continue;
      if (pairConflictsInForm(fk, code, otherCode, ctx, config)) return false;
    }
    return true;
  };

  const rng = seededRandom(seed);
  const jitterMap = new Map<string, number>();
  const getJitter = (key: string) => {
    if (!jitterMap.has(key)) jitterMap.set(key, rng() * 14);
    return jitterMap.get(key) || 0;
  };

  /**
   * Deterministic cost-minimization scorer enforcing:
   * - Subject weight balance (Heavy -> Morning only, never 2 Heavy on the same day)
   * - NECTA format criteria (Civics/Geo open day 1, STEM spacing across days, balanced day load)
   * - F1–F3 disjoint pairing bonus (PHY/CHEM ∥ HIST)
   * - Compact realistic duration
   */
  const scoreSlot = (
    targetForms: OLevelFormKey[],
    code: string,
    slotIdx: number,
    compactnessFactor: number
  ): number => {
    const meta = getMeta(code);
    const dayIdx = Math.floor(slotIdx / sessionsPerDay);
    const sessionOrder = slotIdx % sessionsPerDay;
    const isMorning = sessionOrder === 0;
    const isHist = isRegularHistorySubject(code, ctx.subjectNameMap[code] || code);

    let cost = dayIdx * (26 * compactnessFactor) + sessionOrder * (5 * compactnessFactor);

    // Subtle seeded variation so "Panga Upya" generates fresh balanced variations
    cost += getJitter(`${code}:${slotIdx}`);

    // --- 1. Subject Weight Rules (Uzito wa Masomo) ---
    if (config.enforceWeightBalance) {
      if (meta.weight === 'HEAVY') {
        if (!isMorning && sessionsPerDay >= 2) {
          cost += 12000; // Strictly prefer Morning (Asubuhi) for heavy papers
        }
      } else if (meta.weight === 'LIGHT' && sessionsPerDay >= 2) {
        // Light papers comfortably fill Afternoon slots to keep mornings free for Heavy papers
        if (isMorning) {
          cost += 55;
        } else {
          cost -= 25;
        }
      }
    }

    // --- 2. NECTA Format Opening Day Criteria ---
    if (config.enforceNectaFormat) {
      if (dayIdx === 0 && sessionOrder === 0) {
        if (meta.nectaCode === '011') cost -= 240; // Civics traditionally opens NECTA
        else if (meta.category === 'CORE_OPEN') cost -= 160;
        else if (meta.category === 'LANGUAGE') cost -= 80;
        else if (meta.weight === 'HEAVY') cost += 260; // Don't open Day 1 with Math/Physics/Chem
      }
      // Morning priority for Core Open papers slightly ahead of Afternoon electives
      if (meta.category === 'CORE_OPEN' && !isMorning) {
        cost += 30;
      }
    }

    // --- 3. Per-form daily load, heavy spacing & parallel cohort pairing ---
    for (const fk of targetForms) {
      let sameDaySessions = new Set<number>();
      let sameDayHeavyCount = 0;
      let sameDayAnyHeavy = false;
      let parallelsHere = 0;
      let ruleDisjointParallel = false;

      for (const [otherCode, otherSlot] of assigned[fk].entries()) {
        const otherDay = Math.floor(otherSlot / sessionsPerDay);
        const otherMeta = getMeta(otherCode);

        if (otherSlot === slotIdx) {
          parallelsHere += 1;
          if (
            config.allowParallelDisjoint &&
            config.enforceF13DisjointRule &&
            isF13DisjointCurriculumPair(
              fk,
              { code, name: ctx.subjectNameMap[code] || code },
              { code: otherCode, name: ctx.subjectNameMap[otherCode] || otherCode }
            )
          ) {
            ruleDisjointParallel = true;
          }
        }

        if (otherDay === dayIdx) {
          sameDaySessions.add(otherSlot);
          if (otherMeta.weight === 'HEAVY') {
            sameDayHeavyCount += 1;
            sameDayAnyHeavy = true;
          }
        } else {
          // Spacing between HEAVY / STEM papers across consecutive days
          const dayGap = Math.abs(otherDay - dayIdx);
          if (
            config.enforceWeightBalance &&
            meta.weight === 'HEAVY' &&
            otherMeta.weight === 'HEAVY'
          ) {
            if (dayGap === 1) {
              cost += meta.isCoreStem && otherMeta.isCoreStem ? 240 : 110;
            }
          }
          // Avoid putting two heavy essay languages back-to-back in the same afternoon cluster
          if (
            config.enforceNectaFormat &&
            meta.category === 'LANGUAGE' &&
            otherMeta.category === 'LANGUAGE' &&
            dayGap === 0
          ) {
            cost += 80;
          }
        }
      }

      // Hard weight rule: Never 2 Heavy papers on the same day!
      if (config.enforceWeightBalance && meta.weight === 'HEAVY' && sameDayHeavyCount > 0) {
        cost += 6000 * sameDayHeavyCount;
      }

      // Reward pairing a Medium or Light paper in the afternoon of a day that already has a Heavy morning
      if (
        config.enforceWeightBalance &&
        meta.weight !== 'HEAVY' &&
        !isMorning &&
        sameDayAnyHeavy &&
        !sameDaySessions.has(slotIdx)
      ) {
        cost -= 45;
      }

      // Slightly discourage placing 3 sessions on the same day unless necessary
      if (sameDaySessions.size >= 2 && !sameDaySessions.has(slotIdx)) {
        cost += config.enforceNectaFormat ? 320 : 100;
      }

      // Encourage clean F1–F3 PHY/CHEM ∥ HIST parallel sitting
      if (ruleDisjointParallel && isHist) {
        cost -= 280;
      } else if (parallelsHere > 0 && !ruleDisjointParallel) {
        cost -= 60;
      }

      // Prefer morning when the day has nothing yet for non-light papers
      if (meta.weight === 'MEDIUM' && !sameDayAnyHeavy && !isMorning && sameDaySessions.size === 0) {
        cost += 28;
      }
    }

    return cost;
  };

  // Collect all unique included subject codes across forms
  const allCodesSet = new Set<string>();
  for (const fk of formKeys) {
    for (const p of includedByForm[fk]) allCodesSet.add(p.code);
  }

  const codeFrequency = (code: string) =>
    formKeys.filter((fk) => includedByForm[fk].some((p) => p.code === code)).length;

  const sortedCodes = Array.from(allCodesSet).sort((a, b) => {
    const prioDiff = getPlacementPriority(a, ctx, config) - getPlacementPriority(b, ctx, config);
    if (prioDiff !== 0) return prioDiff;
    const freqDiff = codeFrequency(b) - codeFrequency(a);
    if (freqDiff !== 0) return freqDiff;
    return getJitter(`ord:${a}`) - getJitter(`ord:${b}`);
  });

  if (config.mode === 'aligned') {
    for (const code of sortedCodes) {
      const formsWithCode = formKeys.filter((fk) =>
        includedByForm[fk].some((p) => p.code === code)
      );
      if (formsWithCode.length === 0) continue;

      let bestSlot = -1;
      let bestCost = Number.POSITIVE_INFINITY;

      for (let slotTry = 0; slotTry < MAX_SLOTS; slotTry++) {
        if (!formsWithCode.every((fk) => canPlace(fk, code, slotTry))) continue;
        const c = scoreSlot(formsWithCode, code, slotTry, 1.0);
        if (c < bestCost) {
          bestCost = c;
          bestSlot = slotTry;
        }
      }

      if (bestSlot >= 0) {
        for (const fk of formsWithCode) {
          assigned[fk].set(code, bestSlot);
        }
      }
    }
  } else {
    // Compact mode: pack each form independently with higher compactness pressure
    // while still strictly honoring zero clashes, weight balance & NECTA morning rules
    for (const fk of formKeys) {
      const papers = [...includedByForm[fk]].sort((a, b) => {
        const prioDiff =
          getPlacementPriority(a.code, ctx, config) - getPlacementPriority(b.code, ctx, config);
        if (prioDiff !== 0) return prioDiff;
        return getJitter(`ord:${fk}:${a.code}`) - getJitter(`ord:${fk}:${b.code}`);
      });

      for (const p of papers) {
        let bestSlot = -1;
        let bestCost = Number.POSITIVE_INFINITY;
        for (let slotTry = 0; slotTry < MAX_SLOTS; slotTry++) {
          if (!canPlace(fk, p.code, slotTry)) continue;
          const c = scoreSlot([fk], p.code, slotTry, 1.6);
          if (c < bestCost) {
            bestCost = c;
            bestSlot = slotTry;
          }
        }
        if (bestSlot >= 0) {
          assigned[fk].set(p.code, bestSlot);
        }
      }
    }
  }

  // Determine final active slot span
  let maxSlot = 0;
  for (const fk of formKeys) {
    for (const slotIdx of assigned[fk].values()) {
      if (slotIdx > maxSlot) maxSlot = slotIdx;
    }
  }

  const slots = buildExamSlots(
    config.startDate,
    maxSlot + 1,
    safeSessions,
    config.skipWeekends
  );

  const scheduled: ScheduledPaper[] = [];
  for (const fk of formKeys) {
    const slotCounts = new Map<number, number>();
    for (const sIdx of assigned[fk].values()) {
      slotCounts.set(sIdx, (slotCounts.get(sIdx) || 0) + 1);
    }
    for (const p of includedByForm[fk]) {
      const slotIdx = assigned[fk].get(p.code);
      if (slotIdx === undefined) continue;
      scheduled.push({
        id: `${fk}:${p.code}`,
        formKey: fk,
        subjectCode: p.code,
        subjectName: p.name,
        slotIndex: slotIdx,
        studentCount: p.registeredStudents,
        isParallelCohort: (slotCounts.get(slotIdx) || 0) > 1,
        nectaCode: p.nectaMeta.nectaCode,
        weight: p.nectaMeta.weight,
        durationMinutes: p.nectaMeta.durationMinutes,
        durationLabel: p.nectaMeta.durationLabel,
      });
    }
  }

  const audit = auditExamTimetable(scheduled, slots, ctx, config);
  return { slots, scheduled, audit };
}

export function auditExamTimetable(
  scheduled: ScheduledPaper[],
  slots: ExamSlot[],
  ctx: FormAnalysisContext,
  config: ExamTimetableConfig
): ExamTimetableAudit {
  const conflicts: TimetableConflict[] = [];
  const parallelPairs: ParallelPairInfo[] = [];
  const slotByIndex = new Map<number, ExamSlot>();
  for (const sl of slots) slotByIndex.set(sl.index, sl);

  // Check Form 4 exclusions
  if (config.enforceF4Exclusions) {
    for (const item of scheduled) {
      if (item.formKey === 'F4') {
        if (
          isHistoriaTanzaniaMaadili(item.subjectCode, item.subjectName) ||
          isBusinessStudies(item.subjectCode, item.subjectName)
        ) {
          const sl = slotByIndex.get(item.slotIndex);
          conflicts.push({
            formKey: 'F4',
            slotIndex: item.slotIndex,
            dateKey: sl?.dateKey || '',
            sessionId: sl?.sessionId || '',
            subjectA: item.subjectCode,
            subjectB: item.subjectName,
            overlapStudents: item.studentCount,
            reason: 'F4_FORBIDDEN',
          });
        }
      }
    }
  }

  // Group by form + slot to check overlaps & document valid parallel pairs
  const byFormSlot = new Map<string, ScheduledPaper[]>();
  for (const item of scheduled) {
    const key = `${item.formKey}__${item.slotIndex}`;
    const list = byFormSlot.get(key) || [];
    list.push(item);
    byFormSlot.set(key, list);
  }

  for (const items of byFormSlot.values()) {
    if (items.length < 2) continue;
    const fk = items[0].formKey;
    const sl = slotByIndex.get(items[0].slotIndex);
    const form = ctx.forms.find((f) => f.key === fk);
    const hasStudentReg = Boolean(form && form.studentsWithSubjectsCount > 0);
    let maxOverlap = 0;
    let anyRuleDisjoint = false;

    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i];
        const b = items[j];
        const overlap = ctx.overlapMatrix[fk]?.[a.subjectCode]?.[b.subjectCode] || 0;
        const ruleDisjoint =
          config.enforceF13DisjointRule &&
          isF13DisjointCurriculumPair(
            fk,
            { code: a.subjectCode, name: a.subjectName },
            { code: b.subjectCode, name: b.subjectName }
          );
        if (ruleDisjoint) anyRuleDisjoint = true;
        if (overlap > maxOverlap) maxOverlap = overlap;

        if (overlap > 0 && !ruleDisjoint) {
          conflicts.push({
            formKey: fk,
            slotIndex: items[0].slotIndex,
            dateKey: sl?.dateKey || '',
            sessionId: sl?.sessionId || '',
            subjectA: a.subjectCode,
            subjectB: b.subjectCode,
            overlapStudents: overlap,
            reason: 'STUDENT_OVERLAP',
          });
        } else if (!hasStudentReg && !ruleDisjoint) {
          conflicts.push({
            formKey: fk,
            slotIndex: items[0].slotIndex,
            dateKey: sl?.dateKey || '',
            sessionId: sl?.sessionId || '',
            subjectA: a.subjectCode,
            subjectB: b.subjectCode,
            overlapStudents: 0,
            reason: 'ASSUMED_CONFLICT',
          });
        }
      }
    }

    parallelPairs.push({
      formKey: fk,
      slotIndex: items[0].slotIndex,
      dateKey: sl?.dateKey || '',
      sessionId: sl?.sessionId || '',
      subjects: items.map((x) => x.subjectCode),
      ruleBasedDisjoint: anyRuleDisjoint,
      studentOverlap: maxOverlap,
    });
  }

  // Weight & NECTA quality metrics
  const usedDayIndices = new Set<number>();
  let totalCopies = 0;
  let heavyCount = 0;
  let mediumCount = 0;
  let lightCount = 0;
  let heavyInMorningCount = 0;
  let heavyInAfternoonCount = 0;

  const heavyByFormDay = new Map<string, ScheduledPaper[]>();
  const coreStemByForm = new Map<OLevelFormKey, Array<{ item: ScheduledPaper; slot: ExamSlot }>>();
  let openingDayAligned = true;

  for (const item of scheduled) {
    const sl = slotByIndex.get(item.slotIndex);
    if (sl) usedDayIndices.add(sl.dayIndex);
    totalCopies += item.studentCount;

    if (item.weight === 'HEAVY') {
      heavyCount += 1;
      if (sl && sl.sessionOrder === 0) heavyInMorningCount += 1;
      else if (sl) heavyInAfternoonCount += 1;

      if (sl) {
        const fdKey = `${item.formKey}__${sl.dayIndex}`;
        const list = heavyByFormDay.get(fdKey) || [];
        list.push(item);
        heavyByFormDay.set(fdKey, list);
      }

      const meta = ctx.subjectMetaMap[item.subjectCode.toUpperCase()];
      if (sl && meta?.isCoreStem) {
        const list = coreStemByForm.get(item.formKey) || [];
        list.push({ item, slot: sl });
        coreStemByForm.set(item.formKey, list);
      }
    } else if (item.weight === 'MEDIUM') {
      mediumCount += 1;
    } else {
      lightCount += 1;
    }

    if (sl && sl.dayIndex === 0 && sl.sessionOrder === 0 && item.weight === 'HEAVY') {
      openingDayAligned = false;
    }
  }

  const doubleHeavyDays: DoubleHeavyDayWarning[] = [];
  for (const list of heavyByFormDay.values()) {
    if (list.length >= 2) {
      const sl = slotByIndex.get(list[0].slotIndex);
      doubleHeavyDays.push({
        formKey: list[0].formKey,
        dayIndex: sl?.dayIndex ?? 0,
        dateKey: sl?.dateKey || '',
        subjects: list.map((x) => x.subjectCode),
      });
    }
  }

  const consecutiveCoreStemWarnings: HeavySpacingNote[] = [];
  for (const [fk, entries] of coreStemByForm.entries()) {
    const sorted = [...entries].sort((a, b) => a.slot.dayIndex - b.slot.dayIndex);
    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      if (b.slot.dayIndex - a.slot.dayIndex === 1) {
        consecutiveCoreStemWarnings.push({
          formKey: fk,
          dateA: a.slot.dateKey,
          dateB: b.slot.dateKey,
          subjectA: a.item.subjectCode,
          subjectB: b.item.subjectCode,
        });
      }
    }
  }

  // Compute deterministic 0..100 NECTA & Weight balance score
  let balanceScore = 100;
  balanceScore -= conflicts.length * 25;
  balanceScore -= heavyInAfternoonCount * 10;
  balanceScore -= doubleHeavyDays.length * 14;
  balanceScore -= consecutiveCoreStemWarnings.length * 3;
  if (!openingDayAligned && scheduled.length > 0) balanceScore -= 5;
  if (balanceScore < 0) balanceScore = 0;

  return {
    totalPapers: scheduled.length,
    totalDays: usedDayIndices.size,
    totalPaperCopies: totalCopies,
    conflictCount: conflicts.length,
    conflicts,
    parallelPairs,
    f4ExcludedPapers: ctx.f4ExcludedPapers,
    registrationWarnings: ctx.registrationWarnings,
    heavyCount,
    mediumCount,
    lightCount,
    heavyInMorningCount,
    heavyInAfternoonCount,
    doubleHeavyDays,
    consecutiveCoreStemWarnings,
    openingDayAligned,
    balanceScore,
  };
}

export function formatExamDate(dateKey: string, language: 'SW' | 'EN'): string {
  try {
    const dt = new Date(`${dateKey}T12:00:00`);
    if (Number.isNaN(dt.getTime())) return dateKey;
    return dt.toLocaleDateString(language === 'SW' ? 'sw-TZ' : 'en-GB', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateKey;
  }
}
