import React, { useEffect, useMemo, useState } from 'react';
import {
  Trophy,
  GraduationCap,
  Users,
  Printer,
  Download,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  ArrowRight,
  BookOpen,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  computeCertificateAwards,
  DEFAULT_AWARD_CRITERIA,
  type AwardCriteriaOptions,
  type CertificateAward,
  type CertificateTheme,
} from '../lib/certificateEngine';
import { CertificateCard } from '../components/CertificateCard';
import { formatCsvRow } from '../lib/imageUtils';
import type { AppRoute } from '../types/models';

const CERT_PREFS_KEY = 'ema_cert_awards_prefs_v1';

type ThemeChoice = 'auto' | CertificateTheme;
type AwardTab = 'students' | 'teachers';
type PrintMode = 'single' | 'tab-all' | 'everything';

interface SavedCertPrefs {
  leftTitle: string;
  leftName: string;
  rightTitle: string;
  rightName: string;
  themeChoice: ThemeChoice;
}

function readPrefs(isSw: boolean): SavedCertPrefs {
  const defaults: SavedCertPrefs = {
    leftTitle: isSw ? 'Mkuu wa Shule' : 'Head of School',
    leftName: '',
    rightTitle: isSw ? 'Mwalimu wa Taaluma' : 'Academic Master',
    rightName: '',
    themeChoice: 'auto',
  };
  try {
    const raw = localStorage.getItem(CERT_PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SavedCertPrefs>;
    return { ...defaults, ...parsed };
  } catch {
    return defaults;
  }
}

interface CertificatesPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const CertificatesPage: React.FC<CertificatesPageProps> = ({ onNavigate }) => {
  const {
    profile,
    exams,
    examResults,
    students,
    subjects,
    teachers,
    timetableSlots,
    schoolMembers,
    language,
    notify,
  } = useApp();
  const isSw = language === 'SW';

  // Default to the first exam that actually has results, else first exam
  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<AwardTab>('students');
  const [criteriaOpen, setCriteriaOpen] = useState(false);
  const [criteria, setCriteria] = useState<AwardCriteriaOptions>(DEFAULT_AWARD_CRITERIA);
  const [studentCategoryFilter, setStudentCategoryFilter] = useState<
    'ALL' | 'TOP_OVERALL' | 'HONOR_ROLL' | 'BEST_SUBJECT'
  >('ALL');

  const initialPrefs = useMemo(() => readPrefs(isSw), []);
  const [themeChoice, setThemeChoice] = useState<ThemeChoice>(initialPrefs.themeChoice);
  const [leftTitle, setLeftTitle] = useState(initialPrefs.leftTitle);
  const [leftName, setLeftName] = useState(initialPrefs.leftName);
  const [rightTitle, setRightTitle] = useState(initialPrefs.rightTitle);
  const [rightName, setRightName] = useState(initialPrefs.rightName);
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [teacherOverrides, setTeacherOverrides] = useState<Record<string, string>>({});
  const [activeAwardId, setActiveAwardId] = useState<string>('');
  const [printMode, setPrintMode] = useState<PrintMode>('single');

  // Auto-populate signatories from school directory once if blank
  useEffect(() => {
    if (!leftName) {
      const head = teachers.find((t) =>
        String(t.role || '').toUpperCase().includes('HEAD')
      );
      if (head?.fullName) setLeftName(head.fullName);
    }
    if (!rightName) {
      const acad = teachers.find((t) => t.role === 'ACADEMIC');
      if (acad?.fullName) setRightName(acad.fullName);
    }
  }, [teachers]);

  // Persist preferences
  useEffect(() => {
    try {
      const payload: SavedCertPrefs = {
        leftTitle,
        leftName,
        rightTitle,
        rightName,
        themeChoice,
      };
      localStorage.setItem(CERT_PREFS_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }, [leftTitle, leftName, rightTitle, rightName, themeChoice]);

  // Pick initial exam smartly
  useEffect(() => {
    if (selectedExamId && exams.some((e) => e.id === selectedExamId)) return;
    if (exams.length === 0) {
      setSelectedExamId('');
      return;
    }
    const resultExamIds = new Set(examResults.map((r) => r.examId));
    const examWithResults = exams.find((e) => resultExamIds.has(e.id));
    setSelectedExamId((examWithResults || exams[0]).id);
  }, [exams, examResults, selectedExamId]);

  const selectedExam = useMemo(
    () => exams.find((e) => e.id === selectedExamId) || null,
    [exams, selectedExamId]
  );

  const computed = useMemo(
    () =>
      computeCertificateAwards({
        exam: selectedExam,
        examResults,
        students,
        subjects,
        teachers,
        timetableSlots,
        schoolMembers,
        criteria,
      }),
    [
      selectedExam,
      examResults,
      students,
      subjects,
      teachers,
      timetableSlots,
      schoolMembers,
      criteria,
    ]
  );

  const filteredStudentAwards = useMemo(() => {
    if (studentCategoryFilter === 'ALL') return computed.studentAwards;
    return computed.studentAwards.filter((a) => a.category === studentCategoryFilter);
  }, [computed.studentAwards, studentCategoryFilter]);

  const visibleAwards: CertificateAward[] =
    activeTab === 'students' ? filteredStudentAwards : computed.teacherAwards;

  // Keep active preview valid
  useEffect(() => {
    if (visibleAwards.length === 0) {
      setActiveAwardId('');
      return;
    }
    if (!visibleAwards.some((a) => a.id === activeAwardId)) {
      setActiveAwardId(visibleAwards[0].id);
    }
  }, [visibleAwards, activeAwardId]);

  const activeIndex = visibleAwards.findIndex((a) => a.id === activeAwardId);
  const activeAward = activeIndex >= 0 ? visibleAwards[activeIndex] : visibleAwards[0] || null;

  const resolveTheme = (award: CertificateAward): CertificateTheme =>
    themeChoice === 'auto' ? award.recommendedTheme : themeChoice;

  const triggerPrint = (mode: PrintMode) => {
    const listToPrint =
      mode === 'single'
        ? activeAward
          ? [activeAward]
          : []
        : mode === 'tab-all'
          ? visibleAwards
          : [...computed.studentAwards, ...computed.teacherAwards];

    if (listToPrint.length === 0) {
      notify(
        isSw ? 'Hakuna vyeti vya kuchapisha kwa sasa.' : 'No certificates available to print.',
        'info'
      );
      return;
    }

    setPrintMode(mode);
    const prevTitle = document.title;
    const examSlug = (selectedExam?.title || 'awards')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    document.title =
      mode === 'single' && activeAward
        ? `Certificate_${activeAward.serialNo.replace(/\//g, '-')}`
        : `Certificate_Awards_${examSlug}_${listToPrint.length}`;

    window.setTimeout(() => {
      window.print();
      window.setTimeout(() => {
        document.title = prevTitle;
      }, 600);
    }, 120);
  };

  const handleExportCsv = () => {
    if (!selectedExam) return;
    const rows: string[] = [
      formatCsvRow([
        'Category',
        'Serial No',
        'Recipient Name',
        'Role / Class',
        'Subject',
        'Rank',
        'Score / Mean (%)',
        'Division / Pass Rate',
      ]),
    ];
    for (const a of computed.studentAwards) {
      rows.push(
        formatCsvRow([
          isSw ? a.badgeLabelSw : a.badgeLabelEn,
          a.serialNo,
          a.recipientName,
          a.classLabel,
          a.subjectName || 'OVERALL',
          String(a.rank),
          a.category === 'BEST_SUBJECT' ? String(a.subjectScore ?? '') : a.average.toFixed(1),
          a.category === 'BEST_SUBJECT' ? a.subjectGrade || '' : a.division,
        ])
      );
    }
    for (const t of computed.teacherAwards) {
      rows.push(
        formatCsvRow([
          isSw ? t.badgeLabelSw : t.badgeLabelEn,
          t.serialNo,
          teacherOverrides[t.subjectCode] || t.teacherName || t.subjectName,
          t.classLabel,
          `${t.subjectName} (${t.subjectCode})`,
          String(t.rank),
          t.avgScore.toFixed(1),
          `${t.passRate.toFixed(1)}% (GPA ${t.subjectGpa.toFixed(2)})`,
        ])
      );
    }

    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `certificate_awards_${selectedExam.title.replace(/[^a-zA-Z0-9]+/g, '_')}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const printList: CertificateAward[] =
    printMode === 'single'
      ? activeAward
        ? [activeAward]
        : []
      : printMode === 'tab-all'
        ? visibleAwards
        : [...computed.studentAwards, ...computed.teacherAwards];

  const totalAutoAwards = computed.studentAwards.length + computed.teacherAwards.length;

  return (
    <div className="space-y-5">
      {/* Screen UI (hidden when printing exact A4 landscape certificates) */}
      <div className="no-print space-y-5">
        {/* Top Institutional Summary & Exam Control Strip */}
        <section className="bg-white border border-[#DFD6C3] rounded-2xl p-4 sm:p-5 shadow-[0_8px_28px_-14px_rgba(120,53,15,0.16)]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#78350F] font-medium">
                <span>{isSw ? 'Vyeti vya Taaluma' : 'Academic Honors'}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums font-mono">
                  {computed.studentAwards.length} {isSw ? 'Wanafunzi' : 'Students'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums font-mono">
                  {computed.teacherAwards.length} {isSw ? 'Walimu Bora' : 'Top Teachers'}
                </span>
              </div>
              <p className="mt-1 text-sm text-[#526369]">
                {isSw
                  ? 'Vyeti vinazalishwa moja kwa moja kutokana na matokeo halisi ya mitihani kwa wanafunzi waliofanya vizuri na walimu wa masomo bora.'
                  : 'Certificates are generated automatically from real exam results for top-performing students and leading subject teachers.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCriteriaOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border text-xs sm:text-sm font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  criteriaOpen
                    ? 'bg-[#78350F] border-[#78350F] text-white'
                    : 'bg-white border-[#D6CEBE] text-[#78350F] hover:bg-[#FEF3C7]/60'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>{isSw ? 'Vigezo & Saini' : 'Criteria & Signatories'}</span>
              </button>

              {totalAutoAwards > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-[#D6CEBE] bg-white text-[#1C1917] text-xs sm:text-sm font-medium hover:bg-[#F7F4EE] cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" />
                    <span>CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerPrint('everything')}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-lg bg-gradient-to-r from-[#92400E] to-[#7F1D1D] text-white text-xs sm:text-sm font-semibold hover:brightness-110 shadow-sm cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-4 h-4" />
                    <span>
                      {isSw
                        ? `Chapisha Vyote (${totalAutoAwards})`
                        : `Print All (${totalAutoAwards})`}
                    </span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Primary Controls Row: Exam Selector + Award Tab + Theme */}
          <div className="mt-4 pt-4 border-t border-[#EBE6DF] grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#526369] mb-1">
                {isSw ? 'Chagua Mtihani' : 'Select Exam'}
              </label>
              <select
                value={selectedExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#D6CEBE] bg-[#FCFBF7] text-sm font-medium text-[#1C1917]"
              >
                {exams.length === 0 ? (
                  <option value="">{isSw ? 'Hakuna mitihani bado' : 'No exams yet'}</option>
                ) : (
                  exams.map((ex) => {
                    const count = examResults.filter((r) => r.examId === ex.id).length;
                    return (
                      <option key={ex.id} value={ex.id}>
                        {ex.title} — {ex.className} ({count})
                      </option>
                    );
                  })
                )}
              </select>
            </div>

            <div className="md:col-span-4">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#526369] mb-1">
                {isSw ? 'Muundo wa Cheti' : 'Certificate Design'}
              </label>
              <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#F3EFE6] border border-[#E5DEC9]">
                {(
                  [
                    { id: 'auto', sw: 'Auto', en: 'Auto' },
                    { id: 'royal-gold', sw: 'Dhahabu', en: 'Gold' },
                    { id: 'imperial-navy', sw: 'Navy', en: 'Navy' },
                    { id: 'emerald-laurel', sw: 'Zumaridi', en: 'Emerald' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setThemeChoice(opt.id)}
                    className={`min-h-[30px] px-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      themeChoice === opt.id
                        ? 'bg-white text-[#78350F] shadow-sm'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {isSw ? opt.sw : opt.en}
                  </button>
                ))}
              </div>
            </div>

            <div className="md:col-span-3">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#526369] mb-1">
                {isSw ? 'Tarehe ya Cheti' : 'Issue Date'}
              </label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#D6CEBE] bg-[#FCFBF7] text-sm font-mono text-[#1C1917]"
              />
            </div>
          </div>

          {/* Expandable Criteria & Signatories Drawer */}
          {criteriaOpen && (
            <div className="mt-4 pt-4 border-t border-[#EBE6DF] grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Auto Qualification Rules */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#78350F]">
                  {isSw ? 'Vigezo vya Utoaji Vyeti Otomatiki' : 'Automatic Award Rules'}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#57534E] mb-1">
                      {isSw ? 'Washindi wa Jumla (Top N)' : 'Top Overall (N)'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={criteria.topNStudents}
                      onChange={(e) =>
                        setCriteria((c) => ({
                          ...c,
                          topNStudents: Math.max(1, Math.min(20, Number(e.target.value) || 3)),
                        }))
                      }
                      className="w-full min-h-[36px] px-2.5 rounded-lg border border-[#D6CEBE] text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#57534E] mb-1">
                      {isSw ? 'Wastani wa Heshima (%)' : 'Honor Roll Min (%)'}
                    </label>
                    <input
                      type="number"
                      min={40}
                      max={100}
                      value={criteria.honorMinAverage}
                      onChange={(e) =>
                        setCriteria((c) => ({
                          ...c,
                          honorMinAverage: Math.max(40, Math.min(100, Number(e.target.value) || 75)),
                        }))
                      }
                      className="w-full min-h-[36px] px-2.5 rounded-lg border border-[#D6CEBE] text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#57534E] mb-1">
                      {isSw ? 'Alama Bingwa wa Somo' : 'Best Subject Min (%)'}
                    </label>
                    <input
                      type="number"
                      min={40}
                      max={100}
                      value={criteria.bestSubjectMinScore}
                      onChange={(e) =>
                        setCriteria((c) => ({
                          ...c,
                          bestSubjectMinScore: Math.max(
                            40,
                            Math.min(100, Number(e.target.value) || 70)
                          ),
                        }))
                      }
                      className="w-full min-h-[36px] px-2.5 rounded-lg border border-[#D6CEBE] text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#57534E] mb-1">
                      {isSw ? 'Masomo Bora (Top N)' : 'Top Subjects (N)'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={criteria.topNSubjects}
                      onChange={(e) =>
                        setCriteria((c) => ({
                          ...c,
                          topNSubjects: Math.max(1, Math.min(20, Number(e.target.value) || 5)),
                        }))
                      }
                      className="w-full min-h-[36px] px-2.5 rounded-lg border border-[#D6CEBE] text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#57534E] mb-1">
                      {isSw ? 'Wastani Somo Bora (%)' : 'Subject Mean Min (%)'}
                    </label>
                    <input
                      type="number"
                      min={30}
                      max={100}
                      value={criteria.subjectMinAverage}
                      onChange={(e) =>
                        setCriteria((c) => ({
                          ...c,
                          subjectMinAverage: Math.max(
                            30,
                            Math.min(100, Number(e.target.value) || 60)
                          ),
                        }))
                      }
                      className="w-full min-h-[36px] px-2.5 rounded-lg border border-[#D6CEBE] text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs text-[#292524]">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={criteria.includeHonorRoll}
                      onChange={(e) =>
                        setCriteria((c) => ({ ...c, includeHonorRoll: e.target.checked }))
                      }
                      className="w-4 h-4 accent-[#78350F]"
                    />
                    <span>{isSw ? 'Jumuisha Orodha ya Heshima (Div I / A)' : 'Include Honor Roll (Div I / A)'}</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={criteria.includeBestPerSubject}
                      onChange={(e) =>
                        setCriteria((c) => ({ ...c, includeBestPerSubject: e.target.checked }))
                      }
                      className="w-4 h-4 accent-[#78350F]"
                    />
                    <span>{isSw ? 'Jumuisha Bingwa wa Kila Somo' : 'Include Best in Each Subject'}</span>
                  </label>
                </div>
              </div>

              {/* Official Signatories */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#78350F]">
                  {isSw ? 'Saini na Vyeo Kwenye Cheti' : 'Certificate Signatories'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#57534E] mb-1">
                      {isSw ? 'Cheo (Kushoto)' : 'Left Title'}
                    </label>
                    <input
                      type="text"
                      value={leftTitle}
                      onChange={(e) => setLeftTitle(e.target.value)}
                      className="w-full min-h-[36px] px-2.5 rounded-lg border border-[#D6CEBE] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#57534E] mb-1">
                      {isSw ? 'Jina (Kushoto)' : 'Left Name'}
                    </label>
                    <input
                      type="text"
                      value={leftName}
                      onChange={(e) => setLeftName(e.target.value)}
                      placeholder={isSw ? 'Mf. Mwl. Juma Hassan' : 'e.g. Mr. Juma Hassan'}
                      className="w-full min-h-[36px] px-2.5 rounded-lg border border-[#D6CEBE] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#57534E] mb-1">
                      {isSw ? 'Cheo (Kulia)' : 'Right Title'}
                    </label>
                    <input
                      type="text"
                      value={rightTitle}
                      onChange={(e) => setRightTitle(e.target.value)}
                      className="w-full min-h-[36px] px-2.5 rounded-lg border border-[#D6CEBE] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#57534E] mb-1">
                      {isSw ? 'Jina (Kulia)' : 'Right Name'}
                    </label>
                    <input
                      type="text"
                      value={rightName}
                      onChange={(e) => setRightName(e.target.value)}
                      placeholder={isSw ? 'Mf. Mwl. Amina Salum' : 'e.g. Ms. Amina Salum'}
                      className="w-full min-h-[36px] px-2.5 rounded-lg border border-[#D6CEBE] text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Empty State if no exams or results */}
        {!selectedExam || computed.examCandidateCount === 0 ? (
          <section className="bg-white border border-[#DFD6C3] rounded-2xl py-16 px-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#FEF3C7] text-[#92400E] flex items-center justify-center mx-auto mb-4">
              <Trophy className="w-7 h-7" />
            </div>
            <h3 className="cert-font-display text-lg font-bold text-[#1C1917]">
              {exams.length === 0
                ? isSw
                  ? 'Bado Hakuna Mitihani Iliyosajiliwa'
                  : 'No Exams Registered Yet'
                : isSw
                  ? 'Mtihani Huu Hauna Matokeo Bado'
                  : 'No Results Entered for This Exam Yet'}
            </h3>
            <p className="text-sm text-[#57534E] mt-1.5 max-w-md mx-auto">
              {isSw
                ? 'Ingiza matokeo ya mtihani kwanza, kisha CERTIFICATE AWARDS itatengeneza vyeti vya wanafunzi bora na walimu wa masomo bora moja kwa moja.'
                : 'Enter exam results first, and CERTIFICATE AWARDS will automatically craft certificates for top students and leading subject teachers.'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate(exams.length === 0 ? 'exams' : 'results')}
              className="mt-5 inline-flex items-center gap-2 min-h-[42px] px-5 rounded-xl bg-[#92400E] hover:bg-[#78350F] text-white text-sm font-semibold cursor-pointer"
            >
              <span>
                {exams.length === 0
                  ? isSw
                    ? 'Nenda Kwenye Mitihani'
                    : 'Go to Exams'
                  : isSw
                    ? 'Ingiza Matokeo'
                    : 'Go to Results'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </section>
        ) : (
          <>
            {/* Segmented Mode Tabs: Student Awards | Teacher Subject Excellence */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="inline-flex items-center p-1 rounded-xl bg-[#EFE9DC] border border-[#DFD6C3] w-fit">
                <button
                  type="button"
                  onClick={() => setActiveTab('students')}
                  className={`inline-flex items-center gap-2 min-h-[38px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'students'
                      ? 'bg-white text-[#78350F] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>
                    {isSw
                      ? `Vyeti vya Wanafunzi (${computed.studentAwards.length})`
                      : `Student Awards (${computed.studentAwards.length})`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('teachers')}
                  className={`inline-flex items-center gap-2 min-h-[38px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'teachers'
                      ? 'bg-white text-[#0F5132] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>
                    {isSw
                      ? `Walimu wa Masomo Bora (${computed.teacherAwards.length})`
                      : `Top Subject Teachers (${computed.teacherAwards.length})`}
                  </span>
                </button>
              </div>

              {activeTab === 'students' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'ALL', sw: 'Vyote', en: 'All' },
                      { id: 'TOP_OVERALL', sw: 'Washindi wa Jumla', en: 'Top Overall' },
                      { id: 'HONOR_ROLL', sw: 'Heshima (Honor)', en: 'Honor Roll' },
                      { id: 'BEST_SUBJECT', sw: 'Bingwa wa Somo', en: 'Best in Subject' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setStudentCategoryFilter(cat.id)}
                      className={`min-h-[32px] px-3 rounded-lg border text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                        studentCategoryFilter === cat.id
                          ? 'bg-[#1C1917] border-[#1C1917] text-white'
                          : 'bg-white border-[#D6CEBE] text-[#57534E] hover:bg-[#F7F4EE]'
                      }`}
                    >
                      {isSw ? cat.sw : cat.en}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 2-Column Museum Studio: Awardee List (left) + Live A4 Landscape Preview (right) */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              {/* Left Rail: Ranked Winners / Subjects */}
              <aside className="xl:col-span-4 bg-white border border-[#DFD6C3] rounded-2xl overflow-hidden">
                <div className="px-4 py-3 border-b border-[#EBE6DF] bg-[#FBF9F5] flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#57534E]">
                    {activeTab === 'students'
                      ? isSw
                        ? 'Orodha ya Washindi'
                        : 'Qualified Students'
                      : isSw
                        ? 'Masomo Yanayoongoza'
                        : 'Top Performing Subjects'}
                  </span>
                  {visibleAwards.length > 0 && (
                    <button
                      type="button"
                      onClick={() => triggerPrint('tab-all')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#78350F] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>
                        {isSw ? `Chapisha (${visibleAwards.length})` : `Print (${visibleAwards.length})`}
                      </span>
                    </button>
                  )}
                </div>

                {visibleAwards.length === 0 ? (
                  <div className="p-6 text-center text-sm text-[#57534E]">
                    {isSw
                      ? 'Hakuna waliokidhi vigezo vya sasa. Punguza kiwango kwenye "Vigezo & Saini".'
                      : 'No awards match the current criteria. Lower thresholds under "Criteria & Signatories".'}
                  </div>
                ) : (
                  <ul className="divide-y divide-[#F0ECE2] max-h-[540px] overflow-y-auto">
                    {visibleAwards.map((award) => {
                      const selected = activeAward?.id === award.id;
                      const isT = award.kind === 'teacher';
                      return (
                        <li key={award.id}>
                          <button
                            type="button"
                            onClick={() => setActiveAwardId(award.id)}
                            className={`w-full px-4 py-3 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                              selected ? 'bg-[#FEF3C7]/65' : 'hover:bg-[#FAF8F4]'
                            }`}
                          >
                            <span
                              className={`w-7 h-7 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                                award.rank === 1
                                  ? 'bg-[#B6862C] text-white'
                                  : award.rank === 2
                                    ? 'bg-[#0B2545] text-white'
                                    : award.rank === 3
                                      ? 'bg-[#0F5132] text-white'
                                      : 'bg-[#EBE6DF] text-[#44403C]'
                              }`}
                            >
                              {award.rank}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-semibold text-[#1C1917] truncate">
                                {isT
                                  ? teacherOverrides[award.subjectCode] ||
                                    award.teacherName ||
                                    award.subjectName
                                  : award.recipientName}
                              </div>
                              <div className="mt-0.5 text-xs text-[#57534E] truncate">
                                {isSw ? award.badgeLabelSw : award.badgeLabelEn}
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-[#78716C] font-mono tabular-nums">
                                {isT ? (
                                  <>
                                    <span>{award.subjectCode}</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{award.avgScore.toFixed(1)}%</span>
                                    <span aria-hidden="true">·</span>
                                    <span>
                                      {isSw ? 'Ufaulu' : 'Pass'} {award.passRate.toFixed(0)}%
                                    </span>
                                  </>
                                ) : award.category === 'BEST_SUBJECT' ? (
                                  <>
                                    <span>{award.subjectCode}</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{award.subjectScore}%</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{award.subjectGrade}</span>
                                  </>
                                ) : (
                                  <>
                                    <span>{award.average.toFixed(1)}%</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{award.division}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </aside>

              {/* Right Main Stage: Gallery Frame Live Certificate Preview */}
              <section className="xl:col-span-8 space-y-4">
                {activeAward ? (
                  <>
                    {/* Preview Action Toolbar */}
                    <div className="bg-white border border-[#DFD6C3] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (activeIndex > 0) setActiveAwardId(visibleAwards[activeIndex - 1].id);
                          }}
                          disabled={activeIndex <= 0}
                          aria-label={isSw ? 'Cheti kilichopita' : 'Previous certificate'}
                          className="min-w-[36px] min-h-[36px] rounded-lg border border-[#D6CEBE] bg-white flex items-center justify-center text-[#1C1917] hover:bg-[#F7F4EE] disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <span className="text-xs font-mono tabular-nums text-[#57534E] px-1">
                          {activeIndex + 1} / {visibleAwards.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (activeIndex < visibleAwards.length - 1) {
                              setActiveAwardId(visibleAwards[activeIndex + 1].id);
                            }
                          }}
                          disabled={activeIndex >= visibleAwards.length - 1}
                          aria-label={isSw ? 'Cheti kifuatacho' : 'Next certificate'}
                          className="min-w-[36px] min-h-[36px] rounded-lg border border-[#D6CEBE] bg-white flex items-center justify-center text-[#1C1917] hover:bg-[#F7F4EE] disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => triggerPrint('single')}
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-lg bg-[#0B2545] hover:bg-[#173A67] text-white text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
                        >
                          <Printer className="w-4 h-4" />
                          <span>
                            {isSw ? 'Pakua / Chapisha Cheti Hiki' : 'Print / Save This Certificate'}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Inline Teacher Name Editor when viewing a Teacher Subject Award */}
                    {activeAward.kind === 'teacher' && (
                      <div className="bg-[#F6FBF8] border border-[#0F5132]/25 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3">
                        <div className="flex items-center gap-2 text-xs text-[#0F5132] font-medium shrink-0">
                          <BookOpen className="w-4 h-4" />
                          <span>
                            {isSw
                              ? `Jina la Mwalimu (${activeAward.subjectCode}):`
                              : `Teacher Name (${activeAward.subjectCode}):`}
                          </span>
                        </div>
                        <input
                          type="text"
                          value={
                            teacherOverrides[activeAward.subjectCode] !== undefined
                              ? teacherOverrides[activeAward.subjectCode]
                              : activeAward.teacherName
                          }
                          onChange={(e) =>
                            setTeacherOverrides((prev) => ({
                              ...prev,
                              [activeAward.subjectCode]: e.target.value,
                            }))
                          }
                          placeholder={
                            isSw
                              ? 'Andika jina kamili la mwalimu wa somo...'
                              : 'Enter full subject teacher name...'
                          }
                          className="flex-1 min-h-[36px] px-3 rounded-lg border border-[#0F5132]/30 bg-white text-sm text-[#1C1917]"
                        />
                        {activeAward.teacherResolvedFrom === 'unassigned' &&
                          !teacherOverrides[activeAward.subjectCode] && (
                            <span className="text-[11px] text-[#92400E] shrink-0">
                              {isSw
                                ? 'Haijaunganishwa kwenye ratiba'
                                : 'Not linked in timetable'}
                            </span>
                          )}
                      </div>
                    )}

                    {/* Museum Gallery Backdrop framing the A4 Landscape Certificate */}
                    <div className="p-3 sm:p-5 rounded-2xl bg-[#EAE4D8] border border-[#D6CEBE]">
                      <CertificateCard
                        award={activeAward}
                        profile={profile}
                        language={language}
                        theme={resolveTheme(activeAward)}
                        issueDate={issueDate}
                        leftSignatoryTitle={leftTitle}
                        leftSignatoryName={leftName}
                        rightSignatoryTitle={rightTitle}
                        rightSignatoryName={rightName}
                        recipientOverride={
                          activeAward.kind === 'teacher'
                            ? teacherOverrides[activeAward.subjectCode]
                            : undefined
                        }
                      />
                    </div>
                  </>
                ) : (
                  <div className="bg-white border border-[#DFD6C3] rounded-2xl p-12 text-center text-sm text-[#57534E]">
                    {isSw
                      ? 'Chagua mshindi au somo kutoka orodha ya kushoto ili kuona cheti.'
                      : 'Select an awardee from the list to preview the certificate.'}
                  </div>
                )}
              </section>
            </div>

            {/* Full Subject Performance Leaderboard (Teacher Excellence Audit Table) */}
            {computed.allSubjectsRanked.length > 0 && (
              <section className="bg-white border border-[#DFD6C3] rounded-2xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#EBE6DF] bg-[#FBF9F5] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#1C1917]">
                    {isSw
                      ? 'Msimamo wa Ufaulu wa Masomo Yote (Msingi wa Vyeti vya Walimu)'
                      : 'All Subjects Performance Ranking (Teacher Award Basis)'}
                  </h3>
                  <span className="text-xs text-[#57534E] font-mono tabular-nums">
                    {computed.allSubjectsRanked.length} {isSw ? 'Masomo' : 'Subjects'} ·{' '}
                    {computed.examCandidateCount} {isSw ? 'Watahiniwa' : 'Candidates'}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#EBE6DF] text-[11px] font-semibold uppercase tracking-wider text-[#57534E] bg-[#FAF8F4]">
                        <th className="py-2.5 pl-5 pr-2">#</th>
                        <th className="py-2.5 px-3">{isSw ? 'Somo' : 'Subject'}</th>
                        <th className="py-2.5 px-3">{isSw ? 'Mwalimu' : 'Teacher'}</th>
                        <th className="py-2.5 px-3 text-right">{isSw ? 'Watahiniwa' : 'Sat'}</th>
                        <th className="py-2.5 px-3 text-right">{isSw ? 'Wastani' : 'Mean'}</th>
                        <th className="py-2.5 px-3 text-right">{isSw ? 'Ufaulu' : 'Pass %'}</th>
                        <th className="py-2.5 px-3 text-right">GPA</th>
                        <th className="py-2.5 pl-3 pr-5 text-right">{isSw ? 'Alama A' : 'Grade A'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0ECE2] text-sm">
                      {computed.allSubjectsRanked.map((row) => {
                        const awarded = computed.teacherAwards.some((t) => t.id === row.id);
                        const teacherLabel =
                          teacherOverrides[row.subjectCode] ||
                          row.teacherName ||
                          (isSw ? 'Bila jina' : 'Unassigned');
                        return (
                          <tr
                            key={row.id}
                            onClick={() => {
                              if (awarded) {
                                setActiveTab('teachers');
                                setActiveAwardId(row.id);
                              }
                            }}
                            className={`transition-colors ${
                              awarded ? 'hover:bg-[#FEF3C7]/40 cursor-pointer' : 'text-[#57534E]'
                            }`}
                          >
                            <td className="py-2.5 pl-5 pr-2 font-mono font-bold tabular-nums text-[#78350F]">
                              {row.rank}
                            </td>
                            <td className="py-2.5 px-3 font-medium text-[#1C1917] whitespace-nowrap">
                              {row.subjectName}{' '}
                              <span className="font-mono text-xs text-[#78716C]">{row.subjectCode}</span>
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">{teacherLabel}</td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">{row.satCount}</td>
                            <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums">
                              {row.avgScore.toFixed(1)}%
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              {row.passRate.toFixed(1)}%
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              {row.subjectGpa.toFixed(2)}
                            </td>
                            <td className="py-2.5 pl-3 pr-5 text-right font-mono tabular-nums">
                              {row.aCount}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}
      </div>

      {/* Exact A4 Landscape Print Output (hidden on screen, crisp vector PDF on print) */}
      <div className="print-only">
        {printList.map((award) => (
          <CertificateCard
            key={`print-${award.id}`}
            award={award}
            profile={profile}
            language={language}
            theme={resolveTheme(award)}
            issueDate={issueDate}
            leftSignatoryTitle={leftTitle}
            leftSignatoryName={leftName}
            rightSignatoryTitle={rightTitle}
            rightSignatoryName={rightName}
            recipientOverride={
              award.kind === 'teacher' ? teacherOverrides[award.subjectCode] : undefined
            }
            isPrintSheet
          />
        ))}
      </div>
    </div>
  );
};
