import { gradeForScore, rankResults } from './necta';
import type {
  Exam,
  ExamResult,
  Language,
  SchoolLevel,
  Student,
  Subject,
  Teacher,
  TimetableSlot,
} from '../types/models';
import type { SchoolMember } from './schoolMembership';

export type CertificateTheme = 'royal-gold' | 'imperial-navy' | 'emerald-laurel';

export type StudentAwardCategory = 'TOP_OVERALL' | 'HONOR_ROLL' | 'BEST_SUBJECT';

export interface StudentCertificateAward {
  id: string;
  kind: 'student';
  category: StudentAwardCategory;
  serialNo: string;
  recipientName: string;
  admissionNo: string;
  classLabel: string;
  examTitle: string;
  examYear: number;
  examTerm: Exam['term'];
  schoolLevel: SchoolLevel;
  rank: number;
  average: number;
  totalMarks: number;
  grade: string;
  division: string;
  subjectCode?: string;
  subjectName?: string;
  subjectScore?: number;
  subjectGrade?: string;
  badgeLabelSw: string;
  badgeLabelEn: string;
  citationSw: string;
  citationEn: string;
  recommendedTheme: CertificateTheme;
}

export interface TeacherSubjectPerformance {
  id: string;
  kind: 'teacher';
  serialNo: string;
  subjectCode: string;
  subjectName: string;
  teacherId?: string;
  teacherName: string;
  teacherResolvedFrom: 'timetable' | 'member' | 'summary' | 'unassigned';
  classLabel: string;
  examTitle: string;
  examYear: number;
  examTerm: Exam['term'];
  schoolLevel: SchoolLevel;
  rank: number;
  satCount: number;
  avgScore: number;
  passCount: number;
  passRate: number;
  aCount: number;
  bCount: number;
  cCount: number;
  dCount: number;
  failCount: number;
  subjectGpa: number;
  badgeLabelSw: string;
  badgeLabelEn: string;
  citationSw: string;
  citationEn: string;
  recommendedTheme: CertificateTheme;
}

export type CertificateAward = StudentCertificateAward | TeacherSubjectPerformance;

export interface AwardCriteriaOptions {
  topNStudents: number;
  includeHonorRoll: boolean;
  honorMinAverage: number;
  includeBestPerSubject: boolean;
  bestSubjectMinScore: number;
  topNSubjects: number;
  subjectMinAverage: number;
}

export const DEFAULT_AWARD_CRITERIA: AwardCriteriaOptions = {
  topNStudents: 3,
  includeHonorRoll: true,
  honorMinAverage: 75,
  includeBestPerSubject: true,
  bestSubjectMinScore: 70,
  topNSubjects: 5,
  subjectMinAverage: 60,
};

function ordinalSw(rank: number): string {
  if (rank === 1) return 'Mshindi wa Kwanza';
  if (rank === 2) return 'Mshindi wa Pili';
  if (rank === 3) return 'Mshindi wa Tatu';
  return `Nafasi ya ${rank}`;
}

function ordinalEn(rank: number): string {
  if (rank === 1) return 'First Place';
  if (rank === 2) return 'Second Place';
  if (rank === 3) return 'Third Place';
  const rem100 = rank % 100;
  if (rem100 >= 11 && rem100 <= 13) return `${rank}th Place`;
  switch (rank % 10) {
    case 1:
      return `${rank}st Place`;
    case 2:
      return `${rank}nd Place`;
    case 3:
      return `${rank}rd Place`;
    default:
      return `${rank}th Place`;
  }
}

function passThresholdForLevel(level: SchoolLevel): number {
  if (level === 'PRIMARY') return 41;
  if (level === 'A_LEVEL') return 40;
  return 45;
}

function makeSerial(prefix: string, year: number, index: number, tag: string): string {
  const cleanTag = tag.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 6) || 'AWD';
  const seq = String(index).padStart(3, '0');
  return `EMA/${prefix}/${year}/${cleanTag}-${seq}`;
}

