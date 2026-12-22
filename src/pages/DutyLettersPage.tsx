import React, { useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  Printer,
  ChevronDown,
  ChevronUp,
  Search,
  FileSignature,
  ShieldAlert,
  CheckCircle2,
  Send,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { PHASE_C_TRANSLATIONS } from '../i18n/phaseCTranslations';
import {
  createDutyLetter,
  updateDutyLetter,
  updateDutyLetterStatus,
  deleteDutyLetter,
  batchDeleteDutyLetters,
  updatePaidRoleCodes,
  updateSelectedExamBudgetId,
} from '../lib/firestoreService';
import {
  defaultDutiesForRole,
  formatLocalizedDate,
  formatTzs,
  generateDefaultRefNo,
  getEffectivePaidRoleCodes,
  isExamSecurityRole,
  resolveRelevantBudget,
  resolveSinglePersonEntitlement,
} from '../lib/budgetUtils';
import { resolveSchoolLogoSrc } from '../lib/imageUtils';
import {
  FIELD_LIMITS,
  TEACHER_ROLE_CODES,
  type DutyLetter,
  type DutyLetterStatus,
  type TeacherRole,
} from '../types/models';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';

export const DutyLettersPage: React.FC = () => {
  const { user, profile, language, teachers, examBudgets, dutyLetters, t, notify } = useApp();
  const pt = PHASE_C_TRANSLATIONS[language].dutyLetters;

  // Filters & selection
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Collapsible Payment Setting per Role card
  const [settingsOpen, setSettingsOpen] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  // Create / Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLetter, setEditingLetter] = useState<DutyLetter | null>(null);
  const [teacherId, setTeacherId] = useState('');
  const [teacherName, setTeacherName] = useState('');
  const [teacherPhone, setTeacherPhone] = useState('');
  const [role, setRole] = useState<TeacherRole>('EXAM_INVIGILATOR');
  const [referenceNo, setReferenceNo] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [termOrPeriod, setTermOrPeriod] = useState('');
  const [dutiesText, setDutiesText] = useState('');
  const [signedByTitle, setSignedByTitle] = useState(pt.defaultSignedByTitle);
  const [signedByName, setSignedByName] = useState('');
  const [status, setStatus] = useState<DutyLetterStatus>('DRAFT');
  const [saving, setSaving] = useState(false);

  // Preview & Delete
  const [previewLetter, setPreviewLetter] = useState<DutyLetter | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DutyLetter | null>(null);
  const [batchDeleteOpen, setBatchDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const paidRoleCodes = useMemo(() => getEffectivePaidRoleCodes(profile), [profile]);
  const selectedBudgetId = profile?.selectedExamBudgetId || '';
  const relevantBudget = useMemo(
    () => resolveRelevantBudget(examBudgets, selectedBudgetId),
    [examBudgets, selectedBudgetId]
  );

  const filteredLetters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dutyLetters.filter((l) => {
      if (roleFilter !== 'ALL' && l.role !== roleFilter) return false;
      if (!q) return true;
      const roleLabel = t.roles[l.role]?.toLowerCase() || '';
      return (
        l.teacherName.toLowerCase().includes(q) ||
        (l.referenceNo || '').toLowerCase().includes(q) ||
        roleLabel.includes(q)
      );
    });
  }, [dutyLetters, roleFilter, search, t.roles]);

  const handleToggleRolePaid = async (roleCode: TeacherRole) => {
    if (!user?.uid) return;
    const next = new Set(paidRoleCodes);
    if (next.has(roleCode)) next.delete(roleCode);
    else next.add(roleCode);

    setSavingSettings(true);
    try {
      await updatePaidRoleCodes(user.uid, Array.from(next));
      notify(pt.settingsSaved);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleChangeSelectedBudget = async (nextBudgetId: string) => {
    if (!user?.uid) return;
    setSavingSettings(true);
    try {
      await updateSelectedExamBudgetId(user.uid, nextBudgetId);
      notify(pt.settingsSaved);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const openNewModal = () => {
    const firstTeacher = teachers[0];
    const defaultRole: TeacherRole = 'EXAM_INVIGILATOR';
    const year = profile?.academicYear || new Date().getFullYear();
    setEditingLetter(null);
    setTeacherId(firstTeacher?.id || '');
    setTeacherName(firstTeacher?.fullName || '');
    setTeacherPhone(firstTeacher?.phone || '');
    setRole(defaultRole);
    setReferenceNo(generateDefaultRefNo(defaultRole, year, language));
    setEffectiveDate(new Date().toISOString().slice(0, 10));
    setTermOrPeriod(`${t.terms[profile?.currentTerm || 'TERM_1']} ${year}`);
    setDutiesText(defaultDutiesForRole(defaultRole, language));
    setSignedByTitle(pt.defaultSignedByTitle);
    setSignedByName('');
    setStatus('DRAFT');
    setModalOpen(true);
  };

  const openEditModal = (letter: DutyLetter) => {
    setEditingLetter(letter);
    setTeacherId(letter.teacherId || '');
    setTeacherName(letter.teacherName);
    setTeacherPhone(letter.teacherPhone || '');
    setRole(letter.role);
    setReferenceNo(letter.referenceNo || '');
    setEffectiveDate(letter.effectiveDate);
    setTermOrPeriod(letter.termOrPeriod || '');
    setDutiesText(letter.dutiesText);
    setSignedByTitle(letter.signedByTitle || pt.defaultSignedByTitle);
    setSignedByName(letter.signedByName || '');
    setStatus(letter.status);
    setModalOpen(true);
  };

  const handleSaveLetter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    if (!teacherName.trim()) {
      notify(pt.validationTeacher, 'error');
      return;
    }
    if (!dutiesText.trim()) {
      notify(pt.validationDuties, 'error');
      return;
    }
    if (!effectiveDate.trim()) {
      notify(pt.validationDate, 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        teacherId: teacherId || undefined,
        teacherName,
        teacherPhone: teacherPhone || undefined,
        role,
        referenceNo: referenceNo || undefined,
        effectiveDate,
        termOrPeriod: termOrPeriod || undefined,
        dutiesText,
        signedByTitle: signedByTitle || pt.defaultSignedByTitle,
        signedByName: signedByName || undefined,
        status,
      };
      if (editingLetter) {
        await updateDutyLetter(user.uid, editingLetter.id, payload);
        notify(t.common.updatedSuccess);
      } else {
        await createDutyLetter(user.uid, payload);
        notify(t.common.createdSuccess);
      }
      setModalOpen(false);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (letter: DutyLetter) => {
    if (!user?.uid) return;
    try {
      const next: DutyLetterStatus = letter.status === 'ISSUED' ? 'DRAFT' : 'ISSUED';
      await updateDutyLetterStatus(user.uid, letter.id, next);
      notify(t.common.updatedSuccess);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!user?.uid || !deleteTarget) return;
    setDeleting(true);
    try {
      await deleteDutyLetter(user.uid, deleteTarget.id);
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
      await batchDeleteDutyLetters(user.uid, selectedIds);
      setSelectedIds([]);
      setBatchDeleteOpen(false);
      notify(pt.batchDeletedSuccess);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredLetters.length && filteredLetters.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredLetters.map((l) => l.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const logoSrc = resolveSchoolLogoSrc(profile?.schoolLogoBase64);
  const schoolNameUpper = (profile?.schoolName || t.dashboard.defaultSchoolName).toUpperCase();

  /**
   * Renders the pure white formal A4 Duty Letter strictly in the active app language.
   * CRITICAL RULES:
   * - Never includes a budget table or breakdown.
   * - When role switch is ON (Paid), renders ONLY a prose payment statement for the single person's entitlement.
   * - When role switch is OFF (Unpaid), completely omits all payment wording.
   * - For EXAM_SUPERVISOR & EXAM_INVIGILATOR, ALWAYS includes the mandatory mobile phone surrender directive.
   */
  const renderLetterDocument = (letter: DutyLetter) => {
    const isPaid = paidRoleCodes.has(letter.role);
    const entitlement = isPaid
      ? resolveSinglePersonEntitlement(letter.role, relevantBudget, letter.teacherId, letter.teacherName)
      : null;
    const roleLabel = t.roles[letter.role];
    const showSecurityDirective = isExamSecurityRole(letter.role);
    const localizedDate = formatLocalizedDate(letter.effectiveDate, language);
    const signerTitleDisplay =
      letter.signedByTitle?.trim() || pt.defaultSignedByTitle;

    return (
      <article className="bg-white text-[#142024] font-serif leading-relaxed p-6 sm:p-10 print:p-4 max-w-[780px] mx-auto print:max-w-none">
        {/* Clean White School Header */}
        <div className="text-center border-b-2 border-[#142024] pb-4 mb-6">
          <div className="flex items-center justify-center gap-4">
            <img
              src={logoSrc}
              alt={schoolNameUpper}
              referrerPolicy="no-referrer"
              className="w-16 h-16 object-contain shrink-0"
            />
            <div className="text-left">
              <div className="text-lg font-bold uppercase tracking-tight text-[#142024]">
                {schoolNameUpper}
              </div>
              <div className="text-xs text-[#334155]">
                {t.levels[profile?.schoolLevel || 'O_LEVEL']}
                {profile?.region ? ` · ${profile.region}` : ''}
                {profile?.academicYear ? ` · ${profile.academicYear}` : ''}
              </div>
            </div>
          </div>
        </div>

        {/* Ref & Date */}
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm mb-6">
          <div>
            <strong>{pt.letterRefPrefix}:</strong>{' '}
            <span className="font-mono">{letter.referenceNo || '—'}</span>
          </div>
          <div>
            <strong>{pt.letterDatePrefix}</strong> {localizedDate}
          </div>
        </div>

        {/* Recipient */}
        <div className="text-sm mb-5 space-y-0.5">
          <div>
            <strong>{pt.letterToPrefix}</strong> {letter.teacherName}
          </div>
          {letter.teacherPhone && (
            <div className="text-xs text-[#334155] font-mono">{letter.teacherPhone}</div>
          )}
        </div>

        {/* Greeting */}
        <div className="text-sm mb-4">
          {pt.letterDearPrefix} <strong>{letter.teacherName}</strong>,
        </div>

        {/* Subject Line */}
        <div className="text-sm font-bold underline uppercase tracking-wide mb-5">
          {pt.letterSubjectPrefix} {roleLabel.toUpperCase()}
        </div>

        {/* Opening */}
        <p className="text-sm text-justify mb-4">
          {pt.letterOpening.replace('{ROLE}', roleLabel)}
        </p>

        {/* Effective Date / Period */}
        <div className="text-sm mb-5 space-y-1">
          <div>
            <strong>{pt.letterEffectiveLabel}:</strong> {localizedDate}
          </div>
          {letter.termOrPeriod && (
            <div>
              <strong>{pt.letterPeriodLabel}:</strong> {letter.termOrPeriod}
            </div>
          )}
        </div>

        {/* Duties */}
        <div className="mb-5">
          <h4 className="text-sm font-bold mb-1.5">{pt.letterDutiesHeading}:</h4>
          <p className="text-sm whitespace-pre-line text-justify">{letter.dutiesText}</p>
        </div>

        {/* Mandatory Security Directive for EXAM_SUPERVISOR & EXAM_INVIGILATOR */}
        {showSecurityDirective && (
          <div className="my-5 p-4 border-2 border-[#142024] bg-white print-avoid-break">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide mb-1.5">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{pt.letterPhoneDirectiveTitle}</span>
            </div>
            <p className="text-sm text-justify leading-relaxed">{pt.letterPhoneDirectiveBody}</p>
          </div>
        )}

        {/* Prose-only Payment Statement (ONLY when role toggle is ON; NEVER a table!) */}
        {isPaid && (
          <div className="my-5 print-avoid-break">
            <h4 className="text-sm font-bold mb-1">{pt.letterPaymentHeading}:</h4>
            <p className="text-sm text-justify">
              {entitlement
                ? pt.letterPaymentBody
                    .replace('{BUDGET}', entitlement.budgetTitle)
                    .replace('{AMOUNT}', formatTzs(entitlement.amount))
                : pt.letterPaymentBodyNoBudget}
            </p>
          </div>
        )}

        {/* Closing */}
        <p className="text-sm text-justify mt-5 mb-10">{pt.letterClosingPara}</p>

        {/* Signature */}
        <div className="text-sm print-avoid-break">
          <div>{pt.letterSignOff}</div>
          <div className="mt-12 w-56 border-b border-[#142024]" />
          <div className="mt-1.5 font-bold">
            {letter.signedByName?.trim() || '________________________'}
          </div>
          <div className="text-xs font-semibold uppercase tracking-wide">{signerTitleDisplay}</div>
        </div>

        {/* CC */}
        <div className="mt-8 pt-4 border-t border-[#CBD5E1] text-xs text-[#334155] print-avoid-break">
          <div className="font-bold mb-1">{pt.letterCopiedTo}</div>
          <ul className="list-disc list-inside space-y-0.5">
            <li>{pt.copyAcademicOffice}</li>
            <li>{pt.copyStaffFile}</li>
          </ul>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-5">
      {/* Main Screen UI (hidden when printing a previewed letter) */}
      <div className="no-print space-y-5">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-[#526369]">{pt.subtitle}</p>
          <div className="flex flex-wrap items-center gap-2">
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setBatchDeleteOpen(true)}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg bg-[#9E2A2B] text-white text-xs sm:text-sm font-semibold hover:bg-[#7D2021] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>
                  {pt.batchDelete} ({selectedIds.length})
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={openNewModal}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg bg-[#0F4C5C] text-white text-xs sm:text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{pt.newLetter}</span>
            </button>
          </div>
        </div>

        {/* Collapsible Payment Setting per Role Card */}
        <section className="bg-white border border-[#C7D4D8] rounded-xl overflow-hidden">
          <button
            type="button"
            onClick={() => setSettingsOpen((o) => !o)}
            className="w-full px-5 py-3.5 flex items-center justify-between gap-3 bg-[#F5F8F9] hover:bg-[#E7EFF1]/70 transition-colors cursor-pointer text-left"
          >
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-[#142024]">
                {pt.rolePaySettingsTitle}
              </h2>
              <p className="text-xs text-[#526369] mt-0.5">{pt.rolePaySettingsDesc}</p>
            </div>
            {settingsOpen ? (
              <ChevronUp className="w-5 h-5 text-[#526369] shrink-0" />
            ) : (
              <ChevronDown className="w-5 h-5 text-[#526369] shrink-0" />
            )}
          </button>

          {settingsOpen && (
            <div className="p-5 space-y-4 border-t border-[#E7EFF1]">
              {/* Relevant Exam Budget Selector */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                <label className="text-xs font-semibold text-[#142024] shrink-0">
                  {pt.relevantBudgetLabel}:
                </label>
                <select
                  value={selectedBudgetId}
                  disabled={savingSettings}
                  onChange={(e) => handleChangeSelectedBudget(e.target.value)}
                  className="min-h-[38px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm min-w-[260px]"
                >
                  <option value="">{pt.autoLatestBudget}</option>
                  {examBudgets.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.examTitle} ({b.className}) — {formatTzs(b.grandTotal)}
                    </option>
                  ))}
                </select>
                {relevantBudget && (
                  <span className="text-xs text-[#526369]">
                    → <strong className="text-[#0F4C5C]">{relevantBudget.examTitle}</strong>
                  </span>
                )}
              </div>

              {/* 14 Role Paid/Unpaid Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {TEACHER_ROLE_CODES.map((roleCode) => {
                  const isOn = paidRoleCodes.has(roleCode);
                  const sampleRate = resolveSinglePersonEntitlement(roleCode, relevantBudget);
                  return (
                    <div
                      key={roleCode}
                      className={`p-3 rounded-lg border flex items-center justify-between gap-3 transition-colors ${
                        isOn
                          ? 'bg-[#CBE7F0]/30 border-[#0F4C5C]/30'
                          : 'bg-[#F5F8F9]/60 border-[#E7EFF1]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#142024] truncate">
                          {t.roles[roleCode]}
                        </div>
                        <div className="text-[11px] font-mono text-[#526369] mt-0.5 truncate">
                          {sampleRate
                            ? `${pt.rateLabel}: ${formatTzs(sampleRate.amount)}`
                            : isOn
                              ? pt.noRateFound
                              : pt.unpaidLabel}
                        </div>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={isOn}
                        disabled={savingSettings}
                        onClick={() => handleToggleRolePaid(roleCode)}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                          isOn ? 'bg-[#0F4C5C]' : 'bg-[#C7D4D8]'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            isOn ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Search & Role Filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#526369] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={pt.searchPlaceholder}
              className="w-full min-h-[40px] pl-9 pr-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm min-w-[200px]"
          >
            <option value="ALL">{pt.filterAllRoles}</option>
            {TEACHER_ROLE_CODES.map((code) => (
              <option key={code} value={code}>
                {t.roles[code]}
              </option>
            ))}
          </select>
        </div>

        {/* Table of Duty Letters */}
        {filteredLetters.length === 0 ? (
          <div className="bg-white border border-dashed border-[#C7D4D8] rounded-xl p-10 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#CBE7F0] text-[#0F4C5C] flex items-center justify-center mx-auto mb-3">
              <FileSignature className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-[#142024]">{pt.emptyTitle}</h3>
            <p className="text-sm text-[#526369] mt-1">{pt.emptyDesc}</p>
            <button
              type="button"
              onClick={openNewModal}
              className="mt-4 inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{pt.newLetter}</span>
            </button>
          </div>
        ) : (
          <div className="bg-white border border-[#C7D4D8] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-[#E7EFF1]/80 border-b border-[#C7D4D8] text-left text-xs font-semibold text-[#526369]">
                    <th className="px-3 py-3 w-10">
                      <input
                        type="checkbox"
                        checked={
                          selectedIds.length === filteredLetters.length && filteredLetters.length > 0
                        }
                        onChange={toggleSelectAll}
                        aria-label={t.common.selectAll}
                      />
                    </th>
                    <th className="px-3 py-3">{pt.colTeacher}</th>
                    <th className="px-3 py-3">{pt.colRole}</th>
                    <th className="px-3 py-3">{pt.colDate}</th>
                    <th className="px-3 py-3">{pt.colPayment}</th>
                    <th className="px-3 py-3">{pt.colStatus}</th>
                    <th className="px-3 py-3 text-right">{pt.colActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7EFF1]">
                  {filteredLetters.map((letter) => {
                    const isPaid = paidRoleCodes.has(letter.role);
                    const isSelected = selectedIds.includes(letter.id);
                    const isIssued = letter.status === 'ISSUED';
                    return (
                      <tr key={letter.id} className="hover:bg-[#F5F8F9]">
                        <td className="px-3 py-3">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectOne(letter.id)}
                          />
                        </td>
                        <td className="px-3 py-3">
                          <div className="font-semibold text-[#142024]">{letter.teacherName}</div>
                          <div className="text-xs text-[#526369] font-mono">
                            {letter.referenceNo || letter.teacherPhone || '—'}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-xs sm:text-sm text-[#142024]">
                          {t.roles[letter.role]}
                        </td>
                        <td className="px-3 py-3 text-xs font-mono text-[#526369] whitespace-nowrap">
                          {letter.effectiveDate}
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <span
                            className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded ${
                              isPaid
                                ? 'bg-[#CBE7F0] text-[#0F4C5C]'
                                : 'bg-[#E7EFF1] text-[#526369]'
                            }`}
                          >
                            {isPaid ? pt.paidLabel : pt.unpaidLabel}
                          </span>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(letter)}
                            title={isIssued ? pt.markDraft : pt.markIssued}
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded cursor-pointer ${
                              isIssued
                                ? 'bg-[#CBE7F0] text-[#0F4C5C]'
                                : 'bg-[#FDE7C6] text-[#B87014]'
                            }`}
                          >
                            {isIssued ? <CheckCircle2 className="w-3 h-3" /> : <Send className="w-3 h-3" />}
                            <span>{pt.statusLabels[letter.status]}</span>
                          </button>
                        </td>
                        <td className="px-3 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setPreviewLetter(letter)}
                              aria-label={pt.preview}
                              title={pt.preview}
                              className="p-2 rounded-lg text-[#0F4C5C] hover:bg-[#CBE7F0]/60 cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(letter)}
                              aria-label={t.common.edit}
                              title={t.common.edit}
                              className="p-2 rounded-lg text-[#0F4C5C] hover:bg-[#CBE7F0]/60 cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(letter)}
                              aria-label={t.common.delete}
                              title={t.common.delete}
                              className="p-2 rounded-lg text-[#9E2A2B] hover:bg-[#FCDAD9]/60 cursor-pointer"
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
          </div>
        )}
      </div>

      {/* Create / Edit Duty Letter Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingLetter ? pt.editLetter : pt.newLetter}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[40px] px-4 rounded-lg border border-[#C7D4D8] bg-white text-sm font-medium text-[#142024] hover:bg-[#E7EFF1] cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              form="duty-letter-form"
              disabled={saving}
              className="min-h-[40px] px-5 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] disabled:opacity-60 cursor-pointer"
            >
              {saving ? t.common.saving : t.common.save}
            </button>
          </>
        }
      >
        <form id="duty-letter-form" onSubmit={handleSaveLetter} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {pt.teacherSelect}
              </label>
              <select
                value={teacherId}
                onChange={(e) => {
                  const id = e.target.value;
                  setTeacherId(id);
                  const found = teachers.find((x) => x.id === id);
                  if (found) {
                    setTeacherName(found.fullName);
                    setTeacherPhone(found.phone || '');
                  }
                }}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
              >
                <option value="">{pt.manualTeacher}</option>
                {teachers.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.fullName} ({tr.shortCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {pt.teacherName} *
              </label>
              <input
                type="text"
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                maxLength={FIELD_LIMITS.teacherFullName}
                required
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {pt.teacherPhone}
              </label>
              <input
                type="text"
                value={teacherPhone}
                onChange={(e) => setTeacherPhone(e.target.value)}
                maxLength={FIELD_LIMITS.phone}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {pt.roleLabel} *
              </label>
              <select
                value={role}
                onChange={(e) => {
                  const nextRole = e.target.value as TeacherRole;
                  setRole(nextRole);
                  if (!editingLetter) {
                    setDutiesText(defaultDutiesForRole(nextRole, language));
                    setReferenceNo(
                      generateDefaultRefNo(
                        nextRole,
                        profile?.academicYear || new Date().getFullYear(),
                        language
                      )
                    );
                  }
                }}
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
                {pt.referenceNo}
              </label>
              <input
                type="text"
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
                maxLength={FIELD_LIMITS.referenceNo}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {pt.effectiveDate} *
              </label>
              <input
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                required
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {pt.termOrPeriod}
              </label>
              <input
                type="text"
                value={termOrPeriod}
                onChange={(e) => setTermOrPeriod(e.target.value)}
                maxLength={FIELD_LIMITS.termOrPeriod}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {pt.statusLabel}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DutyLetterStatus)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
              >
                <option value="DRAFT">{pt.statusLabels.DRAFT}</option>
                <option value="ISSUED">{pt.statusLabels.ISSUED}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {pt.signedByTitle}
              </label>
              <input
                type="text"
                value={signedByTitle}
                onChange={(e) => setSignedByTitle(e.target.value)}
                maxLength={FIELD_LIMITS.signedByTitle}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {pt.signedByName}
              </label>
              <input
                type="text"
                value={signedByName}
                onChange={(e) => setSignedByName(e.target.value)}
                maxLength={FIELD_LIMITS.signedByName}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-[#526369]">{pt.dutiesText} *</label>
              <button
                type="button"
                onClick={() => setDutiesText(defaultDutiesForRole(role, language))}
                className="text-xs font-semibold text-[#0F4C5C] hover:underline cursor-pointer"
              >
                {pt.loadDefaultDuties}
              </button>
            </div>
            <textarea
              value={dutiesText}
              onChange={(e) => setDutiesText(e.target.value)}
              maxLength={FIELD_LIMITS.dutiesText}
              rows={5}
              required
              className="w-full px-3 py-2.5 rounded-lg border border-[#C7D4D8] text-sm leading-relaxed"
            />
          </div>
        </form>
      </Modal>

      {/* Preview Modal (screen only; print uses clean .print-only container below) */}
      <Modal
        open={!!previewLetter}
        onClose={() => setPreviewLetter(null)}
        title={pt.preview}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setPreviewLetter(null)}
              className="min-h-[40px] px-4 rounded-lg border border-[#C7D4D8] bg-white text-sm font-medium text-[#142024] hover:bg-[#E7EFF1] cursor-pointer"
            >
              {t.common.close}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 min-h-[40px] px-5 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{pt.printLetter}</span>
            </button>
          </>
        }
      >
        {previewLetter && (
          <div className="border border-[#E7EFF1] rounded-lg overflow-hidden">
            {renderLetterDocument(previewLetter)}
          </div>
        )}
      </Modal>

      {/* Print-only Clean White A4 Sheet */}
      {previewLetter && (
        <div className="print-only print-sheet">{renderLetterDocument(previewLetter)}</div>
      )}

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        title={t.common.confirmDeleteTitle}
        message={pt.deleteConfirm}
        confirmLabel={t.common.delete}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={batchDeleteOpen}
        title={t.common.confirmDeleteTitle}
        message={pt.batchDeleteConfirm}
        confirmLabel={t.common.delete}
        loading={deleting}
        onConfirm={handleConfirmBatchDelete}
        onClose={() => setBatchDeleteOpen(false)}
      />
    </div>
  );
};
