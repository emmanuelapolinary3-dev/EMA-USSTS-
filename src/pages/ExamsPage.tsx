import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Save,
  FileSpreadsheet,
  Globe,
  EyeOff,
  Upload,
  Download,
  ChevronDown,
  ChevronUp,
  Info,
  Search,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { isAdminRoles } from '../lib/accessControl';
import { PHASE_B_TRANSLATIONS } from '../i18n/phaseBTranslations';
import {
  createExam,
  updateExam,
  updateExamStatus,
  deleteExam,
  batchUpsertExamResults,
  type ExamResultUpsertItem,
} from '../lib/firestoreService';
import {
  computeStudentResult,
  divisionColorClass,
  formatScore,
  gradeColorClass,
  gradeForScore,
  rankResults,
} from '../lib/necta';
import {
  getExamBaseClassName,
  getExamStreamLabel,
} from '../lib/maloshaAnalytics';
import {
  downloadMarksTemplateXlsx,
  parseMarksExcelFile,
  type ParsedExcelMarksResult,
} from '../lib/mrsExcel';
import {
  FIELD_LIMITS,
  type AcademicTerm,
  type Exam,
  type ExamStatus,
  type SchoolLevel,
} from '../types/models';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';

type EntryViewTab = 'progress' | 'grid';

function isValidDecimalMarkInput(raw: string): boolean {
  if (raw === '') return true;
  if (!/^\d{0,3}(\.\d{0,2})?$/.test(raw)) return false;
  const num = Number(raw);
  return !Number.isNaN(num) && num <= 100;
}

