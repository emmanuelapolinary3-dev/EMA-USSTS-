import type {
  Exam,
  ExamResult,
  Language,
  SchoolClass,
  SchoolLevel,
  Student,
  Subject,
  Teacher,
  TimetableSlot,
} from '../types/models';
import { formatScore, gradeForScore, rankResults } from './necta';

export interface GradeBandDef {
  grade: string;
  point: number;
  min: number;
  max: number;
  labelSw: string;
  labelEn: string;
}

export interface DivisionBandDef {
  division: string;
  range: string;
  labelSw: string;
  labelEn: string;
}

/**
 * Strip trailing stream letter/label (e.g. "FORM ONE A" -> "FORM ONE", "Form 2 East" -> "Form 2")
 * when grouping classes with multiple streams.
 */
export function extractBaseClassName(cls: SchoolClass): string {
  const raw = (cls.name || '').trim();
  if (!raw) return '';
  if (cls.stream) {
    const escaped = cls.stream.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const stripped = raw.replace(new RegExp(`\\s+${escaped}$`, 'i'), '').trim();
    if (stripped) return stripped;
  }
  return raw;
}

/**
 * Derive base class label from an Exam's className using matched SchoolClass when available.
 */
export function getExamBaseClassName(exam: Exam, classes: SchoolClass[]): string {
  const cls = classes.find((c) => c.id === exam.classId);
  if (cls) return extractBaseClassName(cls);
  return exam.className.replace(/\s+[A-Z]$/i, '').trim() || exam.className;
}

export function getExamStreamLabel(exam: Exam, classes: SchoolClass[]): string {
  const cls = classes.find((c) => c.id === exam.classId);
  if (cls?.stream?.trim()) return cls.stream.trim().toUpperCase();
  const base = cls ? extractBaseClassName(cls) : exam.className.replace(/\s+[A-Z]$/i, '').trim();
  const tail = exam.className.slice(base.length).trim();
  return tail ? tail.toUpperCase() : '';
}

export function getGradeBands(level: SchoolLevel): GradeBandDef[] {
  if (level === 'PRIMARY') {
    return [
      { grade: 'A', point: 1, min: 81, max: 100, labelSw: 'Bora Sana', labelEn: 'Excellent' },
      { grade: 'B', point: 2, min: 61, max: 80, labelSw: 'Nzuri Sana', labelEn: 'Very Good' },
      { grade: 'C', point: 3, min: 41, max: 60, labelSw: 'Nzuri', labelEn: 'Good' },
      { grade: 'D', point: 4, min: 21, max: 40, labelSw: 'Wastani', labelEn: 'Satisfactory' },
      { grade: 'E', point: 5, min: 0, max: 20, labelSw: 'Dhaifu', labelEn: 'Fail' },
    ];
  }
  if (level === 'A_LEVEL') {
    return [
      { grade: 'A', point: 1, min: 80, max: 100, labelSw: 'Bora Sana', labelEn: 'Excellent' },
      { grade: 'B', point: 2, min: 70, max: 79, labelSw: 'Nzuri Sana', labelEn: 'Very Good' },
      { grade: 'C', point: 3, min: 60, max: 69, labelSw: 'Nzuri', labelEn: 'Good' },
      { grade: 'D', point: 4, min: 50, max: 59, labelSw: 'Wastani', labelEn: 'Satisfactory' },
      { grade: 'E', point: 5, min: 40, max: 49, labelSw: 'Chini Kiasi', labelEn: 'Marginal Pass' },
      { grade: 'S', point: 6, min: 35, max: 39, labelSw: 'Subsidiary', labelEn: 'Subsidiary' },
      { grade: 'F', point: 7, min: 0, max: 34, labelSw: 'Feli', labelEn: 'Fail' },
    ];
  }
  return [
    { grade: 'A', point: 1, min: 75, max: 100, labelSw: 'Bora Sana', labelEn: 'Excellent' },
    { grade: 'B', point: 2, min: 65, max: 74, labelSw: 'Nzuri Sana', labelEn: 'Very Good' },
    { grade: 'C', point: 3, min: 45, max: 64, labelSw: 'Nzuri', labelEn: 'Good' },
    { grade: 'D', point: 4, min: 30, max: 44, labelSw: 'Wastani', labelEn: 'Satisfactory' },
    { grade: 'F', point: 5, min: 0, max: 29, labelSw: 'Feli', labelEn: 'Fail' },
  ];
}

