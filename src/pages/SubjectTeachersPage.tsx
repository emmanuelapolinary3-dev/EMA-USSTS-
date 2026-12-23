import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, GraduationCap } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { createTeacher, updateTeacher } from '../lib/firestoreService';
import {
  FIELD_LIMITS,
  type EmploymentType,
  type Teacher,
} from '../types/models';
import { Modal } from '../components/Modal';

export const SubjectTeachersPage: React.FC = () => {
  const { schoolId, teachers, t, notify } = useApp();

  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [fullName, setFullName] = useState('');
  const [shortCode, setShortCode] = useState('');
  const [subjectSummary, setSubjectSummary] = useState('');
  const [phone, setPhone] = useState('');
  const [employmentType, setEmploymentType] = useState<EmploymentType>('PERMANENT');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teachers.filter((tr) => {
      if (!q) return true;
      return `${tr.fullName} ${tr.shortCode} ${tr.subjectSummary || ''} ${tr.phone || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [teachers, search]);

  const openAdd = () => {
    setEditing(null);
    setFullName('');
    setShortCode('');
    setSubjectSummary('');
    setPhone('');
    setEmploymentType('PERMANENT');
    setFormOpen(true);
  };

  const openEdit = (tr: Teacher) => {
    setEditing(tr);
    setFullName(tr.fullName);
    setShortCode(tr.shortCode);
    setSubjectSummary(tr.subjectSummary || '');
    setPhone(tr.phone || '');
    setEmploymentType(tr.employmentType || 'PERMANENT');
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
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

    setSaving(true);
    try {
      if (editing) {
        // CRITICAL: Preserve existing role, employmentType (or edited), class assignment, and duty dates
        await updateTeacher(schoolId, editing.id, {
          fullName: fullName.trim(),
          shortCode: shortCode.trim().toUpperCase(),
          subjectSummary: subjectSummary.trim() || undefined,
          phone: phone.trim() || undefined,
          role: editing.role || 'SUBJECT_TEACHER',
          employmentType: editing.employmentType || employmentType,
          assignedClassId: editing.assignedClassId,
          assignedClassName: editing.assignedClassName,
          dutyStartDate: editing.dutyStartDate,
          dutyEndDate: editing.dutyEndDate,
        });
        notify(t.common.updatedSuccess);
      } else {
        await createTeacher(schoolId, {
          fullName: fullName.trim(),
          shortCode: shortCode.trim().toUpperCase(),
          subjectSummary: subjectSummary.trim() || undefined,
          phone: phone.trim() || undefined,
          role: 'SUBJECT_TEACHER',
          employmentType,
        });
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

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm text-[#526369]">{t.subjectTeachers.subtitle}</p>
          <p className="text-xs text-[#0F4C5C] mt-0.5">{t.subjectTeachers.preserveNote}</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{t.subjectTeachers.addTeacher}</span>
        </button>
      </div>

      {/* Search */}
      <div className="bg-white border border-[#C7D4D8] rounded-xl p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#526369] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.common.search}
            className="w-full min-h-[40px] pl-9 pr-3 rounded-lg border border-[#C7D4D8] bg-[#F5F8F9] text-sm focus:bg-white focus:border-[#0F4C5C]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#C7D4D8] rounded-xl overflow-hidden">
        {teachers.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#E7EFF1] text-[#0F4C5C] flex items-center justify-center mx-auto mb-3">
              <GraduationCap className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-[#142024]">{t.subjectTeachers.emptyTitle}</h3>
            <p className="text-sm text-[#526369] mt-1">{t.subjectTeachers.emptyDesc}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#526369]">{t.common.noResults}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#E7EFF1] border-b border-[#C7D4D8] text-xs font-semibold text-[#526369]">
                  <th className="py-3 pl-4 pr-3">{t.subjectTeachers.shortCode}</th>
                  <th className="py-3 px-3">{t.teachers.fullName}</th>
                  <th className="py-3 px-3">{t.subjectTeachers.subjects}</th>
                  <th className="py-3 px-3">{t.subjectTeachers.phone}</th>
                  <th className="py-3 px-3">{t.subjectTeachers.employment}</th>
                  <th className="py-3 px-3">{t.subjectTeachers.currentRole}</th>
                  <th className="py-3 pl-3 pr-4 text-right">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EFF1] text-sm">
                {filtered.map((tr) => (
                  <tr key={tr.id} className="hover:bg-[#F5F8F9]">
                    <td className="py-2.5 pl-4 pr-3 font-mono text-xs font-semibold text-[#0F4C5C] whitespace-nowrap">
                      {tr.shortCode}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-[#142024] whitespace-nowrap">
                      {tr.fullName}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-[#142024]">
                      {tr.subjectSummary || '—'}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-xs text-[#526369] tabular-nums whitespace-nowrap">
                      {tr.phone || '—'}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {tr.employmentType ? (
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                            tr.employmentType === 'PERMANENT'
                              ? 'bg-[#CBE7F0] text-[#0F4C5C]'
                              : 'bg-[#FDE7C6] text-[#B87014]'
                          }`}
                        >
                          {t.employmentTypes[tr.employmentType]}
                        </span>
                      ) : (
                        <span className="text-xs text-[#526369]">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-[#526369] whitespace-nowrap">
                      {tr.role ? t.roles[tr.role] : t.roles.SUBJECT_TEACHER}
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(tr)}
                        aria-label={t.common.edit}
                        className="min-w-[34px] min-h-[34px] rounded-lg inline-flex items-center justify-center text-[#0F4C5C] hover:bg-[#CBE7F0]/50 cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Subject Teacher Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? t.subjectTeachers.editTeacher : t.subjectTeachers.addTeacher}
        subtitle={editing ? t.subjectTeachers.preserveNote : undefined}
        size="sm"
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
              form="subject-teacher-form"
              disabled={saving}
              className="min-h-[40px] px-5 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer disabled:opacity-60"
            >
              {saving ? t.common.saving : t.common.save}
            </button>
          </>
        }
      >
        <form id="subject-teacher-form" onSubmit={handleSave} className="space-y-4">
          <div>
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
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm uppercase font-mono"
            />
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
          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {t.teachers.phone}
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              maxLength={FIELD_LIMITS.phone}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm font-mono"
            />
          </div>
          {!editing && (
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.teachers.employmentType}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['PERMANENT', 'CONTRACT'] as EmploymentType[]).map((emp) => (
                  <button
                    key={emp}
                    type="button"
                    onClick={() => setEmploymentType(emp)}
                    className={`min-h-[40px] rounded-lg border text-xs font-semibold cursor-pointer ${
                      employmentType === emp
                        ? emp === 'PERMANENT'
                          ? 'bg-[#0F4C5C] border-[#0F4C5C] text-white'
                          : 'bg-[#B87014] border-[#B87014] text-white'
                        : 'bg-white border-[#C7D4D8] text-[#142024]'
                    }`}
                  >
                    {t.employmentTypes[emp]}
                  </button>
                ))}
              </div>
            </div>
          )}
          {editing && (
            <div className="p-3 rounded-lg bg-[#F5F8F9] border border-[#E7EFF1] text-xs text-[#526369] space-y-1">
              <div>
                {t.subjectTeachers.currentRole}:{' '}
                <strong className="text-[#142024]">
                  {editing.role ? t.roles[editing.role] : t.roles.SUBJECT_TEACHER}
                </strong>
              </div>
              <div>
                {t.subjectTeachers.employment}:{' '}
                <strong className="text-[#142024]">
                  {editing.employmentType ? t.employmentTypes[editing.employmentType] : '—'}
                </strong>
              </div>
            </div>
          )}
        </form>
      </Modal>
    </div>
  );
};
