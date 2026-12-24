import type { Language, SchoolLevel } from '../types/models';

export interface GradeInfo {
  grade: string;
  point: number;
}

export interface ComputedResult {
  totalMarks: number; // integer rounded for Firestore rule compatibility
  exactTotal: number; // preserves decimals (e.g. 542.5)
  average: number; // 2 decimal places (e.g. 33.51)
  grade: string;
  points: number;
  division: string;
  remarks: string;
}

/**
 * Format a numeric mark cleanly without trailing ".0" while keeping decimals like 83.5.
 */
export function formatScore(value: number): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return '';
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

/**
 * Compute single-subject grade & point per exact NECTA rules.
 * Accepts decimals (e.g. 83.5, 74.5); NECTA cutoff rounds half-up for grading.
 */
export function gradeForScore(score: number, level: SchoolLevel): GradeInfo {
  const s = Math.max(0, Math.min(100, Math.round(score)));

  if (level === 'PRIMARY') {
    if (s >= 81) return { grade: 'A', point: 1 };
    if (s >= 61) return { grade: 'B', point: 2 };
    if (s >= 41) return { grade: 'C', point: 3 };
    if (s >= 21) return { grade: 'D', point: 4 };
    return { grade: 'E', point: 5 };
  }

  if (level === 'A_LEVEL') {
    if (s >= 80) return { grade: 'A', point: 1 };
    if (s >= 70) return { grade: 'B', point: 2 };
    if (s >= 60) return { grade: 'C', point: 3 };
    if (s >= 50) return { grade: 'D', point: 4 };
    if (s >= 40) return { grade: 'E', point: 5 };
    if (s >= 35) return { grade: 'S', point: 6 };
    return { grade: 'F', point: 7 };
  }

  // O_LEVEL
  if (s >= 75) return { grade: 'A', point: 1 };
  if (s >= 65) return { grade: 'B', point: 2 };
  if (s >= 45) return { grade: 'C', point: 3 };
  if (s >= 30) return { grade: 'D', point: 4 };
  return { grade: 'F', point: 5 };
}

export function remarkForGrade(grade: string, language: Language): string {
  const g = grade.toUpperCase();
  if (language === 'SW') {
    switch (g) {
      case 'A':
        return 'Bora Sana';
      case 'B':
        return 'Nzuri Sana';
      case 'C':
        return 'Nzuri';
      case 'D':
        return 'Dhaifu Kiasi';
      case 'E':
      case 'S':
        return 'Ongeza Juhudi';
      default:
        return 'Feli - Weka Bidii';
    }
  }
  switch (g) {
    case 'A':
      return 'Excellent';
    case 'B':
      return 'Very Good';
    case 'C':
      return 'Good';
    case 'D':
      return 'Satisfactory';
    case 'E':
    case 'S':
      return 'Needs Improvement';
    default:
      return 'Fail - Work Harder';
  }
}

export function computeDivision(points: number, averageGrade: string, level: SchoolLevel): string {
  if (level === 'PRIMARY') {
    return averageGrade;
  }
  if (level === 'A_LEVEL') {
    if (points >= 3 && points <= 9) return 'Div I';
    if (points >= 10 && points <= 12) return 'Div II';
    if (points >= 13 && points <= 17) return 'Div III';
    if (points >= 18 && points <= 19) return 'Div IV';
    return 'Div 0';
  }
  // O_LEVEL
  if (points >= 7 && points <= 17) return 'Div I';
  if (points >= 18 && points <= 21) return 'Div II';
  if (points >= 22 && points <= 25) return 'Div III';
  if (points >= 26 && points <= 33) return 'Div IV';
  return 'Div 0';
}

