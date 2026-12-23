import React, { useEffect, useMemo, useState } from 'react';
import { Printer, Save, Plus, Trash2, CreditCard } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { PHASE_C_TRANSLATIONS } from '../i18n/phaseCTranslations';
import { updateExamBudget } from '../lib/firestoreService';
import {
  computeInvigilationItemPayCost,
  computeMarkingItemPayTotal,
  computePayeeListTotal,
  computePrepItemPayTotal,
  formatTzs,
} from '../lib/budgetUtils';
import {
  FIELD_LIMITS,
  type AppRoute,
  type BudgetPayeeItem,
  type InvigilationItem,
  type MarkingItem,
  type PrepItem,
} from '../types/models';
import { PrintHeader } from '../components/PrintHeader';

interface ExamPaymentsPageProps {
  onNavigate: (route: AppRoute) => void;
  initialBudgetId?: string;
}

export const ExamPaymentsPage: React.FC<ExamPaymentsPageProps> = ({
  onNavigate,
  initialBudgetId,
}) => {
  const { schoolId, language, examBudgets, teachers, t, notify } = useApp();
  const pt = PHASE_C_TRANSLATIONS[language].payments;
  const ptBudget = PHASE_C_TRANSLATIONS[language].budget;

  const [selectedId, setSelectedId] = useState<string>(
    () => initialBudgetId || examBudgets[0]?.id || ''
  );
  const [prepItems, setPrepItems] = useState<PrepItem[]>([]);
  const [markingItems, setMarkingItems] = useState<MarkingItem[]>([]);
  const [invigItems, setInvigItems] = useState<InvigilationItem[]>([]);
  const [productionPayees, setProductionPayees] = useState<BudgetPayeeItem[]>([]);
  const [compilationPayees, setCompilationPayees] = useState<BudgetPayeeItem[]>([]);
  const [labPayees, setLabPayees] = useState<BudgetPayeeItem[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialBudgetId && examBudgets.some((b) => b.id === initialBudgetId)) {
      setSelectedId(initialBudgetId);
    } else if (!selectedId && examBudgets.length > 0) {
      setSelectedId(examBudgets[0].id);
    } else if (selectedId && !examBudgets.some((b) => b.id === selectedId)) {
      setSelectedId(examBudgets[0]?.id || '');
    }
  }, [initialBudgetId, examBudgets, selectedId]);

  const budget = useMemo(
    () => examBudgets.find((b) => b.id === selectedId) || null,
    [examBudgets, selectedId]
  );

  useEffect(() => {
    if (!budget) return;
    setPrepItems(budget.prepItems.map((i) => ({ ...i })));
    setMarkingItems(
      budget.markingItems.map((i) => ({
        ...i,
        extraMarkers: (i.extraMarkers || []).map((e) => ({ ...e })),
      }))
    );
    setInvigItems(budget.invigilationItems.map((i) => ({ ...i })));
    setProductionPayees((budget.productionPayees || []).map((p) => ({ ...p })));
    setCompilationPayees((budget.compilationPayees || []).map((p) => ({ ...p })));
    setLabPayees((budget.labPayees || []).map((p) => ({ ...p })));
  }, [budget?.id]);

  // Flat printable voucher list
  const voucherRows = useMemo(() => {
    const rows: Array<{ section: string; name: string; detail: string; phone: string; amount: number }> = [];
    for (const p of prepItems) {
      rows.push({
        section: pt.sectionSetting,
        name: p.teacherName || '—',
        detail: `${p.subjectName} (${ptBudget.paperLabels[p.paperOption]})`,
        phone: p.teacherPhone || '—',
        amount: computePrepItemPayTotal(p),
      });
    }
    for (const p of productionPayees) {
      rows.push({
        section: pt.sectionProduction,
        name: p.teacherName || '—',
        detail: p.detail || pt.sectionProduction,
        phone: p.teacherPhone || '—',
        amount: p.amount || 0,
      });
    }
    for (const p of compilationPayees) {
      rows.push({
        section: pt.sectionCompilation,
        name: p.teacherName || '—',
        detail: p.detail || pt.sectionCompilation,
        phone: p.teacherPhone || '—',
        amount: p.amount || 0,
      });
    }
    for (const m of markingItems) {
      rows.push({
        section: pt.sectionMarking,
        name: m.teacherName || '—',
        detail: `${m.subjectName} (${m.hasPayOverride ? m.payScriptsCount ?? m.scriptsCount : m.scriptsCount})`,
        phone: m.teacherPhone || '—',
        amount: computeMarkingItemPayTotal(m),
      });
      for (const em of m.extraMarkers || []) {
        rows.push({
          section: pt.sectionExtraMarkers,
          name: em.teacherName || '—',
          detail: em.detail || m.subjectName,
          phone: em.teacherPhone || '—',
          amount: em.amount || 0,
        });
      }
    }
    for (const iv of invigItems) {
      rows.push({
        section: pt.sectionInvigilation,
        name: iv.teacherName || '—',
        detail: ptBudget.roleStatusLabels[iv.roleStatus],
        phone: iv.teacherPhone || '—',
        amount: computeInvigilationItemPayCost(iv),
      });
    }
    for (const lp of labPayees) {
      rows.push({
        section: pt.sectionLab,
        name: lp.teacherName || '—',
        detail: lp.detail || pt.sectionLab,
        phone: lp.teacherPhone || '—',
        amount: lp.amount || 0,
      });
    }
    return rows;
  }, [prepItems, productionPayees, compilationPayees, markingItems, invigItems, labPayees, pt, ptBudget]);

  const totalPayable = useMemo(
    () => voucherRows.reduce((sum, r) => sum + Math.max(0, Math.round(r.amount)), 0),
    [voucherRows]
  );

  const makeBlankPayee = (detail: string): BudgetPayeeItem => {
    const tr = teachers[0];
    return {
      teacherId: tr?.id || '',
      teacherName: tr?.fullName || '',
      teacherPhone: tr?.phone || '',
      detail,
      qty: 1,
      unitCost: 0,
      amount: 0,
    };
  };

  const renderPayeeEditor = (
    title: string,
    items: BudgetPayeeItem[],
    setItems: React.Dispatch<React.SetStateAction<BudgetPayeeItem[]>>,
    defaultDetail: string
  ) => (
    <div className="bg-white border border-[#C7D4D8] rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-bold text-[#0F4C5C]">{title}</h3>
          <span className="text-xs font-mono font-semibold text-[#526369]">
            {formatTzs(computePayeeListTotal(items))}
          </span>
        </div>
        <button
          type="button"
          onClick={() =>
            setItems((prev) => [...prev, makeBlankPayee(defaultDetail)].slice(0, FIELD_LIMITS.payeesMax))
          }
          className="inline-flex items-center gap-1 min-h-[34px] px-3 rounded-lg border border-[#0F4C5C] text-[#0F4C5C] text-xs font-semibold hover:bg-[#CBE7F0]/40 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{pt.addPayee}</span>
        </button>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-[#526369] italic">{pt.noPayees}</p>
      ) : (
        <div className="space-y-2">
          {items.map((p, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center p-2.5 rounded-lg bg-[#F5F8F9] border border-[#E7EFF1]"
            >
              <select
                value={p.teacherId}
                onChange={(e) => {
                  const tr = teachers.find((x) => x.id === e.target.value);
                  setItems((prev) =>
                    prev.map((row, i) =>
                      i === idx
                        ? {
                            ...row,
                            teacherId: e.target.value,
                            teacherName: tr?.fullName || row.teacherName,
                            teacherPhone: tr?.phone || row.teacherPhone,
                          }
                        : row
                    )
                  );
                }}
                className="md:col-span-3 min-h-[36px] px-2 rounded border border-[#C7D4D8] bg-white text-xs"
              >
                <option value="">--</option>
                {teachers.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.fullName}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={p.detail}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((row, i) => (i === idx ? { ...row, detail: e.target.value } : row))
                  )
                }
                placeholder={pt.detailLabel}
                className="md:col-span-3 min-h-[36px] px-2 rounded border border-[#C7D4D8] bg-white text-xs"
              />
              <input
                type="number"
                min={0}
                value={p.qty}
                onChange={(e) => {
                  const qty = Number(e.target.value);
                  setItems((prev) =>
                    prev.map((row, i) =>
                      i === idx ? { ...row, qty, amount: Math.max(0, Math.round(qty * row.unitCost)) } : row
                    )
                  );
                }}
                placeholder={pt.payQty}
                className="md:col-span-1 min-h-[36px] px-2 rounded border border-[#C7D4D8] bg-white text-xs font-mono"
              />
              <input
                type="number"
                min={0}
                value={p.unitCost}
                onChange={(e) => {
                  const unitCost = Number(e.target.value);
                  setItems((prev) =>
                    prev.map((row, i) =>
                      i === idx ? { ...row, unitCost, amount: Math.max(0, Math.round(row.qty * unitCost)) } : row
                    )
                  );
                }}
                placeholder={pt.payUnitCost}
                className="md:col-span-2 min-h-[36px] px-2 rounded border border-[#C7D4D8] bg-white text-xs font-mono"
              />
              <input
                type="number"
                min={0}
                value={p.amount}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((row, i) => (i === idx ? { ...row, amount: Number(e.target.value) } : row))
                  )
                }
                placeholder={pt.payAmount}
                className="md:col-span-2 min-h-[36px] px-2 rounded border border-[#C7D4D8] bg-white text-xs font-mono font-bold"
              />
              <div className="md:col-span-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-1.5 rounded text-[#9E2A2B] hover:bg-[#FCDAD9] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const handleSave = async () => {
    if (!schoolId || !budget) return;
    setSaving(true);
    try {
      await updateExamBudget(schoolId, budget.id, {
        examTitle: budget.examTitle,
        schoolLevel: budget.schoolLevel,
        classId: budget.classId,
        className: budget.className,
        prepItems,
        prepTotal: budget.prepTotal,
        productionCopiesCount: budget.productionCopiesCount,
        productionUnitCost: budget.productionUnitCost,
        productionTotal: budget.productionTotal,
        productionApprox: budget.productionApprox,
        productionPayees,
        compilationStudentsCount: budget.compilationStudentsCount,
        compilationUnitCost: budget.compilationUnitCost,
        compilationTotal: budget.compilationTotal,
        compilationApprox: budget.compilationApprox,
        compilationPayees,
        markingItems,
        markingTotal: budget.markingTotal,
        markingApproxTotal: budget.markingApproxTotal,
        invigilationItems: invigItems,
        invigilationTotal: budget.invigilationTotal,
        labPracticalCost: budget.labPracticalCost,
        labTechnicianId: budget.labTechnicianId,
        labTechnicianName: budget.labTechnicianName,
        labPayees,
        grandTotal: budget.grandTotal,
      });
      notify(pt.savedSuccess);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (examBudgets.length === 0) {
    return (
      <div className="bg-white border border-dashed border-[#C7D4D8] rounded-xl p-10 text-center">
        <div className="w-12 h-12 rounded-xl bg-[#FDE7C6] text-[#B87014] flex items-center justify-center mx-auto mb-3">
          <CreditCard className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold text-[#142024]">{pt.noBudgetTitle}</h3>
        <p className="text-sm text-[#526369] mt-1">{pt.noBudgetDesc}</p>
        <button
          type="button"
          onClick={() => onNavigate('exam-budget')}
          className="mt-4 inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer"
        >
          <span>{t.nav.examBudget}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm font-medium min-w-[240px]"
          >
            {examBudgets.map((b) => (
              <option key={b.id} value={b.id}>
                {b.examTitle} ({b.className})
              </option>
            ))}
          </select>
          <div className="px-3 py-1.5 rounded-lg bg-[#CBE7F0]/60 text-xs font-mono font-bold text-[#0F4C5C]">
            {pt.totalPayable}: {formatTzs(totalPayable)}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-lg border border-[#C7D4D8] bg-white text-sm font-medium text-[#142024] hover:bg-[#E7EFF1] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{pt.printVoucher}</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? t.common.saving : pt.saveOverrides}</span>
          </button>
        </div>
      </div>

      {/* Screen Editors */}
      <div className="no-print space-y-4">
        {/* Setting Overrides */}
        {prepItems.length > 0 && (
          <div className="bg-white border border-[#C7D4D8] rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-bold text-[#0F4C5C]">{pt.sectionSetting}</h3>
            <div className="space-y-2">
              {prepItems.map((it, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg bg-[#F5F8F9] border border-[#E7EFF1] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#142024]">
                      {it.teacherName || '—'} · {it.subjectName}
                    </div>
                    <div className="text-xs text-[#526369]">
                      {pt.defaultAmount}: <span className="font-mono">{formatTzs(it.totalCost)}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(it.hasPayOverride)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setPrepItems((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? {
                                    ...row,
                                    hasPayOverride: checked,
                                    payQty: checked ? row.payQty ?? 1 : undefined,
                                    payUnitCost: checked ? row.payUnitCost ?? row.unitCost : undefined,
                                    payTotalCost: checked ? row.payTotalCost ?? row.totalCost : undefined,
                                  }
                                : row
                            )
                          );
                        }}
                      />
                      <span>{pt.useOverride}</span>
                    </label>
                    {it.hasPayOverride && (
                      <input
                        type="number"
                        min={0}
                        value={it.payTotalCost ?? it.totalCost}
                        onChange={(e) =>
                          setPrepItems((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, payTotalCost: Number(e.target.value) } : row
                            )
                          )
                        }
                        className="w-32 min-h-[34px] px-2 rounded border border-[#B87014] bg-white text-xs font-mono font-bold"
                      />
                    )}
                    <span className="text-xs font-mono font-bold text-[#0F4C5C] min-w-[90px] text-right">
                      {formatTzs(computePrepItemPayTotal(it))}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {renderPayeeEditor(pt.sectionProduction, productionPayees, setProductionPayees, pt.sectionProduction)}
        {renderPayeeEditor(pt.sectionCompilation, compilationPayees, setCompilationPayees, pt.sectionCompilation)}

        {/* Marking + Extra Markers */}
        {markingItems.length > 0 && (
          <div className="bg-white border border-[#C7D4D8] rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-bold text-[#0F4C5C]">{pt.sectionMarking}</h3>
            <div className="space-y-3">
              {markingItems.map((m, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-[#F5F8F9] border border-[#E7EFF1] space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-[#142024]">
                        {m.teacherName || '—'} · {m.subjectName} ({m.scriptsCount})
                      </div>
                      <div className="text-xs text-[#526369]">
                        {pt.defaultAmount}: <span className="font-mono">{formatTzs(m.totalCost)}</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(m.hasPayOverride)}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setMarkingItems((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? {
                                      ...row,
                                      hasPayOverride: checked,
                                      payScriptsCount: checked ? row.payScriptsCount ?? row.scriptsCount : undefined,
                                      payUnitCost: checked ? row.payUnitCost ?? row.unitCost : undefined,
                                      payTotalCost: checked ? row.payTotalCost ?? row.totalCost : undefined,
                                    }
                                  : row
                              )
                            );
                          }}
                        />
                        <span>{pt.useOverride}</span>
                      </label>
                      {m.hasPayOverride && (
                        <input
                          type="number"
                          min={0}
                          value={m.payTotalCost ?? m.totalCost}
                          onChange={(e) =>
                            setMarkingItems((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, payTotalCost: Number(e.target.value) } : row
                              )
                            )
                          }
                          className="w-32 min-h-[34px] px-2 rounded border border-[#B87014] bg-white text-xs font-mono font-bold"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setMarkingItems((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? {
                                    ...row,
                                    extraMarkers: [
                                      ...(row.extraMarkers || []),
                                      makeBlankPayee(`${row.subjectName} (Marker)`),
                                    ],
                                  }
                                : row
                            )
                          )
                        }
                        className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded border border-[#0F4C5C] text-[#0F4C5C] text-[11px] font-semibold bg-white cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{pt.addExtraMarker}</span>
                      </button>
                    </div>
                  </div>
                  {(m.extraMarkers || []).map((em, eIdx) => (
                    <div key={eIdx} className="grid grid-cols-1 md:grid-cols-12 gap-2 pl-4 border-l-2 border-[#0F4C5C]/30 items-center">
                      <select
                        value={em.teacherId}
                        onChange={(e) => {
                          const tr = teachers.find((x) => x.id === e.target.value);
                          setMarkingItems((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? {
                                    ...row,
                                    extraMarkers: (row.extraMarkers || []).map((x, j) =>
                                      j === eIdx
                                        ? {
                                            ...x,
                                            teacherId: e.target.value,
                                            teacherName: tr?.fullName || x.teacherName,
                                            teacherPhone: tr?.phone || x.teacherPhone,
                                          }
                                        : x
                                    ),
                                  }
                                : row
                            )
                          );
                        }}
                        className="md:col-span-5 min-h-[34px] px-2 rounded border border-[#C7D4D8] bg-white text-xs"
                      >
                        <option value="">--</option>
                        {teachers.map((tr) => (
                          <option key={tr.id} value={tr.id}>
                            {tr.fullName}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={em.detail}
                        onChange={(e) =>
                          setMarkingItems((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? {
                                    ...row,
                                    extraMarkers: (row.extraMarkers || []).map((x, j) =>
                                      j === eIdx ? { ...x, detail: e.target.value } : x
                                    ),
                                  }
                                : row
                            )
                          )
                        }
                        className="md:col-span-4 min-h-[34px] px-2 rounded border border-[#C7D4D8] bg-white text-xs"
                      />
                      <input
                        type="number"
                        min={0}
                        value={em.amount}
                        onChange={(e) =>
                          setMarkingItems((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? {
                                    ...row,
                                    extraMarkers: (row.extraMarkers || []).map((x, j) =>
                                      j === eIdx ? { ...x, amount: Number(e.target.value) } : x
                                    ),
                                  }
                                : row
                            )
                          )
                        }
                        className="md:col-span-2 min-h-[34px] px-2 rounded border border-[#C7D4D8] bg-white text-xs font-mono font-bold"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setMarkingItems((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? { ...row, extraMarkers: (row.extraMarkers || []).filter((_, j) => j !== eIdx) }
                                : row
                            )
                          )
                        }
                        className="md:col-span-1 p-1.5 rounded text-[#9E2A2B] hover:bg-[#FCDAD9] justify-self-end cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Invigilation Overrides */}
        {invigItems.length > 0 && (
          <div className="bg-white border border-[#C7D4D8] rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-bold text-[#0F4C5C]">{pt.sectionInvigilation}</h3>
            <div className="space-y-2">
              {invigItems.map((iv, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg bg-[#F5F8F9] border border-[#E7EFF1] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#142024]">
                      {iv.teacherName || '—'} · {ptBudget.roleStatusLabels[iv.roleStatus]}
                    </div>
                    <div className="text-xs text-[#526369]">
                      {pt.defaultAmount}: <span className="font-mono">{formatTzs(iv.cost)}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(iv.hasPayOverride)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setInvigItems((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? {
                                    ...row,
                                    hasPayOverride: checked,
                                    payQty: checked ? row.payQty ?? 1 : undefined,
                                    payUnitCost: checked ? row.payUnitCost ?? row.cost : undefined,
                                    payCost: checked ? row.payCost ?? row.cost : undefined,
                                  }
                                : row
                            )
                          );
                        }}
                      />
                      <span>{pt.useOverride}</span>
                    </label>
                    {iv.hasPayOverride && (
                      <input
                        type="number"
                        min={0}
                        value={iv.payCost ?? iv.cost}
                        onChange={(e) =>
                          setInvigItems((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, payCost: Number(e.target.value) } : row
                            )
                          )
                        }
                        className="w-32 min-h-[34px] px-2 rounded border border-[#B87014] bg-white text-xs font-mono font-bold"
                      />
                    )}
                    <span className="text-xs font-mono font-bold text-[#0F4C5C] min-w-[90px] text-right">
                      {formatTzs(computeInvigilationItemPayCost(iv))}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {renderPayeeEditor(pt.sectionLab, labPayees, setLabPayees, pt.sectionLab)}
      </div>

      {/* Printable Clean White A4 Payment Voucher / Sign-Off Sheet */}
      {budget && (
        <div className="print-sheet bg-white border border-[#C7D4D8] rounded-xl p-6 sm:p-8 space-y-5">
          <PrintHeader
            title={pt.voucherTitle}
            subtitle={budget.examTitle}
            metaLine={`${budget.className} · ${t.levels[budget.schoolLevel]}`}
          />

          <table className="print-table w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#E7EFF1] text-left">
                <th className="border border-[#C7D4D8] px-2.5 py-2">#</th>
                <th className="border border-[#C7D4D8] px-2.5 py-2">{pt.payeeNameCol}</th>
                <th className="border border-[#C7D4D8] px-2.5 py-2">{pt.roleDetailCol}</th>
                <th className="border border-[#C7D4D8] px-2.5 py-2">{pt.phoneCol}</th>
                <th className="border border-[#C7D4D8] px-2.5 py-2 text-right">{pt.amountCol}</th>
                <th className="border border-[#C7D4D8] px-2.5 py-2 w-28">{pt.signatureCol}</th>
              </tr>
            </thead>
            <tbody>
              {voucherRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="border border-[#C7D4D8] px-3 py-6 text-center text-[#526369]">
                    {pt.noPayees}
                  </td>
                </tr>
              ) : (
                voucherRows.map((row, idx) => (
                  <tr key={idx}>
                    <td className="border border-[#C7D4D8] px-2.5 py-2.5 font-mono">{idx + 1}</td>
                    <td className="border border-[#C7D4D8] px-2.5 py-2.5 font-medium">{row.name}</td>
                    <td className="border border-[#C7D4D8] px-2.5 py-2.5">
                      {row.section} — {row.detail}
                    </td>
                    <td className="border border-[#C7D4D8] px-2.5 py-2.5 font-mono">{row.phone}</td>
                    <td className="border border-[#C7D4D8] px-2.5 py-2.5 text-right font-mono tabular-nums font-semibold">
                      {formatTzs(row.amount)}
                    </td>
                    <td className="border border-[#C7D4D8] px-2.5 py-2.5 h-10" />
                  </tr>
                ))
              )}
              <tr className="bg-[#CBE7F0]/40 font-bold">
                <td colSpan={4} className="border border-[#C7D4D8] px-2.5 py-2.5 uppercase">
                  {pt.totalPayable}
                </td>
                <td className="border border-[#C7D4D8] px-2.5 py-2.5 text-right font-mono tabular-nums text-[#0F4C5C]">
                  {formatTzs(totalPayable)}
                </td>
                <td className="border border-[#C7D4D8] px-2.5 py-2.5" />
              </tr>
            </tbody>
          </table>

          <div className="print-avoid-break pt-8 grid grid-cols-3 gap-6 text-xs">
            <div className="border-t border-[#142024] pt-2">
              <div className="font-semibold">{pt.preparedBy}</div>
              <div className="mt-3 text-[#526369]">{ptBudget.dateLabel}: _____________</div>
            </div>
            <div className="border-t border-[#142024] pt-2">
              <div className="font-semibold">{pt.approvedBy}</div>
              <div className="mt-3 text-[#526369]">{ptBudget.dateLabel}: _____________</div>
            </div>
            <div className="border-t border-[#142024] pt-2">
              <div className="font-semibold">{pt.paidBy}</div>
              <div className="mt-3 text-[#526369]">{ptBudget.dateLabel}: _____________</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
