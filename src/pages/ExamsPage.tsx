import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Save, FileSpreadsheet, Globe, EyeOff } from 'lucide-react';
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
import { computeStudentResult, rankResults, gradeColorClass, divisionColorClass } from '../lib/necta';
import {
  FIELD_LIMITS,
  type AcademicTerm,
  type Exam,
  type ExamStatus,
  type SchoolLevel,
} from '../types/models';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';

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
  const isAdmin = isSchoolOwner || isAdminRoles(serverRoles);
  const subjectScopeSet = useMemo(
    () => new Set(assignedSubjectCodes.map((c) => c.toUpperCase())),
    [assignedSubjectCodes]
  );
  const isSubjectScoped = !isAdmin && subjectScopeSet.size > 0;
  const pt = PHASE_B_TRANSLATIONS[language].exams;

  const [selectedExamId, setSelectedExamId] = useState<string>(() => exams[0]?.id || '');
  const [selectedSubjectCodes, setSelectedSubjectCodes] = useState<string[]>([]);
  // marksDraft[studentId][subjectCode] = string value ('' or '0'..'100')
  const [marksDraft, setMarksDraft] = useState<Record<string, Record<string, string>>>({});
  const [savingResults, setSavingResults] = useState(false);

  // Exam form modal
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

  useEffect(() => {
    if (!selectedExamId && exams.length > 0) {
      setSelectedExamId(exams[0].id);
    } else if (selectedExamId && !exams.some((e) => e.id === selectedExamId)) {
      setSelectedExamId(exams[0]?.id || '');
    }
  }, [exams, selectedExamId]);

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
    const pool = base.length > 0 ? base : subjects;
    return isSubjectScoped ? pool.filter((s) => subjectScopeSet.has(s.code.toUpperCase())) : pool;
  }, [subjects, selectedExam, isSubjectScoped, subjectScopeSet]);

  // Initialize selected subject codes and draft marks whenever selectedExam changes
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
        : availableSubjects.slice(0, Math.min(8, availableSubjects.length)).map((s) => s.code.toUpperCase());
    setSelectedSubjectCodes(initialCodes.slice(0, FIELD_LIMITS.resultScoresMax));

    const draft: Record<string, Record<string, string>> = {};
    for (const st of examStudents) {
      const existing = existingResultByStudent.get(st.id);
      const row: Record<string, string> = {};
      if (existing?.scores) {
        for (const [k, v] of Object.entries(existing.scores)) {
          const upper = k.toUpperCase();
          if (!isSubjectScoped || subjectScopeSet.has(upper)) {
            row[upper] = String(v);
          }
        }
      }
      draft[st.id] = row;
    }
    setMarksDraft(draft);
  }, [selectedExam?.id, examStudents.length, existingExamResults.length, isSubjectScoped, subjectScopeSet]);

  const toggleSubjectCode = (code: string) => {
    const upper = code.toUpperCase();
    setSelectedSubjectCodes((prev) => {
      if (prev.includes(upper)) return prev.filter((c) => c !== upper);
      if (prev.length >= FIELD_LIMITS.resultScoresMax) return prev;
      return [...prev, upper];
    });
  };

  const handleMarkChange = (studentId: string, subjectCode: string, raw: string) => {
    if (raw !== '' && !/^\d{0,3}$/.test(raw)) return;
    if (raw !== '' && Number(raw) > 100) return;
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
    colIdx: number
  ) => {
    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      e.preventDefault();
      document.getElementById(`mark-cell-${rowIdx + 1}-${colIdx}`)?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      document.getElementById(`mark-cell-${rowIdx - 1}-${colIdx}`)?.focus();
    } else if (e.key === 'ArrowRight' && e.currentTarget.selectionStart === e.currentTarget.value.length) {
      document.getElementById(`mark-cell-${rowIdx}-${colIdx + 1}`)?.focus();
    } else if (e.key === 'ArrowLeft' && e.currentTarget.selectionStart === 0) {
      document.getElementById(`mark-cell-${rowIdx}-${colIdx - 1}`)?.focus();
    }
  };

  // Live computed NECTA preview + tie-safe ranking
  const computedRows = useMemo(() => {
    if (!selectedExam) return [];
    const base = examStudents.map((st) => {
      const rowDraft = marksDraft[st.id] || {};
      const scores: Record<string, number> = {};
      for (const code of selectedSubjectCodes) {
        const raw = rowDraft[code];
        if (raw !== undefined && raw.trim() !== '') {
          const num = Math.max(0, Math.min(100, Math.round(Number(raw))));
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
    for (const r of ranked) {
      posMap.set(r.student.id, r.position);
    }

    return base.map((b) => ({
      ...b,
      position: posMap.get(b.student.id) || 0,
    }));
  }, [selectedExam, examStudents, marksDraft, selectedSubjectCodes, language]);

  const handleSaveResults = async () => {
    if (!schoolId || !selectedExam) return;
    const toSave = computedRows.filter((r) => r.hasScores);
    if (toSave.length === 0) {
      notify(language === 'SW' ? 'Ingiza angalau alama moja kabla ya kuhifadhi.' : 'Enter at least one mark before saving.', 'error');
      return;
    }
    setSavingResults(true);
    try {
      const payload: ExamResultUpsertItem[] = toSave.map((row) => {
        const existing = existingResultByStudent.get(row.student.id);
        // Merge scores so subject teachers never erase other teachers' subjects
        const mergedScores: Record<string, number> = isSubjectScoped
          ? { ...(existing?.scores || {}), ...row.scores }
          : row.scores;
        const recomputed = isSubjectScoped
          ? computeStudentResult(mergedScores, selectedExam.schoolLevel, language)
          : row;
        return {
          existingId: existing?.id,
          examId: selectedExam.id,
          studentId: row.student.id,
          studentName: row.student.fullName,
          admissionNo: row.student.admissionNo,
          gender: row.student.gender,
          classId: selectedExam.classId,
          scores: mergedScores,
          totalMarks: recomputed.totalMarks,
          average: recomputed.average,
          grade: recomputed.grade,
          points: recomputed.points,
          division: recomputed.division,
          position: Math.max(1, row.position),
          remarks: recomputed.remarks,
        };
      });
      await batchUpsertExamResults(schoolId, selectedExam.id, payload);
      notify(`${pt.resultsSavedMsg} (${payload.length})`);
    } catch (error) {
      console.error(error);
      notify(language === 'SW' ? 'Imeshindwa kuhifadhi matokeo.' : 'Failed to save results.', 'error');
    } finally {
      setSavingResults(false);
    }
  };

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
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-[#526369]">{pt.subtitle}</p>
        {isAdmin && (
          <button
            type="button"
            onClick={openCreateExam}
            disabled={classes.length === 0}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] disabled:opacity-50 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{pt.createExam}</span>
          </button>
        )}
      </div>

      {exams.length === 0 ? (
        <div className="bg-white border border-[#C7D4D8] rounded-xl py-14 px-6 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#E7EFF1] text-[#0F4C5C] flex items-center justify-center mx-auto mb-3">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-[#142024]">{pt.noExamsTitle}</h3>
          <p className="text-sm text-[#526369] mt-1">{pt.noExamsDesc}</p>
        </div>
      ) : (
        <>
          {/* Exam Selector + Actions */}
          <div className="bg-white border border-[#C7D4D8] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 min-w-0">
              <select
                value={selectedExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
                aria-label={pt.selectExam}
                className="min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm font-semibold min-w-[220px]"
              >
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.title} — {ex.className} ({ex.year})
                  </option>
                ))}
              </select>

              {selectedExam && (
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#526369]">
                  <span>{t.levels[selectedExam.schoolLevel]}</span>
                  <span aria-hidden="true">·</span>
                  <span>{t.terms[selectedExam.term]}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`font-semibold px-2 py-0.5 rounded ${
                      selectedExam.status === 'PUBLISHED'
                        ? 'bg-[#CBE7F0] text-[#0F4C5C]'
                        : 'bg-[#FDE7C6] text-[#B87014]'
                    }`}
                  >
                    {pt.statuses[selectedExam.status]}
                  </span>
                </div>
              )}
            </div>

            {selectedExam && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={handleTogglePublish}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-xs font-semibold text-[#0F4C5C] hover:bg-[#CBE7F0]/40 cursor-pointer"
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
                      className="min-w-[38px] min-h-[38px] rounded-lg border border-[#C7D4D8] bg-white inline-flex items-center justify-center text-[#0F4C5C] hover:bg-[#CBE7F0]/40 cursor-pointer"
                      aria-label={pt.editExam}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(selectedExam)}
                      className="min-w-[38px] min-h-[38px] rounded-lg border border-[#C7D4D8] bg-white inline-flex items-center justify-center text-[#9E2A2B] hover:bg-[#FCDAD9]/60 cursor-pointer"
                      aria-label={t.common.delete}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleSaveResults}
                  disabled={savingResults || examStudents.length === 0 || selectedSubjectCodes.length === 0}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-lg bg-[#0F4C5C] text-white text-xs sm:text-sm font-semibold hover:bg-[#0B3A46] disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingResults ? '...' : pt.saveResultsBtn}</span>
                </button>
              </div>
            )}
          </div>

          {/* Subject Columns Picker */}
          {selectedExam && (
            <div className="bg-white border border-[#C7D4D8] rounded-xl p-4">
              <div className="text-xs font-semibold text-[#142024]">{pt.selectSubjectsTitle}</div>
              <div className="text-[11px] text-[#526369] mt-0.5 mb-2.5">{pt.selectSubjectsHint}</div>
              {availableSubjects.length === 0 ? (
                <p className="text-xs text-[#9E2A2B]">{pt.noSubjectsWarning}</p>
              ) : (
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
                            ? 'bg-[#0F4C5C] border-[#0F4C5C] text-white'
                            : 'bg-[#F5F8F9] border-[#C7D4D8] text-[#142024] hover:bg-[#CBE7F0]/40'
                        }`}
                      >
                        <span className="font-mono">{code}</span> · {sub.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Fast Keyboard Marks Entry Grid */}
          {selectedExam && (
            <div className="bg-white border border-[#C7D4D8] rounded-xl overflow-hidden">
              {examStudents.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#526369]">{pt.noStudentsWarning}</div>
              ) : (
                <>
                  <div className="px-4 py-2 bg-[#F5F8F9] border-b border-[#E7EFF1] text-[11px] text-[#526369]">
                    {pt.keyboardHint}
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#E7EFF1] border-b border-[#C7D4D8] text-[#526369] font-semibold">
                          <th className="py-2.5 pl-3 pr-2 sticky left-0 bg-[#E7EFF1] z-10 min-w-[160px]">
                            {pt.studentHeader}
                          </th>
                          {selectedSubjectCodes.map((code) => (
                            <th key={code} className="py-2.5 px-1.5 text-center font-mono min-w-[68px]">
                              {code}
                            </th>
                          ))}
                          <th className="py-2.5 px-2 text-right whitespace-nowrap">{pt.totalHeader}</th>
                          <th className="py-2.5 px-2 text-right whitespace-nowrap">{pt.avgHeader}</th>
                          <th className="py-2.5 px-2 text-center whitespace-nowrap">{pt.gradeHeader}</th>
                          <th className="py-2.5 px-2 text-center whitespace-nowrap">{pt.ptsHeader}</th>
                          <th className="py-2.5 px-2 text-center whitespace-nowrap">{pt.divHeader}</th>
                          <th className="py-2.5 px-2 text-center whitespace-nowrap">{pt.posHeader}</th>
                          <th className="py-2.5 pl-2 pr-3 whitespace-nowrap">{pt.remarksHeader}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E7EFF1]">
                        {computedRows.map((row, rowIdx) => (
                          <tr key={row.student.id} className="hover:bg-[#F5F8F9]">
                            <td className="py-2 pl-3 pr-2 sticky left-0 bg-white z-10 border-r border-[#E7EFF1]">
                              <div className="font-medium text-[#142024] truncate max-w-[170px]">
                                {row.student.fullName}
                              </div>
                              <div className="text-[10px] text-[#526369] font-mono">
                                {row.student.admissionNo} · {row.student.gender}
                              </div>
                            </td>
                            {selectedSubjectCodes.map((code, colIdx) => (
                              <td key={code} className="py-1.5 px-1 text-center">
                                <input
                                  id={`mark-cell-${rowIdx}-${colIdx}`}
                                  type="text"
                                  inputMode="numeric"
                                  value={marksDraft[row.student.id]?.[code] ?? ''}
                                  onChange={(e) =>
                                    handleMarkChange(row.student.id, code, e.target.value)
                                  }
                                  onKeyDown={(e) => handleGridKeyDown(e, rowIdx, colIdx)}
                                  placeholder="—"
                                  className="w-14 h-9 text-center rounded border border-[#C7D4D8] bg-white font-mono text-xs tabular-nums focus:border-[#0F4C5C] focus:ring-1 focus:ring-[#0F4C5C]"
                                />
                              </td>
                            ))}
                            <td className="py-2 px-2 text-right font-mono font-semibold tabular-nums">
                              {row.hasScores ? row.totalMarks : '—'}
                            </td>
                            <td className="py-2 px-2 text-right font-mono font-semibold tabular-nums">
                              {row.hasScores ? row.average.toFixed(1) : '—'}
                            </td>
                            <td className="py-2 px-2 text-center">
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
                            <td className="py-2 px-2 text-center font-mono tabular-nums">
                              {row.hasScores ? row.points : '—'}
                            </td>
                            <td className="py-2 px-2 text-center whitespace-nowrap">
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
                            <td className="py-2 pl-2 pr-3 text-[#526369] whitespace-nowrap">
                              {row.hasScores ? row.remarks : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}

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
