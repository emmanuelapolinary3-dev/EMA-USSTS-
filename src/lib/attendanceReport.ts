import type {
  AttendanceRecord,
  AttendanceStatus,
  AttendanceType,
  Language,
  Student,
} from '../types/models';

export type AttendanceReportMode = 'daily' | 'weekly' | 'monthly';

export const SW_MONTHS = [
  'Januari',
  'Februari',
  'Machi',
  'Aprili',
  'Mei',
  'Juni',
  'Julai',
  'Agosti',
  'Septemba',
  'Oktoba',
  'Novemba',
  'Desemba',
] as const;

export const EN_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const SW_DAY_SHORT = ['Jp', 'Jt', 'Jn', 'Jt2', 'Al', 'Ij', 'Jm'] as const;
const SW_DAY_INITIAL = ['J', 'J', 'J', 'J', 'A', 'I', 'J'] as const;
const EN_DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const EN_DAY_INITIAL = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;

const SW_DAY_FULL = [
  'Jumapili',
  'Jumatatu',
  'Jumanne',
  'Jumatano',
  'Alhamisi',
  'Ijumaa',
  'Jumamosi',
] as const;
const EN_DAY_FULL = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export function parseLocalDate(dateKey: string): Date {
  const safe = /^\d{4}-\d{2}-\d{2}$/.test(dateKey) ? dateKey : new Date().toISOString().slice(0, 10);
  const [y, m, d] = safe.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthKey(dateKey: string): string {
  return /^\d{4}-\d{2}/.test(dateKey) ? dateKey.slice(0, 7) : formatDateKey(new Date()).slice(0, 7);
}

export function getMonthName(monthIndex: number, language: Language): string {
  const list = language === 'SW' ? SW_MONTHS : EN_MONTHS;
  return list[Math.max(0, Math.min(11, monthIndex))];
}

export function getMonthLabel(monthKey: string, language: Language): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr) || new Date().getFullYear();
  const m = (Number(mStr) || 1) - 1;
  return `${getMonthName(m, language)} ${y}`;
}

export function formatDateReadable(dateKey: string, language: Language): string {
  const d = parseLocalDate(dateKey);
  const dayName = language === 'SW' ? SW_DAY_FULL[d.getDay()] : EN_DAY_FULL[d.getDay()];
  const monthName = getMonthName(d.getMonth(), language);
  return `${dayName}, ${d.getDate()} ${monthName} ${d.getFullYear()}`;
}

export function formatDateShort(dateKey: string, language: Language): string {
  const d = parseLocalDate(dateKey);
  const monthName = getMonthName(d.getMonth(), language).slice(0, 3);
  return `${String(d.getDate()).padStart(2, '0')} ${monthName}`;
}

export interface DateColumn {
  dateKey: string;
  dayNum: string;
  dayLabel: string;
  dayInitial: string;
  hasRecord: boolean;
  isWeekend: boolean;
}

export function getWeekBounds(anchorDateKey: string): {
  startKey: string;
  endKey: string;
  schoolDays: string[];
  allDays: string[];
} {
  const anchor = parseLocalDate(anchorDateKey);
  const day = anchor.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const diffToMon = day === 0 ? -6 : 1 - day;
  const monday = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + diffToMon);
  const allDays: string[] = [];
  const schoolDays: string[] = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    const key = formatDateKey(cur);
    allDays.push(key);
    if (i < 5) schoolDays.push(key);
  }
  return {
    startKey: allDays[0],
    endKey: allDays[6],
    schoolDays,
    allDays,
  };
}

export function getMonthBounds(monthKey: string): {
  startKey: string;
  endKey: string;
  year: number;
  monthIndex: number;
  daysInMonth: number;
  schoolDays: string[];
} {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr) || new Date().getFullYear();
  const monthIndex = Math.max(0, Math.min(11, (Number(mStr) || 1) - 1));
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const schoolDays: string[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const dt = new Date(year, monthIndex, day);
    const dow = dt.getDay();
    if (dow !== 0 && dow !== 6) {
      schoolDays.push(formatDateKey(dt));
    }
  }
  return {
    startKey: `${year}-${String(monthIndex + 1).padStart(2, '0')}-01`,
    endKey: `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`,
    year,
    monthIndex,
    daysInMonth,
    schoolDays,
  };
}