export function getDivisionBands(level: SchoolLevel): DivisionBandDef[] {
  if (level === 'PRIMARY') {
    return [
      { division: 'A', range: '81–100', labelSw: 'Bora Sana', labelEn: 'Excellent' },
      { division: 'B', range: '61–80', labelSw: 'Nzuri Sana', labelEn: 'Very Good' },
      { division: 'C', range: '41–60', labelSw: 'Nzuri', labelEn: 'Good' },
      { division: 'D', range: '21–40', labelSw: 'Wastani', labelEn: 'Satisfactory' },
      { division: 'E', range: '0–20', labelSw: 'Dhaifu', labelEn: 'Fail' },
    ];
  }
  if (level === 'A_LEVEL') {
    return [
      { division: 'Div I', range: '3–9 pts', labelSw: 'Daraja la I', labelEn: 'Division I' },
      { division: 'Div II', range: '10–12 pts', labelSw: 'Daraja la II', labelEn: 'Division II' },
      { division: 'Div III', range: '13–17 pts', labelSw: 'Daraja la III', labelEn: 'Division III' },
      { division: 'Div IV', range: '18–19 pts', labelSw: 'Daraja la IV', labelEn: 'Division IV' },
      { division: 'Div 0', range: '20–21 pts', labelSw: 'Sifuri (0)', labelEn: 'Division 0' },
    ];
  }
  return [
    { division: 'Div I', range: '7–17 pts', labelSw: 'Daraja la I', labelEn: 'Division I' },
    { division: 'Div II', range: '18–21 pts', labelSw: 'Daraja la II', labelEn: 'Division II' },
    { division: 'Div III', range: '22–25 pts', labelSw: 'Daraja la III', labelEn: 'Division III' },
    { division: 'Div IV', range: '26–33 pts', labelSw: 'Daraja la IV', labelEn: 'Division IV' },
    { division: 'Div 0', range: '34–35 pts', labelSw: 'Sifuri (0)', labelEn: 'Division 0' },
  ];
}

export function getGpaCompetency(gpa: number, level: SchoolLevel, language: Language): {
  grade: string;
  label: string;
  toneClass: string;
} {
  if (level === 'A_LEVEL') {
    if (gpa <= 1.4999) return { grade: 'A', label: language === 'SW' ? 'Bora Sana' : 'Excellent', toneClass: 'bg-[#DBEAFE] text-[#1E3A8A]' };
    if (gpa <= 2.4999) return { grade: 'B', label: language === 'SW' ? 'Nzuri Sana' : 'Very Good', toneClass: 'bg-[#CCFBF1] text-[#115E59]' };
    if (gpa <= 3.4999) return { grade: 'C', label: language === 'SW' ? 'Nzuri' : 'Good', toneClass: 'bg-[#DCFCE7] text-[#166534]' };
    if (gpa <= 4.4999) return { grade: 'D', label: language === 'SW' ? 'Wastani' : 'Satisfactory', toneClass: 'bg-[#FEF3C7] text-[#92400E]' };
    if (gpa <= 5.4999) return { grade: 'E', label: language === 'SW' ? 'Inaridhisha' : 'Pass', toneClass: 'bg-[#FFEDD5] text-[#9A3412]' };
    if (gpa <= 6.4999) return { grade: 'S', label: 'Subsidiary', toneClass: 'bg-[#FFE4E6] text-[#9F1239]' };
    return { grade: 'F', label: language === 'SW' ? 'Feli' : 'Fail', toneClass: 'bg-[#FEE2E2] text-[#991B1B]' };
  }
  if (gpa <= 1.4999) return { grade: 'A', label: language === 'SW' ? 'Bora Sana (A)' : 'Excellent (A)', toneClass: 'bg-[#DBEAFE] text-[#1E3A8A]' };
  if (gpa <= 2.4999) return { grade: 'B', label: language === 'SW' ? 'Nzuri Sana (B)' : 'Very Good (B)', toneClass: 'bg-[#CCFBF1] text-[#115E59]' };
  if (gpa <= 3.4999) return { grade: 'C', label: language === 'SW' ? 'Nzuri (C)' : 'Good (C)', toneClass: 'bg-[#DCFCE7] text-[#166534]' };
  if (gpa <= 4.4999) return { grade: 'D', label: language === 'SW' ? 'Wastani (D)' : 'Satisfactory (D)', toneClass: 'bg-[#FEF3C7] text-[#92400E]' };
  return { grade: 'F', label: language === 'SW' ? 'Feli (F)' : 'Fail (F)', toneClass: 'bg-[#FEE2E2] text-[#991B1B]' };
}

