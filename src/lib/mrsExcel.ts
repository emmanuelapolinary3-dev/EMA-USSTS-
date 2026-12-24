import * as XLSX from 'xlsx';
import type { Student, Subject } from '../types/models';
import { formatScore } from './necta';
import type { MaloshaExamAnalysis } from './maloshaAnalytics';

export interface ParsedExcelMarksResult {
  matchedScoresByStudent: Record<string, Record<string, number>>; // studentId -> { subjectCode: score }
  matchedStudentCount: number;
  matchedSubjectCodes: string[];
  unmatchedNames: string[];
  invalidCellCount: number;
}

const SUBJECT_ALIASES: Record<string, string[]> = {
  CIV: ['CIV', 'CIVICS', 'URAIA', '011'],
  HIST: ['HIST', 'HIS', 'HST', 'HISTORY', 'HISTORIA', '012'],
  GEO: ['GEO', 'GEOG', 'GEOGRAPHY', 'JIOGRAFIA', '013'],
  KISW: ['KISW', 'KSW', 'KIS', 'KISWAHILI', '021'],
  ENG: ['ENG', 'ENGL', 'ENGLISH', 'ENGLISH LANGUAGE', '022'],
  PHY: ['PHY', 'PHYS', 'PHYSICS', 'FIZIKIA', '031'],
  CHEM: ['CHEM', 'CHE', 'CHM', 'CHEMISTRY', 'KEMIA', '032'],
  BIO: ['BIO', 'BIOL', 'BIOLOGY', 'BAIOLOJIA', '033'],
  MATH: ['MATH', 'BMATH', 'B/MATH', 'MTH', 'BASIC MATH', 'BASIC MATHEMATICS', 'MATHEMATICS', 'HISABATI', '041'],
  BK: ['BK', 'BKP', 'BOOK KEEPING', 'BOOKKEEPING', 'BOOK-KEEPING', '062'],
  COMM: ['COMM', 'COM', 'COMMERCE', '061'],
  BUS: ['BUS', 'BST', 'BSTD', 'BUSINESS', 'BUSINESS STUDIES', '063'],
  HTM: ['HTM', 'HTMA', 'HISTORIA YA TANZANIA', 'HISTORIA YA TANZANIA NA MAADILI', 'MAADILI', '071'],
  LIT: ['LIT', 'LITERATURE', 'LITERATURE IN ENGLISH', '024'],
  BIBLE: ['BIBLE', 'BKW', 'CRE', 'BIBLE KNOWLEDGE', '014'],
  EDK: ['EDK', 'IRE', 'ISLAMIC', 'ELIMU YA DINI YA KIISLAMU', '015'],
  ICS: ['ICS', 'CS', 'COMP', 'COMPUTER', 'COMPUTER STUDIES', '036'],
  AGRI: ['AGRI', 'AGR', 'AGRICULTURE', 'KILIMO', '034'],
  FR: ['FR', 'FRE', 'FRENCH', 'KIFARANSA', '023'],
};

function norm(s: string): string {
  return s.toUpperCase().replace(/[^A-Z0-9\s/]/g, ' ').replace(/\s+/g, ' ').trim();
}

