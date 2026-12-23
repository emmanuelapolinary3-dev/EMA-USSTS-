import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  UserCheck,
  CalendarRange,
  UserMinus,
  Printer,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  createTeacher,
  updateTeacher,
  deleteTeacher,
  assignTeacherToDuty,
  removeTeacherFromDuty,
} from '../lib/firestoreService';
import {
  FIELD_LIMITS,
  TEACHER_ROLE_CODES,
  type EmploymentType,
  type Teacher,
  type TeacherRole,
} from '../types/models';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PrintHeader } from '../components/PrintHeader';

export const TeachersPage: React.FC = () => {
  const { schoolId, profile, language, classes, teachers, t, notify } = useApp();

  const [tab, setTab] = useState<'directory' | 'duty'>('directory');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [empFilter, setEmpFilter] = useState('');

  // Teacher add/edit modal
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [fullName, setFullName] = useState('');
  const [shortCode, setShortCode] = useState('');
  const [phone, setPhone] = useState('');
  const [subjectSummary, setSubjectSummary] = useState('');
  const [employmentType, setEmploymentType] = useState<EmploymentType>('PERMANENT');
  const [role, setRole] = useState<TeacherRole>('CLASS_TEACHER');
  const [assignedClassId, setAssignedClassId] = useState('');
  const [dutyStartDate, setDutyStartDate] = useState('');
  const [dutyEndDate, setDutyEndDate] = useState('');
  const [saving, setSaving] = useState(false);

  // Duty Roster Add Picker (STRICTLY registered teachers NOT already on Duty Roster)
  const [dutyPickerOpen, setDutyPickerOpen] = useState(false);
  const [pickedTeacherId, setPickedTeacherId] = useState('');
  const [pickerStartDate, setPickerStartDate] = useState('');
  const [pickerEndDate, setPickerEndDate] = useState('');
  const [assigningDuty, setAssigningDuty] = useState(false);

  // Confirm dialogs & PDF Preview
  const [deleteTarget, setDeleteTarget] = useState<Teacher | null>(null);
  const [removeDutyTarget, setRemoveDutyTarget] = useState<Teacher | null>(null);
  const [pdfPreviewMode, setPdfPreviewMode] = useState<'duty' | 'directory' | null>(null);
  const [busy, setBusy] = useState(false);

  const isOnDuty = (tr: Teacher) => tr.role === 'TEACHER_ON_DUTY';

  const dutyRosterTeachers = useMemo(
    () => teachers.filter((tr) => isOnDuty(tr)),
    [teachers]
  );

  // STRICT: Only already-registered teachers who are NOT already on the Duty Roster
  const eligibleForDuty = useMemo(
    () => teachers.filter((tr) => !isOnDuty(tr)),
    [teachers]
  );

  const filteredDirectory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teachers.filter((tr) => {
      if (roleFilter && tr.role !== roleFilter) return false;
      if (empFilter && tr.employmentType !== empFilter) return false;
      if (q) {
        const hay = `${tr.fullName} ${tr.shortCode} ${tr.phone || ''} ${tr.subjectSummary || ''} ${tr.assignedClassName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [teachers, search, roleFilter, empFilter]);

  const openAddTeacher = () => {
    setEditing(null);
    setFullName('');
    setShortCode('');
    setPhone('');
    setSubjectSummary('');
    setEmploymentType('PERMANENT');
    setRole('CLASS_TEACHER');
    setAssignedClassId('');
    setDutyStartDate('');
    setDutyEndDate('');
    setFormOpen(true);
  };

  const openEditTeacher = (tr: Teacher) => {
    setEditing(tr);
    setFullName(tr.fullName);
    setShortCode(tr.shortCode);
    setPhone(tr.phone || '');
    setSubjectSummary(tr.subjectSummary || '');
    setEmploymentType(tr.employmentType || 'PERMANENT');
    setRole(tr.role || 'SUBJECT_TEACHER');
    setAssignedClassId(tr.assignedClassId || '');
    setDutyStartDate(tr.dutyStartDate || '');
    setDutyEndDate(tr.dutyEndDate || '');
    setFormOpen(true);
  };

  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolId) return;
    if (!fullName.trim() || fullName.trim().length > FIELD_LIMITS.teacherFullName) {
      notify(t.teachers.validationName, 'error');
      return;
    }
    if (!shortCode.trim() || shortCode.trim().length > FIELD_LIMITS.teacherShortCode) {
      notify(t.teachers.validationShortCode, 'error');
      return;
    }
    if (dutyStartDate && dutyEndDate && dutyEndDate < dutyStartDate) {
      notify(t.teachers.validationDutyDates, 'error');
      return;
    }

    const chosenClass = classes.find((c) => c.id === assignedClassId);
    setSaving(true);
    try {
      const payload = {
        fullName: fullName.trim(),
        shortCode: shortCode.trim().toUpperCase(),
        phone: phone.trim() || undefined,
        subjectSummary: subjectSummary.trim() || undefined,
        employmentType,
        role,
        assignedClassId: chosenClass?.id,
        assignedClassName: chosenClass
          ? `${chosenClass.name}${chosenClass.stream ? ` ${chosenClass.stream}` : ''}`
          : undefined,
        dutyStartDate: role === 'TEACHER_ON_DUTY' ? dutyStartDate || undefined : dutyStartDate || undefined,
        dutyEndDate: role === 'TEACHER_ON_DUTY' ? dutyEndDate || undefined : dutyEndDate || undefined,
      };
      if (editing) {
        await updateTeacher(schoolId, editing.id, payload);
        notify(t.common.updatedSuccess);
      } else {
        await createTeacher(schoolId, payload);
        notify(t.common.createdSuccess);
      }
      setFormOpen(false);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setSaving(false);
    }
  };

  const openDutyPicker = () => {
    setPickedTeacherId(eligibleForDuty[0]?.id || '');
    const today = new Date().toISOString().slice(0, 10);
    setPickerStartDate(today);
    setPickerEndDate('');
    setDutyPickerOpen(true);
  };

  const handleAssignDuty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolId || !pickedTeacherId) return;
    // Double-check against duplicates
    if (!eligibleForDuty.some((tr) => tr.id === pickedTeacherId)) {
      notify(t.common.errorGeneric, 'error');
      return;
    }
    if (pickerStartDate && pickerEndDate && pickerEndDate < pickerStartDate) {
      notify(t.teachers.validationDutyDates, 'error');
      return;
    }

    setAssigningDuty(true);
    try {
      await assignTeacherToDuty(schoolId, pickedTeacherId, pickerStartDate, pickerEndDate);
      setDutyPickerOpen(false);
      notify(t.teachers.addedToDutySuccess);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setAssigningDuty(false);
    }
  };

  const handleConfirmRemoveDuty = async () => {
    if (!schoolId || !removeDutyTarget) return;
    setBusy(true);
    try {
      await removeTeacherFromDuty(schoolId, removeDutyTarget.id);
      setRemoveDutyTarget(null);
      notify(t.teachers.removedFromDutySuccess);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!schoolId || !deleteTarget) return;
    setBusy(true);
    try {
      await deleteTeacher(schoolId, deleteTarget.id);
      setDeleteTarget(null);
      notify(t.common.deletedSuccess);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setBusy(false);
    }
  };

  const renderEmploymentBadge = (emp?: EmploymentType) => {
    if (!emp) return <span className="text-xs text-[#526369]">—</span>;
    return (
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
          emp === 'PERMANENT'
            ? 'bg-[#CBE7F0] text-[#0F4C5C]'
            : 'bg-[#FDE7C6] text-[#B87014]'
        }`}
      >
        {t.employmentTypes[emp]}
      </span>
    );
  };

  const schoolNameUpper = (profile?.schoolName || t.dashboard.defaultSchoolName).toUpperCase();
  const todayDisplay = new Date().toISOString().slice(0, 10);

  const renderPdfSheet = (mode: 'duty' | 'directory') => {
    const isDuty = mode === 'duty';
    const rows = isDuty ? dutyRosterTeachers : filteredDirectory;
    const title = isDuty
      ? language === 'SW'
        ? 'ORODHA YA WALIMU WA ZAMU'
        : 'TEACHERS ON DUTY ROSTER'
      : language === 'SW'
        ? 'ORODHA YA WALIMU'
        : 'TEACHERS STAFF DIRECTORY';
    const metaLine = `${language === 'SW' ? 'Tarehe' : 'Date'}: ${todayDisplay} · ${
      language === 'SW' ? 'Jumla' : 'Total'
    }: ${rows.length}`;

    return (
      <article className="bg-white text-[#142024] font-sans p-6 sm:p-8 print:p-4 max-w-[820px] mx-auto print:max-w-none">
        <PrintHeader title={title} metaLine={metaLine} />

        {rows.length === 0 ? (
          <p className="text-sm text-center text-[#526369] py-8">
            {isDuty ? t.teachers.dutyEmptyTitle : t.teachers.emptyTitle}
          </p>
        ) : isDuty ? (
          <table className="print-table w-full text-left border-collapse text-xs sm:text-[12.5px]">
            <thead>
              <tr className="bg-[#E7EFF1]">
                <th className="py-2 px-2.5 border border-[#B0BEC5] w-10 text-center uppercase font-bold">#</th>
                <th className="py-2 px-2.5 border border-[#B0BEC5] w-20 text-center uppercase font-bold">
                  {t.teachers.shortCode}
                </th>
                <th className="py-2 px-2.5 border border-[#B0BEC5] text-center uppercase font-bold">
                  {t.teachers.fullName}
                </th>
                <th className="py-2 px-2.5 border border-[#B0BEC5] text-center uppercase font-bold">
                  {t.teachers.phone}
                </th>
                <th className="py-2 px-2.5 border border-[#B0BEC5] text-center uppercase font-bold whitespace-nowrap">
                  {t.teachers.dutyStartDate}
                </th>
                <th className="py-2 px-2.5 border border-[#B0BEC5] text-center uppercase font-bold whitespace-nowrap">
                  {t.teachers.dutyEndDate}
                </th>
                <th className="py-2 px-2.5 border border-[#B0BEC5] w-28 text-center uppercase font-bold">
                  {language === 'SW' ? 'Sahihi' : 'Signature'}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((tr, idx) => (
                <tr key={tr.id} className="print-avoid-break">
                  <td className="py-2.5 px-2.5 border border-[#B0BEC5] text-center tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-2.5 border border-[#B0BEC5] font-mono font-semibold text-[#0F4C5C]">
                    {tr.shortCode}
                  </td>
                  <td className="py-2.5 px-2.5 border border-[#B0BEC5] font-medium">{tr.fullName}</td>
                  <td className="py-2.5 px-2.5 border border-[#B0BEC5] font-mono tabular-nums">
                    {tr.phone || '—'}
                  </td>
                  <td className="py-2.5 px-2.5 border border-[#B0BEC5] font-mono tabular-nums whitespace-nowrap">
                    {tr.dutyStartDate || '—'}
                  </td>
                  <td className="py-2.5 px-2.5 border border-[#B0BEC5] font-mono tabular-nums whitespace-nowrap">
                    {tr.dutyEndDate || '—'}
                  </td>
                  <td className="py-2.5 px-2.5 border border-[#B0BEC5]" />
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="print-table w-full text-left border-collapse text-xs sm:text-[12px]">
            <thead>
              <tr className="bg-[#E7EFF1]">
                <th className="py-2 px-2 border border-[#B0BEC5] w-9 text-center uppercase font-bold">#</th>
                <th className="py-2 px-2 border border-[#B0BEC5] w-16 text-center uppercase font-bold">
                  {t.teachers.shortCode}
                </th>
                <th className="py-2 px-2 border border-[#B0BEC5] text-center uppercase font-bold">
                  {t.teachers.fullName}
                </th>
                <th className="py-2 px-2 border border-[#B0BEC5] text-center uppercase font-bold">
                  {t.teachers.role}
                </th>
                <th className="py-2 px-2 border border-[#B0BEC5] text-center uppercase font-bold">
                  {t.teachers.employmentType}
                </th>
                <th className="py-2 px-2 border border-[#B0BEC5] text-center uppercase font-bold">
                  {t.common.classLabel}
                </th>
                <th className="py-2 px-2 border border-[#B0BEC5] text-center uppercase font-bold">
                  {t.teachers.phone}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((tr, idx) => (
                <tr key={tr.id} className="print-avoid-break">
                  <td className="py-2 px-2 border border-[#B0BEC5] text-center tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="py-2 px-2 border border-[#B0BEC5] font-mono font-semibold text-[#0F4C5C]">
                    {tr.shortCode}
                  </td>
                  <td className="py-2 px-2 border border-[#B0BEC5] font-medium">{tr.fullName}</td>
                  <td className="py-2 px-2 border border-[#B0BEC5]">
                    {tr.role ? t.roles[tr.role] : '—'}
                  </td>
                  <td className="py-2 px-2 border border-[#B0BEC5]">
                    {tr.employmentType ? t.employmentTypes[tr.employmentType] : '—'}
                  </td>
                  <td className="py-2 px-2 border border-[#B0BEC5]">
                    {tr.assignedClassName || '—'}
                  </td>
                  <td className="py-2 px-2 border border-[#B0BEC5] font-mono tabular-nums">
                    {tr.phone || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Head of School Approval Signature Only */}
        <div className="flex justify-center mt-12 text-xs sm:text-[13px] print-avoid-break">
          <div className="w-full max-w-[260px] text-center">
            <div className="font-bold text-[#111827]">
              {language === 'SW' ? 'Imeidhinishwa na:' : 'Approved by:'}
            </div>
            <div className="mt-12 w-full border-b border-dotted border-[#142024]" />
            <div className="mt-1.5 font-bold uppercase text-[#111827]">
              {language === 'SW' ? 'MKUU WA SHULE' : 'HEAD OF SCHOOL'}
            </div>
            <div className="text-[11px] uppercase text-[#475569]">{schoolNameUpper}</div>
          </div>
        </div>

        {/* Clean Bottom Footer */}
        <div className="mt-10 pt-3 border-t border-[#CBD5E1] text-[10px] text-[#64748B] tracking-wide print-avoid-break">
          {isDuty
            ? language === 'SW'
              ? 'EMA (USSTS) • ORODHA YA WALIMU WA ZAMU • 1/1'
              : 'EMA (USSTS) • TEACHERS ON DUTY ROSTER • 1/1'
            : language === 'SW'
              ? 'EMA (USSTS) • ORODHA YA WALIMU • 1/1'
              : 'EMA (USSTS) • TEACHERS STAFF DIRECTORY • 1/1'}
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-5">
      <div className="no-print space-y-5">
      {/* Top Header + Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          className="inline-flex items-center p-1 rounded-xl bg-[#E7EFF1] border border-[#C7D4D8] self-start"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'directory'}
            onClick={() => setTab('directory')}
            className={`min-h-[36px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'directory'
                ? 'bg-white text-[#0F4C5C] shadow-xs'
                : 'text-[#526369] hover:text-[#142024]'
            }`}
          >
            {t.teachers.tabDirectory} ({teachers.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'duty'}
            onClick={() => setTab('duty')}
            className={`min-h-[36px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'duty'
                ? 'bg-white text-[#0F4C5C] shadow-xs'
                : 'text-[#526369] hover:text-[#142024]'
            }`}
          >
            {t.teachers.tabDutyRoster} ({dutyRosterTeachers.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPdfPreviewMode(tab === 'duty' ? 'duty' : 'directory')}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-[#0F4C5C] bg-white text-[#0F4C5C] text-xs sm:text-sm font-semibold hover:bg-[#CBE7F0]/45 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>
              {tab === 'duty'
                ? language === 'SW'
                  ? 'PDF ya Roster'
                  : 'Roster PDF'
                : language === 'SW'
                  ? 'Pakua PDF'
                  : 'Download PDF'}
            </span>
          </button>
          <button
            type="button"
            onClick={openDutyPicker}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-[#B87014] bg-white text-[#B87014] text-xs sm:text-sm font-semibold hover:bg-[#FDE7C6]/45 cursor-pointer"
          >
            <CalendarRange className="w-4 h-4" />
            <span>{t.teachers.addToDuty}</span>
          </button>
          <button
            type="button"
            onClick={openAddTeacher}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-lg bg-[#0F4C5C] text-white text-xs sm:text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.teachers.addTeacher}</span>
          </button>
        </div>
      </div>

      {tab === 'directory' ? (
        <>
          {/* Filters */}
          <div className="bg-white border border-[#C7D4D8] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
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
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
            >
              <option value="">{t.teachers.filterAllRoles}</option>
              {TEACHER_ROLE_CODES.map((code) => (
                <option key={code} value={code}>
                  {t.roles[code]}
                </option>
              ))}
            </select>

            <select
              value={empFilter}
              onChange={(e) => setEmpFilter(e.target.value)}
              className="min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
            >
              <option value="">{t.teachers.filterAllEmployment}</option>
              <option value="PERMANENT">{t.employmentTypes.PERMANENT}</option>
              <option value="CONTRACT">{t.employmentTypes.CONTRACT}</option>
            </select>
          </div>

          {/* Teachers Directory Table */}
          <div className="bg-white border border-[#C7D4D8] rounded-xl overflow-hidden">
            {teachers.length === 0 ? (
              <div className="py-14 px-6 text-center">
                <div className="w-12 h-12 rounded-xl bg-[#E7EFF1] text-[#0F4C5C] flex items-center justify-center mx-auto mb-3">
                  <UserCheck className="w-6 h-6" />
                </div>
                <h3 className="text-base font-semibold text-[#142024]">{t.teachers.emptyTitle}</h3>
                <p className="text-sm text-[#526369] mt-1">{t.teachers.emptyDesc}</p>
              </div>
            ) : filteredDirectory.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#526369]">{t.common.noResults}</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#E7EFF1] border-b border-[#C7D4D8] text-xs font-semibold text-[#526369]">
                      <th className="py-3 pl-4 pr-3">{t.teachers.shortCode}</th>
                      <th className="py-3 px-3">{t.teachers.fullName}</th>
                      <th className="py-3 px-3">{t.teachers.role}</th>
                      <th className="py-3 px-3">{t.teachers.employmentType}</th>
                      <th className="py-3 px-3">{t.common.classLabel}</th>
                      <th className="py-3 px-3">{t.teachers.phone}</th>
                      <th className="py-3 pl-3 pr-4 text-right">{t.common.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7EFF1] text-sm">
                    {filteredDirectory.map((tr) => (
                      <tr key={tr.id} className="hover:bg-[#F5F8F9]">
                        <td className="py-2.5 pl-4 pr-3 font-mono text-xs font-semibold text-[#0F4C5C] whitespace-nowrap">
                          {tr.shortCode}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className="font-medium text-[#142024]">{tr.fullName}</div>
                          {tr.subjectSummary && (
                            <div className="text-xs text-[#526369]">{tr.subjectSummary}</div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-[#142024] whitespace-nowrap">
                          {tr.role ? t.roles[tr.role] : '—'}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {renderEmploymentBadge(tr.employmentType)}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-[#526369] whitespace-nowrap">
                          {tr.assignedClassName || '—'}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-xs text-[#526369] tabular-nums whitespace-nowrap">
                          {tr.phone || '—'}
                        </td>
                        <td className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditTeacher(tr)}
                              aria-label={t.common.edit}
                              className="min-w-[34px] min-h-[34px] rounded-lg inline-flex items-center justify-center text-[#0F4C5C] hover:bg-[#CBE7F0]/50 cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(tr)}
                              aria-label={t.common.delete}
                              className="min-w-[34px] min-h-[34px] rounded-lg inline-flex items-center justify-center text-[#9E2A2B] hover:bg-[#FCDAD9]/60 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        /* Duty Roster Tab */
        <section className="bg-white border border-[#C7D4D8] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E7EFF1] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#142024]">{t.teachers.dutyTitle}</h2>
              <p className="text-xs text-[#526369] mt-0.5">{t.teachers.dutySubtitle}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setPdfPreviewMode('duty')}
                className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 rounded-lg border border-[#0F4C5C] bg-white text-[#0F4C5C] text-xs font-semibold hover:bg-[#CBE7F0]/45 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>{language === 'SW' ? 'Pakua PDF ya Roster' : 'Download Roster PDF'}</span>
              </button>
              <button
                type="button"
                onClick={openDutyPicker}
                className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 rounded-lg bg-[#B87014] text-white text-xs font-semibold hover:bg-[#965A0E] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t.teachers.addToDuty}</span>
              </button>
            </div>
          </div>

          {dutyRosterTeachers.length === 0 ? (
            <div className="py-12 px-6 text-center">
              <div className="w-12 h-12 rounded-xl bg-[#FDE7C6] text-[#B87014] flex items-center justify-center mx-auto mb-3">
                <CalendarRange className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-[#142024]">{t.teachers.dutyEmptyTitle}</h3>
              <p className="text-sm text-[#526369] mt-1">{t.teachers.dutyEmptyDesc}</p>
            </div>
          ) : (
            <div className="divide-y divide-[#E7EFF1]">
              {dutyRosterTeachers.map((tr) => (
                <div
                  key={tr.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F5F8F9]"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#0F4C5C]">
                        {tr.shortCode}
                      </span>
                      <span className="text-sm font-semibold text-[#142024]">{tr.fullName}</span>
                      {renderEmploymentBadge(tr.employmentType)}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#526369] tabular-nums">
                      <span>
                        {t.teachers.dutyStartDate}:{' '}
                        <strong className="font-mono text-[#142024]">{tr.dutyStartDate || '—'}</strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {t.teachers.dutyEndDate}:{' '}
                        <strong className="font-mono text-[#142024]">{tr.dutyEndDate || '—'}</strong>
                      </span>
                      {tr.phone && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{tr.phone}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditTeacher(tr)}
                      className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-xs font-medium text-[#0F4C5C] hover:bg-[#CBE7F0]/40 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{t.common.edit}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRemoveDutyTarget(tr)}
                      className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-xs font-medium text-[#9E2A2B] hover:bg-[#FCDAD9]/60 cursor-pointer"
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                      <span>{t.teachers.removeFromDuty}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Add / Edit Teacher Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? t.teachers.editTeacher : t.teachers.addTeacher}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[40px] px-4 rounded-lg border border-[#C7D4D8] bg-white text-sm font-medium cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              form="teacher-form"
              disabled={saving}
              className="min-h-[40px] px-5 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer disabled:opacity-60"
            >
              {saving ? t.common.saving : t.common.save}
            </button>
          </>
        }
      >
        <form id="teacher-form" onSubmit={handleSaveTeacher} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.teachers.fullName} *
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                maxLength={FIELD_LIMITS.teacherFullName}
                required
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.teachers.shortCode} *
              </label>
              <input
                type="text"
                value={shortCode}
                onChange={(e) => setShortCode(e.target.value)}
                maxLength={FIELD_LIMITS.teacherShortCode}
                required
                placeholder="JSM"
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm uppercase font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.teachers.phone}
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={FIELD_LIMITS.phone}
                placeholder="07XXXXXXXX"
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.teachers.employmentType} *
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['PERMANENT', 'CONTRACT'] as EmploymentType[]).map((emp) => (
                  <button
                    key={emp}
                    type="button"
                    onClick={() => setEmploymentType(emp)}
                    className={`min-h-[40px] rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      employmentType === emp
                        ? emp === 'PERMANENT'
                          ? 'bg-[#0F4C5C] border-[#0F4C5C] text-white'
                          : 'bg-[#B87014] border-[#B87014] text-white'
                        : 'bg-white border-[#C7D4D8] text-[#142024] hover:bg-[#E7EFF1]'
                    }`}
                  >
                    {t.employmentTypes[emp]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {t.teachers.subjectSummary}
            </label>
            <input
              type="text"
              value={subjectSummary}
              onChange={(e) => setSubjectSummary(e.target.value)}
              maxLength={FIELD_LIMITS.subjectSummary}
              placeholder={t.teachers.subjectSummaryPlaceholder}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.teachers.role} *
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as TeacherRole)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
              >
                {TEACHER_ROLE_CODES.map((code) => (
                  <option key={code} value={code}>
                    {t.roles[code]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.teachers.assignedClass}
              </label>
              <select
                value={assignedClassId}
                onChange={(e) => setAssignedClassId(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
              >
                <option value="">{t.teachers.noClassAssigned}</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}{c.stream ? ` ${c.stream}` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.teachers.dutyStartDate}
              </label>
              <input
                type="date"
                value={dutyStartDate}
                onChange={(e) => setDutyStartDate(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.teachers.dutyEndDate}
              </label>
              <input
                type="date"
                value={dutyEndDate}
                onChange={(e) => setDutyEndDate(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm font-mono"
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Duty Roster Picker Modal (STRICTLY eligible non-duty registered teachers) */}
      <Modal
        open={dutyPickerOpen}
        onClose={() => setDutyPickerOpen(false)}
        title={t.teachers.pickTeacherTitle}
        subtitle={t.teachers.pickTeacherSubtitle}
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDutyPickerOpen(false)}
              className="min-h-[40px] px-4 rounded-lg border border-[#C7D4D8] bg-white text-sm font-medium cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              form="duty-picker-form"
              disabled={assigningDuty || eligibleForDuty.length === 0 || !pickedTeacherId}
              className="min-h-[40px] px-5 rounded-lg bg-[#B87014] text-white text-sm font-semibold hover:bg-[#965A0E] cursor-pointer disabled:opacity-50"
            >
              {assigningDuty ? t.common.saving : t.teachers.addToDuty}
            </button>
          </>
        }
      >
        {eligibleForDuty.length === 0 ? (
          <div className="p-4 rounded-lg bg-[#F5F8F9] border border-[#E7EFF1] text-sm text-[#526369] text-center">
            {t.teachers.noAvailableTeachers}
          </div>
        ) : (
          <form id="duty-picker-form" onSubmit={handleAssignDuty} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.teachers.selectTeacher} *
              </label>
              <select
                value={pickedTeacherId}
                onChange={(e) => setPickedTeacherId(e.target.value)}
                required
                className="w-full min-h-[42px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
              >
                {eligibleForDuty.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.shortCode} — {tr.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.teachers.dutyStartDate}
              </label>
              <input
                type="date"
                value={pickerStartDate}
                onChange={(e) => setPickerStartDate(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.teachers.dutyEndDate}
              </label>
              <input
                type="date"
                value={pickerEndDate}
                onChange={(e) => setPickerEndDate(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm font-mono"
              />
            </div>
          </form>
        )}
      </Modal>

      {/* Remove from Duty Confirm (does NOT delete teacher!) */}
      <ConfirmDialog
        open={!!removeDutyTarget}
        onClose={() => setRemoveDutyTarget(null)}
        onConfirm={handleConfirmRemoveDuty}
        title={t.teachers.removeFromDuty}
        message={`${removeDutyTarget?.fullName || ''}: ${t.teachers.removeFromDutyConfirm}`}
        confirmLabel={t.teachers.removeFromDuty}
        tone="secondary"
        loading={busy}
      />

      {/* Delete Teacher Confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        message={`${t.teachers.deleteConfirm} (${deleteTarget?.fullName || ''})`}
        confirmLabel={t.common.delete}
        loading={busy}
      />
      </div>

      {/* PDF Preview Modal (screen only; print uses .print-only below) */}
      <Modal
        open={!!pdfPreviewMode}
        onClose={() => setPdfPreviewMode(null)}
        title={
          pdfPreviewMode === 'duty'
            ? language === 'SW'
              ? 'Hakiki PDF — Orodha ya Walimu wa Zamu'
              : 'PDF Preview — Teachers on Duty Roster'
            : language === 'SW'
              ? 'Hakiki PDF — Orodha ya Walimu'
              : 'PDF Preview — Teachers Directory'
        }
        size="xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setPdfPreviewMode(null)}
              className="min-h-[40px] px-4 rounded-lg border border-[#C7D4D8] bg-white text-sm font-medium cursor-pointer"
            >
              {t.common.close}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 min-h-[40px] px-5 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{language === 'SW' ? 'Pakua / Chapisha PDF' : 'Save / Print PDF'}</span>
            </button>
          </>
        }
      >
        {pdfPreviewMode && (
          <div className="border border-[#C7D4D8] rounded-lg overflow-hidden bg-white">
            {renderPdfSheet(pdfPreviewMode)}
          </div>
        )}
      </Modal>

      {/* Pure White Printable A4 Output */}
      <div className="print-only print-sheet">
        {renderPdfSheet(pdfPreviewMode || (tab === 'duty' ? 'duty' : 'directory'))}
      </div>
    </div>
  );
};