export function statusCodeChar(status: AttendanceStatus | undefined): string {
  if (!status) return '—';
  switch (status) {
    case 'PRESENT':
      return 'P';
    case 'EXCUSED':
      return 'E';
    case 'LATE':
      return 'L';
    case 'ABSENT':
      return 'A';
  }
}

export interface StudentAttendanceRow {
  student: Student;
  byDate: Record<string, AttendanceStatus | undefined>;
  notesByDate: Record<string, string | undefined>;
  present: number;
  excused: number;
  late: number;
  absent: number;
  totalSessions: number;
  rate: number;
}

export interface WeeklyTrendPoint {
  label: string;
  rangeLabel: string;
  sessions: number;
  presentAndLate: number;
  absent: number;
  rate: number;
}

export interface AttendanceReportData {
  mode: AttendanceReportMode;
  startKey: string;
  endKey: string;
  periodTitle: string;
  periodSubtitle: string;
  dateColumns: DateColumn[];
  recordedDateKeys: string[];
  matchingRecords: AttendanceRecord[];
  rows: StudentAttendanceRow[];
  totalStudents: number;
  boysCount: number;
  girlsCount: number;
  recordedDaysCount: number;
  totalSessionsCount: number;
  presentTotal: number;
  excusedTotal: number;
  lateTotal: number;
  absentTotal: number;
  overallRate: number;
  boysRate: number;
  girlsRate: number;
  perfectAttendanceCount: number;
  atRiskStudents: StudentAttendanceRow[];
  weeklyTrend: WeeklyTrendPoint[];
}

export interface BuildAttendanceReportParams {
  mode: AttendanceReportMode;
  dateKey: string;
  weekAnchorKey: string;
  monthKey: string;
  classId: string;
  stream: string;
  attendanceTypeFilter: AttendanceType | 'ALL';
  students: Student[];
  records: AttendanceRecord[];
  language: Language;
}

/**
 * Aggregates attendance records into a crisp daily, weekly, or monthly matrix and executive KPIs.
 * When multiple records fall on the same date (e.g. morning + evening rollcalls under "ALL"),
 * the student's most severe / notable status is kept for the single grid cell (ABSENT > LATE > EXCUSED > PRESENT)
 * while still keeping accurate per-student totals across recorded dates.
 */
function mergeStatus(
  prev: AttendanceStatus | undefined,
  next: AttendanceStatus
): AttendanceStatus {
  if (!prev) return next;
  const priority: Record<AttendanceStatus, number> = {
    ABSENT: 4,
    LATE: 3,
    EXCUSED: 2,
    PRESENT: 1,
  };
  return priority[next] >= priority[prev] ? next : prev;
}

function getDayShort(date: Date, language: Language): string {
  const dow = date.getDay();
  if (language === 'SW') {
    return dow === 3 ? 'Jt' : SW_DAY_SHORT[dow];
  }
  return EN_DAY_SHORT[dow];
}