export interface EnrichedCandidateRow {
  result: ExamResult;
  position: number;
  exactTotal: number;
  gpa: number;
  subjectsSat: number;
  isIncomplete: boolean;
  detailedString: string;
  subjectGrades: Record<string, { score: number; display: string; grade: string; point: number }>;
  passCount: number;
  creditCount: number;
}

export interface GenderDivisionRow {
  key: 'M' | 'F' | 'T';
  label: string;
  buckets: Record<string, number>;
  abs: number;
  inc: number;
  totalSat: number;
  totalRegistered: number;
}

export interface SubjectPerformanceRow {
  position: number;
  code: string;
  name: string;
  teacherName: string;
  registered: number;
  sat: number;
  abs: number;
  gradeCounts: Record<string, number>;
  passCount: number;
  failCount: number;
  passRate: number;
  average: number;
  gpa: number;
  grade: string;
  competency: string;
  toneClass: string;
}

export interface AbsentCandidateInfo {
  studentId: string;
  admissionNo: string;
  fullName: string;
  gender: 'M' | 'F';
  status: 'ABS' | 'INC';
  subjectsSat: number;
  missingHint: string;
}

export interface MaloshaExamAnalysis {
  exam: Exam;
  mergedExamIds: string[];
  minSubjectsRequired: number;
  subjectCodes: string[];
  subjectNameMap: Record<string, string>;
  gradeKeys: string[];
  divisionKeys: string[];
  candidates: EnrichedCandidateRow[];
  divisionMatrix: GenderDivisionRow[]; // Ordered: MALE, FEMALE, TOTAL (exact MRS layout)
  divisionTotals: Record<string, number>;
  divisionPercent: Record<string, number>;
  subjectTable: SubjectPerformanceRow[];
  absentOrIncomplete: AbsentCandidateInfo[];
  topOverall: EnrichedCandidateRow[];
  topGirls: EnrichedCandidateRow[];
  topBoys: EnrichedCandidateRow[];
  needSupport: EnrichedCandidateRow[];
  classAverage: number; // 2 decimals e.g. 33.51
  classGpa: number; // 4 decimals e.g. 4.5765
  classGpaMeta: { grade: string; label: string; toneClass: string };
  passRate: number;
  totalRegistered: number;
  totalSat: number;
  totalAbs: number;
  totalInc: number;
  boysSat: number;
  girlsSat: number;
  boysGpa: number;
  girlsGpa: number;
  boysPassRate: number;
  girlsPassRate: number;
}

function findSubjectTeacher(
  code: string,
  name: string,
  classIds: Set<string>,
  timetableSlots: TimetableSlot[],
  teachers: Teacher[]
): string {
  const upCode = code.toUpperCase();
  const upName = name.toUpperCase();

  const exactSlot = timetableSlots.find(
    (sl) =>
      classIds.has(sl.classId) &&
      (sl.subjectCode.toUpperCase() === upCode || sl.subjectName.toUpperCase() === upName) &&
      sl.teacherName
  );
  if (exactSlot?.teacherName) return exactSlot.teacherName;

  const anySlot = timetableSlots.find(
    (sl) =>
      (sl.subjectCode.toUpperCase() === upCode || sl.subjectName.toUpperCase() === upName) &&
      sl.teacherName
  );
  if (anySlot?.teacherName) return anySlot.teacherName;

  const matchedTeacher = teachers.find((t) => {
    const sum = (t.subjectSummary || '').toUpperCase();
    return sum.includes(upCode) || (upName.length >= 4 && sum.includes(upName));
  });
  return matchedTeacher?.fullName || '—';
}