function resolveSubjectTeacher(
  subjectCode: string,
  subjectName: string,
  classId: string,
  timetableSlots: TimetableSlot[],
  schoolMembers: SchoolMember[],
  teachers: Teacher[]
): { teacherId?: string; teacherName: string; source: TeacherSubjectPerformance['teacherResolvedFrom'] } {
  const codeUp = subjectCode.toUpperCase();
  const nameLow = subjectName.toLowerCase();

  // 1. Exact timetable slot match (same class + subject)
  const classSlot = timetableSlots.find(
    (slot) =>
      slot.classId === classId &&
      ((slot.subjectCode || '').toUpperCase() === codeUp ||
        (slot.subjectName || '').toLowerCase() === nameLow) &&
      slot.teacherName
  );
  if (classSlot) {
    return {
      teacherId: classSlot.teacherId,
      teacherName: classSlot.teacherName,
      source: 'timetable',
    };
  }

  // 2. Any timetable slot for this subject
  const anySlot = timetableSlots.find(
    (slot) =>
      ((slot.subjectCode || '').toUpperCase() === codeUp ||
        (slot.subjectName || '').toLowerCase() === nameLow) &&
      slot.teacherName
  );
  if (anySlot) {
    return {
      teacherId: anySlot.teacherId,
      teacherName: anySlot.teacherName,
      source: 'timetable',
    };
  }

  // 3. School member explicitly assigned this subject code (prefer same class)
  const memberMatch =
    schoolMembers.find(
      (m) =>
        m.status === 'ACTIVE' &&
        m.assignedClassId === classId &&
        (m.assignedSubjectCodes || []).some((c) => c.toUpperCase() === codeUp)
    ) ||
    schoolMembers.find(
      (m) =>
        m.status === 'ACTIVE' &&
        (m.assignedSubjectCodes || []).some((c) => c.toUpperCase() === codeUp)
    );
  if (memberMatch?.displayName) {
    return {
      teacherName: memberMatch.displayName,
      source: 'member',
    };
  }

  // 4. Teacher directory subjectSummary text match
  const summaryMatch = teachers.find((tr) => {
    const raw = (tr.subjectSummary || '').toUpperCase();
    if (!raw) return false;
    const tokens = raw.split(/[^A-Z0-9]+/).filter(Boolean);
    if (tokens.includes(codeUp)) return true;
    return nameLow.length >= 4 && tr.subjectSummary!.toLowerCase().includes(nameLow);
  });
  if (summaryMatch) {
    return {
      teacherId: summaryMatch.id,
      teacherName: summaryMatch.fullName,
      source: 'summary',
    };
  }

  return {
    teacherName: '',
    source: 'unassigned',
  };
}

export interface ComputedCertificateAwards {
  studentAwards: StudentCertificateAward[];
  teacherAwards: TeacherSubjectPerformance[];
  allSubjectsRanked: TeacherSubjectPerformance[];
  examCandidateCount: number;
}