export function buildAttendanceReportData(
  params: BuildAttendanceReportParams
): AttendanceReportData {
  const {
    mode,
    dateKey,
    weekAnchorKey,
    monthKey,
    classId,
    stream,
    attendanceTypeFilter,
    students,
    records,
    language,
  } = params;

  const classStudents = students
    .filter((s) => s.classId === classId && (!stream || (s.stream || '') === stream))
    .sort((a, b) => a.fullName.localeCompare(b.fullName));

  let startKey = dateKey;
  let endKey = dateKey;
  let baseDates: string[] = [dateKey];
  let periodTitle = '';
  let periodSubtitle = '';

  if (mode === 'daily') {
    startKey = dateKey;
    endKey = dateKey;
    baseDates = [dateKey];
    periodTitle = formatDateReadable(dateKey, language);
    periodSubtitle = language === 'SW' ? 'Taarifa ya Mahudhurio ya Siku' : 'Daily Attendance Report';
  } else if (mode === 'weekly') {
    const wb = getWeekBounds(weekAnchorKey);
    startKey = wb.startKey;
    endKey = wb.endKey;
    baseDates = wb.schoolDays;
    periodTitle = `${formatDateShort(wb.startKey, language)} – ${formatDateShort(wb.endKey, language)} ${parseLocalDate(wb.endKey).getFullYear()}`;
    periodSubtitle = language === 'SW' ? 'Taarifa ya Mahudhurio ya Wiki' : 'Weekly Attendance Report';
  } else {
    const mb = getMonthBounds(monthKey);
    startKey = mb.startKey;
    endKey = mb.endKey;
    baseDates = mb.schoolDays;
    periodTitle = getMonthLabel(monthKey, language);
    periodSubtitle =
      language === 'SW' ? 'Taarifa ya Mahudhurio ya Mwezi' : 'Monthly Attendance Report';
  }

  const matchingRecords = records
    .filter((r) => {
      if (r.classId !== classId) return false;
      if (stream && (r.stream || '') !== stream) return false;
      if (attendanceTypeFilter !== 'ALL' && r.attendanceType !== attendanceTypeFilter) return false;
      return r.dateKey >= startKey && r.dateKey <= endKey;
    })
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey));

  const recordedSet = new Set<string>();
  const byDateRecords = new Map<string, AttendanceRecord[]>();
  for (const rec of matchingRecords) {
    recordedSet.add(rec.dateKey);
    const list = byDateRecords.get(rec.dateKey) || [];
    list.push(rec);
    byDateRecords.set(rec.dateKey, list);
  }

  // Merge base school weekdays with any extra recorded dates (e.g. Saturday remedial)
  const mergedDateKeys = Array.from(new Set([...baseDates, ...recordedSet])).sort();
  const recordedDateKeys = Array.from(recordedSet).sort();

  const dateColumns: DateColumn[] = mergedDateKeys.map((key) => {
    const dt = parseLocalDate(key);
    const dow = dt.getDay();
    return {
      dateKey: key,
      dayNum: String(dt.getDate()).padStart(2, '0'),
      dayLabel: getDayShort(dt, language),
      dayInitial: language === 'SW' ? SW_DAY_INITIAL[dow] : EN_DAY_INITIAL[dow],
      hasRecord: recordedSet.has(key),
      isWeekend: dow === 0 || dow === 6,
    };
  });

  let presentTotal = 0;
  let excusedTotal = 0;
  let lateTotal = 0;
  let absentTotal = 0;
  let boysPresentLate = 0;
  let boysSessions = 0;
  let girlsPresentLate = 0;
  let girlsSessions = 0;
  let perfectAttendanceCount = 0;

  const rows: StudentAttendanceRow[] = classStudents.map((student) => {
    const byDate: Record<string, AttendanceStatus | undefined> = {};
    const notesByDate: Record<string, string | undefined> = {};
    let present = 0;
    let excused = 0;
    let late = 0;
    let absent = 0;

    for (const dKey of recordedDateKeys) {
      const dayRecs = byDateRecords.get(dKey) || [];
      let merged: AttendanceStatus | undefined;
      const dayNotes: string[] = [];
      for (const rec of dayRecs) {
        const st = rec.statuses?.[student.id];
        if (st) {
          merged = mergeStatus(merged, st);
        }
        const note = rec.notes?.[student.id]?.trim();
        if (note && !dayNotes.includes(note)) dayNotes.push(note);
      }
      if (merged) {
        byDate[dKey] = merged;
        if (merged === 'PRESENT') present++;
        else if (merged === 'EXCUSED') excused++;
        else if (merged === 'LATE') late++;
        else if (merged === 'ABSENT') absent++;
      }
      if (dayNotes.length > 0) {
        notesByDate[dKey] = dayNotes.join('; ');
      }
    }

    const totalSessions = present + excused + late + absent;
    const attended = present + late;
    const rate = totalSessions > 0 ? Math.round((attended / totalSessions) * 100) : 0;

    presentTotal += present;
    excusedTotal += excused;
    lateTotal += late;
    absentTotal += absent;

    if (student.gender === 'M') {
      boysPresentLate += attended;
      boysSessions += totalSessions;
    } else if (student.gender === 'F') {
      girlsPresentLate += attended;
      girlsSessions += totalSessions;
    }

    if (totalSessions > 0 && absent === 0) {
      perfectAttendanceCount++;
    }

    return {
      student,
      byDate,
      notesByDate,
      present,
      excused,
      late,
      absent,
      totalSessions,
      rate,
    };
  });

  const totalSessionsCount = presentTotal + excusedTotal + lateTotal + absentTotal;
  const overallRate =
    totalSessionsCount > 0 ? Math.round(((presentTotal + lateTotal) / totalSessionsCount) * 100) : 0;
  const boysRate = boysSessions > 0 ? Math.round((boysPresentLate / boysSessions) * 100) : 0;
  const girlsRate = girlsSessions > 0 ? Math.round((girlsPresentLate / girlsSessions) * 100) : 0;

  const boysCount = classStudents.filter((s) => s.gender === 'M').length;
  const girlsCount = classStudents.filter((s) => s.gender === 'F').length;

  const atRiskStudents = rows
    .filter((r) => r.absent > 0)
    .sort((a, b) => b.absent - a.absent || a.rate - b.rate)
    .slice(0, 5);

  // Build weekly trend buckets (1..5) for the monthly cover page chart
  const weeklyTrend: WeeklyTrendPoint[] = [];
  if (mode === 'monthly') {
    const mb = getMonthBounds(monthKey);
    const totalWeeks = Math.ceil(mb.daysInMonth / 7);
    for (let w = 0; w < totalWeeks; w++) {
      const startDay = w * 7 + 1;
      const endDay = Math.min(mb.daysInMonth, (w + 1) * 7);
      const wStartKey = `${mb.year}-${String(mb.monthIndex + 1).padStart(2, '0')}-${String(startDay).padStart(2, '0')}`;
      const wEndKey = `${mb.year}-${String(mb.monthIndex + 1).padStart(2, '0')}-${String(endDay).padStart(2, '0')}`;

      let wSessions = 0;
      let wPresentLate = 0;
      let wAbsent = 0;

      for (const row of rows) {
        for (const dKey of recordedDateKeys) {
          if (dKey >= wStartKey && dKey <= wEndKey) {
            const st = row.byDate[dKey];
            if (!st) continue;
            wSessions++;
            if (st === 'PRESENT' || st === 'LATE') wPresentLate++;
            else if (st === 'ABSENT') wAbsent++;
          }
        }
      }

      weeklyTrend.push({
        label: language === 'SW' ? `Wiki ${w + 1}` : `Week ${w + 1}`,
        rangeLabel: `${String(startDay).padStart(2, '0')}–${String(endDay).padStart(2, '0')}`,
        sessions: wSessions,
        presentAndLate: wPresentLate,
        absent: wAbsent,
        rate: wSessions > 0 ? Math.round((wPresentLate / wSessions) * 100) : 0,
      });
    }
  }

  return {
    mode,
    startKey,
    endKey,
    periodTitle,
    periodSubtitle,
    dateColumns,
    recordedDateKeys,
    matchingRecords,
    rows,
    totalStudents: classStudents.length,
    boysCount,
    girlsCount,
    recordedDaysCount: recordedDateKeys.length,
    totalSessionsCount,
    presentTotal,
    excusedTotal,
    lateTotal,
    absentTotal,
    overallRate,
    boysRate,
    girlsRate,
    perfectAttendanceCount,
    atRiskStudents,
    weeklyTrend,
  };
}