export function buildMaloshaAnalysis(params: {
  exam: Exam;
  mergedExams?: Exam[]; // optional list when "All Streams" combines multiple stream exam docs
  classIds?: string[]; // optional list of classIds for roster ABS tracking
  examResults: ExamResult[];
  students: Student[];
  subjects: Subject[];
  teachers: Teacher[];
  timetableSlots: TimetableSlot[];
  language: Language;
  subjectScope?: Set<string>;
}): MaloshaExamAnalysis {
  const {
    exam,
    mergedExams,
    classIds,
    examResults,
    students,
    subjects,
    teachers,
    timetableSlots,
    language,
    subjectScope,
  } = params;

  const isSw = language === 'SW';
  const level = exam.schoolLevel;
  const minSubjectsRequired = level === 'O_LEVEL' ? 7 : level === 'A_LEVEL' ? 3 : 5;
  const gradeBands = getGradeBands(level);
  const gradeKeys = gradeBands.map((b) => b.grade);
  const divisionKeys = getDivisionBands(level).map((b) => b.division);

  const examList = mergedExams && mergedExams.length > 0 ? mergedExams : [exam];
  const examIdsSet = new Set(examList.map((e) => e.id));
  const classIdsSet = new Set(
    classIds && classIds.length > 0 ? classIds : examList.map((e) => e.classId)
  );

  const subjectNameMap: Record<string, string> = {};
  for (const s of subjects) {
    const code = s.code.toUpperCase();
    if (!subjectNameMap[code] || (s.classId && classIdsSet.has(s.classId))) {
      subjectNameMap[code] = s.name;
    }
  }

  const classRoster = students.filter((st) => classIdsSet.has(st.classId));

  // Deduplicate by studentId when merging across streams
  const deduped = new Map<string, ExamResult>();
  for (const r of examResults) {
    if (!examIdsSet.has(r.examId)) continue;
    deduped.set(r.studentId, r);
  }
  const ranked = rankResults(Array.from(deduped.values()));

  const codesSet = new Set<string>();
  if (subjectScope && subjectScope.size > 0) {
    for (const c of subjectScope) codesSet.add(c.toUpperCase());
  } else {
    for (const r of ranked) {
      for (const k of Object.keys(r.scores || {})) {
        codesSet.add(k.toUpperCase());
      }
    }
  }
  const subjectCodes = Array.from(codesSet).sort();

  const candidates: EnrichedCandidateRow[] = ranked.map((r) => {
    const subjectGrades: Record<
      string,
      { score: number; display: string; grade: string; point: number }
    > = {};
    const validEntries: Array<{ code: string; score: number; grade: string; point: number }> = [];

    for (const [rawKey, rawVal] of Object.entries(r.scores || {})) {
      if (typeof rawVal !== 'number' || Number.isNaN(rawVal)) continue;
      const code = rawKey.toUpperCase();
      const score = Math.max(0, Math.min(100, Math.round(rawVal * 100) / 100));
      const gi = gradeForScore(score, level);
      subjectGrades[code] = {
        score,
        display: `${formatScore(score)}${gi.grade}`,
        grade: gi.grade,
        point: gi.point,
      };
      validEntries.push({ code, score, grade: gi.grade, point: gi.point });
    }

    const exactTotal =
      Math.round(validEntries.reduce((s, e) => s + e.score, 0) * 100) / 100;
    const gpa =
      validEntries.length > 0
        ? Math.round((validEntries.reduce((s, e) => s + e.point, 0) / validEntries.length) * 10000) /
          10000
        : level === 'A_LEVEL'
          ? 7
          : 5;

    const passCount = validEntries.filter((e) =>
      level === 'PRIMARY' ? e.grade !== 'E' : e.grade !== 'F'
    ).length;
    const creditCount = validEntries.filter((e) => ['A', 'B', 'C'].includes(e.grade)).length;
    const isIncomplete = validEntries.length > 0 && validEntries.length < minSubjectsRequired;

    const detailedString = validEntries
      .sort((a, b) => a.code.localeCompare(b.code))
      .map((e) => `${e.code}-'${e.grade}'`)
      .join(' ');

    return {
      result: r,
      position: r.position,
      exactTotal,
      gpa,
      subjectsSat: validEntries.length,
      isIncomplete,
      detailedString,
      subjectGrades,
      passCount,
      creditCount,
    };
  });

  const satStudentIds = new Set(candidates.map((c) => c.result.studentId));
  const absentOrIncomplete: AbsentCandidateInfo[] = [];

  for (const st of classRoster) {
    if (!satStudentIds.has(st.id)) {
      absentOrIncomplete.push({
        studentId: st.id,
        admissionNo: st.admissionNo,
        fullName: st.fullName,
        gender: st.gender,
        status: 'ABS',
        subjectsSat: 0,
        missingHint: isSw ? 'Hana alama yoyote' : 'No scores recorded',
      });
    }
  }
  for (const c of candidates) {
    if (c.isIncomplete) {
      absentOrIncomplete.push({
        studentId: c.result.studentId,
        admissionNo: c.result.admissionNo,
        fullName: c.result.studentName,
        gender: c.result.gender,
        status: 'INC',
        subjectsSat: c.subjectsSat,
        missingHint: isSw
          ? `Amefanya masomo ${c.subjectsSat}/${minSubjectsRequired}`
          : `Sat ${c.subjectsSat}/${minSubjectsRequired} subjects`,
      });
    }
  }

  const makeEmptyBuckets = () => {
    const b: Record<string, number> = {};
    for (const dk of divisionKeys) b[dk] = 0;
    return b;
  };

  // Exact MRS order: MALE, FEMALE, TOTAL
  const mRow: GenderDivisionRow = {
    key: 'M',
    label: isSw ? 'WAVULANA (MALE)' : 'MALE',
    buckets: makeEmptyBuckets(),
    abs: absentOrIncomplete.filter((x) => x.status === 'ABS' && x.gender === 'M').length,
    inc: 0,
    totalSat: 0,
    totalRegistered: 0,
  };
  const fRow: GenderDivisionRow = {
    key: 'F',
    label: isSw ? 'WASICHANA (FEMALE)' : 'FEMALE',
    buckets: makeEmptyBuckets(),
    abs: absentOrIncomplete.filter((x) => x.status === 'ABS' && x.gender === 'F').length,
    inc: 0,
    totalSat: 0,
    totalRegistered: 0,
  };

  for (const c of candidates) {
    const row = c.result.gender === 'F' ? fRow : mRow;
    row.totalSat += 1;
    if (c.isIncomplete) {
      row.inc += 1;
    }
    const divKey = divisionKeys.includes(c.result.division)
      ? c.result.division
      : divisionKeys[divisionKeys.length - 1];
    row.buckets[divKey] = (row.buckets[divKey] || 0) + 1;
  }

  mRow.totalRegistered = mRow.totalSat + mRow.abs;
  fRow.totalRegistered = fRow.totalSat + fRow.abs;

  const tRow: GenderDivisionRow = {
    key: 'T',
    label: isSw ? 'JUMLA (TOTAL)' : 'TOTAL',
    buckets: makeEmptyBuckets(),
    abs: mRow.abs + fRow.abs,
    inc: mRow.inc + fRow.inc,
    totalSat: mRow.totalSat + fRow.totalSat,
    totalRegistered: mRow.totalRegistered + fRow.totalRegistered,
  };
  for (const dk of divisionKeys) {
    tRow.buckets[dk] = (mRow.buckets[dk] || 0) + (fRow.buckets[dk] || 0);
  }

  const divisionTotals = { ...tRow.buckets };
  const divisionPercent: Record<string, number> = {};
  for (const dk of divisionKeys) {
    divisionPercent[dk] =
      tRow.totalSat > 0 ? Math.round((divisionTotals[dk] / tRow.totalSat) * 1000) / 10 : 0;
  }

  // Subject-by-Subject Performance Ledger
  const subjectRowsRaw = subjectCodes.map((code) => {
    const gradeCounts: Record<string, number> = {};
    for (const gk of gradeKeys) gradeCounts[gk] = 0;

    let sat = 0;
    let scoreSum = 0;
    let pointSum = 0;

    for (const c of candidates) {
      const entry = c.subjectGrades[code];
      if (!entry) continue;
      sat += 1;
      scoreSum += entry.score;
      pointSum += entry.point;
      gradeCounts[entry.grade] = (gradeCounts[entry.grade] || 0) + 1;
    }

    const regBySubject = classRoster.filter(
      (st) =>
        (st.subjectCodes || []).length === 0 ||
        (st.subjectCodes || []).some((sc) => sc.toUpperCase() === code)
    ).length;
    const registered = Math.max(sat, regBySubject);
    const abs = Math.max(0, registered - sat);
    const failKey = level === 'PRIMARY' ? 'E' : 'F';
    const failCount = gradeCounts[failKey] || 0;
    const passCount = Math.max(0, sat - failCount);
    const passRate = sat > 0 ? Math.round((passCount / sat) * 1000) / 10 : 0;
    const average = sat > 0 ? Math.round((scoreSum / sat) * 100) / 100 : 0;
    const gpa =
      sat > 0 ? Math.round((pointSum / sat) * 10000) / 10000 : level === 'A_LEVEL' ? 7 : 5;
    const comp = getGpaCompetency(gpa, level, language);
    const name = subjectNameMap[code] || code;

    return {
      code,
      name,
      teacherName: findSubjectTeacher(code, name, classIdsSet, timetableSlots, teachers),
      registered,
      sat,
      abs,
      gradeCounts,
      passCount,
      failCount,
      passRate,
      average,
      gpa,
      grade: comp.grade,
      competency: comp.label,
      toneClass: comp.toneClass,
    };
  });

  const subjectSorted = [...subjectRowsRaw].sort((a, b) => {
    if (a.sat === 0 && b.sat > 0) return 1;
    if (b.sat === 0 && a.sat > 0) return -1;
    if (a.gpa !== b.gpa) return a.gpa - b.gpa;
    if (b.passRate !== a.passRate) return b.passRate - a.passRate;
    return b.average - a.average;
  });
  const subjectTable: SubjectPerformanceRow[] = subjectSorted.map((row, idx) => ({
    ...row,
    position: idx + 1,
  }));

  const isPass = (c: EnrichedCandidateRow) =>
    level === 'PRIMARY' ? c.result.division !== 'E' : c.result.division !== 'Div 0';

  const calcStats = (list: EnrichedCandidateRow[]) => {
    if (list.length === 0) return { avg: 0, gpa: level === 'A_LEVEL' ? 7 : 5, passRate: 0 };
    const avg =
      Math.round((list.reduce((s, c) => s + c.result.average, 0) / list.length) * 100) / 100;
    const gpa =
      Math.round((list.reduce((s, c) => s + c.gpa, 0) / list.length) * 10000) / 10000;
    const passRate = Math.round((list.filter(isPass).length / list.length) * 1000) / 10;
    return { avg, gpa, passRate };
  };

  const overallStats = calcStats(candidates);
  const girlsList = candidates.filter((c) => c.result.gender === 'F');
  const boysList = candidates.filter((c) => c.result.gender === 'M');
  const girlsStats = calcStats(girlsList);
  const boysStats = calcStats(boysList);

  const classGpaMeta = getGpaCompetency(overallStats.gpa, level, language);

  return {
    exam,
    mergedExamIds: Array.from(examIdsSet),
    minSubjectsRequired,
    subjectCodes,
    subjectNameMap,
    gradeKeys,
    divisionKeys,
    candidates,
    divisionMatrix: [mRow, fRow, tRow],
    divisionTotals,
    divisionPercent,
    subjectTable,
    absentOrIncomplete,
    topOverall: candidates.slice(0, 10),
    topGirls: girlsList.slice(0, 5),
    topBoys: boysList.slice(0, 5),
    needSupport: [...candidates].sort((a, b) => a.result.average - b.result.average).slice(0, 10),
    classAverage: overallStats.avg,
    classGpa: overallStats.gpa,
    classGpaMeta,
    passRate: overallStats.passRate,
    totalRegistered: tRow.totalRegistered,
    totalSat: tRow.totalSat,
    totalAbs: tRow.abs,
    totalInc: tRow.inc,
    boysSat: boysList.length,
    girlsSat: girlsList.length,
    boysGpa: boysStats.gpa,
    girlsGpa: girlsStats.gpa,
    boysPassRate: boysStats.passRate,
    girlsPassRate: girlsStats.passRate,
  };
}
