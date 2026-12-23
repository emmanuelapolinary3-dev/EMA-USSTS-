import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, BookOpen } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { isAdminRoles } from '../lib/accessControl';
import {
  createSubject,
  updateSubject,
  deleteSubject,
  batchDeleteSubjects,
} from '../lib/firestoreService';
import {
  FIELD_LIMITS,
  PRESET_SUBJECTS,
  type SchoolLevel,
  type Subject,
} from '../types/models';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';

export const SubjectsPage: React.FC = () => {
  const {
    schoolId,
    isSchoolOwner,
    serverRoles,
    assignedSubjectCodes,
    profile,
    classes,
    subjects,
    t,
    notify,
  } = useApp();
  const isAdmin = isSchoolOwner || isAdminRoles(serverRoles);
  const subjectScopeSet = useMemo(
    () => new Set(assignedSubjectCodes.map((c) => c.toUpperCase())),
    [assignedSubjectCodes]
  );
  const scopedSubjects = useMemo(() => {
    if (isAdmin || subjectScopeSet.size === 0) return subjects;
    return subjects.filter((s) => subjectScopeSet.has(s.code.toUpperCase()));
  }, [subjects, isAdmin, subjectScopeSet]);

  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [level, setLevel] = useState<SchoolLevel>(profile?.schoolLevel || 'O_LEVEL');
  const [classId, setClassId] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Subject | null>(null);
  const [batchDeleteOpen, setBatchDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedSubjects.filter((s) => {
      if (levelFilter && s.level !== levelFilter) return false;
      if (classFilter && (s.classId || '') !== classFilter) return false;
      if (q) {
        const hay = `${s.name} ${s.code} ${s.className || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scopedSubjects, search, levelFilter, classFilter]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setCode('');
    setLevel(profile?.schoolLevel || 'O_LEVEL');
    setClassId('');
    setFormOpen(true);
  };

  const openEdit = (sub: Subject) => {
    setEditing(sub);
    setName(sub.name);
    setCode(sub.code);
    setLevel(sub.level);
    setClassId(sub.classId || '');
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolId) return;
    if (!name.trim() || name.trim().length > FIELD_LIMITS.subjectName) {
      notify(t.subjects.validationName, 'error');
      return;
    }
    if (!code.trim() || code.trim().length > FIELD_LIMITS.subjectCode) {
      notify(t.subjects.validationCode, 'error');
      return;
    }
    const chosenClass = classes.find((c) => c.id === classId);
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        level,
        classId: chosenClass?.id,
        className: chosenClass
          ? `${chosenClass.name}${chosenClass.stream ? ` ${chosenClass.stream}` : ''}`
          : undefined,
      };
      if (editing) {
        await updateSubject(schoolId, editing.id, payload);
        notify(t.common.updatedSuccess);
      } else {
        await createSubject(schoolId, payload);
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

  const handleAddPreset = async (preset: (typeof PRESET_SUBJECTS)[number]) => {
    if (!schoolId) return;
    const exists = subjects.some(
      (s) => s.code.toUpperCase() === preset.code.toUpperCase() && s.level === preset.level
    );
    if (exists) {
      notify(`${preset.code} already added`, 'info');
      return;
    }
    try {
      await createSubject(schoolId, {
        name: preset.name,
        code: preset.code,
        level: preset.level,
      });
      notify(t.common.createdSuccess);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const allSelected = filtered.length > 0 && filtered.every((s) => selectedIds.includes(s.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      const set = new Set(filtered.map((s) => s.id));
      setSelectedIds((prev) => prev.filter((id) => !set.has(id)));
    } else {
      setSelectedIds(Array.from(new Set([...selectedIds, ...filtered.map((s) => s.id)])));
    }
  };

  const handleDeleteSingle = async () => {
    if (!schoolId || !deleteTarget) return;
    setDeleting(true);
    try {
      await deleteSubject(schoolId, deleteTarget.id);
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

  const handleBatchDelete = async () => {
    if (!schoolId || selectedIds.length === 0) return;
    setDeleting(true);
    try {
      await batchDeleteSubjects(schoolId, selectedIds);
      setSelectedIds([]);
      setBatchDeleteOpen(false);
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-[#526369]">{t.subjects.subtitle}</p>
        {isAdmin && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{t.subjects.addSubject}</span>
          </button>
        )}
      </div>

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
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          className="min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
        >
          <option value="">{t.subjects.filterAllLevels}</option>
          <option value="PRIMARY">{t.levels.PRIMARY}</option>
          <option value="O_LEVEL">{t.levels.O_LEVEL}</option>
          <option value="A_LEVEL">{t.levels.A_LEVEL}</option>
        </select>
        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
        >
          <option value="">{t.subjects.filterAllClasses}</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}{c.stream ? ` ${c.stream}` : ''}
            </option>
          ))}
        </select>
      </div>

      {/* Batch Delete Bar */}
      {isAdmin && selectedIds.length > 0 && (
        <div className="bg-[#CBE7F0] border border-[#0F4C5C]/25 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
          <span className="text-sm font-semibold text-[#0F4C5C] tabular-nums">
            {t.common.selectedCount}: {selectedIds.length}
          </span>
          <button
            type="button"
            onClick={() => setBatchDeleteOpen(true)}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-lg bg-[#9E2A2B] text-white text-xs font-semibold hover:bg-[#7E2122] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t.subjects.batchDelete}</span>
          </button>
        </div>
      )}

      {/* Subjects Table */}
      <div className="bg-white border border-[#C7D4D8] rounded-xl overflow-hidden">
        {scopedSubjects.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#E7EFF1] text-[#0F4C5C] flex items-center justify-center mx-auto mb-3">
              <BookOpen className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-[#142024]">{t.subjects.emptyTitle}</h3>
            <p className="text-sm text-[#526369] mt-1">{t.subjects.emptyDesc}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#526369]">{t.common.noResults}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#E7EFF1] border-b border-[#C7D4D8] text-xs font-semibold text-[#526369]">
                  {isAdmin && (
                    <th className="py-3 pl-4 pr-2 w-10">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={toggleSelectAll}
                        aria-label={t.common.selectAll}
                        className="w-4 h-4 accent-[#0F4C5C] cursor-pointer"
                      />
                    </th>
                  )}
                  <th className="py-3 px-3">{t.subjects.code}</th>
                  <th className="py-3 px-3">{t.subjects.name}</th>
                  <th className="py-3 px-3">{t.subjects.level}</th>
                  <th className="py-3 px-3">{t.common.classLabel}</th>
                  {isAdmin && <th className="py-3 pl-3 pr-4 text-right">{t.common.actions}</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EFF1] text-sm">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F5F8F9]">
                    {isAdmin && (
                      <td className="py-2.5 pl-4 pr-2">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(s.id)}
                          onChange={() => toggleSelect(s.id)}
                          aria-label={s.name}
                          className="w-4 h-4 accent-[#0F4C5C] cursor-pointer"
                        />
                      </td>
                    )}
                    <td className="py-2.5 px-3 font-mono text-xs font-semibold text-[#0F4C5C] whitespace-nowrap">
                      {s.code}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-[#142024] whitespace-nowrap">
                      {s.name}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-[#526369] whitespace-nowrap">
                      {t.levels[s.level]}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-[#526369] whitespace-nowrap">
                      {s.className || t.common.all}
                    </td>
                    {isAdmin && (
                      <td className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(s)}
                            aria-label={t.common.edit}
                            className="min-w-[34px] min-h-[34px] rounded-lg inline-flex items-center justify-center text-[#0F4C5C] hover:bg-[#CBE7F0]/50 cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(s)}
                            aria-label={t.common.delete}
                            className="min-w-[34px] min-h-[34px] rounded-lg inline-flex items-center justify-center text-[#9E2A2B] hover:bg-[#FCDAD9]/60 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Preset Subjects (Admins only) */}
      {isAdmin && (
      <section className="bg-white border border-[#C7D4D8] rounded-xl p-5">
        <h3 className="text-sm font-semibold text-[#142024]">{t.subjects.presetsTitle}</h3>
        <p className="text-xs text-[#526369] mt-0.5 mb-3">{t.subjects.presetsHint}</p>
        <div className="flex flex-wrap gap-2">
          {PRESET_SUBJECTS.map((p) => {
            const added = subjects.some(
              (s) => s.code.toUpperCase() === p.code && s.level === p.level
            );
            return (
              <button
                key={`${p.code}-${p.level}`}
                type="button"
                disabled={added}
                onClick={() => handleAddPreset(p)}
                className={`min-h-[36px] px-3 rounded-lg border text-xs font-medium transition-colors ${
                  added
                    ? 'bg-[#E7EFF1] border-[#C7D4D8] text-[#526369] cursor-default'
                    : 'bg-white border-[#C7D4D8] text-[#142024] hover:border-[#0F4C5C] hover:bg-[#CBE7F0]/30 cursor-pointer'
                }`}
              >
                <span className="font-mono font-semibold text-[#0F4C5C]">{p.code}</span> · {p.name}
              </button>
            );
          })}
        </div>
      </section>
      )}

      {/* Add/Edit Subject Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? t.subjects.editSubject : t.subjects.addSubject}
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
              form="subject-form"
              disabled={saving}
              className="min-h-[40px] px-5 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer disabled:opacity-60"
            >
              {saving ? t.common.saving : t.common.save}
            </button>
          </>
        }
      >
        <form id="subject-form" onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {t.subjects.name} *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={FIELD_LIMITS.subjectName}
              required
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {t.subjects.code} *
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              maxLength={FIELD_LIMITS.subjectCode}
              required
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm uppercase font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {t.subjects.level} *
            </label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as SchoolLevel)}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
            >
              <option value="PRIMARY">{t.levels.PRIMARY}</option>
              <option value="O_LEVEL">{t.levels.O_LEVEL}</option>
              <option value="A_LEVEL">{t.levels.A_LEVEL}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {t.subjects.assignedClass}
            </label>
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
            >
              <option value="">{t.subjects.allClassesOption}</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}{c.stream ? ` ${c.stream}` : ''}
                </option>
              ))}
            </select>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteSingle}
        message={`${t.common.confirmDeleteTitle}: ${deleteTarget?.name || ''}?`}
        confirmLabel={t.common.delete}
        loading={deleting}
      />

      <ConfirmDialog
        open={batchDeleteOpen}
        onClose={() => setBatchDeleteOpen(false)}
        onConfirm={handleBatchDelete}
        message={`${t.subjects.batchDeleteConfirm} (${selectedIds.length})`}
        confirmLabel={t.common.delete}
        loading={deleting}
      />
    </div>
  );
};