export function computeCertificateAwards(params: {
  exam: Exam | null;
  examResults: ExamResult[];
  students: Student[];
  subjects: Subject[];
  teachers: Teacher[];
  timetableSlots: TimetableSlot[];
  schoolMembers: SchoolMember[];
  criteria: AwardCriteriaOptions;
}): ComputedCertificateAwards {
  const {
    exam,
    examResults,
    students,
    subjects,
    teachers,
    timetableSlots,
    schoolMembers,
    criteria,
  } = params;

  if (!exam) {
    return {
      studentAwards: [],
      teacherAwards: [],
      allSubjectsRanked: [],
      examCandidateCount: 0,
    };
  }

  const scopedResults = examResults.filter((r) => r.examId === exam.id);
  if (scopedResults.length === 0) {
    return {
      studentAwards: [],
      teacherAwards: [],
      allSubjectsRanked: [],
      examCandidateCount: 0,
    };
  }

  const studentById = new Map<string, Student>();
  for (const st of students) {
    studentById.set(st.id, st);
  }

  const subjectNameByCode = new Map<string, string>();
  for (const sub of subjects) {
    const code = sub.code.toUpperCase();
    if (!subjectNameByCode.has(code) || sub.classId === exam.classId) {
      subjectNameByCode.set(code, sub.name);
    }
  }

  const ranked = rankResults(scopedResults);
  const studentAwards: StudentCertificateAward[] = [];
  let serialCounter = 1;

  const classLabelOf = (r: ExamResult): string => {
    const st = studentById.get(r.studentId);
    if (st) {
      return st.stream ? `${st.className} ${st.stream}` : st.className;
    }
    return exam.className;
  };

  // 1. Top N Overall Winners
  for (const r of ranked) {
    if (r.position <= criteria.topNStudents) {
      const rankSw = ordinalSw(r.position);
      const rankEn = ordinalEn(r.position);
      const clsLabel = classLabelOf(r);
      studentAwards.push({
        id: `std-top-${exam.id}-${r.studentId}`,
        kind: 'student',
        category: 'TOP_OVERALL',
        serialNo: makeSerial('STU', exam.year, serialCounter++, `TOP${r.position}`),
        recipientName: r.studentName,
        admissionNo: r.admissionNo,
        classLabel: clsLabel,
        examTitle: exam.title,
        examYear: exam.year,
        examTerm: exam.term,
        schoolLevel: exam.schoolLevel,
        rank: r.position,
        average: r.average,
        totalMarks: r.totalMarks,
        grade: r.grade,
        division: r.division,
        badgeLabelSw: `${rankSw} wa Jumla`,
        badgeLabelEn: `${rankEn} Overall`,
        citationSw: `Kwa ufaulu bora wa kipekee na nidhamu ya hali ya juu ya masomo katika ${exam.title} (${clsLabel}), na kufikia wastani wa ${r.average.toFixed(1)}% (${r.division}), akishika nafasi ya ${r.position} kati ya watahiniwa ${ranked.length}.`,
        citationEn: `In recognition of outstanding academic excellence and unwavering dedication in ${exam.title} (${clsLabel}), achieving an average of ${r.average.toFixed(1)}% (${r.division}) and ranking ${rankEn} out of ${ranked.length} candidates.`,
        recommendedTheme: r.position === 1 ? 'royal-gold' : 'imperial-navy',
      });
    }
  }

  // 2. Honor Roll (Div I / Grade A / >= honorMinAverage) excluding already-listed Top N
  if (criteria.includeHonorRoll) {
    const topIds = new Set(studentAwards.map((a) => a.id.replace(`std-top-${exam.id}-`, '')));
    for (const r of ranked) {
      if (topIds.has(r.studentId)) continue;
      const isHonor =
        r.average >= criteria.honorMinAverage ||
        r.division.toUpperCase() === 'DIV I' ||
        (exam.schoolLevel === 'PRIMARY' && r.grade.toUpperCase() === 'A');
      if (!isHonor) continue;

      const clsLabel = classLabelOf(r);
      studentAwards.push({
        id: `std-hon-${exam.id}-${r.studentId}`,
        kind: 'student',
        category: 'HONOR_ROLL',
        serialNo: makeSerial('HNR', exam.year, serialCounter++, r.grade || 'A'),
        recipientName: r.studentName,
        admissionNo: r.admissionNo,
        classLabel: clsLabel,
        examTitle: exam.title,
        examYear: exam.year,
        examTerm: exam.term,
        schoolLevel: exam.schoolLevel,
        rank: r.position,
        average: r.average,
        totalMarks: r.totalMarks,
        grade: r.grade,
        division: r.division,
        badgeLabelSw: 'Cheti cha Umahiri wa Taaluma',
        badgeLabelEn: 'Academic Honor Roll',
        citationSw: `Kwa bidii, umahiri na mafanikio ya juu ya kitaaluma katika ${exam.title} (${clsLabel}), ambapo alipata wastani wa ${r.average.toFixed(1)}% (${r.division}) na kuingia kwenye orodha ya heshima ya shule.`,
        citationEn: `Awarded for distinguished academic achievement and consistent excellence in ${exam.title} (${clsLabel}), earning an average of ${r.average.toFixed(1)}% (${r.division}) on the school's Honor Roll.`,
        recommendedTheme: 'imperial-navy',
      });
    }
  }

  // Collect all subject codes present in exam scores
  const subjectCodesSet = new Set<string>();
  for (const r of scopedResults) {
    for (const key of Object.keys(r.scores || {})) {
      const val = r.scores[key];
      if (typeof val === 'number' && !Number.isNaN(val)) {
        subjectCodesSet.add(key.toUpperCase());
      }
    }
  }
  const sortedCodes = Array.from(subjectCodesSet).sort();

  // 3. Best Student per Subject + Subject Performance Analysis for Teachers
  const rawSubjectStats: Array<{
    code: string;
    name: string;
    satCount: number;
    avgScore: number;
    passCount: number;
    passRate: number;
    aCount: number;
    bCount: number;
    cCount: number;
    dCount: number;
    failCount: number;
    subjectGpa: number;
  }> = [];

  const passMark = passThresholdForLevel(exam.schoolLevel);
  let bestSubSerial = 1;

  for (const code of sortedCodes) {
    const subName = subjectNameByCode.get(code) || code;
    const entries: Array<{ r: ExamResult; score: number }> = [];

    for (const r of scopedResults) {
      const raw = r.scores?.[code] ?? r.scores?.[code.toLowerCase()];
      if (typeof raw === 'number' && !Number.isNaN(raw)) {
        entries.push({ r, score: Math.max(0, Math.min(100, Math.round(raw))) });
      }
    }
    if (entries.length === 0) continue;

    // Best student(s) in this subject
    if (criteria.includeBestPerSubject) {
      const maxScore = Math.max(...entries.map((e) => e.score));
      if (maxScore >= criteria.bestSubjectMinScore) {
        const winners = entries.filter((e) => e.score === maxScore);
        const subGrade = gradeForScore(maxScore, exam.schoolLevel).grade;
        for (const w of winners) {
          const clsLabel = classLabelOf(w.r);
          studentAwards.push({
            id: `std-sub-${exam.id}-${code}-${w.r.studentId}`,
            kind: 'student',
            category: 'BEST_SUBJECT',
            serialNo: makeSerial('SUB', exam.year, bestSubSerial++, code),
            recipientName: w.r.studentName,
            admissionNo: w.r.admissionNo,
            classLabel: clsLabel,
            examTitle: exam.title,
            examYear: exam.year,
            examTerm: exam.term,
            schoolLevel: exam.schoolLevel,
            rank: 1,
            average: w.r.average,
            totalMarks: w.r.totalMarks,
            grade: w.r.grade,
            division: w.r.division,
            subjectCode: code,
            subjectName: subName,
            subjectScore: maxScore,
            subjectGrade: subGrade,
            badgeLabelSw: `Bingwa wa ${subName}`,
            badgeLabelEn: `Best in ${subName}`,
            citationSw: `Kwa kuongoza darasa katika somo la ${subName} (${code}) kwenye ${exam.title}, akipata alama ${maxScore}% (Daraja ${subGrade}) na kuonyesha kipaji cha hali ya juu.`,
            citationEn: `Awarded for achieving the highest score in ${subName} (${code}) during ${exam.title}, attaining ${maxScore}% (Grade ${subGrade}) with remarkable mastery.`,
            recommendedTheme: 'emerald-laurel',
          });
        }
      }
    }

    // Subject stats for teacher excellence award
    let sum = 0;
    let pointSum = 0;
    let passCount = 0;
    let aCount = 0;
    let bCount = 0;
    let cCount = 0;
    let dCount = 0;
    let failCount = 0;

    for (const e of entries) {
      sum += e.score;
      if (e.score >= passMark) passCount += 1;
      const g = gradeForScore(e.score, exam.schoolLevel);
      pointSum += g.point;
      if (g.grade === 'A') aCount += 1;
      else if (g.grade === 'B') bCount += 1;
      else if (g.grade === 'C') cCount += 1;
      else if (g.grade === 'D') dCount += 1;
      else failCount += 1;
    }

    rawSubjectStats.push({
      code,
      name: subName,
      satCount: entries.length,
      avgScore: Math.round((sum / entries.length) * 10) / 10,
      passCount,
      passRate: Math.round((passCount / entries.length) * 1000) / 10,
      aCount,
      bCount,
      cCount,
      dCount,
      failCount,
      subjectGpa: Math.round((pointSum / entries.length) * 100) / 100,
    });
  }

  // Rank subjects by avgScore desc, passRate desc, subjectGpa asc, name asc
  rawSubjectStats.sort((a, b) => {
    if (b.avgScore !== a.avgScore) return b.avgScore - a.avgScore;
    if (b.passRate !== a.passRate) return b.passRate - a.passRate;
    if (a.subjectGpa !== b.subjectGpa) return a.subjectGpa - b.subjectGpa;
    return a.name.localeCompare(b.name);
  });

  let subRank = 0;
  const allSubjectsRanked: TeacherSubjectPerformance[] = rawSubjectStats.map((st, idx) => {
    const prev = rawSubjectStats[idx - 1];
    if (!prev || prev.avgScore !== st.avgScore || prev.passRate !== st.passRate) {
      subRank = idx + 1;
    }
    const teacherInfo = resolveSubjectTeacher(
      st.code,
      st.name,
      exam.classId,
      timetableSlots,
      schoolMembers,
      teachers
    );
    const rankLabelSw = subRank === 1 ? 'Somo Bora la Kwanza' : `Somo Bora · Nafasi ya ${subRank}`;
    const rankLabelEn = subRank === 1 ? 'Top Performing Subject' : `Subject Excellence · ${ordinalEn(subRank)}`;

    return {
      id: `tch-sub-${exam.id}-${st.code}`,
      kind: 'teacher',
      serialNo: makeSerial('TCH', exam.year, idx + 1, st.code),
      subjectCode: st.code,
      subjectName: st.name,
      teacherId: teacherInfo.teacherId,
      teacherName: teacherInfo.teacherName,
      teacherResolvedFrom: teacherInfo.source,
      classLabel: exam.className,
      examTitle: exam.title,
      examYear: exam.year,
      examTerm: exam.term,
      schoolLevel: exam.schoolLevel,
      rank: subRank,
      satCount: st.satCount,
      avgScore: st.avgScore,
      passCount: st.passCount,
      passRate: st.passRate,
      aCount: st.aCount,
      bCount: st.bCount,
      cCount: st.cCount,
      dCount: st.dCount,
      failCount: st.failCount,
      subjectGpa: st.subjectGpa,
      badgeLabelSw: rankLabelSw,
      badgeLabelEn: rankLabelEn,
      citationSw: `Kwa ufundishaji mahiri, uongozi bora na kujitolea katika somo la ${st.name} (${st.code}) kwa darasa la ${exam.className} kwenye ${exam.title}, na kuwezesha wastani wa ${st.avgScore.toFixed(1)}% (Ufaulu ${st.passRate.toFixed(1)}%, GPA ${st.subjectGpa.toFixed(2)}) kwa watahiniwa ${st.satCount}.`,
      citationEn: `In grateful recognition of exemplary instruction and mentorship in ${st.name} (${st.code}) for ${exam.className} in ${exam.title}, achieving a subject mean of ${st.avgScore.toFixed(1)}% (${st.passRate.toFixed(1)}% pass rate, GPA ${st.subjectGpa.toFixed(2)}) across ${st.satCount} candidates.`,
      recommendedTheme: subRank === 1 ? 'royal-gold' : 'emerald-laurel',
    };
  });

  const teacherAwards = allSubjectsRanked.filter(
    (item) => item.rank <= criteria.topNSubjects && item.avgScore >= criteria.subjectMinAverage
  );

  return {
    studentAwards,
    teacherAwards,
    allSubjectsRanked,
    examCandidateCount: ranked.length,
  };
}

export function formatTermShort(term: Exam['term'], language: Language): string {
  if (language === 'SW') {
    return term === 'TERM_1' ? 'Muhula wa I' : 'Muhula wa II';
  }
  return term === 'TERM_1' ? 'Term I' : 'Term II';
}