export function computeStudentResult(
  scores: Record<string, number>,
  level: SchoolLevel,
  language: Language
): ComputedResult {
  const values = Object.values(scores)
    .filter((v) => typeof v === 'number' && !Number.isNaN(v))
    .map((v) => Math.max(0, Math.min(100, Math.round(v * 100) / 100)));

  if (values.length === 0) {
    return {
      totalMarks: 0,
      exactTotal: 0,
      average: 0,
      grade: level === 'PRIMARY' ? 'E' : 'F',
      points: level === 'A_LEVEL' ? 21 : level === 'O_LEVEL' ? 35 : 5,
      division: level === 'PRIMARY' ? 'E' : 'Div 0',
      remarks: remarkForGrade(level === 'PRIMARY' ? 'E' : 'F', language),
    };
  }

  const exactTotal = Math.round(values.reduce((sum, n) => sum + n, 0) * 100) / 100;
  const totalMarks = Math.round(exactTotal);
  const average = Math.round((exactTotal / values.length) * 100) / 100;
  const overall = gradeForScore(average, level);

  let points = overall.point;

  if (level === 'O_LEVEL') {
    const sortedPoints = values
      .map((v) => gradeForScore(v, 'O_LEVEL').point)
      .sort((a, b) => a - b);
    const best7 = sortedPoints.slice(0, 7);
    const missing = Math.max(0, 7 - best7.length);
    points = best7.reduce((sum, p) => sum + p, 0) + missing * 5;
  } else if (level === 'A_LEVEL') {
    const sortedPoints = values
      .map((v) => gradeForScore(v, 'A_LEVEL').point)
      .sort((a, b) => a - b);
    const best3 = sortedPoints.slice(0, 3);
    const missing = Math.max(0, 3 - best3.length);
    points = best3.reduce((sum, p) => sum + p, 0) + missing * 7;
  }

  const division = computeDivision(points, overall.grade, level);
  const remarks = remarkForGrade(overall.grade, language);

  return {
    totalMarks,
    exactTotal,
    average,
    grade: overall.grade,
    points,
    division,
    remarks,
  };
}

export interface RankableItem {
  average: number;
  totalMarks: number;
  studentName: string;
}

/**
 * Tie-safe competition ranking (1, 2, 2, 4...) sorted by:
 * average desc, then totalMarks desc, then studentName asc.
 */
export function rankResults<T extends RankableItem>(items: T[]): Array<T & { position: number }> {
  const sorted = [...items].sort((a, b) => {
    if (b.average !== a.average) return b.average - a.average;
    if (b.totalMarks !== a.totalMarks) return b.totalMarks - a.totalMarks;
    return a.studentName.localeCompare(b.studentName);
  });

  let currentRank = 0;
  return sorted.map((item, idx) => {
    const prev = sorted[idx - 1];
    if (!prev || prev.average !== item.average || prev.totalMarks !== item.totalMarks) {
      currentRank = idx + 1;
    }
    return { ...item, position: currentRank };
  });
}

export function gradeColorClass(grade: string): string {
  const g = grade.toUpperCase();
  if (g === 'A') return 'bg-[#CBE7F0] text-[#0F4C5C]';
  if (g === 'B') return 'bg-[#E7EFF1] text-[#0F4C5C]';
  if (g === 'C') return 'bg-[#FDE7C6] text-[#B87014]';
  if (g === 'D') return 'bg-[#FDE7C6]/70 text-[#8B540D]';
  if (g === 'E' || g === 'S') return 'bg-[#FCDAD9]/70 text-[#9E2A2B]';
  return 'bg-[#FCDAD9] text-[#9E2A2B]';
}

export function divisionColorClass(division: string): string {
  const d = division.toUpperCase();
  if (d === 'DIV I' || d === 'A') return 'bg-[#CBE7F0] text-[#0F4C5C]';
  if (d === 'DIV II' || d === 'B') return 'bg-[#E7EFF1] text-[#0F4C5C]';
  if (d === 'DIV III' || d === 'C') return 'bg-[#FDE7C6] text-[#B87014]';
  if (d === 'DIV IV' || d === 'D') return 'bg-[#FDE7C6]/65 text-[#8B540D]';
  return 'bg-[#FCDAD9] text-[#9E2A2B]';
}
