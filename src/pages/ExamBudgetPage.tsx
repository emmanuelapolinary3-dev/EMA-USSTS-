import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Printer,
  CreditCard,
  Save,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { PHASE_C_TRANSLATIONS } from '../i18n/phaseCTranslations';
import {
  createExamBudget,
  updateExamBudget,
  deleteExamBudget,
} from '../lib/firestoreService';
import {
  computePrepItemTotal,
  formatTzs,
  recomputeBudgetTotals,
  roundUpApprox1000,
} from '../lib/budgetUtils';
import {
  FIELD_LIMITS,
  type AppRoute,
  type ExamBudget,
  type InvigilationItem,
  type InvigilationRoleStatus,
  type MarkingItem,
  type PaperOption,
  type PrepItem,
  type SchoolLevel,
} from '../types/models';
import { PrintHeader } from '../components/PrintHeader';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface ExamBudgetPageProps {
  onNavigate: (route: AppRoute) => void;
  onOpenPaymentsForBudget?: (budgetId: string) => void;
}

export const ExamBudgetPage: React.FC<ExamBudgetPageProps> = ({
  onNavigate,
  onOpenPaymentsForBudget,
}) => {
  const { schoolId, profile, language, classes, subjects, teachers, examBudgets, t, notify } = useApp();
  const pt = PHASE_C_TRANSLATIONS[language].budget;

  const [selectedId, setSelectedId] = useState<string>(() => examBudgets[0]?.id || '');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<ExamBudget | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ExamBudget | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Form state
  const [examTitle, setExamTitle] = useState('');
  const [schoolLevel, setSchoolLevel] = useState<SchoolLevel>(profile?.schoolLevel || 'O_LEVEL');
  const [classId, setClassId] = useState('');
  const [prepItems, setPrepItems] = useState<PrepItem[]>([]);
  const [productionCopiesCount, setProductionCopiesCount] = useState(0);
  const [productionUnitCost, setProductionUnitCost] = useState(0);
  const [compilationStudentsCount, setCompilationStudentsCount] = useState(0);
  const [compilationUnitCost, setCompilationUnitCost] = useState(0);
  const [markingItems, setMarkingItems] = useState<MarkingItem[]>([]);
  const [invigilationItems, setInvigilationItems] = useState<InvigilationItem[]>([]);
  const [labTechnicianId, setLabTechnicianId] = useState('');
  const [labPracticalCost, setLabPracticalCost] = useState(0);

  useEffect(() => {
    if (!selectedId && examBudgets.length > 0) {
      setSelectedId(examBudgets[0].id);
    } else if (selectedId && !examBudgets.some((b) => b.id === selectedId)) {
      setSelectedId(examBudgets[0]?.id || '');
    }
  }, [examBudgets, selectedId]);

  const selectedBudget = useMemo(
    () => examBudgets.find((b) => b.id === selectedId) || null,
    [examBudgets, selectedId]
  );

  const liveTotals = useMemo(
    () =>
      recomputeBudgetTotals({
        prepItems,
        productionCopiesCount,
        productionUnitCost,
        compilationStudentsCount,
        compilationUnitCost,
        markingItems,
        invigilationItems,
        labPracticalCost,
      }),
    [
      prepItems,
      productionCopiesCount,
      productionUnitCost,
      compilationStudentsCount,
      compilationUnitCost,
      markingItems,
      invigilationItems,
      labPracticalCost,
    ]
  );

  const openNewEditor = () => {
    setEditingBudget(null);
    setExamTitle('');
    setSchoolLevel(profile?.schoolLevel || 'O_LEVEL');
    setClassId(classes[0]?.id || '');
    setPrepItems([]);
    setProductionCopiesCount(0);
    setProductionUnitCost(0);
    setCompilationStudentsCount(0);
    setCompilationUnitCost(0);
    setMarkingItems([]);
    setInvigilationItems([]);
    setLabTechnicianId('');
    setLabPracticalCost(0);
    setEditorOpen(true);
  };

  const openEditEditor = (budget: ExamBudget) => {
    setEditingBudget(budget);
    setExamTitle(budget.examTitle);
    setSchoolLevel(budget.schoolLevel);
    setClassId(budget.classId);
    setPrepItems(budget.prepItems.map((i) => ({ ...i })));
    setProductionCopiesCount(budget.productionCopiesCount);
    setProductionUnitCost(budget.productionUnitCost);
    setCompilationStudentsCount(budget.compilationStudentsCount);
    setCompilationUnitCost(budget.compilationUnitCost);
    setMarkingItems(budget.markingItems.map((i) => ({ ...i })));
    setInvigilationItems(budget.invigilationItems.map((i) => ({ ...i })));
    setLabTechnicianId(budget.labTechnicianId || '');
    setLabPracticalCost(budget.labPracticalCost);
    setEditorOpen(true);
  };

  // Row mutators
  const addPrepRow = () => {
    const subj = subjects[0];
    const tr = teachers[0];
    const unitCost = 10000;
    const base: PrepItem = {
      subjectId: subj?.id || '',
      subjectName: subj?.name || '',
      paperOption: 'PAPER_1',
      markingSchemeCount: 1,
      unitCost,
      totalCost: unitCost,
      teacherId: tr?.id || '',
      teacherName: tr?.fullName || '',
      teacherPhone: tr?.phone || '',
    };
    setPrepItems((prev) => [...prev, base].slice(0, FIELD_LIMITS.prepItemsMax));
  };

  const updatePrepRow = (idx: number, patch: Partial<PrepItem>) => {
    setPrepItems((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const next = { ...row, ...patch };
        if (patch.subjectId !== undefined) {
          const s = subjects.find((x) => x.id === patch.subjectId);
          if (s) next.subjectName = s.name;
        }
        if (patch.teacherId !== undefined) {
          const tr = teachers.find((x) => x.id === patch.teacherId);
          if (tr) {
            next.teacherName = tr.fullName;
            next.teacherPhone = tr.phone || '';
          }
        }
        next.totalCost = computePrepItemTotal(next);
        return next;
      })
    );
  };

  const addMarkingRow = () => {
    const subj = subjects[0];
    const tr = teachers[0];
    const scriptsCount = 40;
    const unitCost = 500;
    const totalCost = scriptsCount * unitCost;
    const base: MarkingItem = {
      subjectId: subj?.id || '',
      subjectName: subj?.name || '',
      scriptsCount,
      unitCost,
      totalCost,
      approximatedCost: roundUpApprox1000(totalCost),
      teacherId: tr?.id || '',
      teacherName: tr?.fullName || '',
      teacherPhone: tr?.phone || '',
    };
    setMarkingItems((prev) => [...prev, base].slice(0, FIELD_LIMITS.markingItemsMax));
  };

  const updateMarkingRow = (idx: number, patch: Partial<MarkingItem>) => {
    setMarkingItems((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const next = { ...row, ...patch };
        if (patch.subjectId !== undefined) {
          const s = subjects.find((x) => x.id === patch.subjectId);
          if (s) next.subjectName = s.name;
        }
        if (patch.teacherId !== undefined) {
          const tr = teachers.find((x) => x.id === patch.teacherId);
          if (tr) {
            next.teacherName = tr.fullName;
            next.teacherPhone = tr.phone || '';
          }
        }
        const total =
          Math.max(0, Math.round(next.scriptsCount || 0)) *
          Math.max(0, Math.round(next.unitCost || 0));
        next.totalCost = total;
        next.approximatedCost = roundUpApprox1000(total);
        return next;
      })
    );
  };

  const addInvigRow = () => {
    const tr = teachers[0];
    const base: InvigilationItem = {
      teacherId: tr?.id || '',
      teacherName: tr?.fullName || '',
      teacherPhone: tr?.phone || '',
      roleStatus: 'Invigilator',
      cost: 15000,
    };
    setInvigilationItems((prev) => [...prev, base].slice(0, FIELD_LIMITS.invigilationItemsMax));
  };

  const updateInvigRow = (idx: number, patch: Partial<InvigilationItem>) => {
    setInvigilationItems((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const next = { ...row, ...patch };
        if (patch.teacherId !== undefined) {
          const tr = teachers.find((x) => x.id === patch.teacherId);
          if (tr) {
            next.teacherName = tr.fullName;
            next.teacherPhone = tr.phone || '';
          }
        }
        return next;
      })
    );
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolId) return;
    const cleanTitle = examTitle.trim();
    if (!cleanTitle) {
      notify(pt.validationTitle, 'error');
      return;
    }
    const cls = classes.find((c) => c.id === classId);
    if (!cls) {
      notify(pt.validationClass, 'error');
      return;
    }
    const labTech = teachers.find((x) => x.id === labTechnicianId);
    const classLabel = cls.stream ? `${cls.name} ${cls.stream}` : cls.name;

    setSaving(true);
    try {
      const payload = {
        examTitle: cleanTitle,
        schoolLevel,
        classId: cls.id,
        className: classLabel,
        prepItems,
        prepTotal: liveTotals.prepTotal,
        productionCopiesCount,
        productionUnitCost,
        productionTotal: liveTotals.productionTotal,
        productionApprox: liveTotals.productionApprox,
        productionPayees: editingBudget?.productionPayees,
        compilationStudentsCount,
        compilationUnitCost,
        compilationTotal: liveTotals.compilationTotal,
        compilationApprox: liveTotals.compilationApprox,
        compilationPayees: editingBudget?.compilationPayees,
        markingItems,
        markingTotal: liveTotals.markingTotal,
        markingApproxTotal: liveTotals.markingApproxTotal,
        invigilationItems,
        invigilationTotal: liveTotals.invigilationTotal,
        labPracticalCost: liveTotals.labPracticalCost,
        labTechnicianId: labTech?.id || undefined,
        labTechnicianName: labTech?.fullName || undefined,
        labPayees: editingBudget?.labPayees,
        grandTotal: liveTotals.grandTotal,
      };
      if (editingBudget) {
        await updateExamBudget(schoolId, editingBudget.id, payload);
        setSelectedId(editingBudget.id);
        notify(t.common.updatedSuccess);
      } else {
        const newId = await createExamBudget(schoolId, payload);
        if (newId) setSelectedId(newId);
        notify(t.common.createdSuccess);
      }
      setEditorOpen(false);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!schoolId || !deleteTarget) return;
    setDeleting(true);
    try {
      await deleteExamBudget(schoolId, deleteTarget.id);
      setDeleteTarget(null);
      notify(t.common.deletedSuccess);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleJumpToPayments = (budgetId: string) => {
    if (onOpenPaymentsForBudget) {
      onOpenPaymentsForBudget(budgetId);
    } else {
      onNavigate('exam-payments');
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm text-[#526369]">{pt.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {selectedBudget && (
            <>
              <button
                type="button"
                onClick={() => handleJumpToPayments(selectedBudget.id)}
                className="inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-lg border border-[#B87014] text-[#B87014] bg-white text-xs sm:text-sm font-semibold hover:bg-[#FDE7C6]/40 cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                <span>{pt.openPayments}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-lg border border-[#C7D4D8] bg-white text-[#142024] text-xs sm:text-sm font-medium hover:bg-[#E7EFF1] cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>{pt.printReport}</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={openNewEditor}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg bg-[#0F4C5C] text-white text-xs sm:text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{pt.newBudget}</span>
          </button>
        </div>
      </div>

      {/* Editor View */}
      {editorOpen && (
        <form
          onSubmit={handleSaveBudget}
          className="no-print bg-white border border-[#C7D4D8] rounded-xl p-5 sm:p-6 space-y-6"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#E7EFF1] pb-3">
            <h2 className="text-base sm:text-lg font-bold text-[#142024]">
              {editingBudget ? pt.editBudget : pt.newBudget}
            </h2>
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#526369] hover:bg-[#E7EFF1] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {pt.examTitle} *
              </label>
              <input
                type="text"
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                maxLength={FIELD_LIMITS.examTitle}
                placeholder={pt.examTitlePlaceholder}
                required
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {pt.selectClass} *
              </label>
              <select
                value={classId}
                onChange={(e) => {
                  setClassId(e.target.value);
                  const cls = classes.find((c) => c.id === e.target.value);
                  if (cls) setSchoolLevel(cls.level);
                }}
                required
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
              >
                <option value="">--</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.stream ? `${c.name} ${c.stream}` : c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {pt.schoolLevel}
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

          {/* 1. Preparation / Setting */}
          <div className="space-y-2.5 border-t border-[#E7EFF1] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0F4C5C]">{pt.sectionPrep}</h3>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold font-mono tabular-nums text-[#142024]">
                  {formatTzs(liveTotals.prepTotal)}
                </span>
                <button
                  type="button"
                  onClick={addPrepRow}
                  className="inline-flex items-center gap-1 min-h-[34px] px-3 rounded-lg border border-[#0F4C5C] text-[#0F4C5C] text-xs font-semibold hover:bg-[#CBE7F0]/40 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{pt.addPrepRow}</span>
                </button>
              </div>
            </div>
            {prepItems.length === 0 ? (
              <p className="text-xs text-[#526369] italic">{pt.noItems}</p>
            ) : (
              <div className="space-y-2">
                {prepItems.map((row, idx) => (
                  <div
                    key={`prep-${idx}`}
                    className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center p-2.5 rounded-lg bg-[#F5F8F9] border border-[#E7EFF1]"
                  >
                    <select
                      value={row.subjectId}
                      onChange={(e) => updatePrepRow(idx, { subjectId: e.target.value })}
                      className="md:col-span-3 min-h-[36px] px-2 rounded border border-[#C7D4D8] bg-white text-xs"
                    >
                      <option value="">{pt.subject}</option>
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.code})
                        </option>
                      ))}
                    </select>
                    <select
                      value={row.paperOption}
                      onChange={(e) =>
                        updatePrepRow(idx, { paperOption: e.target.value as PaperOption })
                      }
                      className="md:col-span-2 min-h-[36px] px-2 rounded border border-[#C7D4D8] bg-white text-xs"
                    >
                      <option value="PAPER_1">{pt.paperLabels.PAPER_1}</option>
                      <option value="PAPER_2">{pt.paperLabels.PAPER_2}</option>
                      <option value="BOTH">{pt.paperLabels.BOTH}</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      value={row.markingSchemeCount}
                      onChange={(e) =>
                        updatePrepRow(idx, { markingSchemeCount: Number(e.target.value) })
                      }
                      placeholder={pt.markingSchemes}
                      title={pt.markingSchemes}
                      className="md:col-span-1 min-h-[36px] px-2 rounded border border-[#C7D4D8] bg-white text-xs font-mono"
                    />
                    <input
                      type="number"
                      min={0}
                      value={row.unitCost}
                      onChange={(e) => updatePrepRow(idx, { unitCost: Number(e.target.value) })}
                      placeholder={pt.unitCost}
                      title={pt.unitCost}
                      className="md:col-span-2 min-h-[36px] px-2 rounded border border-[#C7D4D8] bg-white text-xs font-mono"
                    />
                    <select
                      value={row.teacherId}
                      onChange={(e) => updatePrepRow(idx, { teacherId: e.target.value })}
                      className="md:col-span-2 min-h-[36px] px-2 rounded border border-[#C7D4D8] bg-white text-xs"
                    >
                      <option value="">{pt.teacher}</option>
                      {teachers.map((tr) => (
                        <option key={tr.id} value={tr.id}>
                          {tr.fullName}
                        </option>
                      ))}
                    </select>
                    <div className="md:col-span-2 flex items-center justify-between gap-1">
                      <span className="text-xs font-bold font-mono tabular-nums text-[#0F4C5C] truncate">
                        {formatTzs(row.totalCost)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPrepItems((p) => p.filter((_, i) => i !== idx))}
                        className="p-1.5 rounded text-[#9E2A2B] hover:bg-[#FCDAD9]/60 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 2. Production & 3. Compilation */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-[#E7EFF1] pt-4">
            <div className="p-4 rounded-xl bg-[#F5F8F9] border border-[#E7EFF1] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#0F4C5C]">{pt.sectionProduction}</h3>
                <span className="text-xs font-bold font-mono text-[#142024]">
                  {formatTzs(liveTotals.productionTotal)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#526369] mb-1">{pt.copiesCount}</label>
                  <input
                    type="number"
                    min={0}
                    value={productionCopiesCount}
                    onChange={(e) => setProductionCopiesCount(Number(e.target.value))}
                    className="w-full min-h-[38px] px-2.5 rounded border border-[#C7D4D8] bg-white text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#526369] mb-1">{pt.unitCost}</label>
                  <input
                    type="number"
                    min={0}
                    value={productionUnitCost}
                    onChange={(e) => setProductionUnitCost(Number(e.target.value))}
                    className="w-full min-h-[38px] px-2.5 rounded border border-[#C7D4D8] bg-white text-sm font-mono"
                  />
                </div>
              </div>
              <div className="text-xs text-[#526369] font-mono">
                {pt.approx}: <strong className="text-[#142024]">{formatTzs(liveTotals.productionApprox)}</strong>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F5F8F9] border border-[#E7EFF1] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#0F4C5C]">{pt.sectionCompilation}</h3>
                <span className="text-xs font-bold font-mono text-[#142024]">
                  {formatTzs(liveTotals.compilationTotal)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#526369] mb-1">{pt.studentsCount}</label>
                  <input
                    type="number"
                    min={0}
                    value={compilationStudentsCount}
                    onChange={(e) => setCompilationStudentsCount(Number(e.target.value))}
                    className="w-full min-h-[38px] px-2.5 rounded border border-[#C7D4D8] bg-white text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#526369] mb-1">{pt.unitCost}</label>
                  <input
                    type="number"
                    min={0}
                    value={compilationUnitCost}
                    onChange={(e) => setCompilationUnitCost(Number(e.target.value))}
                    className="w-full min-h-[38px] px-2.5 rounded border border-[#C7D4D8] bg-white text-sm font-mono"
                  />
                </div>
              </div>
              <div className="text-xs text-[#526369] font-mono">
                {pt.approx}: <strong className="text-[#142024]">{formatTzs(liveTotals.compilationApprox)}</strong>
              </div>
            </div>
          </div>

          {/* 4. Marking */}
          <div className="space-y-2.5 border-t border-[#E7EFF1] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0F4C5C]">{pt.sectionMarking}</h3>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold font-mono tabular-nums text-[#142024]">
                  {formatTzs(liveTotals.markingTotal)}
                </span>
                <button
                  type="button"
                  onClick={addMarkingRow}
                  className="inline-flex items-center gap-1 min-h-[34px] px-3 rounded-lg border border-[#0F4C5C] text-[#0F4C5C] text-xs font-semibold hover:bg-[#CBE7F0]/40 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{pt.addMarkingRow}</span>
                </button>
              </div>
            </div>
            {markingItems.length === 0 ? (
              <p className="text-xs text-[#526369] italic">{pt.noItems}</p>
            ) : (
              <div className="space-y-2">
                {markingItems.map((row, idx) => (
                  <div
                    key={`mark-${idx}`}
                    className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center p-2.5 rounded-lg bg-[#F5F8F9] border border-[#E7EFF1]"
                  >
                    <select
                      value={row.subjectId}
                      onChange={(e) => updateMarkingRow(idx, { subjectId: e.target.value })}
                      className="md:col-span-3 min-h-[36px] px-2 rounded border border-[#C7D4D8] bg-white text-xs"
                    >
                      <option value="">{pt.subject}</option>
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.code})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={0}
                      value={row.scriptsCount}
                      onChange={(e) =>
                        updateMarkingRow(idx, { scriptsCount: Number(e.target.value) })
                      }
                      placeholder={pt.scriptsCount}
                      title={pt.scriptsCount}
                      className="md:col-span-2 min-h-[36px] px-2 rounded border border-[#C7D4D8] bg-white text-xs font-mono"
                    />
                    <input
                      type="number"
                      min={0}
                      value={row.unitCost}
                      onChange={(e) => updateMarkingRow(idx, { unitCost: Number(e.target.value) })}
                      placeholder={pt.unitCost}
                      title={pt.unitCost}
                      className="md:col-span-2 min-h-[36px] px-2 rounded border border-[#C7D4D8] bg-white text-xs font-mono"
                    />
                    <select
                      value={row.teacherId}
                      onChange={(e) => updateMarkingRow(idx, { teacherId: e.target.value })}
                      className="md:col-span-3 min-h-[36px] px-2 rounded border border-[#C7D4D8] bg-white text-xs"
                    >
                      <option value="">{pt.teacher}</option>
                      {teachers.map((tr) => (
                        <option key={tr.id} value={tr.id}>
                          {tr.fullName}
                        </option>
                      ))}
                    </select>
                    <div className="md:col-span-2 flex items-center justify-between gap-1">
                      <span className="text-xs font-bold font-mono tabular-nums text-[#0F4C5C] truncate">
                        {formatTzs(row.totalCost)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setMarkingItems((p) => p.filter((_, i) => i !== idx))}
                        className="p-1.5 rounded text-[#9E2A2B] hover:bg-[#FCDAD9]/60 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 5. Invigilation & Supervision */}
          <div className="space-y-2.5 border-t border-[#E7EFF1] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0F4C5C]">{pt.sectionInvigilation}</h3>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold font-mono tabular-nums text-[#142024]">
                  {formatTzs(liveTotals.invigilationTotal)}
                </span>
                <button
                  type="button"
                  onClick={addInvigRow}
                  className="inline-flex items-center gap-1 min-h-[34px] px-3 rounded-lg border border-[#0F4C5C] text-[#0F4C5C] text-xs font-semibold hover:bg-[#CBE7F0]/40 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{pt.addInvigRow}</span>
                </button>
              </div>
            </div>
            {invigilationItems.length === 0 ? (
              <p className="text-xs text-[#526369] italic">{pt.noItems}</p>
            ) : (
              <div className="space-y-2">
                {invigilationItems.map((row, idx) => (
                  <div
                    key={`invig-${idx}`}
                    className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center p-2.5 rounded-lg bg-[#F5F8F9] border border-[#E7EFF1]"
                  >
                    <select
                      value={row.teacherId}
                      onChange={(e) => updateInvigRow(idx, { teacherId: e.target.value })}
                      className="md:col-span-5 min-h-[36px] px-2 rounded border border-[#C7D4D8] bg-white text-xs"
                    >
                      <option value="">{pt.teacher}</option>
                      {teachers.map((tr) => (
                        <option key={tr.id} value={tr.id}>
                          {tr.fullName}
                        </option>
                      ))}
                    </select>
                    <select
                      value={row.roleStatus}
                      onChange={(e) =>
                        updateInvigRow(idx, {
                          roleStatus: e.target.value as InvigilationRoleStatus,
                        })
                      }
                      className="md:col-span-3 min-h-[36px] px-2 rounded border border-[#C7D4D8] bg-white text-xs"
                    >
                      <option value="Supervisor">{pt.roleStatusLabels.Supervisor}</option>
                      <option value="Invigilator">{pt.roleStatusLabels.Invigilator}</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      value={row.cost}
                      onChange={(e) => updateInvigRow(idx, { cost: Number(e.target.value) })}
                      placeholder={pt.cost}
                      className="md:col-span-3 min-h-[36px] px-2 rounded border border-[#C7D4D8] bg-white text-xs font-mono"
                    />
                    <div className="md:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          setInvigilationItems((p) => p.filter((_, i) => i !== idx))
                        }
                        className="p-1.5 rounded text-[#9E2A2B] hover:bg-[#FCDAD9]/60 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 6. Lab Practical */}
          <div className="p-4 rounded-xl bg-[#F5F8F9] border border-[#E7EFF1] space-y-3">
            <h3 className="text-sm font-bold text-[#0F4C5C]">{pt.sectionLab}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[#526369] mb-1">{pt.labTechnician}</label>
                <select
                  value={labTechnicianId}
                  onChange={(e) => setLabTechnicianId(e.target.value)}
                  className="w-full min-h-[38px] px-2.5 rounded border border-[#C7D4D8] bg-white text-sm"
                >
                  <option value="">--</option>
                  {teachers.map((tr) => (
                    <option key={tr.id} value={tr.id}>
                      {tr.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[#526369] mb-1">
                  {pt.labPracticalCost}
                </label>
                <input
                  type="number"
                  min={0}
                  value={labPracticalCost}
                  onChange={(e) => setLabPracticalCost(Number(e.target.value))}
                  className="w-full min-h-[38px] px-2.5 rounded border border-[#C7D4D8] bg-white text-sm font-mono"
                />
              </div>
            </div>
          </div>

          {/* Grand Total Footer */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#C7D4D8] pt-4">
            <div className="px-4 py-2.5 rounded-lg bg-[#CBE7F0]/60 border border-[#0F4C5C]/25">
              <div className="text-xs text-[#0F4C5C] font-medium">{pt.grandTotal}</div>
              <div className="text-xl font-bold font-mono tabular-nums text-[#0F4C5C]">
                {formatTzs(liveTotals.grandTotal)}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="min-h-[42px] px-4 rounded-lg border border-[#C7D4D8] bg-white text-sm font-medium text-[#142024] hover:bg-[#E7EFF1] cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 min-h-[42px] px-5 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] disabled:opacity-60 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? t.common.saving : pt.saveBudget}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Budgets List + Active Printable View */}
      {examBudgets.length === 0 && !editorOpen ? (
        <div className="bg-white border border-dashed border-[#C7D4D8] rounded-xl p-10 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#CBE7F0] text-[#0F4C5C] flex items-center justify-center mx-auto mb-3">
            <Wallet className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-[#142024]">{pt.emptyTitle}</h3>
          <p className="text-sm text-[#526369] mt-1 max-w-md mx-auto">{pt.emptyDesc}</p>
          <button
            type="button"
            onClick={openNewEditor}
            className="mt-4 inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{pt.newBudget}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Sidebar list of saved budgets */}
          <div className="no-print lg:col-span-4 space-y-2.5">
            {examBudgets.map((b) => {
              const active = b.id === selectedBudget?.id;
              return (
                <div
                  key={b.id}
                  onClick={() => setSelectedId(b.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setSelectedId(b.id);
                  }}
                  className={`p-4 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#CBE7F0]/35 border-[#0F4C5C]'
                      : 'bg-white border-[#C7D4D8] hover:border-[#0F4C5C]/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#142024] truncate">{b.examTitle}</div>
                      <div className="text-xs text-[#526369] mt-0.5">
                        {b.className} · {t.levels[b.schoolLevel]}
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditEditor(b);
                        }}
                        aria-label={t.common.edit}
                        className="p-1.5 rounded text-[#0F4C5C] hover:bg-[#CBE7F0] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(b);
                        }}
                        aria-label={t.common.delete}
                        className="p-1.5 rounded text-[#9E2A2B] hover:bg-[#FCDAD9] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2.5 text-sm font-bold font-mono tabular-nums text-[#0F4C5C]">
                    {formatTzs(b.grandTotal)}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Printable White A4 Budget Report */}
          {selectedBudget && (
            <div className="lg:col-span-8 print-sheet bg-white border border-[#C7D4D8] rounded-xl p-6 sm:p-8 space-y-5">
              <PrintHeader
                title={pt.budgetSummaryTitle}
                subtitle={selectedBudget.examTitle}
                metaLine={`${selectedBudget.className} · ${t.levels[selectedBudget.schoolLevel]}`}
              />

              {/* Summary Table */}
              <table className="print-table w-full text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="bg-[#E7EFF1] text-left">
                    <th className="border border-[#C7D4D8] px-3 py-2 font-semibold">#</th>
                    <th className="border border-[#C7D4D8] px-3 py-2 font-semibold">{pt.budgetSummaryTitle}</th>
                    <th className="border border-[#C7D4D8] px-3 py-2 font-semibold text-right">{pt.total}</th>
                    <th className="border border-[#C7D4D8] px-3 py-2 font-semibold text-right">{pt.approx}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-[#C7D4D8] px-3 py-2 font-mono">1</td>
                    <td className="border border-[#C7D4D8] px-3 py-2">{pt.sectionPrep} ({selectedBudget.prepItems.length})</td>
                    <td className="border border-[#C7D4D8] px-3 py-2 text-right font-mono tabular-nums">{formatTzs(selectedBudget.prepTotal)}</td>
                    <td className="border border-[#C7D4D8] px-3 py-2 text-right font-mono tabular-nums">{formatTzs(roundUpApprox1000(selectedBudget.prepTotal))}</td>
                  </tr>
                  <tr>
                    <td className="border border-[#C7D4D8] px-3 py-2 font-mono">2</td>
                    <td className="border border-[#C7D4D8] px-3 py-2">
                      {pt.sectionProduction} ({selectedBudget.productionCopiesCount} × {formatTzs(selectedBudget.productionUnitCost)})
                    </td>
                    <td className="border border-[#C7D4D8] px-3 py-2 text-right font-mono tabular-nums">{formatTzs(selectedBudget.productionTotal)}</td>
                    <td className="border border-[#C7D4D8] px-3 py-2 text-right font-mono tabular-nums">{formatTzs(selectedBudget.productionApprox)}</td>
                  </tr>
                  <tr>
                    <td className="border border-[#C7D4D8] px-3 py-2 font-mono">3</td>
                    <td className="border border-[#C7D4D8] px-3 py-2">
                      {pt.sectionCompilation} ({selectedBudget.compilationStudentsCount} × {formatTzs(selectedBudget.compilationUnitCost)})
                    </td>
                    <td className="border border-[#C7D4D8] px-3 py-2 text-right font-mono tabular-nums">{formatTzs(selectedBudget.compilationTotal)}</td>
                    <td className="border border-[#C7D4D8] px-3 py-2 text-right font-mono tabular-nums">{formatTzs(selectedBudget.compilationApprox)}</td>
                  </tr>
                  <tr>
                    <td className="border border-[#C7D4D8] px-3 py-2 font-mono">4</td>
                    <td className="border border-[#C7D4D8] px-3 py-2">{pt.sectionMarking} ({selectedBudget.markingItems.length})</td>
                    <td className="border border-[#C7D4D8] px-3 py-2 text-right font-mono tabular-nums">{formatTzs(selectedBudget.markingTotal)}</td>
                    <td className="border border-[#C7D4D8] px-3 py-2 text-right font-mono tabular-nums">{formatTzs(selectedBudget.markingApproxTotal)}</td>
                  </tr>
                  <tr>
                    <td className="border border-[#C7D4D8] px-3 py-2 font-mono">5</td>
                    <td className="border border-[#C7D4D8] px-3 py-2">{pt.sectionInvigilation} ({selectedBudget.invigilationItems.length})</td>
                    <td className="border border-[#C7D4D8] px-3 py-2 text-right font-mono tabular-nums">{formatTzs(selectedBudget.invigilationTotal)}</td>
                    <td className="border border-[#C7D4D8] px-3 py-2 text-right font-mono tabular-nums">{formatTzs(roundUpApprox1000(selectedBudget.invigilationTotal))}</td>
                  </tr>
                  <tr>
                    <td className="border border-[#C7D4D8] px-3 py-2 font-mono">6</td>
                    <td className="border border-[#C7D4D8] px-3 py-2">
                      {pt.sectionLab}
                      {selectedBudget.labTechnicianName ? ` (${selectedBudget.labTechnicianName})` : ''}
                    </td>
                    <td className="border border-[#C7D4D8] px-3 py-2 text-right font-mono tabular-nums">{formatTzs(selectedBudget.labPracticalCost)}</td>
                    <td className="border border-[#C7D4D8] px-3 py-2 text-right font-mono tabular-nums">{formatTzs(roundUpApprox1000(selectedBudget.labPracticalCost))}</td>
                  </tr>
                  <tr className="bg-[#CBE7F0]/45 font-bold">
                    <td colSpan={2} className="border border-[#C7D4D8] px-3 py-2.5 uppercase">
                      {pt.grandTotal}
                    </td>
                    <td className="border border-[#C7D4D8] px-3 py-2.5 text-right font-mono tabular-nums text-[#0F4C5C]">
                      {formatTzs(selectedBudget.grandTotal)}
                    </td>
                    <td className="border border-[#C7D4D8] px-3 py-2.5 text-right font-mono tabular-nums text-[#0F4C5C]">
                      {formatTzs(roundUpApprox1000(selectedBudget.grandTotal))}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Detailed Line Items */}
              {selectedBudget.prepItems.length > 0 && (
                <div className="print-avoid-break">
                  <h4 className="text-xs font-bold uppercase text-[#0F4C5C] mb-1.5">{pt.sectionPrep}</h4>
                  <table className="print-table w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#F5F8F9] text-left">
                        <th className="border border-[#C7D4D8] px-2 py-1.5">{pt.subject}</th>
                        <th className="border border-[#C7D4D8] px-2 py-1.5">{pt.paperOption}</th>
                        <th className="border border-[#C7D4D8] px-2 py-1.5">{pt.teacher}</th>
                        <th className="border border-[#C7D4D8] px-2 py-1.5 text-right">{pt.total}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedBudget.prepItems.map((it, idx) => (
                        <tr key={idx}>
                          <td className="border border-[#C7D4D8] px-2 py-1.5">{it.subjectName}</td>
                          <td className="border border-[#C7D4D8] px-2 py-1.5">{pt.paperLabels[it.paperOption]}</td>
                          <td className="border border-[#C7D4D8] px-2 py-1.5">{it.teacherName}</td>
                          <td className="border border-[#C7D4D8] px-2 py-1.5 text-right font-mono tabular-nums">{formatTzs(it.totalCost)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {selectedBudget.markingItems.length > 0 && (
                <div className="print-avoid-break">
                  <h4 className="text-xs font-bold uppercase text-[#0F4C5C] mb-1.5">{pt.sectionMarking}</h4>
                  <table className="print-table w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#F5F8F9] text-left">
                        <th className="border border-[#C7D4D8] px-2 py-1.5">{pt.subject}</th>
                        <th className="border border-[#C7D4D8] px-2 py-1.5">{pt.scriptsCount}</th>
                        <th className="border border-[#C7D4D8] px-2 py-1.5">{pt.teacher}</th>
                        <th className="border border-[#C7D4D8] px-2 py-1.5 text-right">{pt.total}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedBudget.markingItems.map((it, idx) => (
                        <tr key={idx}>
                          <td className="border border-[#C7D4D8] px-2 py-1.5">{it.subjectName}</td>
                          <td className="border border-[#C7D4D8] px-2 py-1.5 font-mono">{it.scriptsCount}</td>
                          <td className="border border-[#C7D4D8] px-2 py-1.5">{it.teacherName}</td>
                          <td className="border border-[#C7D4D8] px-2 py-1.5 text-right font-mono tabular-nums">{formatTzs(it.totalCost)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {selectedBudget.invigilationItems.length > 0 && (
                <div className="print-avoid-break">
                  <h4 className="text-xs font-bold uppercase text-[#0F4C5C] mb-1.5">{pt.sectionInvigilation}</h4>
                  <table className="print-table w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#F5F8F9] text-left">
                        <th className="border border-[#C7D4D8] px-2 py-1.5">{pt.teacher}</th>
                        <th className="border border-[#C7D4D8] px-2 py-1.5">{pt.roleStatus}</th>
                        <th className="border border-[#C7D4D8] px-2 py-1.5">{pt.phone}</th>
                        <th className="border border-[#C7D4D8] px-2 py-1.5 text-right">{pt.cost}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedBudget.invigilationItems.map((it, idx) => (
                        <tr key={idx}>
                          <td className="border border-[#C7D4D8] px-2 py-1.5">{it.teacherName}</td>
                          <td className="border border-[#C7D4D8] px-2 py-1.5">{pt.roleStatusLabels[it.roleStatus]}</td>
                          <td className="border border-[#C7D4D8] px-2 py-1.5 font-mono">{it.teacherPhone || '—'}</td>
                          <td className="border border-[#C7D4D8] px-2 py-1.5 text-right font-mono tabular-nums">{formatTzs(it.cost)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Signatures */}
              <div className="print-avoid-break pt-8 grid grid-cols-2 gap-8 text-xs">
                <div className="border-t border-[#142024] pt-2">
                  <div className="font-semibold">{pt.signaturePrepared}</div>
                  <div className="mt-2 text-[#526369]">{pt.dateLabel}: _____________________</div>
                </div>
                <div className="border-t border-[#142024] pt-2">
                  <div className="font-semibold">{pt.signatureApproved}</div>
                  <div className="mt-2 text-[#526369]">{pt.dateLabel}: _____________________</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title={t.common.confirmDeleteTitle}
        message={pt.deleteBudgetConfirm}
        confirmLabel={t.common.delete}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};