export function buildAttendanceReportFilename(
  mode: AttendanceReportMode,
  periodTitle: string,
  classLabel: string
): string {
  const clean = (s: string) =>
    s
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40);
  const prefix = mode === 'daily' ? 'Siku' : mode === 'weekly' ? 'Wiki' : 'Mwezi';
  return `Mahudhurio_${prefix}_${clean(periodTitle)}_${clean(classLabel || 'Darasa')}`;
}

export function buildAttendanceCsv(
  data: AttendanceReportData,
  classLabel: string,
  language: Language
): string {
  const esc = (val: string | number) => {
    const str = String(val ?? '');
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const header = [
    '#',
    language === 'SW' ? 'Usajili' : 'Adm No',
    language === 'SW' ? 'Jina Kamili' : 'Full Name',
    language === 'SW' ? 'Jinsia' : 'Gender',
    ...data.dateColumns.map((col) => col.dateKey),
    'P',
    'E',
    'L',
    'A',
    '%',
  ];
  const lines = [
    `${esc(data.periodSubtitle)} - ${esc(data.periodTitle)} - ${esc(classLabel)}`,
    header.map(esc).join(','),
  ];
  data.rows.forEach((row, idx) => {
    lines.push(
      [
        idx + 1,
        row.student.admissionNo,
        row.student.fullName,
        row.student.gender,
        ...data.dateColumns.map((col) => statusCodeChar(row.byDate[col.dateKey])),
        row.present,
        row.excused,
        row.late,
        row.absent,
        row.totalSessions > 0 ? `${row.rate}%` : '—',
      ]
        .map(esc)
        .join(',')
    );
  });
  return lines.join('\n');
}