function normCompact(s: string): string {
  return s.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function matchSubjectHeader(header: string, subjects: Subject[]): string | null {
  const hNorm = norm(header);
  const hComp = normCompact(header);
  if (!hComp) return null;

  // Skip identity/summary columns
  const skipWords = [
    'SN', 'NO', 'POS', 'POSITION', 'ADM', 'ADMNO', 'ADMISSIONNO', 'CNO', 'CANDIDATE',
    'CANDIDATENO', 'INDEX', 'INDEXNO', 'NAME', 'FULLNAME', 'STUDENTNAME', 'CANDIDATENAME',
    'SEX', 'GENDER', 'STREAM', 'CLASS', 'TOTAL', 'TOT', 'AVG', 'AVERAGE', 'GRADE', 'GRD',
    'PTS', 'POINTS', 'AGGT', 'DIV', 'DIVISION', 'GPA', 'REMARKS', 'STATUS',
  ];
  if (skipWords.includes(hComp)) return null;

  // 1. Direct code or full name match against school's actual subjects
  for (const sub of subjects) {
    const code = sub.code.toUpperCase();
    if (normCompact(code) === hComp || norm(sub.name) === hNorm || normCompact(sub.name) === hComp) {
      return code;
    }
  }

  // 2. Alias lookup mapped back to school's subject codes
  for (const [canonical, aliases] of Object.entries(SUBJECT_ALIASES)) {
    const matchesAlias = aliases.some(
      (a) => normCompact(a) === hComp || norm(a) === hNorm
    );
    if (!matchesAlias) continue;
    // Find matching subject in school's subject list first
    const schoolSub = subjects.find((sub) => {
      const sc = normCompact(sub.code);
      const sn = norm(sub.name);
      return aliases.some((a) => normCompact(a) === sc || norm(a) === sn);
    });
    return schoolSub ? schoolSub.code.toUpperCase() : canonical;
  }

  return null;
}

/**
 * Download a pre-filled Excel (.xlsx) template for marks entry (supports decimals like 83.5).
 */
export function downloadMarksTemplateXlsx(params: {
  examTitle: string;
  className: string;
  students: Student[];
  subjects: Array<{ code: string; name: string }>;
  existingScoresByStudent?: Map<string, Record<string, number>>;
}): void {
  const { examTitle, className, students, subjects, existingScoresByStudent } = params;
  const headers = ['ADM NO', 'CANDIDATE NAME', 'SEX', ...subjects.map((s) => s.code.toUpperCase())];

  const rows = students.map((st) => {
    const existing = existingScoresByStudent?.get(st.id) || {};
    return [
      st.admissionNo,
      st.fullName,
      st.gender,
      ...subjects.map((s) => {
        const val = existing[s.code.toUpperCase()];
        return typeof val === 'number' ? val : '';
      }),
    ];
  });

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  ws['!cols'] = [
    { wch: 14 },
    { wch: 30 },
    { wch: 6 },
    ...subjects.map(() => ({ wch: 10 })),
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Marks');

  // Helper sheet listing subject codes & full names
  const legendRows = [
    ['CODE', 'SUBJECT NAME', 'INSTRUCTIONS'],
    ...subjects.map((s, idx) => [
      s.code.toUpperCase(),
      s.name,
      idx === 0 ? 'Enter scores 0-100 (decimals like 83.5 allowed). Leave blank if absent/not taking.' : '',
    ]),
  ];
  const wsLegend = XLSX.utils.aoa_to_sheet(legendRows);
  wsLegend['!cols'] = [{ wch: 10 }, { wch: 34 }, { wch: 60 }];
  XLSX.utils.book_append_sheet(wb, wsLegend, 'Instructions');

  const safeFile = `marks_template_${className}_${examTitle}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .slice(0, 60);
  XLSX.writeFile(wb, `${safeFile}.xlsx`);
}

/**
 * Parse an uploaded Excel (.xlsx / .xls) or CSV file containing student marks for one or all subjects.
 */
export async function parseMarksExcelFile(
  file: File,
  students: Student[],
  subjects: Subject[]
): Promise<ParsedExcelMarksResult> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const firstSheetName = wb.SheetNames[0];
  if (!firstSheetName) {
    return {
      matchedScoresByStudent: {},
      matchedStudentCount: 0,
      matchedSubjectCodes: [],
      unmatchedNames: [],
      invalidCellCount: 0,
    };
  }
  const ws = wb.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<Array<string | number | null | undefined>>(ws, {
    header: 1,
    defval: '',
  });

  if (rows.length < 2) {
    return {
      matchedScoresByStudent: {},
      matchedStudentCount: 0,
      matchedSubjectCodes: [],
      unmatchedNames: [],
      invalidCellCount: 0,
    };
  }

  // Find header row (first row containing at least a name/adm column or subject column)
  let headerRowIdx = 0;
  for (let i = 0; i < Math.min(8, rows.length); i++) {
    const joined = rows[i].map((c) => normCompact(String(c || ''))).join('|');
    if (
      joined.includes('NAME') ||
      joined.includes('ADM') ||
      joined.includes('CNO') ||
      joined.includes('STUDENT')
    ) {
      headerRowIdx = i;
      break;
    }
  }

  const headerRow = rows[headerRowIdx].map((c) => String(c || '').trim());

  const admCol = headerRow.findIndex((h) => {
    const c = normCompact(h);
    return ['ADMNO', 'ADM', 'ADMISSIONNO', 'CNO', 'CANDIDATENO', 'INDEXNO', 'REGNO', 'ID'].includes(c);
  });
  const nameCol = headerRow.findIndex((h) => {
    const c = normCompact(h);
    return ['CANDIDATENAME', 'STUDENTNAME', 'FULLNAME', 'NAME', 'JINA', 'MWANAFUNZI'].includes(c);
  });

  const subjectCols: Array<{ colIdx: number; code: string }> = [];
  headerRow.forEach((h, idx) => {
    if (idx === admCol || idx === nameCol) return;
    const matched = matchSubjectHeader(h, subjects);
    if (matched) {
      subjectCols.push({ colIdx: idx, code: matched });
    }
  });

  // Build fast lookup maps for students
  const byAdm = new Map<string, Student>();
  const byName = new Map<string, Student>();
  for (const st of students) {
    byAdm.set(normCompact(st.admissionNo), st);
    byName.set(norm(st.fullName), st);
  }

  const matchedScoresByStudent: Record<string, Record<string, number>> = {};
  const matchedCodesSet = new Set<string>();
  const unmatchedNames: string[] = [];
  let invalidCellCount = 0;

  for (let r = headerRowIdx + 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row || row.every((c) => String(c ?? '').trim() === '')) continue;

    const admVal = admCol >= 0 ? normCompact(String(row[admCol] ?? '')) : '';
    const nameVal = nameCol >= 0 ? norm(String(row[nameCol] ?? '')) : '';

    let st = admVal ? byAdm.get(admVal) : undefined;
    if (!st && nameVal) {
      st = byName.get(nameVal);
    }
    if (!st && nameVal) {
      // Soft fuzzy contains match for middle-name ordering differences
      const parts = nameVal.split(' ').filter((p) => p.length > 2);
      if (parts.length >= 2) {
        st = students.find((cand) => {
          const cn = norm(cand.fullName);
          return parts.every((p) => cn.includes(p));
        });
      }
    }

    if (!st) {
      const label = nameVal || admVal;
      if (label) unmatchedNames.push(label);
      continue;
    }

    for (const sc of subjectCols) {
      const rawCell = row[sc.colIdx];
      if (rawCell === null || rawCell === undefined || String(rawCell).trim() === '') continue;
      // Strip trailing grade letter like "83.5A" if user re-uploads a broadsheet export!
      const cleaned = String(rawCell).trim().replace(/[A-FS]$/i, '').trim();
      const num = Number(cleaned);
      if (Number.isNaN(num) || num < 0 || num > 100) {
        invalidCellCount += 1;
        continue;
      }
      const finalScore = Math.round(num * 100) / 100;
      if (!matchedScoresByStudent[st.id]) matchedScoresByStudent[st.id] = {};
      matchedScoresByStudent[st.id][sc.code] = finalScore;
      matchedCodesSet.add(sc.code);
    }
  }

  return {
    matchedScoresByStudent,
    matchedStudentCount: Object.keys(matchedScoresByStudent).length,
    matchedSubjectCodes: Array.from(matchedCodesSet),
    unmatchedNames,
    invalidCellCount,
  };
}

/**
 * Export full multi-sheet Excel (.xlsx) workbook matching Malosha Results System (MRS).
 */
export function exportAnalysisToXlsx(params: {
  analysis: MaloshaExamAnalysis;
  titleLabel: string;
  streamLabel: string;
  isSw: boolean;
}): void {
  const { analysis, titleLabel, streamLabel, isSw } = params;
  const wb = XLSX.utils.book_new();

  // Sheet 1: Broadsheet ("RESULTS FOR ALL STREAMS")
  const bHeaders = [
    'POS',
    'CNO/ADM',
    'CANDIDATE NAME',
    'SEX',
    ...analysis.subjectCodes,
    'TOTAL',
    'AVG',
    'GRD',
    'AGGT',
    'DIV',
    'GPA',
    'STATUS',
    'REMARKS',
  ];
  const bRows = analysis.candidates.map((c) => [
    c.position,
    c.result.admissionNo,
    c.result.studentName,
    c.result.gender,
    ...analysis.subjectCodes.map((code) => {
      const sg = c.subjectGrades[code];
      return sg ? `${formatScore(sg.score)}${sg.grade}` : '';
    }),
    c.exactTotal,
    Number(c.result.average.toFixed(2)),
    c.result.grade,
    c.result.points,
    c.result.division,
    Number(c.gpa.toFixed(4)),
    c.isIncomplete ? 'INC' : 'SAT',
    c.result.remarks || '',
  ]);
  const wsBroadsheet = XLSX.utils.aoa_to_sheet([bHeaders, ...bRows]);
  wsBroadsheet['!cols'] = [
    { wch: 6 },
    { wch: 13 },
    { wch: 28 },
    { wch: 5 },
    ...analysis.subjectCodes.map(() => ({ wch: 9 })),
    { wch: 8 },
    { wch: 8 },
    { wch: 6 },
    { wch: 6 },
    { wch: 8 },
    { wch: 8 },
    { wch: 7 },
    { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(wb, wsBroadsheet, 'Broadsheet');

  // Sheet 2: Division Performance Summary
  const divHeaders = ['GENDER', ...analysis.divisionKeys.map((k) => k.replace('Div ', '')), 'INC', 'ABS'];
  const orderedMatrix = [...analysis.divisionMatrix].sort((a, b) => {
    const order = { M: 0, F: 1, T: 2 };
    return order[a.key] - order[b.key];
  });
  const divRows = orderedMatrix.map((row) => [
    row.key === 'M' ? 'MALE' : row.key === 'F' ? 'FEMALE' : 'TOTAL',
    ...analysis.divisionKeys.map((dk) => row.buckets[dk] || 0),
    row.inc,
    row.abs,
  ]);
  divRows.push([]);
  divRows.push([
    'CLASS AVERAGE',
    Number(analysis.classAverage.toFixed(2)),
    'CLASS GPA',
    Number(analysis.classGpa.toFixed(4)),
    'CLASS GRADE',
    analysis.classGpaMeta.grade,
  ]);
  const wsDiv = XLSX.utils.aoa_to_sheet([
    [`${titleLabel} — ${streamLabel}`],
    [],
    divHeaders,
    ...divRows,
  ]);
  XLSX.utils.book_append_sheet(wb, wsDiv, 'Division Summary');

  // Sheet 3: Subject Analysis
  const sHeaders = [
    'POS',
    'CODE',
    isSw ? 'SOMO' : 'SUBJECT',
    'REG',
    'SAT',
    'ABS',
    ...analysis.gradeKeys,
    'PASS',
    'FAIL',
    '%PASS',
    'AVG',
    'GPA',
    'GRADE',
    isSw ? 'MWALIMU' : 'TEACHER',
  ];
  const sRows = analysis.subjectTable.map((s) => [
    s.position,
    s.code,
    s.name,
    s.registered,
    s.sat,
    s.abs,
    ...analysis.gradeKeys.map((gk) => s.gradeCounts[gk] || 0),
    s.passCount,
    s.failCount,
    Number(s.passRate.toFixed(1)),
    Number(s.average.toFixed(2)),
    Number(s.gpa.toFixed(4)),
    s.grade,
    s.teacherName,
  ]);
  const wsSub = XLSX.utils.aoa_to_sheet([sHeaders, ...sRows]);
  XLSX.utils.book_append_sheet(wb, wsSub, 'Subject Analysis');

  // Sheet 4: NECTA Format
  const nHeaders = ['CNO', 'CANDIDATE NAME', 'SEX', 'AGGT', 'DIV', 'DETAILED SUBJECTS'];
  const nRows = analysis.candidates.map((c) => [
    c.result.admissionNo,
    c.result.studentName,
    c.result.gender,
    c.isIncomplete ? '' : c.result.points,
    c.isIncomplete ? 'INC' : c.result.division.replace('Div ', ''),
    c.detailedString,
  ]);
  const wsNecta = XLSX.utils.aoa_to_sheet([nHeaders, ...nRows]);
  wsNecta['!cols'] = [{ wch: 13 }, { wch: 28 }, { wch: 5 }, { wch: 6 }, { wch: 7 }, { wch: 68 }];
  XLSX.utils.book_append_sheet(wb, wsNecta, 'NECTA Format');

  const safeName = `${analysis.exam.title}_${streamLabel}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .slice(0, 55);
  XLSX.writeFile(wb, `MRS_${safeName}.xlsx`);
}
