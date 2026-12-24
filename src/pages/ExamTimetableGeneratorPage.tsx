import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Shuffle,
  Printer,
  Download,
  CheckCircle2,
  AlertTriangle,
  SlidersHorizontal,
  ArrowRight,
  ShieldCheck,
  X,
  MoveRight,
  Scale,
  Award,
  Clock,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  analyzeOLevelFormsAndRegistration,
  auditExamTimetable,
  buildExamSlots,
  DEFAULT_SESSIONS,
  formatExamDate,
  generateOLevelExamTimetable,
  getWeightLabel,
  NECTA_STANDARD_SESSIONS,
  SCHOOL_COMPACT_SESSIONS,
  type ExamTimetableConfig,
  type OLevelFormKey,
  type ScheduledPaper,
  type SessionTemplate,
  type SubjectWeightTier,
} from '../lib/examTimetableEngine';
import { formatCsvRow, NATIONAL_EMBLEM_URL, resolveSchoolLogoSrc } from '../lib/imageUtils';
import { Modal } from '../components/Modal';
import type { AppRoute } from '../types/models';

const STORAGE_KEY = 'ema_exam_timetable_gen_v1';

type ViewTab = 'master' | 'by-form' | 'audit';

interface PersistedState {
  config: ExamTimetableConfig;
  manualOverrides: Record<string, boolean>;
  weightOverrides: Record<string, SubjectWeightTier>;
  seed: number;
}

function defaultStartDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  while (d.getDay() === 0 || d.getDay() === 6) {
    d.setDate(d.getDate() + 1);
  }
  return d.toISOString().slice(0, 10);
}

function loadSaved(isSw: boolean): PersistedState {
  const fallback: PersistedState = {
    config: {
      title: isSw
        ? 'RATIBA YA MITIHANI YA O-LEVEL'
        : 'O-LEVEL EXAMINATION TIMETABLE',
      startDate: defaultStartDate(),
      skipWeekends: true,
      mode: 'aligned',
      allowParallelDisjoint: true,
      enforceF13DisjointRule: true,
      enforceF4Exclusions: true,
      enforceWeightBalance: true,
      enforceNectaFormat: true,
      showNectaCodes: true,
      examSeries: 'CSEE',
      sessions: DEFAULT_SESSIONS,
    },
    manualOverrides: {},
    weightOverrides: {},
    seed: 1,
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      config: { ...fallback.config, ...(parsed.config || {}) },
      manualOverrides: parsed.manualOverrides || {},
      weightOverrides: parsed.weightOverrides || {},
      seed: typeof parsed.seed === 'number' ? parsed.seed : 1,
    };
  } catch {
    return fallback;
  }
}

interface ExamTimetableGeneratorPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const ExamTimetableGeneratorPage: React.FC<ExamTimetableGeneratorPageProps> = ({
  onNavigate,
}) => {
  const { profile, classes, students, subjects, language, notify } = useApp();
  const isSw = language === 'SW';

  const initial = useMemo(() => loadSaved(isSw), []);
  const [config, setConfig] = useState<ExamTimetableConfig>(initial.config);
  const [manualOverrides, setManualOverrides] = useState<Record<string, boolean>>(
    initial.manualOverrides
  );
  const [weightOverrides, setWeightOverrides] = useState<Record<string, SubjectWeightTier>>(
    initial.weightOverrides
  );
  const [seed, setSeed] = useState(initial.seed);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [viewTab, setViewTab] = useState<ViewTab>('master');
  const [selectedFormKey, setSelectedFormKey] = useState<OLevelFormKey>('F1');
  const [manualSlotEdits, setManualSlotEdits] = useState<Record<string, number>>({});
  const [movingPaper, setMovingPaper] = useState<ScheduledPaper | null>(null);

  // Persist config, inclusion overrides, and custom subject weights locally
  useEffect(() => {
    try {
      const payload: PersistedState = { config, manualOverrides, weightOverrides, seed };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }, [config, manualOverrides, weightOverrides, seed]);

  // Analyze real school O-Level classes, student subject registrations & curriculum exclusions
  const analysis = useMemo(
    () =>
      analyzeOLevelFormsAndRegistration({
        classes,
        students,
        subjects,
        enforceF13DisjointRule: config.enforceF13DisjointRule,
        enforceF4Exclusions: config.enforceF4Exclusions,
        manualOverrides,
        weightOverrides,
      }),
    [
      classes,
      students,
      subjects,
      config.enforceF13DisjointRule,
      config.enforceF4Exclusions,
      manualOverrides,
      weightOverrides,
    ]
  );

  // Keep selected form valid
  useEffect(() => {
    if (analysis.forms.length === 0) return;
    if (!analysis.forms.some((f) => f.key === selectedFormKey)) {
      setSelectedFormKey(analysis.forms[0].key);
    }
  }, [analysis.forms, selectedFormKey]);

  // Generate clash-free, weight-balanced, NECTA-formatted schedule
  const generated = useMemo(
    () => generateOLevelExamTimetable(analysis, config, seed),
    [analysis, config, seed]
  );

  // Apply any user manual slot moves on top and re-audit live
  const { slots, scheduled, audit } = useMemo(() => {
    if (Object.keys(manualSlotEdits).length === 0) {
      return generated;
    }
    const edited = generated.scheduled.map((item) => {
      const overrideSlot = manualSlotEdits[item.id];
      return overrideSlot !== undefined ? { ...item, slotIndex: overrideSlot } : item;
    });
    const maxSlot = edited.reduce((mx, it) => Math.max(mx, it.slotIndex), 0);
    const fullSlots = buildExamSlots(
      config.startDate,
      Math.max(maxSlot + 1, generated.slots.length),
      config.sessions,
      config.skipWeekends
    );
    const countMap = new Map<string, number>();
    for (const it of edited) {
      const k = `${it.formKey}__${it.slotIndex}`;
      countMap.set(k, (countMap.get(k) || 0) + 1);
    }
    const withParallel = edited.map((it) => ({
      ...it,
      isParallelCohort: (countMap.get(`${it.formKey}__${it.slotIndex}`) || 0) > 1,
    }));
    const liveAudit = auditExamTimetable(withParallel, fullSlots, analysis, config);
    return { slots: fullSlots, scheduled: withParallel, audit: liveAudit };
  }, [generated, manualSlotEdits, config, analysis]);

  const handleRegenerate = () => {
    setManualSlotEdits({});
    setSeed((s) => s + 1);
    notify(
      isSw
        ? 'Ratiba mpya ya NECTA imepangwa kwa kuzingatia uzito wa masomo!'
        : 'Fresh NECTA-aligned, weight-balanced timetable generated!',
      'success'
    );
  };

  const handleSessionCountChange = (count: 1 | 2 | 3) => {
    const base: SessionTemplate[] = [
      { id: 'S1', labelSw: 'Asubuhi', labelEn: 'Morning', startTime: '08:00', endTime: '11:00' },
      { id: 'S2', labelSw: 'Mchana', labelEn: 'Afternoon', startTime: '14:00', endTime: '17:00' },
      { id: 'S3', labelSw: 'Jioni', labelEn: 'Late', startTime: '14:30', endTime: '17:00' },
    ];
    setManualSlotEdits({});
    setConfig((c) => ({ ...c, sessions: base.slice(0, count) }));
  };

  const applySessionPreset = (preset: 'necta' | 'school') => {
    setManualSlotEdits({});
    setConfig((c) => ({
      ...c,
      sessions: preset === 'necta' ? NECTA_STANDARD_SESSIONS : SCHOOL_COMPACT_SESSIONS,
      enforceNectaFormat: preset === 'necta' ? true : c.enforceNectaFormat,
    }));
    notify(
      preset === 'necta'
        ? isSw
          ? 'Muda wa NECTA (08:00–11:00 / 14:00–17:00) umetumika.'
          : 'NECTA standard times (08:00–11:00 / 14:00–17:00) applied.'
        : isSw
          ? 'Muda mfupi wa shule (08:00–10:30 / 11:00–13:30) umetumika.'
          : 'Compact school times (08:00–10:30 / 11:00–13:30) applied.',
      'success'
    );
  };

  const updateSessionTime = (id: string, field: 'startTime' | 'endTime', value: string) => {
    setConfig((c) => ({
      ...c,
      sessions: c.sessions.map((s) => (s.id === id ? { ...s, [field]: value } : s)),
    }));
  };

  const toggleManualPaper = (formKey: OLevelFormKey, code: string, nextVal: boolean) => {
    setManualSlotEdits({});
    setManualOverrides((prev) => ({
      ...prev,
      [`${formKey}:${code}`]: nextVal,
    }));
  };

  const setSubjectWeight = (code: string, weight: SubjectWeightTier) => {
    setManualSlotEdits({});
    setWeightOverrides((prev) => ({
      ...prev,
      [code.toUpperCase()]: weight,
    }));
  };

  // Group slots by active days that actually contain at least 1 scheduled paper
  const activeSlotRows = useMemo(() => {
    const usedSlots = new Set(scheduled.map((p) => p.slotIndex));
    const maxSlot = usedSlots.size > 0 ? Math.max(...usedSlots) : -1;
    if (maxSlot < 0) return [];
    return slots.filter((s) => s.index <= maxSlot);
  }, [slots, scheduled]);

  const papersAt = (formKey: OLevelFormKey, slotIndex: number) =>
    scheduled.filter((p) => p.formKey === formKey && p.slotIndex === slotIndex);

  const handleExportCsv = () => {
    const headers = [
      'Date',
      'Session',
      'Time',
      ...analysis.forms.map((f) => (isSw ? f.labelSw : f.labelEn)),
    ];
    const rows = [formatCsvRow(headers)];
    for (const sl of activeSlotRows) {
      const cells = analysis.forms.map((f) => {
        const ps = papersAt(f.key, sl.index);
        if (ps.length === 0) return '—';
        return ps
          .map(
            (p) =>
              `${p.subjectName} (${p.nectaCode !== '—' ? `NECTA ${p.nectaCode}` : p.subjectCode}, ${p.durationLabel}h, ${getWeightLabel(p.weight, isSw)}) [${p.studentCount}]`
          )
          .join(' || ');
      });
      rows.push(
        formatCsvRow([
          sl.dateKey,
          isSw ? sl.sessionLabelSw : sl.sessionLabelEn,
          `${sl.startTime}-${sl.endTime}`,
          ...cells,
        ])
      );
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `necta_exam_timetable_${config.startDate}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    const prevTitle = document.title;
    const slug = (config.title || 'exam_timetable').replace(/[^a-zA-Z0-9]+/g, '_');
    document.title = `${slug}_${config.startDate}`;
    window.setTimeout(() => {
      window.print();
      window.setTimeout(() => {
        document.title = prevTitle;
      }, 600);
    }, 100);
  };

  const logoSrc = resolveSchoolLogoSrc(profile?.schoolLogoBase64);
  const schoolName = (profile?.schoolName || (isSw ? 'SHULE YETU' : 'OUR SCHOOL')).toUpperCase();

  const rowSpanMeta = useMemo(() => {
    const map = new Map<number, { isFirst: boolean; span: number }>();
    for (let i = 0; i < activeSlotRows.length; i++) {
      const dayKey = activeSlotRows[i].dayIndex;
      const prevSame = i > 0 && activeSlotRows[i - 1].dayIndex === dayKey;
      if (prevSame) {
        map.set(activeSlotRows[i].index, { isFirst: false, span: 0 });
      } else {
        let span = 1;
        while (
          i + span < activeSlotRows.length &&
          activeSlotRows[i + span].dayIndex === dayKey
        ) {
          span++;
        }
        map.set(activeSlotRows[i].index, { isFirst: true, span });
      }
    }
    return map;
  }, [activeSlotRows]);

  const anyStudentRegisteredSubjects = students.some((s) => (s.subjectCodes || []).length > 0);
  const formsToDisplay =
    viewTab === 'by-form'
      ? analysis.forms.filter((f) => f.key === selectedFormKey)
      : analysis.forms;

  const weightBadgeClass = (weight: SubjectWeightTier) => {
    if (weight === 'HEAVY') {
      return 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]';
    }
    if (weight === 'MEDIUM') {
      return 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]';
    }
    return 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]';
  };

  const examSeriesLabel =
    config.examSeries === 'CSEE'
      ? isSw
        ? 'Muundo wa NECTA CSEE (Kidato cha IV)'
        : 'NECTA CSEE Format (Form IV)'
      : config.examSeries === 'FTNA'
        ? isSw
          ? 'Muundo wa NECTA FTNA (Kidato cha II)'
          : 'NECTA FTNA Format (Form II)'
        : isSw
          ? 'Mitihani ya Ndani ya Shule'
          : 'Internal School Examinations';

  // Unique subjects list for quick weight customization in Audit tab
  const uniqueSubjectsList = useMemo(() => {
    const map = new Map<string, { code: string; name: string; weight: SubjectWeightTier; nectaCode: string; durationLabel: string }>();
    for (const f of analysis.forms) {
      for (const p of analysis.papersByForm[f.key]) {
        if (!map.has(p.code)) {
          map.set(p.code, {
            code: p.code,
            name: p.name,
            weight: p.nectaMeta.weight,
            nectaCode: p.nectaMeta.nectaCode,
            durationLabel: p.nectaMeta.durationLabel,
          });
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      const order: Record<SubjectWeightTier, number> = { HEAVY: 0, MEDIUM: 1, LIGHT: 2 };
      const diff = order[a.weight] - order[b.weight];
      if (diff !== 0) return diff;
      return a.name.localeCompare(b.name);
    });
  }, [analysis]);

  return (
    <div className="space-y-5">
      {/* Screen Controls (hidden on print) */}
      <div className="no-print space-y-4">
        <section className="bg-white border border-[#C7D4D8] rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#4338CA]">
                <span>{isSw ? 'Ratiba ya O-Level (NECTA)' : 'O-Level NECTA Schedule'}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {audit.totalDays} {isSw ? 'Siku' : 'Days'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {audit.totalPapers} {isSw ? 'Mitihani' : 'Papers'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {audit.totalPaperCopies} {isSw ? 'Nakala' : 'Copies'}
                </span>
              </div>
              <p className="mt-1 text-sm text-[#526369]">
                {isSw
                  ? 'Inapanga ratiba ya mitihani kwa vidato vyote vya O-Level kwa kuzingatia uzito wa masomo (mazito asubuhi pekee, siku moja somo zito moja), vigezo vya NECTA, na usajili halisi wa wanafunzi.'
                  : 'Builds clash-free O-Level exam timetables honoring subject cognitive weight (heavy papers morning-only, max 1 heavy/day), NECTA format rules, and real student registrations.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSettingsOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap ${
                  settingsOpen
                    ? 'bg-[#4338CA] border-[#4338CA] text-white'
                    : 'bg-white border-[#C7D4D8] text-[#1E1B4B] hover:bg-[#EEF2FF]'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>{isSw ? 'Mipangilio & NECTA' : 'Settings & NECTA'}</span>
              </button>
              <button
                type="button"
                onClick={handleRegenerate}
                disabled={analysis.forms.length === 0}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg bg-[#4338CA] hover:bg-[#3730A3] text-white text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <Shuffle className="w-4 h-4" />
                <span>{isSw ? 'Panga Upya' : 'Regenerate'}</span>
              </button>
              {activeSlotRows.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-[#142024] text-xs sm:text-sm font-medium hover:bg-[#F5F8F9] cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" />
                    <span>CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-lg bg-[#0F4C5C] hover:bg-[#0B3A46] text-white text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-4 h-4" />
                    <span>{isSw ? 'Pakua PDF' : 'Print PDF'}</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Live Status / NECTA & Curriculum Verification Strip */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2.5 pt-3 border-t border-[#E7EFF1] text-xs">
            <div
              className={`rounded-xl px-3.5 py-2.5 border flex items-start gap-2.5 ${
                audit.conflictCount === 0
                  ? 'bg-[#F0FDF4] border-[#86EFAC] text-[#14532D]'
                  : 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]'
              }`}
            >
              {audit.conflictCount === 0 ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#16A34A]" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
              )}
              <div>
                <div className="font-bold">
                  {audit.conflictCount === 0
                    ? isSw
                      ? 'Migongano: 0 (Safi)'
                      : 'Clashes: 0 (Clean)'
                    : isSw
                      ? `Migongano: ${audit.conflictCount}`
                      : `Conflicts: ${audit.conflictCount}`}
                </div>
                <div className="opacity-85 mt-0.5">
                  {anyStudentRegisteredSubjects
                    ? isSw
                      ? 'Imethibitishwa kwa usajili halisi.'
                      : 'Verified on real student registrations.'
                    : isSw
                      ? 'Bila usajili — masomo yametenganishwa.'
                      : 'No student reg yet — papers separated.'}
                </div>
              </div>
            </div>

            <div
              className={`rounded-xl px-3.5 py-2.5 border flex items-start gap-2.5 ${
                audit.balanceScore >= 90
                  ? 'bg-[#F0F9FF] border-[#7DD3FC] text-[#0C4A6E]'
                  : 'bg-[#FFFBEB] border-[#FCD34D] text-[#78350F]'
              }`}
            >
              <Scale className="w-4 h-4 shrink-0 mt-0.5 text-[#0284C7]" />
              <div>
                <div className="font-bold flex items-center gap-1.5">
                  <span>{isSw ? 'Uzito & NECTA' : 'Weight & NECTA'}</span>
                  <span className="font-mono tabular-nums">{audit.balanceScore}/100</span>
                </div>
                <div className="opacity-85 mt-0.5">
                  {isSw
                    ? `Mazito asubuhi: ${audit.heavyInMorningCount}/${audit.heavyCount} · Mchana: ${audit.heavyInAfternoonCount} · Siku 2x zito: ${audit.doubleHeavyDays.length}`
                    : `Heavy AM: ${audit.heavyInMorningCount}/${audit.heavyCount} · PM: ${audit.heavyInAfternoonCount} · 2x heavy days: ${audit.doubleHeavyDays.length}`}
                </div>
              </div>
            </div>

            <div className="rounded-xl px-3.5 py-2.5 border border-[#C7D2FE] bg-[#EEF2FF] text-[#1E1B4B] flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#4338CA]" />
              <div>
                <div className="font-bold">
                  {isSw ? 'Kanuni ya F1–F3' : 'Form 1–3 Rule'}
                </div>
                <div className="opacity-85 mt-0.5">
                  {config.enforceF13DisjointRule
                    ? isSw
                      ? 'PHY/CHEM ⟂ HIST (vinaenda sambamba).'
                      : 'PHY/CHEM ⟂ HIST (parallel allowed).'
                    : isSw
                      ? 'Kanuni hii imezimwa.'
                      : 'Turned off.'}
                </div>
              </div>
            </div>

            <div className="rounded-xl px-3.5 py-2.5 border border-[#FDE68A] bg-[#FFFBEB] text-[#78350F] flex items-start gap-2.5">
              <Award className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" />
              <div>
                <div className="font-bold">
                  {isSw ? 'Kanuni ya Kidato cha IV' : 'Form 4 Rule'}
                </div>
                <div className="opacity-85 mt-0.5">
                  {config.enforceF4Exclusions
                    ? isSw
                      ? `Bila HTM & Business (${audit.f4ExcludedPapers.length} yameondolewa).`
                      : `No HTM & Business (${audit.f4ExcludedPapers.length} excluded).`
                    : isSw
                      ? 'Kanuni hii imezimwa.'
                      : 'Turned off.'}
                </div>
              </div>
            </div>
          </div>

          {/* Expandable Settings & NECTA Criteria Drawer */}
          {settingsOpen && (
            <div className="pt-4 border-t border-[#E7EFF1] grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-6 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#4338CA]">
                  {isSw ? 'Muda na Muundo wa NECTA' : 'Timing & NECTA Series'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-[#526369] mb-1">
                      {isSw ? 'Kichwa cha Ratiba' : 'Timetable Title'}
                    </label>
                    <input
                      type="text"
                      value={config.title}
                      onChange={(e) => setConfig((c) => ({ ...c, title: e.target.value }))}
                      className="w-full min-h-[38px] px-3 rounded-lg border border-[#C7D4D8] text-sm font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#526369] mb-1">
                      {isSw ? 'Tarehe ya Kuanza' : 'Start Date'}
                    </label>
                    <input
                      type="date"
                      value={config.startDate}
                      onChange={(e) => setConfig((c) => ({ ...c, startDate: e.target.value }))}
                      className="w-full min-h-[38px] px-3 rounded-lg border border-[#C7D4D8] text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#526369] mb-1">
                      {isSw ? 'Aina ya Muundo' : 'Exam Format Series'}
                    </label>
                    <select
                      value={config.examSeries}
                      onChange={(e) =>
                        setConfig((c) => ({
                          ...c,
                          examSeries: e.target.value as ExamTimetableConfig['examSeries'],
                        }))
                      }
                      className="w-full min-h-[38px] px-2.5 rounded-lg border border-[#C7D4D8] text-sm bg-white"
                    >
                      <option value="CSEE">NECTA CSEE (O-Level)</option>
                      <option value="FTNA">NECTA FTNA (Form II)</option>
                      <option value="SCHOOL">{isSw ? 'Shule / Mock / Muhula' : 'School / Term / Mock'}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#526369] mb-1">
                      {isSw ? 'Vipindi kwa Siku' : 'Sessions per Day'}
                    </label>
                    <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F1F5F9]">
                      {([1, 2, 3] as const).map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => handleSessionCountChange(cnt)}
                          className={`min-h-[30px] rounded-md text-xs font-bold cursor-pointer ${
                            config.sessions.length === cnt
                              ? 'bg-white text-[#4338CA] shadow-sm'
                              : 'text-[#64748B]'
                          }`}
                        >
                          {cnt}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col justify-end">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => applySessionPreset('necta')}
                        className="min-h-[34px] px-2.5 rounded-lg border border-[#4338CA]/40 bg-[#EEF2FF] text-[#312E81] text-[11px] font-semibold cursor-pointer hover:bg-[#E0E7FF]"
                      >
                        {isSw ? 'Muda wa NECTA' : 'NECTA Hours'}
                      </button>
                      <button
                        type="button"
                        onClick={() => applySessionPreset('school')}
                        className="min-h-[34px] px-2.5 rounded-lg border border-[#C7D4D8] bg-white text-[#334155] text-[11px] font-semibold cursor-pointer hover:bg-[#F8FAFC]"
                      >
                        {isSw ? 'Muda Mfupi' : 'Compact Hours'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Editable Session Times */}
                <div className="space-y-2 pt-1">
                  {config.sessions.map((ses) => (
                    <div key={ses.id} className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="w-20 font-semibold text-[#1E1B4B]">
                        {isSw ? ses.labelSw : ses.labelEn}
                      </span>
                      <input
                        type="time"
                        value={ses.startTime}
                        onChange={(e) => updateSessionTime(ses.id, 'startTime', e.target.value)}
                        className="min-h-[34px] px-2 rounded-lg border border-[#C7D4D8] font-mono"
                      />
                      <span className="text-[#64748B]">–</span>
                      <input
                        type="time"
                        value={ses.endTime}
                        onChange={(e) => updateSessionTime(ses.id, 'endTime', e.target.value)}
                        className="min-h-[34px] px-2 rounded-lg border border-[#C7D4D8] font-mono"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#4338CA]">
                  {isSw ? 'Vigezo vya Upangaji, Uzito & NECTA' : 'Weight & NECTA Criteria'}
                </h3>

                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      {
                        id: 'aligned',
                        sw: 'Panga Sawa Vidato Vyote',
                        en: 'Align Across Forms',
                      },
                      {
                        id: 'compact',
                        sw: 'Siku Chache Zaidi',
                        en: 'Compact (Fewest Days)',
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setManualSlotEdits({});
                        setConfig((c) => ({ ...c, mode: opt.id }));
                      }}
                      className={`min-h-[38px] px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                        config.mode === opt.id
                          ? 'bg-[#4338CA] border-[#4338CA] text-white'
                          : 'bg-white border-[#C7D4D8] text-[#142024]'
                      }`}
                    >
                      {isSw ? opt.sw : opt.en}
                    </button>
                  ))}
                </div>

                <div className="space-y-2 text-xs text-[#1E293B]">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.enforceWeightBalance}
                      onChange={(e) => {
                        setManualSlotEdits({});
                        setConfig((c) => ({ ...c, enforceWeightBalance: e.target.checked }));
                      }}
                      className="w-4 h-4 accent-[#4338CA] mt-0.5 shrink-0"
                    />
                    <span>
                      <strong>{isSw ? 'Uzito wa Masomo:' : 'Subject Weight Balance:'}</strong>{' '}
                      {isSw
                        ? 'Masomo mazito (Math, Physics, Chemistry, Biology, BK, Commerce) asubuhi pekee, isizidi somo 1 zito kwa siku, na yapewe nafasi ya siku.'
                        : 'Heavy subjects morning-only, max 1 heavy paper per day, with breathing days between core STEM papers.'}
                    </span>
                  </label>
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.enforceNectaFormat}
                      onChange={(e) => {
                        setManualSlotEdits({});
                        setConfig((c) => ({ ...c, enforceNectaFormat: e.target.checked }));
                      }}
                      className="w-4 h-4 accent-[#4338CA] mt-0.5 shrink-0"
                    />
                    <span>
                      <strong>{isSw ? 'NECTA Format Criteria:' : 'NECTA Format Criteria:'}</strong>{' '}
                      {isSw
                        ? 'Fungua siku ya 1 na Civics/masomo ya msingi (si Math/Physics), weka muda wa saa 3:00/2:30 na maelekezo rasmi ya mtihani.'
                        : 'Open Day 1 with Civics/core papers (not Math/Physics), show 3:00/2:30 durations and official exam instructions.'}
                    </span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showNectaCodes}
                      onChange={(e) =>
                        setConfig((c) => ({ ...c, showNectaCodes: e.target.checked }))
                      }
                      className="w-4 h-4 accent-[#4338CA] shrink-0"
                    />
                    <span>
                      {isSw
                        ? 'Onyesha namba rasmi za NECTA (mf. 041, 031, 011) na uzito kwenye jedwali'
                        : 'Show official NECTA codes (e.g. 041, 031, 011) and weight tags on cells'}
                    </span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.skipWeekends}
                      onChange={(e) => setConfig((c) => ({ ...c, skipWeekends: e.target.checked }))}
                      className="w-4 h-4 accent-[#4338CA] shrink-0"
                    />
                    <span>{isSw ? 'Ruka Jumamosi na Jumapili' : 'Skip weekends (Sat & Sun)'}</span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.allowParallelDisjoint}
                      onChange={(e) => {
                        setManualSlotEdits({});
                        setConfig((c) => ({ ...c, allowParallelDisjoint: e.target.checked }));
                      }}
                      className="w-4 h-4 accent-[#4338CA] shrink-0"
                    />
                    <span>
                      {isSw
                        ? 'Ruhusu masomo yasiyoingiliana kufanyika sambamba (mf. PHY ∥ HIST)'
                        : 'Allow non-overlapping subjects in parallel (e.g. PHY ∥ HIST)'}
                    </span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.enforceF13DisjointRule}
                      onChange={(e) => {
                        setManualSlotEdits({});
                        setConfig((c) => ({ ...c, enforceF13DisjointRule: e.target.checked }));
                      }}
                      className="w-4 h-4 accent-[#4338CA] shrink-0"
                    />
                    <span>
                      {isSw
                        ? 'F1–F3: Wanaosoma Physics/Chemistry hawasomi History'
                        : 'F1–F3: Physics/Chemistry students do not take History'}
                    </span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.enforceF4Exclusions}
                      onChange={(e) => {
                        setManualSlotEdits({});
                        setConfig((c) => ({ ...c, enforceF4Exclusions: e.target.checked }));
                      }}
                      className="w-4 h-4 accent-[#4338CA] shrink-0"
                    />
                    <span>
                      {isSw
                        ? 'F4: Ondoa Historia ya Tanzania na Maadili & Business Studies'
                        : 'F4: Exclude Historia ya Tanzania na Maadili & Business Studies'}
                    </span>
                  </label>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Empty State if no O-Level classes exist */}
        {analysis.forms.length === 0 ? (
          <section className="bg-white border border-[#C7D4D8] rounded-2xl py-16 px-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#E0E7FF] text-[#4338CA] flex items-center justify-center mx-auto mb-4">
              <CalendarClock className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-[#142024]">
              {isSw
                ? 'Hakuna Vidato vya O-Level Vilivyosajiliwa'
                : 'No O-Level Classes Found'}
            </h3>
            <p className="text-sm text-[#526369] mt-1.5 max-w-md mx-auto">
              {isSw
                ? 'Ongeza madarasa ya O-Level (FORM ONE, FORM TWO, FORM THREE, FORM FOUR) kwenye Mipangilio, kisha sajili masomo ya wanafunzi ili kupanga ratiba moja kwa moja.'
                : 'Create O-Level classes (FORM ONE, FORM TWO, FORM THREE, FORM FOUR) in Settings, then register student subjects to auto-generate the timetable.'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="mt-5 inline-flex items-center gap-2 min-h-[42px] px-5 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] text-white text-sm font-semibold cursor-pointer"
            >
              <span>{isSw ? 'Nenda Kwenye Mipangilio' : 'Go to Settings'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </section>
        ) : (
          <>
            {/* View Tabs */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="inline-flex items-center p-1 rounded-xl bg-[#E2E8F0] w-fit flex-wrap">
                {(
                  [
                    { id: 'master', sw: 'Ratiba Kuu (Vidato Vyote)', en: 'Master Matrix' },
                    { id: 'by-form', sw: 'Kwa Kidato', en: 'By Form' },
                    {
                      id: 'audit',
                      sw: `Ukaguzi, Uzito & NECTA (${audit.conflictCount})`,
                      en: `Audit, Weight & NECTA (${audit.conflictCount})`,
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setViewTab(tab.id)}
                    className={`min-h-[36px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                      viewTab === tab.id
                        ? 'bg-white text-[#1E1B4B] shadow-sm'
                        : 'text-[#475569] hover:text-[#1E1B4B]'
                    }`}
                  >
                    {isSw ? tab.sw : tab.en}
                  </button>
                ))}
              </div>

              {viewTab === 'by-form' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {analysis.forms.map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setSelectedFormKey(f.key)}
                      className={`min-h-[34px] px-3.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                        selectedFormKey === f.key
                          ? 'bg-[#4338CA] border-[#4338CA] text-white'
                          : 'bg-white border-[#C7D4D8] text-[#142024] hover:bg-[#EEF2FF]'
                      }`}
                    >
                      {isSw ? f.labelSw : f.labelEn}
                    </button>
                  ))}
                </div>
              )}

              {viewTab !== 'audit' && !anyStudentRegisteredSubjects && (
                <button
                  type="button"
                  onClick={() => onNavigate('students')}
                  className="text-xs font-semibold text-[#4338CA] hover:underline cursor-pointer self-start sm:self-auto"
                >
                  {isSw ? 'Sajili masomo ya wanafunzi →' : 'Register student subjects →'}
                </button>
              )}
            </div>

            {/* Registration Warning Callout */}
            {audit.registrationWarnings.length > 0 && (
              <div className="rounded-xl border border-[#F59E0B]/45 bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" />
                  <span>
                    {isSw
                      ? `Zingatio la usajili: Kuna rekodi ${audit.registrationWarnings.length} za wanafunzi zinazokinzana na kanuni ya mtaala (mf. F1–F3 yenye PHY+HIST au F4 yenye HTM/Business).`
                      : `Registration note: ${audit.registrationWarnings.length} student record(s) conflict with the curriculum rules (e.g. F1–F3 PHY+HIST or F4 HTM/Business).`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setViewTab('audit')}
                  className="font-bold underline shrink-0 cursor-pointer"
                >
                  {isSw ? 'Fungua Ukaguzi' : 'View Audit'}
                </button>
              </div>
            )}

            {/* AUDIT, WEIGHT & NECTA CRITERIA TAB */}
            {viewTab === 'audit' && (
              <div className="space-y-5">
                {/* NECTA & Weight Quality Report Card */}
                <section className="bg-white border border-[#C7D4D8] rounded-2xl overflow-hidden">
                  <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-[#E7EFF1] flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#0B2545]">
                      {isSw
                        ? 'Tathmini ya Uzito wa Masomo & Vigezo vya NECTA'
                        : 'Subject Weight & NECTA Format Assessment'}
                    </h3>
                    <span
                      className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${
                        audit.balanceScore >= 90
                          ? 'bg-[#F0FDF4] text-[#15803D] border-[#86EFAC]'
                          : 'bg-[#FFFBEB] text-[#B45309] border-[#FCD34D]'
                      }`}
                    >
                      {isSw ? 'Alama ya Ubora:' : 'Balance Score:'} {audit.balanceScore}/100
                    </span>
                  </div>
                  <div className="p-4 sm:p-5 grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2]/60 p-3">
                      <div className="text-[#991B1B] font-semibold">
                        {isSw ? 'Masomo Mazito (Juu)' : 'Heavy Papers'}
                      </div>
                      <div className="mt-1 text-xl font-extrabold text-[#7F1D1D] font-mono tabular-nums">
                        {audit.heavyCount}
                      </div>
                      <div className="text-[11px] text-[#991B1B]/85 mt-0.5">
                        {audit.heavyInMorningCount} {isSw ? 'asubuhi' : 'AM'} · {audit.heavyInAfternoonCount}{' '}
                        {isSw ? 'mchana' : 'PM'}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/60 p-3">
                      <div className="text-[#1E40AF] font-semibold">
                        {isSw ? 'Uzito wa Kati' : 'Medium Papers'}
                      </div>
                      <div className="mt-1 text-xl font-extrabold text-[#1E3A8A] font-mono tabular-nums">
                        {audit.mediumCount}
                      </div>
                      <div className="text-[11px] text-[#1E40AF]/85 mt-0.5">
                        {isSw ? 'Lugha & Jamii' : 'Languages & Humanities'}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5]/60 p-3">
                      <div className="text-[#065F46] font-semibold">
                        {isSw ? 'Uzito wa Chini' : 'Light Papers'}
                      </div>
                      <div className="mt-1 text-xl font-extrabold text-[#064E3B] font-mono tabular-nums">
                        {audit.lightCount}
                      </div>
                      <div className="text-[11px] text-[#065F46]/85 mt-0.5">
                        {isSw ? 'Dini & Chaguzi' : 'Religion & Electives'}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/60 p-3">
                      <div className="text-[#3730A3] font-semibold">
                        {isSw ? 'Ufunguzi wa Siku ya 1' : 'Day 1 Opener'}
                      </div>
                      <div className="mt-1 text-sm font-bold text-[#1E1B4B]">
                        {audit.openingDayAligned
                          ? isSw
                            ? 'Safi (Si Somo Zito)'
                            : 'Balanced (Non-Heavy)'
                          : isSw
                            ? 'Inaanza na Somo Zito'
                            : 'Starts Heavy'}
                      </div>
                      <div className="text-[11px] text-[#3730A3]/85 mt-0.5">
                        {isSw
                          ? `Siku zenye 2+ mazito: ${audit.doubleHeavyDays.length}`
                          : `Days with 2+ heavy: ${audit.doubleHeavyDays.length}`}
                      </div>
                    </div>
                  </div>

                  {(audit.doubleHeavyDays.length > 0 || audit.consecutiveCoreStemWarnings.length > 0) && (
                    <div className="px-5 pb-4 space-y-2 text-xs">
                      {audit.doubleHeavyDays.map((d, i) => (
                        <div
                          key={`dh-${i}`}
                          className="px-3 py-2 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B]"
                        >
                          <strong>{d.formKey}</strong> · {formatExamDate(d.dateKey, language)}:{' '}
                          {isSw
                            ? `Masomo mazito ${d.subjects.length} siku moja (${d.subjects.join(', ')})`
                            : `${d.subjects.length} heavy papers on the same day (${d.subjects.join(', ')})`}
                        </div>
                      ))}
                      {audit.consecutiveCoreStemWarnings.map((cs, i) => (
                        <div
                          key={`cs-${i}`}
                          className="px-3 py-2 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E]"
                        >
                          <strong>{cs.formKey}</strong>:{' '}
                          {isSw
                            ? `Masomo ya msingi ya sayansi/hesabu yamefuatana (${cs.subjectA} → ${cs.subjectB})`
                            : `Back-to-back core STEM papers (${cs.subjectA} → ${cs.subjectB})`}
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Customize Subject Weight Tiers */}
                <section className="bg-white border border-[#C7D4D8] rounded-2xl overflow-hidden">
                  <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-[#E7EFF1] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#142024]">
                        {isSw
                          ? 'Uzito wa Kila Somo (Bonyeza Kubadilisha)'
                          : 'Subject Weight Classification (Click to Override)'}
                      </h3>
                      <p className="text-[11px] text-[#526369] mt-0.5">
                        {isSw
                          ? 'Masomo yenye uzito wa JUU hupangwa asubuhi pekee na hayatakaa mawili siku moja.'
                          : 'HEAVY subjects are placed morning-only with no two heavy papers on the same day.'}
                      </p>
                    </div>
                    {Object.keys(weightOverrides).length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setManualSlotEdits({});
                          setWeightOverrides({});
                        }}
                        className="text-xs font-semibold text-[#4338CA] hover:underline cursor-pointer"
                      >
                        {isSw ? 'Rejesha Uzito wa NECTA' : 'Reset to NECTA Defaults'}
                      </button>
                    )}
                  </div>
                  <div className="divide-y divide-[#F1F5F9] max-h-80 overflow-y-auto">
                    {uniqueSubjectsList.map((s) => (
                      <div
                        key={s.code}
                        className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono font-bold text-[#1E1B4B] w-12 shrink-0">
                            {s.nectaCode !== '—' ? s.nectaCode : s.code}
                          </span>
                          <span className="font-semibold text-[#142024] truncate">{s.name}</span>
                          <span className="text-[11px] text-[#64748B] font-mono shrink-0">
                            {s.durationLabel}h
                          </span>
                        </div>
                        <div className="inline-flex items-center gap-1 bg-[#F1F5F9] p-0.5 rounded-lg">
                          {(['HEAVY', 'MEDIUM', 'LIGHT'] as const).map((tier) => (
                            <button
                              key={tier}
                              type="button"
                              onClick={() => setSubjectWeight(s.code, tier)}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                                s.weight === tier
                                  ? tier === 'HEAVY'
                                    ? 'bg-[#DC2626] text-white'
                                    : tier === 'MEDIUM'
                                      ? 'bg-[#2563EB] text-white'
                                      : 'bg-[#059669] text-white'
                                  : 'text-[#475569] hover:text-[#0F172A]'
                              }`}
                            >
                              {getWeightLabel(tier, isSw)}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Conflicts List */}
                {audit.conflicts.length > 0 && (
                  <section className="bg-white border border-[#FCA5A5] rounded-2xl overflow-hidden">
                    <div className="px-5 py-3 bg-[#FEF2F2] border-b border-[#FECACA] text-sm font-bold text-[#991B1B]">
                      {isSw
                        ? `Migongano Iliyopatikana (${audit.conflicts.length})`
                        : `Conflicts Found (${audit.conflicts.length})`}
                    </div>
                    <ul className="divide-y divide-[#FEE2E2] text-xs">
                      {audit.conflicts.map((c, idx) => (
                        <li key={idx} className="px-5 py-2.5 flex flex-wrap items-center gap-2 text-[#7F1D1D]">
                          <strong className="font-mono">{c.formKey}</strong>
                          <span>·</span>
                          <span>
                            {c.dateKey} ({c.sessionId})
                          </span>
                          <span>·</span>
                          <span className="font-mono font-semibold">
                            {c.subjectA} × {c.subjectB}
                          </span>
                          <span>·</span>
                          <span>
                            {c.reason === 'F4_FORBIDDEN'
                              ? isSw
                                ? 'Somo hili halitakiwi F4'
                                : 'Excluded for F4'
                              : c.reason === 'STUDENT_OVERLAP'
                                ? isSw
                                  ? `Wanafunzi ${c.overlapStudents} wanasoma yote mawili`
                                  : `${c.overlapStudents} student(s) take both`
                                : isSw
                                  ? 'Haijathibitishwa kwa usajili wa wanafunzi'
                                  : 'Unverified student overlap'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {/* Valid Parallel Sittings */}
                <section className="bg-white border border-[#C7D4D8] rounded-2xl overflow-hidden">
                  <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-[#E7EFF1]">
                    <h3 className="text-sm font-bold text-[#142024]">
                      {isSw
                        ? `Masomo Yanayokwenda Sambamba Bila Kugongana (${audit.parallelPairs.length})`
                        : `Clash-Free Parallel Sittings (${audit.parallelPairs.length})`}
                    </h3>
                  </div>
                  {audit.parallelPairs.length === 0 ? (
                    <div className="p-5 text-sm text-[#526369]">
                      {isSw
                        ? 'Kila somo limepangwa kwenye kipindi chake peke yake.'
                        : 'Every subject is currently scheduled in its own dedicated slot.'}
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E7EFF1]">
                      {audit.parallelPairs.map((pp, i) => (
                        <div key={i} className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-bold text-[#4338CA]">{pp.formKey}</span>
                            <span className="text-[#94A3B8]">·</span>
                            <span className="font-mono font-semibold text-[#142024]">
                              {pp.subjects.join('  ∥  ')}
                            </span>
                            <span className="text-[#94A3B8]">·</span>
                            <span className="text-[#526369]">
                              {formatExamDate(pp.dateKey, language)} ({pp.sessionId})
                            </span>
                          </div>
                          <span className="text-xs font-semibold text-[#15803D]">
                            {pp.ruleBasedDisjoint
                              ? isSw
                                ? 'Mtaala: PHY/CHEM ⟂ HIST'
                                : 'Curriculum: PHY/CHEM ⟂ HIST'
                              : isSw
                                ? `Mgongano: ${pp.studentOverlap}`
                                : `Overlap: ${pp.studentOverlap}`}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Per-Form Subject Registration & Inclusion Checkboxes */}
                <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {analysis.forms.map((form) => {
                    const list = analysis.papersByForm[form.key];
                    return (
                      <div
                        key={form.key}
                        className="bg-white border border-[#C7D4D8] rounded-2xl overflow-hidden"
                      >
                        <div className="px-4 py-3 bg-[#F8FAFC] border-b border-[#E7EFF1] flex items-center justify-between gap-2">
                          <div>
                            <h4 className="text-sm font-bold text-[#142024]">
                              {isSw ? form.labelSw : form.labelEn}
                            </h4>
                            <div className="text-[11px] text-[#526369] tabular-nums">
                              {form.classNames.join(', ')} · {form.studentCount}{' '}
                              {isSw ? 'wanafunzi' : 'students'} · {form.studentsWithSubjectsCount}{' '}
                              {isSw ? 'wamesajili masomo' : 'with registered subjects'}
                            </div>
                          </div>
                        </div>
                        <div className="divide-y divide-[#F1F5F9] max-h-72 overflow-y-auto">
                          {list.length === 0 ? (
                            <div className="p-4 text-xs text-[#64748B]">
                              {isSw ? 'Hakuna masomo bado.' : 'No subjects yet.'}
                            </div>
                          ) : (
                            list.map((p) => (
                              <label
                                key={p.code}
                                className={`px-4 py-2 flex items-center justify-between gap-3 text-xs cursor-pointer hover:bg-[#F8FAFC] ${
                                  !p.included ? 'opacity-60' : ''
                                }`}
                              >
                                <span className="flex items-center gap-2.5 min-w-0">
                                  <input
                                    type="checkbox"
                                    checked={p.included}
                                    onChange={(e) =>
                                      toggleManualPaper(form.key, p.code, e.target.checked)
                                    }
                                    className="w-4 h-4 accent-[#4338CA] shrink-0"
                                  />
                                  <span className="font-mono font-bold text-[#1E1B4B] shrink-0">
                                    {p.nectaMeta.nectaCode !== '—' ? p.nectaMeta.nectaCode : p.code}
                                  </span>
                                  <span className="truncate text-[#334155]">{p.name}</span>
                                </span>
                                <span className="shrink-0 flex items-center gap-2">
                                  <span
                                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${weightBadgeClass(p.nectaMeta.weight)}`}
                                  >
                                    {getWeightLabel(p.nectaMeta.weight, isSw)}
                                  </span>
                                  <span className="font-mono tabular-nums text-[11px] text-[#526369]">
                                    {p.excludedReason === 'F4_HTM'
                                      ? 'F4: HTM'
                                      : p.excludedReason === 'F4_BUSINESS'
                                        ? 'F4: BUS'
                                        : p.excludedReason === 'NO_STUDENTS'
                                          ? '0'
                                          : `${p.registeredStudents}`}
                                  </span>
                                </span>
                              </label>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </section>

                {/* Student Registration Warnings Details */}
                {audit.registrationWarnings.length > 0 && (
                  <section className="bg-white border border-[#FDE68A] rounded-2xl overflow-hidden">
                    <div className="px-5 py-3 bg-[#FFFBEB] border-b border-[#FDE68A] text-sm font-bold text-[#92400E]">
                      {isSw
                        ? `Tahadhari za Usajili wa Masomo ya Wanafunzi (${audit.registrationWarnings.length})`
                        : `Student Registration Warnings (${audit.registrationWarnings.length})`}
                    </div>
                    <div className="overflow-x-auto max-h-64 overflow-y-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-[#FEF3C7]/50 text-[#78350F]">
                          <tr>
                            <th className="py-2 px-4">{isSw ? 'Kidato' : 'Form'}</th>
                            <th className="py-2 px-3">{isSw ? 'Mwanafunzi' : 'Student'}</th>
                            <th className="py-2 px-3">{isSw ? 'Namba' : 'Adm No'}</th>
                            <th className="py-2 px-4">{isSw ? 'Sababu' : 'Issue'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#FEF3C7]">
                          {audit.registrationWarnings.slice(0, 60).map((w, i) => (
                            <tr key={i}>
                              <td className="py-2 px-4 font-mono font-bold">{w.formKey}</td>
                              <td className="py-2 px-3 font-medium">{w.studentName}</td>
                              <td className="py-2 px-3 font-mono">{w.admissionNo}</td>
                              <td className="py-2 px-4">
                                {w.reason === 'F13_PHY_HIST' || w.reason === 'F13_CHEM_HIST'
                                  ? `${w.subjectA} + ${w.subjectB} (F1–F3)`
                                  : `F4: ${w.subjectB}`}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* PRINT-READY NECTA-FORMAT MASTER / PER-FORM TIMETABLE SHEET */}
      {analysis.forms.length > 0 && viewTab !== 'audit' && activeSlotRows.length > 0 && (
        <section className="att-report-landscape print-sheet bg-white border border-[#C7D4D8] rounded-2xl p-5 sm:p-7 shadow-sm space-y-5">
          {/* Official Dual-Logo NECTA-Style Header */}
          <header className="flex items-center justify-between gap-4 pb-4 border-b-2 border-[#0B2545]">
            <img
              src={NATIONAL_EMBLEM_URL}
              alt={isSw ? 'Nembo ya Taifa' : 'Tanzania National Emblem'}
              className="w-14 h-14 sm:w-16 sm:h-16 object-contain shrink-0"
            />
            <div className="flex-1 min-w-0 text-center">
              <div className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.16em] text-[#475569]">
                {isSw
                  ? 'Jamhuri ya Muungano wa Tanzania · Baraza la Mitihani / TAMISEMI'
                  : 'United Republic of Tanzania · Examination Timetable (NECTA Criteria)'}
              </div>
              <h2 className="mt-0.5 text-lg sm:text-2xl font-extrabold text-[#0B2545] tracking-tight">
                {schoolName}
              </h2>
              <div className="mt-0.5 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#4338CA]">
                {config.title}
                {viewTab === 'by-form' && formsToDisplay[0]
                  ? ` — ${(isSw ? formsToDisplay[0].labelSw : formsToDisplay[0].labelEn).toUpperCase()}`
                  : ''}
              </div>
              <div className="mt-0.5 text-[11px] text-[#526369] tabular-nums">
                {examSeriesLabel} · {formatExamDate(activeSlotRows[0].dateKey, language)} —{' '}
                {formatExamDate(activeSlotRows[activeSlotRows.length - 1].dateKey, language)} ·{' '}
                {audit.totalDays} {isSw ? 'Siku' : 'Days'} · {audit.totalPapers}{' '}
                {isSw ? 'Mitihani' : 'Papers'} · {isSw ? 'Ubora' : 'Score'}: {audit.balanceScore}/100
              </div>
            </div>
            <img
              src={logoSrc}
              alt={schoolName}
              referrerPolicy="no-referrer"
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg object-contain border border-[#CBD5E1] bg-white p-0.5 shrink-0"
            />
          </header>

          {/* Master Timetable Grid */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse print-table text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#0B2545] text-white">
                  <th className="py-3 px-3 border border-[#1E3A5F] whitespace-nowrap font-bold">
                    {isSw ? 'Siku / Tarehe' : 'Day / Date'}
                  </th>
                  <th className="py-3 px-3 border border-[#1E3A5F] whitespace-nowrap font-bold">
                    {isSw ? 'Kipindi / Muda' : 'Session / Time'}
                  </th>
                  {formsToDisplay.map((form) => (
                    <th
                      key={form.key}
                      className="py-3 px-3 border border-[#1E3A5F] font-bold min-w-[175px]"
                    >
                      <div>{isSw ? form.labelSw : form.labelEn}</div>
                      <div className="text-[10px] font-normal text-white/75 font-mono tabular-nums">
                        {form.studentCount} {isSw ? 'Wanafunzi' : 'Students'}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {activeSlotRows.map((sl) => {
                  const meta = rowSpanMeta.get(sl.index);
                  const isAfternoon = sl.sessionOrder > 0;
                  return (
                    <tr key={sl.index} className={isAfternoon ? 'bg-[#F8FAFC]' : 'bg-white'}>
                      {meta?.isFirst && (
                        <td
                          rowSpan={meta.span}
                          className="py-2.5 px-3 border border-[#CBD5E1] align-top bg-[#EEF2FF] font-semibold text-[#1E1B4B] whitespace-nowrap"
                        >
                          <div className="text-[10px] uppercase tracking-wider text-[#4338CA] font-bold">
                            {isSw ? `Siku ya ${sl.dayIndex + 1}` : `Day ${sl.dayIndex + 1}`}
                          </div>
                          <div className="mt-0.5 text-xs font-mono">
                            {formatExamDate(sl.dateKey, language)}
                          </div>
                        </td>
                      )}
                      <td className="py-2.5 px-3 border border-[#CBD5E1] align-top whitespace-nowrap">
                        <div className="text-xs font-bold text-[#0F4C5C]">
                          {isSw ? sl.sessionLabelSw : sl.sessionLabelEn}
                        </div>
                        <div className="text-[11px] font-mono text-[#526369] tabular-nums">
                          {sl.startTime} – {sl.endTime}
                        </div>
                      </td>
                      {formsToDisplay.map((form) => {
                        const cellPapers = papersAt(form.key, sl.index);
                        return (
                          <td
                            key={form.key}
                            className="py-2 px-2.5 border border-[#CBD5E1] align-top"
                          >
                            {cellPapers.length === 0 ? (
                              <span className="text-xs text-[#94A3B8]">—</span>
                            ) : (
                              <div className="space-y-1.5">
                                {cellPapers.map((p) => {
                                  const hasConflict = audit.conflicts.some(
                                    (c) =>
                                      c.formKey === p.formKey &&
                                      c.slotIndex === p.slotIndex &&
                                      (c.subjectA === p.subjectCode || c.subjectB === p.subjectCode)
                                  );
                                  const cardTone = hasConflict
                                    ? 'bg-[#FEF2F2] border-[#EF4444] text-[#991B1B]'
                                    : p.isParallelCohort
                                      ? 'bg-[#ECFDF5] border-[#34D399]/70 text-[#064E3B] hover:border-[#059669]'
                                      : p.weight === 'HEAVY'
                                        ? 'bg-[#FFF7ED] border-[#FDBA74] text-[#7C2D12] hover:border-[#EA580C]'
                                        : 'bg-[#F0F9FF] border-[#BAE6FD] text-[#0C4A6E] hover:border-[#0284C7]';
                                  return (
                                    <button
                                      key={p.id}
                                      type="button"
                                      onClick={() => setMovingPaper(p)}
                                      title={
                                        isSw
                                          ? 'Bonyeza kuhamisha kipindi'
                                          : 'Click to move this paper'
                                      }
                                      className={`w-full text-left px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer ${cardTone}`}
                                    >
                                      <div className="flex items-start justify-between gap-1.5">
                                        <span className="text-xs font-bold leading-snug">
                                          {config.showNectaCodes && p.nectaCode !== '—' && (
                                            <span className="font-mono text-[10px] mr-1 opacity-80">
                                              {p.nectaCode}
                                            </span>
                                          )}
                                          {p.subjectName}
                                        </span>
                                      </div>
                                      <div className="text-[10px] font-mono tabular-nums opacity-85 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 mt-0.5">
                                        <span className="inline-flex items-center gap-1">
                                          <Clock className="w-2.5 h-2.5" />
                                          {p.durationLabel}h
                                          {config.showNectaCodes && (
                                            <>
                                              <span>·</span>
                                              <span className="font-sans font-bold">
                                                {getWeightLabel(p.weight, isSw)}
                                              </span>
                                            </>
                                          )}
                                        </span>
                                        <span>
                                          {p.studentCount} {isSw ? 'w.' : 'std'}
                                        </span>
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* NECTA Instructions, Legend & Signatures */}
          <div className="pt-2 border-t border-[#E2E8F0] grid grid-cols-1 md:grid-cols-12 gap-4 text-[10.5px] sm:text-[11px] text-[#475569]">
            <div className="md:col-span-7 space-y-1">
              <div className="font-bold text-[#0B2545]">
                {isSw
                  ? 'Maelekezo Muhimu (Vigezo vya NECTA & Uzito wa Masomo):'
                  : 'Important Examination Notes (NECTA Format & Weight Rules):'}
              </div>
              <p>
                {isSw
                  ? '1. Watahiniwa wote wafike katika chumba cha mtihani dakika 30 kabla ya muda wa kuanza.'
                  : '1. All candidates must report to the examination room 30 minutes before starting time.'}
              </p>
              <p>
                {isSw
                  ? '2. Rangi ya machungwa = Somo Zito (limepangwa asubuhi pekee, lisizidi 1 kwa siku). Rangi ya kijani = Masomo sambamba yasiyogongana (F1–F3: PHY/CHEM ⟂ HIST).'
                  : '2. Amber card = Heavy paper (morning-only, max 1/day). Green card = Clash-free parallel sitting (F1–F3: PHY/CHEM ⟂ HIST).'}
              </p>
              <p>
                {isSw
                  ? '3. Kidato cha IV: Hakuna Historia ya Tanzania na Maadili wala Business Studies.'
                  : '3. Form IV: Historia ya Tanzania na Maadili and Business Studies are excluded.'}
              </p>
              <p>
                {isSw
                  ? '4. Simu za mkononi, karatasi au vifaa visivyoruhusiwa haviruhusiwi kabisa ndani ya chumba cha mtihani.'
                  : '4. Mobile phones, unauthorized notes, and electronic devices are strictly prohibited in the exam room.'}
              </p>
            </div>
            <div className="md:col-span-5 grid grid-cols-2 gap-4 items-end pt-3 md:pt-0">
              <div className="text-center">
                <div className="border-b border-[#0B2545] h-7 mb-1" />
                <div className="font-bold text-[#0B2545]">
                  {isSw ? 'Mwalimu wa Taaluma' : 'Academic Master'}
                </div>
              </div>
              <div className="text-center">
                <div className="border-b border-[#0B2545] h-7 mb-1" />
                <div className="font-bold text-[#0B2545]">
                  {isSw ? 'Mkuu wa Shule' : 'Head of School'}
                </div>
              </div>
            </div>
          </div>

          {/* National Flag Ribbon */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1000 10"
            preserveAspectRatio="none"
            className="block w-full h-[5px]"
          >
            <rect x="0" y="0" width="295" height="10" fill="#1EB53A" />
            <rect x="295" y="0" width="90" height="10" fill="#FCD116" />
            <rect x="385" y="0" width="230" height="10" fill="#000000" />
            <rect x="615" y="0" width="90" height="10" fill="#FCD116" />
            <rect x="705" y="0" width="295" height="10" fill="#00A3DD" />
          </svg>
        </section>
      )}

      {/* Manual Move Paper Modal */}
      <Modal
        open={!!movingPaper}
        onClose={() => setMovingPaper(null)}
        title={
          movingPaper
            ? isSw
              ? `Hamisha Mtihani: ${movingPaper.subjectName}`
              : `Move Paper: ${movingPaper.subjectName}`
            : ''
        }
        subtitle={
          movingPaper
            ? `${movingPaper.formKey} · ${
                movingPaper.nectaCode !== '—' ? `NECTA ${movingPaper.nectaCode}` : movingPaper.subjectCode
              } · ${movingPaper.durationLabel}h · ${getWeightLabel(movingPaper.weight, isSw)}`
            : undefined
        }
        size="md"
        footer={
          <button
            type="button"
            onClick={() => setMovingPaper(null)}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-lg border border-[#C7D4D8] bg-white text-sm font-medium cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>{isSw ? 'Funga' : 'Close'}</span>
          </button>
        }
      >
        {movingPaper && (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            <p className="text-xs text-[#526369] mb-2">
              {isSw
                ? 'Chagua kipindi kipya unachotaka kuhamishia somo hili:'
                : 'Choose the new day and session for this paper:'}
            </p>
            {slots.slice(0, activeSlotRows.length + config.sessions.length * 2).map((sl) => {
              const isCurrent = sl.index === movingPaper.slotIndex;
              const existingHere = papersAt(movingPaper.formKey, sl.index).filter(
                (x) => x.id !== movingPaper.id
              );
              const heavyOnSameDay =
                movingPaper.weight === 'HEAVY' &&
                scheduled.some((other) => {
                  if (other.id === movingPaper.id || other.formKey !== movingPaper.formKey) {
                    return false;
                  }
                  const otherSlot = slots.find((s) => s.index === other.slotIndex);
                  return otherSlot?.dayIndex === sl.dayIndex && other.weight === 'HEAVY';
                });
              const heavyInPm = movingPaper.weight === 'HEAVY' && sl.sessionOrder > 0;
              return (
                <button
                  key={sl.index}
                  type="button"
                  disabled={isCurrent}
                  onClick={() => {
                    setManualSlotEdits((prev) => ({
                      ...prev,
                      [movingPaper.id]: sl.index,
                    }));
                    setMovingPaper(null);
                    notify(
                      isSw
                        ? `${movingPaper.subjectCode} imehamishiwa ${formatExamDate(sl.dateKey, language)}.`
                        : `${movingPaper.subjectCode} moved to ${formatExamDate(sl.dateKey, language)}.`,
                      'success'
                    );
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-3 text-xs transition-colors ${
                    isCurrent
                      ? 'bg-[#EEF2FF] border-[#4338CA] text-[#312E81] opacity-75 cursor-default'
                      : heavyInPm || heavyOnSameDay
                        ? 'bg-[#FFFBEB] border-[#FCD34D] hover:border-[#D97706] cursor-pointer'
                        : 'bg-white border-[#C7D4D8] hover:border-[#4338CA] hover:bg-[#F8FAFC] cursor-pointer'
                  }`}
                >
                  <div>
                    <div className="font-semibold text-[#142024]">
                      {formatExamDate(sl.dateKey, language)} ·{' '}
                      {isSw ? sl.sessionLabelSw : sl.sessionLabelEn} ({sl.startTime}–{sl.endTime})
                    </div>
                    <div className="text-[11px] text-[#64748B] mt-0.5 flex flex-wrap gap-x-2">
                      <span>
                        {existingHere.length === 0
                          ? isSw
                            ? 'Kipindi wazi'
                            : 'Open slot'
                          : `${isSw ? 'Kuna' : 'Has'}: ${existingHere.map((e) => e.subjectCode).join(', ')}`}
                      </span>
                      {heavyInPm && (
                        <span className="text-[#B45309] font-semibold">
                          · {isSw ? 'Tahadhari: Somo zito mchana' : 'Warning: Heavy paper in PM'}
                        </span>
                      )}
                      {heavyOnSameDay && (
                        <span className="text-[#B91C1C] font-semibold">
                          · {isSw ? 'Siku hii tayari ina somo zito' : 'Day already has a heavy paper'}
                        </span>
                      )}
                    </div>
                  </div>
                  {isCurrent ? (
                    <span className="font-bold text-[#4338CA]">{isSw ? 'Sasa' : 'Now'}</span>
                  ) : (
                    <MoveRight className="w-4 h-4 text-[#4338CA] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </Modal>
    </div>
  );
};