export const ExamsPage: React.FC = () => {
  const {
    schoolId,
    isSchoolOwner,
    serverRoles,
    assignedSubjectCodes,
    profile,
    language,
    classes,
    students,
    subjects,
    exams,
    examResults,
    t,
    notify,
  } = useApp();

  const isSw = language === 'SW';
  const isAdmin = isSchoolOwner || isAdminRoles(serverRoles);
  const subjectScopeSet = useMemo(
    () => new Set(assignedSubjectCodes.map((c) => c.toUpperCase())),
    [assignedSubjectCodes]
  );
  const isSubjectScoped = !isAdmin && subjectScopeSet.size > 0;
  const pt = PHASE_B_TRANSLATIONS[language].exams;

  // 4-step cascaded MRS filters: Year -> Class -> Stream -> Exam
  const availableYears = useMemo(() => {
    const set = new Set<number>(exams.map((e) => e.year));
    if (set.size === 0) set.add(profile?.academicYear || new Date().getFullYear());
    return Array.from(set).sort((a, b) => b - a);
  }, [exams, profile?.academicYear]);

  const [selectedYear, setSelectedYear] = useState<number>(() => availableYears[0]);
  const [selectedBaseClass, setSelectedBaseClass] = useState<string>('');
  const [selectedStream, setSelectedStream] = useState<string>('ALL');
  const [selectedExamId, setSelectedExamId] = useState<string>(() => exams[0]?.id || '');

  const [entryTab, setEntryTab] = useState<EntryViewTab>('progress');
  const [instructionsOpen, setInstructionsOpen] = useState(false);

  // Single-subject Edit modal state (MRS exact workflow!)
  const [editingSubjectCode, setEditingSubjectCode] = useState<string | null>(null);
  const [singleDraft, setSingleDraft] = useState<Record<string, string>>({});
  const [singleSearch, setSingleSearch] = useState('');
  const [singleOnlyMissing, setSingleOnlyMissing] = useState(false);
  const [savingSingle, setSavingSingle] = useState(false);

  // Excel upload state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [parsedExcel, setParsedExcel] = useState<ParsedExcelMarksResult | null>(null);
  const [excelFileName, setExcelFileName] = useState('');
  const [importingExcel, setImportingExcel] = useState(false);

  // Multi-subject grid state (power user view)
  const [selectedSubjectCodes, setSelectedSubjectCodes] = useState<string[]>([]);
  const [marksDraft, setMarksDraft] = useState<Record<string, Record<string, string>>>({});
  const [savingResults, setSavingResults] = useState(false);

  // Create / Edit Exam modal
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [title, setTitle] = useState('');
  const [term, setTerm] = useState<AcademicTerm>(profile?.currentTerm || 'TERM_1');
  const [year, setYear] = useState<number>(profile?.academicYear || new Date().getFullYear());
  const [schoolLevel, setSchoolLevel] = useState<SchoolLevel>(profile?.schoolLevel || 'O_LEVEL');
  const [classId, setClassId] = useState<string>(() => classes[0]?.id || '');
  const [status, setStatus] = useState<ExamStatus>('DRAFT');
  const [savingExam, setSavingExam] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Exam | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Keep year valid
  useEffect(() => {
    if (!availableYears.includes(selectedYear) && availableYears.length > 0) {
      setSelectedYear(availableYears[0]);
    }
  }, [availableYears, selectedYear]);

  // Base classes available in selected year
  const examsInYear = useMemo(
    () => exams.filter((e) => e.year === selectedYear),
    [exams, selectedYear]
  );

  const baseClassOptions = useMemo(() => {
    const set = new Set<string>();
    for (const ex of examsInYear) {
      set.add(getExamBaseClassName(ex, classes));
    }
    return Array.from(set).sort();
  }, [examsInYear, classes]);

  useEffect(() => {
    if (baseClassOptions.length === 0) {
      if (selectedBaseClass) setSelectedBaseClass('');
      return;
    }
    if (!selectedBaseClass || !baseClassOptions.includes(selectedBaseClass)) {
      setSelectedBaseClass(baseClassOptions[0]);
    }
  }, [baseClassOptions, selectedBaseClass]);

  const examsInClass = useMemo(
    () =>
      examsInYear.filter((e) =>
        selectedBaseClass ? getExamBaseClassName(e, classes) === selectedBaseClass : true
      ),
    [examsInYear, selectedBaseClass, classes]
  );

  const streamOptions = useMemo(() => {
    const set = new Set<string>();
    for (const ex of examsInClass) {
      const st = getExamStreamLabel(ex, classes);
      if (st) set.add(st);
    }
    return Array.from(set).sort();
  }, [examsInClass, classes]);

  useEffect(() => {
    if (selectedStream !== 'ALL' && !streamOptions.includes(selectedStream)) {
      setSelectedStream('ALL');
    }
  }, [streamOptions, selectedStream]);

  const filteredExams = useMemo(() => {
    if (selectedStream === 'ALL') return examsInClass;
    return examsInClass.filter((e) => getExamStreamLabel(e, classes) === selectedStream);
  }, [examsInClass, selectedStream, classes]);

  useEffect(() => {
    if (filteredExams.length === 0) {
      if (selectedExamId) setSelectedExamId('');
      return;
    }
    if (!filteredExams.some((e) => e.id === selectedExamId)) {
      setSelectedExamId(filteredExams[0].id);
    }
  }, [filteredExams, selectedExamId]);

  const selectedExam = useMemo(
    () => exams.find((e) => e.id === selectedExamId) || null,
    [exams, selectedExamId]
  );

  const examStudents = useMemo(() => {
    if (!selectedExam) return [];
    return students
      .filter((s) => s.classId === selectedExam.classId)
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [students, selectedExam]);

  const existingExamResults = useMemo(() => {
    if (!selectedExam) return [];
    return examResults.filter((r) => r.examId === selectedExam.id);
  }, [examResults, selectedExam]);

  const existingResultByStudent = useMemo(() => {
    const map = new Map<string, (typeof examResults)[number]>();
    for (const r of existingExamResults) {
      map.set(r.studentId, r);
    }
    return map;
  }, [existingExamResults]);

  const availableSubjects = useMemo(() => {
    const base = !selectedExam
      ? subjects
      : subjects.filter(
          (s) => s.level === selectedExam.schoolLevel || s.classId === selectedExam.classId
        );
    // Deduplicate by uppercase subject code
    const byCode = new Map<string, (typeof subjects)[number]>();
    for (const s of base.length > 0 ? base : subjects) {
      const code = s.code.toUpperCase();
      if (!byCode.has(code) || (selectedExam && s.classId === selectedExam.classId)) {
        byCode.set(code, s);
      }
    }
    const list = Array.from(byCode.values()).sort((a, b) => a.name.localeCompare(b.name));
    return isSubjectScoped ? list.filter((s) => subjectScopeSet.has(s.code.toUpperCase())) : list;
  }, [subjects, selectedExam, isSubjectScoped, subjectScopeSet]);

  // Compute exact MRS "FILLED / IN-PROGRESS SUBJECTS" progress table
  const subjectProgressRows = useMemo(() => {
    if (!selectedExam) return [];
    return availableSubjects.map((sub) => {
      const code = sub.code.toUpperCase();
      // Students actually registered for this subject (fallback to whole class if student has no subjectCodes yet)
      const targetStudents = examStudents.filter(
        (st) =>
          (st.subjectCodes || []).length === 0 ||
          (st.subjectCodes || []).some((sc) => sc.toUpperCase() === code)
      );
      const total = targetStudents.length;
      let filled = 0;
      for (const st of targetStudents) {
        const res = existingResultByStudent.get(st.id);
        const val = res?.scores?.[code];
        if (typeof val === 'number' && !Number.isNaN(val)) {
          filled += 1;
        }
      }
      // Also count any marks already entered even if student subjectCodes excluded it
      if (filled === 0) {
        for (const r of existingExamResults) {
          if (typeof r.scores?.[code] === 'number' && !Number.isNaN(r.scores[code])) {
            filled += 1;
          }
        }
      }
      const denom = Math.max(total, filled, 1);
      const pct = total === 0 && filled === 0 ? 0 : Math.min(100, Math.round((filled / denom) * 100));
      return {
        code,
        name: sub.name,
        filled,
        total: Math.max(total, filled),
        pct,
      };
    });
  }, [selectedExam, availableSubjects, examStudents, existingResultByStudent, existingExamResults]);

  // Initialize multi-subject grid draft when switching exams
  useEffect(() => {
    if (!selectedExam) {
      setSelectedSubjectCodes([]);
      setMarksDraft({});
      return;
    }
    const usedCodes = new Set<string>();
    for (const r of existingExamResults) {
      for (const code of Object.keys(r.scores || {})) {
        const upper = code.toUpperCase();
        if (!isSubjectScoped || subjectScopeSet.has(upper)) {
          usedCodes.add(upper);
        }
      }
    }
    const initialCodes = isSubjectScoped
      ? Array.from(subjectScopeSet)
      : usedCodes.size > 0
        ? Array.from(usedCodes)
        : availableSubjects.slice(0, Math.min(9, availableSubjects.length)).map((s) => s.code.toUpperCase());
    setSelectedSubjectCodes(initialCodes.slice(0, FIELD_LIMITS.resultScoresMax));

    const draft: Record<string, Record<string, string>> = {};
    for (const st of examStudents) {
      const existing = existingResultByStudent.get(st.id);
      const row: Record<string, string> = {};
      if (existing?.scores) {
        for (const [k, v] of Object.entries(existing.scores)) {
          const upper = k.toUpperCase();
          if (!isSubjectScoped || subjectScopeSet.has(upper)) {
            row[upper] = formatScore(v);
          }
        }
      }
      draft[st.id] = row;
    }
    setMarksDraft(draft);
  }, [selectedExam?.id, examStudents.length, existingExamResults.length, isSubjectScoped, subjectScopeSet]);

  // Helper to recompute and persist merged student result rows cleanly to Firestore
  const saveMergedScoresMap = async (
    updatesByStudent: Record<string, Record<string, number>>
  ): Promise<number> => {
    if (!schoolId || !selectedExam) return 0;

    // Build updated scores for EVERY student in the exam so ranking positions stay 100% exact
    const allStudentIds = new Set<string>([
      ...existingExamResults.map((r) => r.studentId),
      ...Object.keys(updatesByStudent),
    ]);

    const prepared = Array.from(allStudentIds)
      .map((studentId) => {
        const st = examStudents.find((s) => s.id === studentId);
        const existing = existingResultByStudent.get(studentId);
        if (!st && !existing) return null;

        const mergedScores: Record<string, number> = {
          ...(existing?.scores || {}),
          ...(updatesByStudent[studentId] || {}),
        };
        if (Object.keys(mergedScores).length === 0) return null;

        const calc = computeStudentResult(mergedScores, selectedExam.schoolLevel, language);
        return {
          touched: Boolean(updatesByStudent[studentId]),
          existingId: existing?.id,
          studentId,
          studentName: st?.fullName || existing?.studentName || '',
          admissionNo: st?.admissionNo || existing?.admissionNo || '',
          gender: (st?.gender || existing?.gender || 'M') as 'M' | 'F',
          scores: mergedScores,
          ...calc,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    const ranked = rankResults(prepared);
    const toWrite: ExamResultUpsertItem[] = ranked
      .filter((row) => row.touched || row.existingId) // keep ranks exact across touched rows
      .filter((row) => row.touched)
      .map((row) => ({
        existingId: row.existingId,
        examId: selectedExam.id,
        studentId: row.studentId,
        studentName: row.studentName,
        admissionNo: row.admissionNo,
        gender: row.gender,
        classId: selectedExam.classId,
        scores: row.scores,
        totalMarks: row.totalMarks,
        average: row.average,
        grade: row.grade,
        points: row.points,
        division: row.division,
        position: Math.max(1, row.position),
        remarks: row.remarks,
      }));

    if (toWrite.length === 0) return 0;
    await batchUpsertExamResults(schoolId, selectedExam.id, toWrite);
    return toWrite.length;
  };

  // --- SINGLE-SUBJECT EDITOR (Click "Edit" button in Entry Progress!) ---
  const openSubjectEditor = (code: string) => {
    const draft: Record<string, string> = {};
    for (const st of examStudents) {
      const val = existingResultByStudent.get(st.id)?.scores?.[code];
      draft[st.id] = typeof val === 'number' && !Number.isNaN(val) ? formatScore(val) : '';
    }
    setSingleDraft(draft);
    setSingleSearch('');
    setSingleOnlyMissing(false);
    setEditingSubjectCode(code);
  };

  const editingSubjectMeta = useMemo(
    () => availableSubjects.find((s) => s.code.toUpperCase() === editingSubjectCode) || null,
    [availableSubjects, editingSubjectCode]
  );

  const singleEditorStudents = useMemo(() => {
    if (!editingSubjectCode) return [];
    const q = singleSearch.trim().toLowerCase();
    return examStudents.filter((st) => {
      // Show students registered for this subject OR who already have a mark for it
      const hasSub =
        (st.subjectCodes || []).length === 0 ||
        (st.subjectCodes || []).some((sc) => sc.toUpperCase() === editingSubjectCode) ||
        typeof existingResultByStudent.get(st.id)?.scores?.[editingSubjectCode] === 'number';
      if (!hasSub) return false;
      if (singleOnlyMissing && (singleDraft[st.id] || '').trim() !== '') return false;
      if (q && !`${st.fullName} ${st.admissionNo}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [editingSubjectCode, examStudents, existingResultByStudent, singleSearch, singleOnlyMissing, singleDraft]);

  const handleSaveSingleSubject = async () => {
    if (!editingSubjectCode || !selectedExam) return;
    const updates: Record<string, Record<string, number>> = {};
    for (const st of examStudents) {
      const raw = (singleDraft[st.id] || '').trim();
      if (raw === '') continue;
      const num = Math.max(0, Math.min(100, Math.round(Number(raw) * 100) / 100));
      if (Number.isNaN(num)) continue;
      updates[st.id] = { [editingSubjectCode]: num };
    }
    if (Object.keys(updates).length === 0) {
      notify(isSw ? 'Hakuna alama iliyoingizwa.' : 'No marks entered to save.', 'error');
      return;
    }
    setSavingSingle(true);
    try {
      const count = await saveMergedScoresMap(updates);
      notify(
        isSw
          ? `Alama za ${editingSubjectMeta?.name || editingSubjectCode} zimehifadhiwa (${count} wanafunzi).`
          : `Saved ${editingSubjectMeta?.name || editingSubjectCode} marks (${count} students).`,
        'success'
      );
      setEditingSubjectCode(null);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setSavingSingle(false);
    }
  };

  // --- EXCEL UPLOAD (All Subjects) ---
  const handleDownloadTemplate = () => {
    if (!selectedExam) return;
    const existingMap = new Map<string, Record<string, number>>();
    for (const r of existingExamResults) {
      existingMap.set(r.studentId, r.scores || {});
    }
    downloadMarksTemplateXlsx({
      examTitle: selectedExam.title,
      className: selectedExam.className,
      students: examStudents,
      subjects: availableSubjects.map((s) => ({ code: s.code, name: s.name })),
      existingScoresByStudent: existingMap,
    });
    notify(
      isSw ? 'Kiolezo cha Excel (.xlsx) kimepakuliwa!' : 'Excel template (.xlsx) downloaded!',
      'success'
    );
  };

  const handleExcelFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedExam) return;
    try {
      const parsed = await parseMarksExcelFile(file, examStudents, availableSubjects);
      if (parsed.matchedStudentCount === 0) {
        notify(
          isSw
            ? 'Hakuna mwanafunzi au somo lililotambuliwa kwenye faili hilo. Tumia kiolezo cha Excel.'
            : 'No matching students or subject columns found. Please use the Excel template.',
          'error'
        );
        return;
      }
      setExcelFileName(file.name);
      setParsedExcel(parsed);
    } catch (err) {
      console.error(err);
      notify(
        isSw ? 'Imeshindwa kusoma faili la Excel.' : 'Failed to parse Excel file.',
        'error'
      );
    }
  };

  const handleConfirmImportExcel = async () => {
    if (!parsedExcel) return;
    setImportingExcel(true);
    try {
      const filtered: Record<string, Record<string, number>> = {};
      for (const [stId, scMap] of Object.entries(parsedExcel.matchedScoresByStudent)) {
        const clean: Record<string, number> = {};
        for (const [code, val] of Object.entries(scMap)) {
          if (!isSubjectScoped || subjectScopeSet.has(code.toUpperCase())) {
            clean[code.toUpperCase()] = val;
          }
        }
        if (Object.keys(clean).length > 0) filtered[stId] = clean;
      }
      const savedCount = await saveMergedScoresMap(filtered);
      notify(
        isSw
          ? `Alama kutoka Excel zimehifadhiwa kwa wanafunzi ${savedCount} (${parsedExcel.matchedSubjectCodes.length} masomo)!`
          : `Imported Excel marks for ${savedCount} students (${parsedExcel.matchedSubjectCodes.length} subjects)!`,
        'success'
      );
      setParsedExcel(null);
      setExcelFileName('');
    } catch (err) {
      console.error(err);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setImportingExcel(false);
    }
  };

  // --- MULTI-SUBJECT GRID HELPERS ---
  const toggleSubjectCode = (code: string) => {
    const upper = code.toUpperCase();
    setSelectedSubjectCodes((prev) => {
      if (prev.includes(upper)) return prev.filter((c) => c !== upper);
      if (prev.length >= FIELD_LIMITS.resultScoresMax) return prev;
      return [...prev, upper];
    });
  };

  const handleMarkChange = (studentId: string, subjectCode: string, raw: string) => {
    if (!isValidDecimalMarkInput(raw)) return;
    setMarksDraft((prev) => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || {}),
        [subjectCode]: raw,
      },
    }));
  };

  const handleGridKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIdx: number,
    colIdx: number,
    prefix = 'mark-cell'
  ) => {
    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      e.preventDefault();
      document.getElementById(`${prefix}-${rowIdx + 1}-${colIdx}`)?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      document.getElementById(`${prefix}-${rowIdx - 1}-${colIdx}`)?.focus();
    } else if (e.key === 'ArrowRight' && e.currentTarget.selectionStart === e.currentTarget.value.length) {
      document.getElementById(`${prefix}-${rowIdx}-${colIdx + 1}`)?.focus();
    } else if (e.key === 'ArrowLeft' && e.currentTarget.selectionStart === 0) {
      document.getElementById(`${prefix}-${rowIdx}-${colIdx - 1}`)?.focus();
    }
  };

  const computedRows = useMemo(() => {
    if (!selectedExam) return [];
    const base = examStudents.map((st) => {
      const rowDraft = marksDraft[st.id] || {};
      const scores: Record<string, number> = {};
      for (const code of selectedSubjectCodes) {
        const raw = rowDraft[code];
        if (raw !== undefined && raw.trim() !== '') {
          const num = Math.max(0, Math.min(100, Math.round(Number(raw) * 100) / 100));
          if (!Number.isNaN(num)) scores[code] = num;
        }
      }
      const hasScores = Object.keys(scores).length > 0;
      const calc = computeStudentResult(scores, selectedExam.schoolLevel, language);
      return {
        student: st,
        scores,
        hasScores,
        ...calc,
        studentName: st.fullName,
      };
    });

    const withScores = base.filter((b) => b.hasScores);
    const ranked = rankResults(withScores);
    const posMap = new Map<string, number>();
    for (const r of ranked) posMap.set(r.student.id, r.position);

    return base.map((b) => ({
      ...b,
      position: posMap.get(b.student.id) || 0,
    }));
  }, [selectedExam, examStudents, marksDraft, selectedSubjectCodes, language]);

  const handleSaveResults = async () => {
    if (!schoolId || !selectedExam) return;
    const updates: Record<string, Record<string, number>> = {};
    for (const row of computedRows) {
      if (row.hasScores) updates[row.student.id] = row.scores;
    }
    if (Object.keys(updates).length === 0) {
      notify(
        isSw ? 'Ingiza angalau alama moja kabla ya kuhifadhi.' : 'Enter at least one mark before saving.',
        'error'
      );
      return;
    }
    setSavingResults(true);
    try {
      const count = await saveMergedScoresMap(updates);
      notify(`${pt.resultsSavedMsg} (${count})`);
    } catch (error) {
      console.error(error);
      notify(isSw ? 'Imeshindwa kuhifadhi matokeo.' : 'Failed to save results.', 'error');
    } finally {
      setSavingResults(false);
    }
  };

  // --- EXAM CRUD ---
  const openCreateExam = () => {
    setEditingExam(null);
    setTitle('');
    setTerm(profile?.currentTerm || 'TERM_1');
    setYear(profile?.academicYear || new Date().getFullYear());
    const defaultClass = classes[0];
    setClassId(defaultClass?.id || '');
    setSchoolLevel(defaultClass?.level || profile?.schoolLevel || 'O_LEVEL');
    setStatus('DRAFT');
    setExamModalOpen(true);
  };

  const openEditExam = (ex: Exam) => {
    setEditingExam(ex);
    setTitle(ex.title);
    setTerm(ex.term);
    setYear(ex.year);
    setSchoolLevel(ex.schoolLevel);
    setClassId(ex.classId);
    setStatus(ex.status);
    setExamModalOpen(true);
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolId || !title.trim()) return;
    const cls = classes.find((c) => c.id === classId);
    if (!cls) return;
    setSavingExam(true);
    try {
      const payload = {
        title: title.trim(),
        term,
        year,
        schoolLevel,
        classId: cls.id,
        className: `${cls.name}${cls.stream ? ` ${cls.stream}` : ''}`,
        status,
      };
      if (editingExam) {
        await updateExam(schoolId, editingExam.id, payload);
        notify(t.common.updatedSuccess);
      } else {
        const newId = await createExam(schoolId, payload);
        setSelectedYear(year);
        setSelectedExamId(newId);
        notify(t.common.createdSuccess);
      }
      setExamModalOpen(false);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setSavingExam(false);
    }
  };

  const handleTogglePublish = async () => {
    if (!schoolId || !selectedExam) return;
    const next: ExamStatus = selectedExam.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try {
      await updateExamStatus(schoolId, selectedExam.id, next);
      notify(next === 'PUBLISHED' ? pt.publishedSuccess : pt.draftSuccess);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    }
  };

  const handleConfirmDeleteExam = async () => {
    if (!schoolId || !deleteTarget) return;
    setDeleting(true);
    try {
      const relatedIds = examResults
        .filter((r) => r.examId === deleteTarget.id)
        .map((r) => r.id);
      await deleteExam(schoolId, deleteTarget.id, relatedIds);
      setDeleteTarget(null);
      notify(t.common.deletedSuccess);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5 bg-[#FDF7DA] -mx-3 sm:-mx-5 lg:-mx-6 px-3 sm:px-5 lg:px-6 py-4 sm:py-5 rounded-2xl min-h-[calc(100vh-110px)]">
      {/* Curved MRS Purple Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#7367EC] via-[#8377EE] to-[#9E94F5] px-5 pt-5 pb-9 text-center text-white shadow-md">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-left sm:text-center flex-1">
            <div className="text-sm sm:text-lg font-extrabold tracking-wide uppercase">
              {profile?.schoolName || (isSw ? 'SHULE YETU' : 'OUR SCHOOL')}
            </div>
            <div className="text-[11px] font-bold tracking-[0.18em] uppercase text-white/90 mt-0.5">
              {selectedExam ? t.levels[selectedExam.schoolLevel] : t.levels[profile?.schoolLevel || 'O_LEVEL']}
            </div>
            <div className="text-xs text-white/85 mt-0.5">
              {new Date().toLocaleDateString(isSw ? 'sw-TZ' : 'en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </div>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={openCreateExam}
              disabled={classes.length === 0}
              className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 rounded-xl bg-white text-[#4B39A8] text-xs sm:text-sm font-extrabold hover:bg-[#F5F3FF] disabled:opacity-50 cursor-pointer shrink-0 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>{pt.createExam}</span>
            </button>
          )}
        </div>
        {/* Smooth layered wave matching MRS banner */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 100"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 w-full h-9 opacity-35"
        >
          <path d="M0,40 C300,95 600,0 900,55 C1050,80 1150,45 1200,30 L1200,100 L0,100 Z" fill="#FFFFFF" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 80"
          preserveAspectRatio="none"
          className="absolute -bottom-px left-0 w-full h-6"
        >
          <path d="M0,35 C280,85 560,-10 880,45 C1040,70 1140,40 1200,25 L1200,80 L0,80 Z" fill="#FDF7DA" />
        </svg>
      </div>

      {/* Heading */}
      <div className="space-y-1">
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#4A4637]">
          {isSw ? 'Manage Student Results' : 'Manage Student Results'}
        </h2>
        <div className="text-center pt-1">
          <div className="text-base sm:text-lg font-extrabold uppercase tracking-[0.06em] text-[#43339B]">
            RESULT ENTRY PANEL
          </div>
          <p className="text-xs sm:text-sm text-[#4A4575] mt-0.5">
            {isSw
              ? 'Chagua darasa na mtihani, kisha pakia Excel au bonyeza Edit kwa kila somo.'
              : 'Select class and exam, then choose a subject to edit scores.'}
          </p>
        </div>
      </div>

      {exams.length === 0 ? (
        <div className="bg-white border border-[#B8DFEE] rounded-2xl py-14 px-6 text-center shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-[#E3F5FC] text-[#6C5CE7] flex items-center justify-center mx-auto mb-3">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-[#43339B]">{pt.noExamsTitle}</h3>
          <p className="text-sm text-[#526369] mt-1">{pt.noExamsDesc}</p>
        </div>
      ) : (
        <>
          {/* 4-Step Cascaded MRS Filter Panel (Year -> Class -> Stream -> Exam) */}
          <section className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                aria-label={isSw ? 'Mwaka' : 'Year'}
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#E5DEC3] bg-[#FAF6E8] text-sm font-semibold text-[#5C5642]"
              >
                {availableYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>

              <select
                value={selectedBaseClass}
                onChange={(e) => {
                  setSelectedBaseClass(e.target.value);
                  setSelectedStream('ALL');
                }}
                aria-label={isSw ? 'Chagua Darasa' : 'Select Class'}
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#D8CFEB] bg-white text-sm font-bold text-[#43339B]"
              >
                {baseClassOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={selectedStream}
                onChange={(e) => setSelectedStream(e.target.value)}
                aria-label={isSw ? 'Mkondo' : 'Stream'}
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#E5DEC3] bg-[#FAF6E8] text-sm font-semibold text-[#5C5642]"
              >
                <option value="ALL">All Streams</option>
                {streamOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <select
                value={selectedExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
                aria-label={isSw ? 'Chagua Mtihani' : 'Select Exam'}
                className="w-full min-h-[44px] px-3.5 rounded-lg border-2 border-[#7567E8] bg-white text-sm font-bold text-[#43339B] uppercase"
              >
                {filteredExams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.title} {streamOptions.length > 1 && selectedStream === 'ALL' ? `— ${ex.className}` : ''}
                  </option>
                ))}
              </select>
            </div>

            {selectedExam && (
              <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white/80 border border-[#E5DEC3] rounded-xl px-3.5 py-2.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A4637]">
                  <span className="font-bold text-[#43339B]">{selectedExam.className}</span>
                  <span>·</span>
                  <span>{t.levels[selectedExam.schoolLevel]}</span>
                  <span>·</span>
                  <span>{t.terms[selectedExam.term]}</span>
                  <span>·</span>
                  <span
                    className={`font-bold px-2 py-0.5 rounded ${
                      selectedExam.status === 'PUBLISHED'
                        ? 'bg-[#B8E6FA] text-[#1E3A5F]'
                        : 'bg-[#FAD02C]/45 text-[#664D03]'
                    }`}
                  >
                    {pt.statuses[selectedExam.status]}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {isAdmin && (
                    <>
                      <button
                        type="button"
                        onClick={handleTogglePublish}
                        className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg border border-[#D4CCF5] bg-white text-xs font-bold text-[#43339B] hover:bg-[#F3F0FF] cursor-pointer"
                      >
                        {selectedExam.status === 'PUBLISHED' ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>{pt.unpublish}</span>
                          </>
                        ) : (
                          <>
                            <Globe className="w-3.5 h-3.5" />
                            <span>{pt.publish}</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditExam(selectedExam)}
                        className="min-w-[34px] min-h-[34px] rounded-lg border border-[#D4CCF5] bg-white inline-flex items-center justify-center text-[#6C5CE7] hover:bg-[#F3F0FF] cursor-pointer"
                        aria-label={pt.editExam}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(selectedExam)}
                        className="min-w-[34px] min-h-[34px] rounded-lg border border-[#FECACA] bg-white inline-flex items-center justify-center text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                        aria-label={t.common.delete}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </section>

          {selectedExam && (
            <>
              {/* View Switcher: Entry Progress (MRS Default) vs All Subjects Grid */}
              <div className="flex justify-center">
                <div className="inline-flex items-center p-1 rounded-xl bg-[#EAE2C4] w-fit">
                  <button
                    type="button"
                    onClick={() => setEntryTab('progress')}
                    className={`min-h-[36px] px-4 rounded-lg text-xs sm:text-sm font-bold cursor-pointer ${
                      entryTab === 'progress'
                        ? 'bg-[#6C5CE7] text-white shadow-sm'
                        : 'text-[#4A4637] hover:text-[#43339B]'
                    }`}
                  >
                    {isSw ? 'Maendeleo (Entry Progress)' : 'Entry Progress'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEntryTab('grid')}
                    className={`min-h-[36px] px-4 rounded-lg text-xs sm:text-sm font-bold cursor-pointer ${
                      entryTab === 'grid'
                        ? 'bg-[#6C5CE7] text-white shadow-sm'
                        : 'text-[#4A4637] hover:text-[#43339B]'
                    }`}
                  >
                    {isSw ? 'Jedwali la Masomo Yote' : 'All Subjects Grid'}
                  </button>
                </div>
              </div>

              {/* TAB 1: EXACT MRS ENTRY PROGRESS + EXCEL UPLOAD */}
              {entryTab === 'progress' && (
                <div className="space-y-5">
                  <div className="text-center">
                    <h3 className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#5B6472]">
                      ENTRY PROGRESS
                    </h3>
                  </div>

                  {/* Dashed MRS Excel Upload Box (Exact #8E85EC dashed border on warm cream!) */}
                  <section className="rounded-2xl border-2 border-dashed border-[#A8A0EC] bg-[#FCF9E8] p-4 sm:p-5 space-y-3">
                    <button
                      type="button"
                      onClick={() => setInstructionsOpen((v) => !v)}
                      className="w-full flex items-center justify-between gap-3 text-center text-[#6C5CE7] font-extrabold text-xs sm:text-sm cursor-pointer"
                    >
                      <Info className="w-5 h-5 shrink-0 text-[#6C5CE7]" />
                      <span className="flex-1 uppercase tracking-wide">
                        {isSw
                          ? 'EXCEL UPLOAD INSTRUCTIONS (PLEASE READ)'
                          : 'EXCEL UPLOAD INSTRUCTIONS (PLEASE READ)'}
                      </span>
                      {instructionsOpen ? (
                        <ChevronUp className="w-4 h-4 shrink-0 text-[#334155]" />
                      ) : (
                        <ChevronDown className="w-4 h-4 shrink-0 text-[#334155]" />
                      )}
                    </button>

                    {instructionsOpen && (
                      <div className="rounded-xl bg-white border border-[#C7D2FE] p-3.5 text-xs text-[#334155] space-y-1.5">
                        <p>
                          {isSw
                            ? '1. Pakua kiolezo cha Excel (.xlsx) hapa chini — tayari kina majina na namba za wanafunzi wa darasa hili.'
                            : '1. Download the pre-filled Excel template (.xlsx) below containing this class roster.'}
                        </p>
                        <p>
                          {isSw
                            ? '2. Jaza alama (0–100) kwa kila somo. Alama za desimali kama 83.5 au 68.5 zinaruhusiwa.'
                            : '2. Fill marks (0–100) under each subject column. Decimals like 83.5 or 68.5 are supported.'}
                        </p>
                        <p>
                          {isSw
                            ? '3. Acha seli tupu kwa mwanafunzi asiyefanya somo hilo. Unaweza kupakia faili yenye somo moja au masomo yote.'
                            : '3. Leave cells blank if a student did not sit that subject. You can upload one subject or all subjects.'}
                        </p>
                      </div>
                    )}

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx,.xls,.csv"
                      onChange={handleExcelFileSelected}
                      className="hidden"
                    />

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={examStudents.length === 0}
                        className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 rounded-xl bg-white border border-[#E5E7EB] shadow-md text-sm font-extrabold text-[#142024] hover:border-[#6C5CE7] hover:text-[#6C5CE7] cursor-pointer disabled:opacity-50"
                      >
                        <Upload className="w-4 h-4" />
                        <span>Upload Excel (All Subjects)</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadTemplate}
                        disabled={examStudents.length === 0}
                        className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 rounded-xl bg-[#EAE6FD] border border-[#C7BDF8] text-xs sm:text-sm font-bold text-[#43339B] hover:bg-[#DDD6FC] cursor-pointer disabled:opacity-50"
                      >
                        <Download className="w-4 h-4" />
                        <span>{isSw ? 'Pakua Kiolezo (.xlsx)' : 'Template (.xlsx)'}</span>
                      </button>
                    </div>
                  </section>

                  {/* FILLED / IN-PROGRESS SUBJECTS TABLE (Exact MRS Screenshot 1 colors!) */}
                  <section className="space-y-3">
                    <h4 className="text-center text-sm sm:text-base font-extrabold uppercase tracking-wider text-[#43339B]">
                      FILLED / IN-PROGRESS SUBJECTS
                    </h4>

                    {examStudents.length === 0 ? (
                      <div className="bg-white border border-[#B8DFEE] rounded-xl py-10 text-center text-sm text-[#526369]">
                        {pt.noStudentsWarning}
                      </div>
                    ) : (
                      <div className="bg-white border border-[#B8DFEE] rounded-md overflow-hidden shadow-sm">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-[#B8E6FA] text-[#4C5C68] text-xs sm:text-sm font-bold uppercase tracking-wider border-b border-[#9DD5EE]">
                              <th className="py-3 px-4 border-r border-[#9DD5EE]">SUBJECT</th>
                              <th className="py-3 px-4 text-center border-r border-[#9DD5EE]">STATUS</th>
                              <th className="py-3 px-4 text-center w-28">ACTION</th>
                            </tr>
                          </thead>
                          <tbody>
                            {subjectProgressRows.map((row, idx) => (
                              <tr
                                key={row.code}
                                className={`border-b border-[#CDEAF7] ${
                                  idx % 2 === 1 ? 'bg-[#E3F5FC]' : 'bg-white'
                                }`}
                              >
                                <td className="py-3 px-4 border-r border-[#CDEAF7]">
                                  <div className="text-xs sm:text-sm font-bold text-[#31247A] uppercase">
                                    {row.name}
                                  </div>
                                  <div className="text-[10.5px] font-mono text-[#64748B] tabular-nums">
                                    {row.code} · {row.filled}/{row.total}
                                  </div>
                                </td>
                                <td className="py-3 px-4 border-r border-[#CDEAF7]">
                                  <div className="flex items-center gap-2.5">
                                    <div className="flex-1 h-2 rounded-full bg-[#ECEFF3] overflow-hidden min-w-[70px]">
                                      <div
                                        className="h-full rounded-full bg-[#6C5CE7] transition-all"
                                        style={{ width: `${row.pct}%` }}
                                      />
                                    </div>
                                    <span className="text-xs font-bold font-mono tabular-nums text-[#1E293B] w-10 text-right">
                                      {row.pct}%
                                    </span>
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 text-center">
                                  <button
                                    type="button"
                                    onClick={() => openSubjectEditor(row.code)}
                                    className="inline-flex items-center justify-center gap-1.5 min-h-[34px] px-3.5 rounded bg-[#6C5CE7] hover:bg-[#5A4AD1] text-white text-xs font-bold cursor-pointer shadow-sm"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                    <span>Edit</span>
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                </div>
              )}

              {/* TAB 2: POWER-USER ALL-SUBJECTS KEYBOARD GRID */}
              {entryTab === 'grid' && (
                <div className="space-y-4">
                  <div className="bg-white border border-[#B8DFEE] rounded-xl p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-[#43339B]">
                        {pt.selectSubjectsTitle}
                      </div>
                      <div className="text-[11px] text-[#526369] mt-0.5 mb-2.5">
                        {isSw
                          ? 'Alama za desimali kama 83.5 zinaruhusiwa.'
                          : 'Decimal marks such as 83.5 are supported.'}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {availableSubjects.map((sub) => {
                          const code = sub.code.toUpperCase();
                          const active = selectedSubjectCodes.includes(code);
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => toggleSubjectCode(code)}
                              className={`min-h-[32px] px-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#6C5CE7] border-[#6C5CE7] text-white'
                                  : 'bg-[#FAF6E8] border-[#E5DEC3] text-[#43339B] hover:bg-[#EAE6FD]'
                              }`}
                            >
                              <span className="font-mono">{code}</span> · {sub.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleSaveResults}
                      disabled={savingResults || examStudents.length === 0 || selectedSubjectCodes.length === 0}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-lg bg-[#6C5CE7] text-white text-xs sm:text-sm font-bold hover:bg-[#5A4AD1] disabled:opacity-50 cursor-pointer shrink-0"
                    >
                      <Save className="w-4 h-4" />
                      <span>{savingResults ? '...' : pt.saveResultsBtn}</span>
                    </button>
                  </div>

                  <div className="bg-white border border-[#B8DFEE] rounded-md overflow-hidden">
                    {examStudents.length === 0 ? (
                      <div className="py-10 text-center text-sm text-[#526369]">
                        {pt.noStudentsWarning}
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-[#B8E6FA] border-b border-[#9DD5EE] text-[#4C5C68] font-bold">
                              <th className="py-2.5 pl-3 pr-2 sticky left-0 bg-[#B8E6FA] z-10 min-w-[160px] border-r border-[#9DD5EE]">
                                {pt.studentHeader}
                              </th>
                              {selectedSubjectCodes.map((code) => (
                                <th key={code} className="py-2.5 px-1.5 text-center font-mono min-w-[70px] border-r border-[#9DD5EE]">
                                  {code}
                                </th>
                              ))}
                              <th className="py-2.5 px-2 text-right whitespace-nowrap border-r border-[#9DD5EE]">{pt.totalHeader}</th>
                              <th className="py-2.5 px-2 text-right whitespace-nowrap border-r border-[#9DD5EE]">{pt.avgHeader}</th>
                              <th className="py-2.5 px-2 text-center whitespace-nowrap border-r border-[#9DD5EE]">{pt.gradeHeader}</th>
                              <th className="py-2.5 px-2 text-center whitespace-nowrap border-r border-[#9DD5EE]">{pt.ptsHeader}</th>
                              <th className="py-2.5 px-2 text-center whitespace-nowrap border-r border-[#9DD5EE]">{pt.divHeader}</th>
                              <th className="py-2.5 px-2 text-center whitespace-nowrap">{pt.posHeader}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {computedRows.map((row, rowIdx) => (
                              <tr
                                key={row.student.id}
                                className={`border-b border-[#CDEAF7] ${
                                  rowIdx % 2 === 1 ? 'bg-[#E3F5FC]' : 'bg-white'
                                }`}
                              >
                                <td
                                  className={`py-2 pl-3 pr-2 sticky left-0 z-10 border-r border-[#CDEAF7] ${
                                    rowIdx % 2 === 1 ? 'bg-[#E3F5FC]' : 'bg-white'
                                  }`}
                                >
                                  <div className="font-bold text-[#31247A] truncate max-w-[170px]">
                                    {row.student.fullName}
                                  </div>
                                  <div className="text-[10px] text-[#526369] font-mono">
                                    {row.student.admissionNo} · {row.student.gender}
                                  </div>
                                </td>
                                {selectedSubjectCodes.map((code, colIdx) => (
                                  <td key={code} className="py-1.5 px-1 text-center border-r border-[#CDEAF7]">
                                    <input
                                      id={`mark-cell-${rowIdx}-${colIdx}`}
                                      type="text"
                                      inputMode="decimal"
                                      value={marksDraft[row.student.id]?.[code] ?? ''}
                                      onChange={(e) =>
                                        handleMarkChange(row.student.id, code, e.target.value)
                                      }
                                      onKeyDown={(e) => handleGridKeyDown(e, rowIdx, colIdx)}
                                      placeholder="—"
                                      className="w-16 h-9 text-center rounded border border-[#A5D3E8] bg-white font-mono text-xs tabular-nums focus:border-[#6C5CE7] focus:ring-1 focus:ring-[#6C5CE7]"
                                    />
                                  </td>
                                ))}
                                <td className="py-2 px-2 text-right font-mono font-semibold tabular-nums border-r border-[#CDEAF7]">
                                  {row.hasScores ? formatScore(row.exactTotal) : '—'}
                                </td>
                                <td className="py-2 px-2 text-right font-mono font-semibold tabular-nums border-r border-[#CDEAF7]">
                                  {row.hasScores ? row.average.toFixed(2) : '—'}
                                </td>
                                <td className="py-2 px-2 text-center border-r border-[#CDEAF7]">
                                  {row.hasScores ? (
                                    <span
                                      className={`inline-block min-w-[24px] px-1.5 py-0.5 rounded font-mono font-bold ${gradeColorClass(
                                        row.grade
                                      )}`}
                                    >
                                      {row.grade}
                                    </span>
                                  ) : (
                                    '—'
                                  )}
                                </td>
                                <td className="py-2 px-2 text-center font-mono tabular-nums border-r border-[#CDEAF7]">
                                  {row.hasScores ? row.points : '—'}
                                </td>
                                <td className="py-2 px-2 text-center whitespace-nowrap border-r border-[#CDEAF7]">
                                  {row.hasScores ? (
                                    <span
                                      className={`inline-block px-2 py-0.5 rounded font-semibold ${divisionColorClass(
                                        row.division
                                      )}`}
                                    >
                                      {row.division}
                                    </span>
                                  ) : (
                                    '—'
                                  )}
                                </td>
                                <td className="py-2 px-2 text-center font-mono font-bold tabular-nums">
                                  {row.hasScores && row.position > 0 ? row.position : '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* FOCUSED SINGLE-SUBJECT MARKS EDITOR MODAL (MRS Edit Button Workflow) */}
      <Modal
        open={Boolean(editingSubjectCode)}
        onClose={() => setEditingSubjectCode(null)}
        title={
          editingSubjectMeta
            ? `${editingSubjectMeta.name} (${editingSubjectMeta.code.toUpperCase()})`
            : editingSubjectCode || ''
        }
        subtitle={
          selectedExam
            ? `${selectedExam.title} · ${selectedExam.className} · ${
                isSw ? 'Alama 0–100 (desimali kama 83.5 zinakubaliwa)' : 'Marks 0–100 (decimals like 83.5 allowed)'
              }`
            : undefined
        }
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditingSubjectCode(null)}
              className="min-h-[40px] px-4 rounded-lg border border-[#C7D4D8] bg-white text-sm font-medium cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              onClick={handleSaveSingleSubject}
              disabled={savingSingle}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-bold cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{savingSingle ? '...' : isSw ? 'Hifadhi Alama' : 'Save Subject Marks'}</span>
            </button>
          </>
        }
      >
        {editingSubjectCode && selectedExam && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={singleSearch}
                  onChange={(e) => setSingleSearch(e.target.value)}
                  placeholder={isSw ? 'Tafuta mwanafunzi...' : 'Search student...'}
                  className="w-full min-h-[38px] pl-8 pr-3 rounded-lg border border-[#C7D4D8] text-xs"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={singleOnlyMissing}
                  onChange={(e) => setSingleOnlyMissing(e.target.checked)}
                  className="w-4 h-4 accent-[#4F46E5]"
                />
                <span>{isSw ? 'Wasiokuwa na alama pekee' : 'Missing marks only'}</span>
              </label>
            </div>

            <div className="border border-[#CBD5E1] rounded-xl overflow-hidden max-h-[55vh] overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-[#BAE6FD] text-[#1E3A8A] font-bold">
                  <tr>
                    <th className="py-2.5 px-3 w-12">#</th>
                    <th className="py-2.5 px-3">{isSw ? 'Mwanafunzi' : 'Candidate Name'}</th>
                    <th className="py-2.5 px-2 text-center w-12">SEX</th>
                    <th className="py-2.5 px-3 text-center w-28">{isSw ? 'Alama' : 'Score'}</th>
                    <th className="py-2.5 px-3 text-center w-24">{isSw ? 'Daraja' : 'Grade'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {singleEditorStudents.map((st, idx) => {
                    const raw = singleDraft[st.id] ?? '';
                    const num = raw.trim() !== '' ? Number(raw) : NaN;
                    const gradeInfo = !Number.isNaN(num)
                      ? gradeForScore(num, selectedExam.schoolLevel)
                      : null;
                    return (
                      <tr key={st.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-2 px-3 font-mono text-[#64748B]">{idx + 1}</td>
                        <td className="py-2 px-3">
                          <div className="font-semibold text-[#142024]">{st.fullName}</div>
                          <div className="text-[10px] font-mono text-[#64748B]">
                            {st.admissionNo}
                          </div>
                        </td>
                        <td className="py-2 px-2 text-center font-semibold">{st.gender}</td>
                        <td className="py-1.5 px-3 text-center">
                          <input
                            id={`single-mark-${idx}-0`}
                            type="text"
                            inputMode="decimal"
                            value={raw}
                            onChange={(e) => {
                              if (!isValidDecimalMarkInput(e.target.value)) return;
                              setSingleDraft((prev) => ({
                                ...prev,
                                [st.id]: e.target.value,
                              }));
                            }}
                            onKeyDown={(e) => handleGridKeyDown(e, idx, 0, 'single-mark')}
                            placeholder="—"
                            className="w-20 h-9 text-center rounded-lg border border-[#C7D4D8] font-mono text-sm font-bold tabular-nums focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5]"
                          />
                        </td>
                        <td className="py-2 px-3 text-center">
                          {gradeInfo ? (
                            <span
                              className={`inline-block px-2 py-0.5 rounded font-mono font-bold ${gradeColorClass(gradeInfo.grade)}`}
                            >
                              {formatScore(num)}
                              {gradeInfo.grade}
                            </span>
                          ) : (
                            <span className="text-[#94A3B8]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>

      {/* EXCEL IMPORT PREVIEW MODAL */}
      <Modal
        open={Boolean(parsedExcel)}
        onClose={() => {
          setParsedExcel(null);
          setExcelFileName('');
        }}
        title={isSw ? 'Thibitisha Kupakia Alama za Excel' : 'Confirm Excel Marks Import'}
        subtitle={excelFileName}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setParsedExcel(null);
                setExcelFileName('');
              }}
              className="min-h-[40px] px-4 rounded-lg border border-[#C7D4D8] bg-white text-sm font-medium cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              onClick={handleConfirmImportExcel}
              disabled={importingExcel}
              className="min-h-[40px] px-5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-bold cursor-pointer disabled:opacity-60"
            >
              {importingExcel
                ? '...'
                : isSw
                  ? 'Hifadhi Alama Zote'
                  : 'Import & Save Marks'}
            </button>
          </>
        }
      >
        {parsedExcel && (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl border border-[#86EFAC] bg-[#F0FDF4] p-3.5 text-[#14532D] flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-[#16A34A]" />
              <div>
                <div className="font-bold text-sm">
                  {isSw
                    ? `Wanafunzi ${parsedExcel.matchedStudentCount} wametambuliwa!`
                    : `${parsedExcel.matchedStudentCount} student(s) matched!`}
                </div>
                <div className="mt-1">
                  {isSw ? 'Masomo:' : 'Subjects:'}{' '}
                  <strong className="font-mono">
                    {parsedExcel.matchedSubjectCodes.join(', ') || '—'}
                  </strong>
                </div>
              </div>
            </div>

            {parsedExcel.unmatchedNames.length > 0 && (
              <div className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] p-3 text-[#92400E] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" />
                <div>
                  <div className="font-bold">
                    {isSw
                      ? `Majina ${parsedExcel.unmatchedNames.length} hayakupatikana kwenye darasa hili:`
                      : `${parsedExcel.unmatchedNames.length} name(s) not matched in this class:`}
                  </div>
                  <div className="mt-1 font-mono text-[11px] max-h-24 overflow-y-auto">
                    {parsedExcel.unmatchedNames.slice(0, 20).join(', ')}
                  </div>
                </div>
              </div>
            )}

            {parsedExcel.invalidCellCount > 0 && (
              <p className="text-[#B91C1C]">
                {isSw
                  ? `Seli ${parsedExcel.invalidCellCount} zimerukwa kwa sababu ziko nje ya 0–100.`
                  : `${parsedExcel.invalidCellCount} cell(s) skipped (outside 0–100).`}
              </p>
            )}
          </div>
        )}
      </Modal>

      {/* Create / Edit Exam Modal */}
      <Modal
        open={examModalOpen}
        onClose={() => setExamModalOpen(false)}
        title={editingExam ? pt.editExam : pt.createExam}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setExamModalOpen(false)}
              className="min-h-[40px] px-4 rounded-lg border border-[#C7D4D8] bg-white text-sm font-medium cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              form="exam-form"
              disabled={savingExam}
              className="min-h-[40px] px-5 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer disabled:opacity-60"
            >
              {savingExam ? '...' : t.common.save}
            </button>
          </>
        }
      >
        <form id="exam-form" onSubmit={handleSaveExam} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {pt.examTitle} *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={FIELD_LIMITS.examTitle}
              placeholder={pt.examTitlePlaceholder}
              required
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {pt.classLabel} *
              </label>
              <select
                value={classId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setClassId(nextId);
                  const cls = classes.find((c) => c.id === nextId);
                  if (cls) setSchoolLevel(cls.level);
                }}
                required
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.stream ? ` ${c.stream}` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {pt.level} *
              </label>
              <select
                value={schoolLevel}
                onChange={(e) => setSchoolLevel(e.target.value as SchoolLevel)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
              >
                <option value="PRIMARY">{t.levels.PRIMARY}</option>
                <option value="O_LEVEL">{t.levels.O_LEVEL}</option>
                <option value="A_LEVEL">{t.levels.A_LEVEL}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">{pt.term}</label>
              <select
                value={term}
                onChange={(e) => setTerm(e.target.value as AcademicTerm)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
              >
                <option value="TERM_1">{t.terms.TERM_1}</option>
                <option value="TERM_2">{t.terms.TERM_2}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">{pt.year}</label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                min={FIELD_LIMITS.academicYearMin}
                max={FIELD_LIMITS.academicYearMax}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">{pt.status}</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ExamStatus)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
              >
                <option value="DRAFT">{pt.statuses.DRAFT}</option>
                <option value="PUBLISHED">{pt.statuses.PUBLISHED}</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteExam}
        message={`${pt.deleteExamConfirm} (${deleteTarget?.title || ''})`}
        loading={deleting}
      />
    </div>
  );
};
