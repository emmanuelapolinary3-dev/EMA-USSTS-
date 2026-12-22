import React, { useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Upload,
  Download,
  Trash2,
  Pencil,
  ArrowRightLeft,
  Users,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  createStudent,
  updateStudent,
  deleteStudent,
  batchDeleteStudents,
  batchMoveStudents,
  batchCreateStudents,
  addStreamToSaved,
  type StudentInput,
} from '../lib/firestoreService';
import { formatCsvRow, parseCsv } from '../lib/imageUtils';
import {
  FIELD_LIMITS,
  type AppRoute,
  type Gender,
  type Student,
} from '../types/models';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface StudentsPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const StudentsPage: React.FC<StudentsPageProps> = ({ onNavigate }) => {
  const { user, profile, classes, students, t, notify } = useApp();

  // Filters
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [streamFilter, setStreamFilter] = useState('');
  const [genderFilter, setGenderFilter] = useState('');

  // Batch selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Student form modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [admissionNo, setAdmissionNo] = useState('');
  const [fullName, setFullName] = useState('');
  const [gender, setGender] = useState<Gender>('M');
  const [classId, setClassId] = useState('');
  const [stream, setStream] = useState('');
  const [customStream, setCustomStream] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [saving, setSaving] = useState(false);

  // Batch move modal
  const [moveOpen, setMoveOpen] = useState(false);
  const [moveTargetClassId, setMoveTargetClassId] = useState('');
  const [moving, setMoving] = useState(false);

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [batchDeleteOpen, setBatchDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // CSV Import modal
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvFallbackClassId, setCsvFallbackClassId] = useState('');
  const [csvValidRows, setCsvValidRows] = useState<StudentInput[]>([]);
  const [csvSkippedCount, setCsvSkippedCount] = useState(0);
  const [csvImporting, setCsvImporting] = useState(false);
  const csvFileRef = useRef<HTMLInputElement | null>(null);

  const distinctStreams = useMemo(() => {
    const set = new Set<string>();
    for (const st of students) {
      if (st.stream) set.add(st.stream);
    }
    for (const cls of classes) {
      if (cls.stream) set.add(cls.stream);
    }
    for (const s of profile?.savedStreams || []) {
      set.add(s);
    }
    return Array.from(set).sort();
  }, [students, classes, profile?.savedStreams]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((st) => {
      if (classFilter && st.classId !== classFilter) return false;
      if (streamFilter && (st.stream || '') !== streamFilter) return false;
      if (genderFilter && st.gender !== genderFilter) return false;
      if (q) {
        const hay = `${st.fullName} ${st.admissionNo} ${st.className} ${st.stream || ''} ${st.parentPhone || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [students, search, classFilter, streamFilter, genderFilter]);

  const counts = useMemo(() => {
    const boys = filteredStudents.filter((s) => s.gender === 'M').length;
    const girls = filteredStudents.filter((s) => s.gender === 'F').length;
    return { total: filteredStudents.length, boys, girls };
  }, [filteredStudents]);

  const openAddModal = () => {
    setEditingStudent(null);
    setAdmissionNo('');
    setFullName('');
    setGender('M');
    const defaultClass = classes[0];
    setClassId(defaultClass?.id || '');
    setStream(defaultClass?.stream || '');
    setCustomStream('');
    setParentPhone('');
    setFormOpen(true);
  };

  const openEditModal = (st: Student) => {
    setEditingStudent(st);
    setAdmissionNo(st.admissionNo);
    setFullName(st.fullName);
    setGender(st.gender);
    setClassId(st.classId);
    setStream(st.stream || '');
    setCustomStream('');
    setParentPhone(st.parentPhone || '');
    setFormOpen(true);
  };

  const handleClassSelectChange = (nextClassId: string) => {
    setClassId(nextClassId);
    const matched = classes.find((c) => c.id === nextClassId);
    if (matched?.stream && !customStream) {
      setStream(matched.stream);
    }
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    const cleanAdm = admissionNo.trim();
    const cleanName = fullName.trim();
    const chosenClass = classes.find((c) => c.id === classId);

    if (!cleanAdm || cleanAdm.length > FIELD_LIMITS.admissionNo) {
      notify(t.students.validationAdmission, 'error');
      return;
    }
    if (!cleanName || cleanName.length > FIELD_LIMITS.studentFullName) {
      notify(t.students.validationFullName, 'error');
      return;
    }
    if (!chosenClass) {
      notify(t.students.validationClass, 'error');
      return;
    }

    const finalStream = (customStream.trim() || stream.trim()).toUpperCase().slice(0, FIELD_LIMITS.stream);

    setSaving(true);
    try {
      const payload: StudentInput = {
        admissionNo: cleanAdm,
        fullName: cleanName,
        gender,
        classId: chosenClass.id,
        className: chosenClass.name,
        stream: finalStream || undefined,
        parentPhone: parentPhone.trim() || undefined,
      };

      if (editingStudent) {
        await updateStudent(user.uid, editingStudent.id, payload);
        notify(t.common.updatedSuccess);
      } else {
        await createStudent(user.uid, payload);
        notify(t.common.createdSuccess);
      }

      // Auto-save new custom stream into /users/{userId}.savedStreams
      if (finalStream && !(profile?.savedStreams || []).includes(finalStream)) {
        await addStreamToSaved(user.uid, finalStream, profile?.savedStreams || []);
      }

      setFormOpen(false);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const allFilteredSelected =
    filteredStudents.length > 0 && filteredStudents.every((s) => selectedIds.includes(s.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredStudents.map((s) => s.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...filteredStudents.map((s) => s.id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const handleConfirmDeleteSingle = async () => {
    if (!user?.uid || !deleteTarget) return;
    setDeleting(true);
    try {
      await deleteStudent(user.uid, deleteTarget.id);
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
      setDeleteTarget(null);
      notify(t.common.deletedSuccess);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmBatchDelete = async () => {
    if (!user?.uid || selectedIds.length === 0) return;
    setDeleting(true);
    try {
      await batchDeleteStudents(user.uid, selectedIds);
      setSelectedIds([]);
      setBatchDeleteOpen(false);
      notify(t.students.batchDeletedSuccess);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmBatchMove = async () => {
    if (!user?.uid || selectedIds.length === 0 || !moveTargetClassId) return;
    const targetClass = classes.find((c) => c.id === moveTargetClassId);
    if (!targetClass) return;
    setMoving(true);
    try {
      await batchMoveStudents(
        user.uid,
        selectedIds,
        targetClass.id,
        targetClass.name,
        targetClass.stream
      );
      setSelectedIds([]);
      setMoveOpen(false);
      notify(t.students.batchMovedSuccess);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setMoving(false);
    }
  };

  const handleDownloadTemplate = () => {
    const sampleClass = classes[0]?.name || 'FORM ONE';
    const sampleStream = classes[0]?.stream || 'A';
    const lines = [
      formatCsvRow(['admissionNo', 'fullName', 'gender', 'className', 'stream', 'parentPhone']),
      formatCsvRow(['S001', 'Amina Juma Hassan', 'F', sampleClass, sampleStream, '0712345678']),
      formatCsvRow(['S002', 'Baraka Paulo Mushi', 'M', sampleClass, sampleStream, '0754987654']),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ema_students_template.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleCsvFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const rows = parseCsv(text);
    if (rows.length < 2) {
      setCsvValidRows([]);
      setCsvSkippedCount(0);
      return;
    }

    const headers = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
    const idx = {
      adm: headers.findIndex((h) => ['admissionno', 'admission', 'admno', 'regno', 'no'].includes(h)),
      name: headers.findIndex((h) => ['fullname', 'name', 'studentname'].includes(h)),
      gender: headers.findIndex((h) => ['gender', 'sex', 'jinsia'].includes(h)),
      cls: headers.findIndex((h) => ['classname', 'class', 'darasa'].includes(h)),
      stream: headers.findIndex((h) => ['stream', 'mkondo'].includes(h)),
      phone: headers.findIndex((h) => ['parentphone', 'phone', 'simu'].includes(h)),
    };

    const fallbackClass = classes.find((c) => c.id === csvFallbackClassId) || classes[0];
    const valid: StudentInput[] = [];
    let skipped = 0;

    for (const row of rows.slice(1)) {
      const adm = idx.adm >= 0 ? row[idx.adm] || '' : row[0] || '';
      const nm = idx.name >= 0 ? row[idx.name] || '' : row[1] || '';
      const rawGender = (idx.gender >= 0 ? row[idx.gender] || '' : row[2] || '').toUpperCase();
      const rawClassName = (idx.cls >= 0 ? row[idx.cls] || '' : row[3] || '').toUpperCase();
      const rawStream = (idx.stream >= 0 ? row[idx.stream] || '' : row[4] || '').toUpperCase();
      const rawPhone = idx.phone >= 0 ? row[idx.phone] || '' : row[5] || '';

      if (!adm || !nm) {
        skipped++;
        continue;
      }

      const g: Gender = rawGender.startsWith('F') ? 'F' : 'M';
      const matchedClass =
        classes.find(
          (c) =>
            c.name.toUpperCase() === rawClassName &&
            (!rawStream || (c.stream || '').toUpperCase() === rawStream)
        ) ||
        classes.find((c) => c.name.toUpperCase() === rawClassName) ||
        fallbackClass;

      if (!matchedClass) {
        skipped++;
        continue;
      }

      valid.push({
        admissionNo: adm.slice(0, FIELD_LIMITS.admissionNo),
        fullName: nm.slice(0, FIELD_LIMITS.studentFullName),
        gender: g,
        classId: matchedClass.id,
        className: matchedClass.name,
        stream: (rawStream || matchedClass.stream || '').slice(0, FIELD_LIMITS.stream) || undefined,
        parentPhone: rawPhone.slice(0, FIELD_LIMITS.phone) || undefined,
      });
    }

    setCsvValidRows(valid);
    setCsvSkippedCount(skipped);
  };

  const handleConfirmCsvImport = async () => {
    if (!user?.uid || csvValidRows.length === 0) {
      notify(t.students.csvNoValidRows, 'error');
      return;
    }
    setCsvImporting(true);
    try {
      const count = await batchCreateStudents(user.uid, csvValidRows);
      // Persist any new streams discovered during CSV import
      const discovered = Array.from(new Set(csvValidRows.map((r) => r.stream).filter(Boolean) as string[]));
      for (const s of discovered) {
        if (!(profile?.savedStreams || []).includes(s)) {
          await addStreamToSaved(user.uid, s, profile?.savedStreams || []);
        }
      }
      setCsvOpen(false);
      setCsvValidRows([]);
      setCsvSkippedCount(0);
      notify(`${t.students.csvImportSuccess} (${count})`);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setCsvImporting(false);
    }
  };

  const classLabelOf = (c: { name: string; stream?: string }) =>
    c.stream ? `${c.name} ${c.stream}` : c.name;

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm text-[#526369]">{t.students.subtitle}</p>
          <div className="mt-1 flex items-center gap-3 text-xs text-[#526369] tabular-nums font-mono">
            <span>{t.students.totalCount}: <strong className="text-[#142024]">{counts.total}</strong></span>
            <span aria-hidden="true">·</span>
            <span>{t.students.boysCount} (M): <strong className="text-[#0F4C5C]">{counts.boys}</strong></span>
            <span aria-hidden="true">·</span>
            <span>{t.students.girlsCount} (F): <strong className="text-[#B87014]">{counts.girls}</strong></span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setCsvFallbackClassId(classes[0]?.id || '');
              setCsvValidRows([]);
              setCsvSkippedCount(0);
              setCsvOpen(true);
            }}
            disabled={classes.length === 0}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-[#C7D4D8] bg-white text-[#0F4C5C] text-xs sm:text-sm font-medium hover:bg-[#CBE7F0]/40 disabled:opacity-50 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{t.common.importCsv}</span>
          </button>
          <button
            type="button"
            onClick={openAddModal}
            disabled={classes.length === 0}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-lg bg-[#0F4C5C] text-white text-xs sm:text-sm font-semibold hover:bg-[#0B3A46] disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.students.addStudent}</span>
          </button>
        </div>
      </div>

      {/* Warning if no classes exist */}
      {classes.length === 0 && (
        <div className="bg-[#FDE7C6]/65 border border-[#B87014]/35 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-[#142024]">
            <AlertCircle className="w-5 h-5 text-[#B87014] shrink-0 mt-0.5" />
            <span>{t.students.noClassesWarning}</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="min-h-[38px] px-4 rounded-lg bg-[#B87014] text-white text-xs font-semibold hover:bg-[#965A0E] whitespace-nowrap cursor-pointer"
          >
            {t.students.goToSettings}
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white border border-[#C7D4D8] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#526369] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.common.search}
            className="w-full min-h-[40px] pl-9 pr-3 rounded-lg border border-[#C7D4D8] bg-[#F5F8F9] text-sm focus:bg-white focus:border-[#0F4C5C]"
          />
        </div>

        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
        >
          <option value="">{t.students.filterAllClasses}</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {classLabelOf(c)}
            </option>
          ))}
        </select>

        <select
          value={streamFilter}
          onChange={(e) => setStreamFilter(e.target.value)}
          className="min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
        >
          <option value="">{t.students.filterAllStreams}</option>
          {distinctStreams.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={genderFilter}
          onChange={(e) => setGenderFilter(e.target.value)}
          className="min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
        >
          <option value="">{t.students.filterAllGenders}</option>
          <option value="M">{t.genders.M}</option>
          <option value="F">{t.genders.F}</option>
        </select>
      </div>

      {/* Batch Action Bar */}
      {selectedIds.length > 0 && (
        <div className="bg-[#CBE7F0] border border-[#0F4C5C]/25 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-semibold text-[#0F4C5C] tabular-nums">
            {t.common.selectedCount}: {selectedIds.length}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMoveTargetClassId(classes[0]?.id || '');
                setMoveOpen(true);
              }}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-lg bg-[#0F4C5C] text-white text-xs font-semibold hover:bg-[#0B3A46] cursor-pointer"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span>{t.students.batchMove}</span>
            </button>
            <button
              type="button"
              onClick={() => setBatchDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-lg bg-[#9E2A2B] text-white text-xs font-semibold hover:bg-[#7E2122] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t.students.batchDelete}</span>
            </button>
          </div>
        </div>
      )}

      {/* Students Table */}
      <div className="bg-white border border-[#C7D4D8] rounded-xl overflow-hidden">
        {students.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#E7EFF1] text-[#0F4C5C] flex items-center justify-center mx-auto mb-3">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-[#142024]">{t.students.emptyTitle}</h3>
            <p className="text-sm text-[#526369] mt-1 max-w-md mx-auto">{t.students.emptyDesc}</p>
            {classes.length > 0 && (
              <button
                type="button"
                onClick={openAddModal}
                className="mt-5 inline-flex items-center gap-2 min-h-[42px] px-5 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t.students.addStudent}</span>
              </button>
            )}
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="py-10 px-6 text-center text-sm text-[#526369]">
            {t.common.noResults}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#E7EFF1] border-b border-[#C7D4D8] text-xs font-semibold text-[#526369]">
                  <th className="py-3 pl-4 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAll}
                      aria-label={t.common.selectAll}
                      className="w-4 h-4 accent-[#0F4C5C] cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-3 whitespace-nowrap">{t.students.admissionNo}</th>
                  <th className="py-3 px-3 whitespace-nowrap">{t.students.fullName}</th>
                  <th className="py-3 px-3 whitespace-nowrap">{t.students.gender}</th>
                  <th className="py-3 px-3 whitespace-nowrap">{t.students.classLabel}</th>
                  <th className="py-3 px-3 whitespace-nowrap">{t.students.parentPhone}</th>
                  <th className="py-3 pl-3 pr-4 text-right whitespace-nowrap">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EFF1] text-sm">
                {filteredStudents.map((st) => {
                  const checked = selectedIds.includes(st.id);
                  return (
                    <tr
                      key={st.id}
                      className={`hover:bg-[#F5F8F9] transition-colors ${checked ? 'bg-[#CBE7F0]/25' : ''}`}
                    >
                      <td className="py-2.5 pl-4 pr-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelect(st.id)}
                          aria-label={st.fullName}
                          className="w-4 h-4 accent-[#0F4C5C] cursor-pointer"
                        />
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs text-[#526369] tabular-nums whitespace-nowrap">
                        {st.admissionNo}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-[#142024] whitespace-nowrap">
                        {st.fullName}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center justify-center min-w-[28px] px-2 py-0.5 rounded text-xs font-semibold ${
                            st.gender === 'M'
                              ? 'bg-[#CBE7F0] text-[#0F4C5C]'
                              : 'bg-[#FDE7C6] text-[#B87014]'
                          }`}
                        >
                          {t.genderShort[st.gender]}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap text-[#142024]">
                        {st.className}
                        {st.stream ? (
                          <span className="ml-1.5 font-mono text-xs text-[#0F4C5C]">
                            {st.stream}
                          </span>
                        ) : null}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs text-[#526369] tabular-nums whitespace-nowrap">
                        {st.parentPhone || '—'}
                      </td>
                      <td className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(st)}
                            aria-label={t.common.edit}
                            className="min-w-[34px] min-h-[34px] rounded-lg inline-flex items-center justify-center text-[#0F4C5C] hover:bg-[#CBE7F0]/50 cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(st)}
                            aria-label={t.common.delete}
                            className="min-w-[34px] min-h-[34px] rounded-lg inline-flex items-center justify-center text-[#9E2A2B] hover:bg-[#FCDAD9]/60 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Student Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingStudent ? t.students.editStudent : t.students.addStudent}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[40px] px-4 rounded-lg border border-[#C7D4D8] bg-white text-sm font-medium text-[#142024] hover:bg-[#E7EFF1] cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              form="student-form"
              disabled={saving}
              className="min-h-[40px] px-5 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer disabled:opacity-60"
            >
              {saving ? t.common.saving : t.common.save}
            </button>
          </>
        }
      >
        <form id="student-form" onSubmit={handleSaveStudent} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.students.admissionNo} *
              </label>
              <input
                type="text"
                value={admissionNo}
                onChange={(e) => setAdmissionNo(e.target.value)}
                maxLength={FIELD_LIMITS.admissionNo}
                required
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm font-mono focus:border-[#0F4C5C]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.students.gender} *
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['M', 'F'] as Gender[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    className={`min-h-[40px] rounded-lg border text-xs font-semibold cursor-pointer ${
                      gender === g
                        ? g === 'M'
                          ? 'bg-[#0F4C5C] border-[#0F4C5C] text-white'
                          : 'bg-[#B87014] border-[#B87014] text-white'
                        : 'bg-white border-[#C7D4D8] text-[#142024]'
                    }`}
                  >
                    {t.genders[g]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {t.students.fullName} *
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              maxLength={FIELD_LIMITS.studentFullName}
              required
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm focus:border-[#0F4C5C]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.students.classLabel} *
              </label>
              <select
                value={classId}
                onChange={(e) => handleClassSelectChange(e.target.value)}
                required
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm focus:border-[#0F4C5C]"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {classLabelOf(c)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.students.stream}
              </label>
              <select
                value={stream}
                onChange={(e) => setStream(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm font-mono focus:border-[#0F4C5C]"
              >
                <option value="">{t.common.none}</option>
                {distinctStreams.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.students.customStreamPlaceholder}
              </label>
              <input
                type="text"
                value={customStream}
                onChange={(e) => setCustomStream(e.target.value)}
                maxLength={FIELD_LIMITS.stream}
                placeholder="e.g. EAST"
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm uppercase font-mono focus:border-[#0F4C5C]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.students.parentPhone}
              </label>
              <input
                type="tel"
                value={parentPhone}
                onChange={(e) => setParentPhone(e.target.value)}
                maxLength={FIELD_LIMITS.phone}
                placeholder="07XXXXXXXX"
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm font-mono focus:border-[#0F4C5C]"
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Batch Move Modal */}
      <Modal
        open={moveOpen}
        onClose={() => setMoveOpen(false)}
        title={t.students.batchMoveTitle}
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setMoveOpen(false)}
              className="min-h-[40px] px-4 rounded-lg border border-[#C7D4D8] bg-white text-sm font-medium cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              onClick={handleConfirmBatchMove}
              disabled={moving}
              className="min-h-[40px] px-4 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer disabled:opacity-60"
            >
              {moving ? t.common.saving : t.students.batchMoveConfirm}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-[#526369]">
            {t.common.selectedCount}: <strong className="text-[#142024]">{selectedIds.length}</strong>
          </p>
          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {t.students.batchMoveTarget}
            </label>
            <select
              value={moveTargetClassId}
              onChange={(e) => setMoveTargetClassId(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {classLabelOf(c)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Modal>

      {/* CSV Import Modal */}
      <Modal
        open={csvOpen}
        onClose={() => setCsvOpen(false)}
        title={t.students.csvTitle}
        subtitle={t.students.csvSubtitle}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCsvOpen(false)}
              className="min-h-[40px] px-4 rounded-lg border border-[#C7D4D8] bg-white text-sm font-medium cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              onClick={handleConfirmCsvImport}
              disabled={csvImporting || csvValidRows.length === 0}
              className="min-h-[40px] px-5 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer disabled:opacity-50"
            >
              {csvImporting ? t.common.saving : `${t.students.csvImportNow} (${csvValidRows.length})`}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-lg bg-[#F5F8F9] border border-[#E7EFF1] text-xs text-[#526369]">
            {t.students.csvColumnsHint}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.students.csvTargetClass}
              </label>
              <select
                value={csvFallbackClassId}
                onChange={(e) => setCsvFallbackClassId(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {classLabelOf(c)}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end gap-2">
              <input
                ref={csvFileRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => csvFileRef.current?.click()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded-lg bg-[#0F4C5C] text-white text-xs font-semibold hover:bg-[#0B3A46] cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>{t.students.csvUploadBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-[#142024] text-xs font-medium hover:bg-[#E7EFF1] cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">{t.common.downloadTemplate}</span>
              </button>
            </div>
          </div>

          {(csvValidRows.length > 0 || csvSkippedCount > 0) && (
            <div className="space-y-2">
              <div className="flex items-center gap-3 text-xs font-medium">
                <span className="text-[#0F4C5C]">{t.students.csvValidRows}: {csvValidRows.length}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#B87014]">{t.students.csvSkippedRows}: {csvSkippedCount}</span>
              </div>
              {csvValidRows.length > 0 && (
                <div className="border border-[#C7D4D8] rounded-lg overflow-x-auto max-h-56">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#E7EFF1] text-[#526369]">
                      <tr>
                        <th className="p-2">{t.students.admissionNo}</th>
                        <th className="p-2">{t.students.fullName}</th>
                        <th className="p-2">{t.students.gender}</th>
                        <th className="p-2">{t.students.classLabel}</th>
                        <th className="p-2">{t.students.parentPhone}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7EFF1]">
                      {csvValidRows.slice(0, 25).map((r, i) => (
                        <tr key={`${r.admissionNo}-${i}`}>
                          <td className="p-2 font-mono">{r.admissionNo}</td>
                          <td className="p-2">{r.fullName}</td>
                          <td className="p-2 font-semibold">{r.gender}</td>
                          <td className="p-2">{r.className}{r.stream ? ` ${r.stream}` : ''}</td>
                          <td className="p-2 font-mono">{r.parentPhone || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>

      {/* Single Delete Confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteSingle}
        message={`${t.common.confirmDeleteTitle}: ${deleteTarget?.fullName || ''}?`}
        confirmLabel={t.common.delete}
        loading={deleting}
      />

      {/* Batch Delete Confirm */}
      <ConfirmDialog
        open={batchDeleteOpen}
        onClose={() => setBatchDeleteOpen(false)}
        onConfirm={handleConfirmBatchDelete}
        message={`${t.students.batchDeleteConfirm} (${selectedIds.length})`}
        confirmLabel={t.common.delete}
        loading={deleting}
      />
    </div>
  );
};
