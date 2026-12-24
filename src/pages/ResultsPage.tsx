import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Printer,
  Globe,
  EyeOff,
  FileText,
  ArrowRight,
  Award,
  Download,
  Search,
  Trophy,
  AlertTriangle,
  Users,
  SlidersHorizontal,
  FileSpreadsheet,
  ChevronDown,
  Pencil,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { isAdminRoles } from '../lib/accessControl';
import { PHASE_B_TRANSLATIONS } from '../i18n/phaseBTranslations';
import { updateExamStatus } from '../lib/firestoreService';
import { divisionColorClass, formatScore, gradeColorClass } from '../lib/necta';
import {
  buildMaloshaAnalysis,
  extractBaseClassName,
  getDivisionBands,
  getExamBaseClassName,
  getExamStreamLabel,
  getGradeBands,
} from '../lib/maloshaAnalytics';
import { exportAnalysisToXlsx } from '../lib/mrsExcel';
import { NATIONAL_EMBLEM_URL, resolveSchoolLogoSrc } from '../lib/imageUtils';
import type { AppRoute, ExamStatus } from '../types/models';

type ResultsTab = 'overview' | 'subjects' | 'necta' | 'exceptions';
type CellDisplayMode = 'combined' | 'score' | 'grade';

interface ResultsPageProps {
  onNavigate: (route: AppRoute) => void;
  mode?: 'results' | 'analysis';
}

export const ResultsPage: React.FC<ResultsPageProps> = ({ onNavigate, mode = 'results' }) => {
  const {
    schoolId,
    profile,
    isSchoolOwner,
    serverRoles,
    assignedSubjectCodes,
    language,
    classes,
    exams,
    examResults,
    students,
    subjects,
    teachers,
    timetableSlots,
    t,
    notify,
  } = useApp();

  const isSw = language === 'SW';
  const isAdmin = isSchoolOwner || isAdminRoles(serverRoles);
  const subjectScopeSet = useMemo(
    () => new Set(assignedSubjectCodes.map((c) => c.toUpperCase())),
    [assignedSubjectCodes]
  );
  const isSubjectScoped = !isAdmin && subjectScopeSet.size > 0;
  const pt = PHASE_B_TRANSLATIONS[language].results;
  const ptEx = PHASE_B_TRANSLATIONS[language].exams;

  // 4-step cascaded MRS filters: Year -> Class -> All Streams / Stream -> Exam
  const availableYears = useMemo(() => {
    const set = new Set<number>(exams.map((e) => e.year));
    if (set.size === 0) set.add(profile?.academicYear || new Date().getFullYear());
    return Array.from(set).sort((a, b) => b - a);
  }, [exams, profile?.academicYear]);

  const [selectedYear, setSelectedYear] = useState<number>(() => availableYears[0]);
  const [selectedBaseClass, setSelectedBaseClass] = useState<string>('');
  const [selectedStream, setSelectedStream] = useState<string>('ALL');
  const [selectedExamTitle, setSelectedExamTitle] = useState<string>('');

  const isAnalysisMode = mode === 'analysis';
  const [activeTab, setActiveTab] = useState<ResultsTab>(() =>
    mode === 'analysis' ? 'subjects' : 'overview'
  );
  useEffect(() => {
    setActiveTab(mode === 'analysis' ? 'subjects' : 'overview');
  }, [mode]);
  const [cellMode, setCellMode] = useState<CellDisplayMode>('combined');
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState<'ALL' | 'M' | 'F'>('ALL');
  const [divisionFilter, setDivisionFilter] = useState<string>('ALL');
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setActionsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    if (!availableYears.includes(selectedYear) && availableYears.length > 0) {
      setSelectedYear(availableYears[0]);
    }
  }, [availableYears, selectedYear]);

  const examsInYear = useMemo(
    () => exams.filter((e) => e.year === selectedYear),
    [exams, selectedYear]
  );

  const baseClassOptions = useMemo(() => {
    const set = new Set<string>();
    for (const ex of examsInYear) set.add(getExamBaseClassName(ex, classes));
    return Array.from(set).sort();
  }, [examsInYear, classes]);

  useEffect(() => {
    if (baseClassOptions.length === 0) {
      if (selectedBaseClass) setSelectedBaseClass('');
      return;
    }
    if (!selectedBaseClass || !baseClassOptions.includes(selectedBaseClass)) {
      setSelectedBaseClass(baseClassOptions[0]);
    }
  }, [baseClassOptions, selectedBaseClass]);

  const examsInClass = useMemo(
    () =>
      examsInYear.filter((e) =>
        selectedBaseClass ? getExamBaseClassName(e, classes) === selectedBaseClass : true
      ),
    [examsInYear, selectedBaseClass, classes]
  );

  const streamOptions = useMemo(() => {
    const set = new Set<string>();
    for (const ex of examsInClass) {
      const st = getExamStreamLabel(ex, classes);
      if (st) set.add(st);
    }
    return Array.from(set).sort();
  }, [examsInClass, classes]);

  useEffect(() => {
    if (selectedStream !== 'ALL' && !streamOptions.includes(selectedStream)) {
      setSelectedStream('ALL');
    }
  }, [streamOptions, selectedStream]);

  const examsMatchingStream = useMemo(() => {
    if (selectedStream === 'ALL') return examsInClass;
    return examsInClass.filter((e) => getExamStreamLabel(e, classes) === selectedStream);
  }, [examsInClass, selectedStream, classes]);

  // Unique exam titles within the selected year/class/stream
  const examTitleOptions = useMemo(() => {
    const set = new Set<string>();
    for (const ex of examsMatchingStream) set.add(ex.title.trim());
    return Array.from(set);
  }, [examsMatchingStream]);

  useEffect(() => {
    if (examTitleOptions.length === 0) {
      if (selectedExamTitle) setSelectedExamTitle('');
      return;
    }
    if (!selectedExamTitle || !examTitleOptions.includes(selectedExamTitle)) {
      setSelectedExamTitle(examTitleOptions[0]);
    }
  }, [examTitleOptions, selectedExamTitle]);

  // Merge all stream Exam docs sharing the same title + year + baseClass when "All Streams" is selected
  const matchedExams = useMemo(() => {
    if (!selectedExamTitle) return [];
    return examsMatchingStream.filter(
      (e) => e.title.trim().toUpperCase() === selectedExamTitle.trim().toUpperCase()
    );
  }, [examsMatchingStream, selectedExamTitle]);

  const primaryExam = matchedExams[0] || null;

  // All classIds covered by this view (for accurate ABS roster count across streams!)
  const coveredClassIds = useMemo(() => {
    if (selectedStream === 'ALL') {
      const fromClasses = classes
        .filter((c) => extractBaseClassName(c) === selectedBaseClass)
        .map((c) => c.id);
      const fromExams = matchedExams.map((e) => e.classId);
      return Array.from(new Set([...fromClasses, ...fromExams]));
    }
    return Array.from(new Set(matchedExams.map((e) => e.classId)));
  }, [selectedStream, classes, selectedBaseClass, matchedExams]);

  const analysis = useMemo(() => {
    if (!primaryExam) return null;
    return buildMaloshaAnalysis({
      exam: primaryExam,
      mergedExams: matchedExams,
      classIds: coveredClassIds,
      examResults,
      students,
      subjects,
      teachers,
      timetableSlots,
      language,
      subjectScope: isSubjectScoped ? subjectScopeSet : undefined,
    });
  }, [
    primaryExam,
    matchedExams,
    coveredClassIds,
    examResults,
    students,
    subjects,
    teachers,
    timetableSlots,
    language,
    isSubjectScoped,
    subjectScopeSet,
  ]);

  const gradeBands = useMemo(
    () => (primaryExam ? getGradeBands(primaryExam.schoolLevel) : []),
    [primaryExam]
  );
  const divisionBands = useMemo(
    () => (primaryExam ? getDivisionBands(primaryExam.schoolLevel) : []),
    [primaryExam]
  );

  const filteredCandidates = useMemo(() => {
    if (!analysis) return [];
    const q = searchQuery.trim().toLowerCase();
    return analysis.candidates.filter((c) => {
      if (genderFilter !== 'ALL' && c.result.gender !== genderFilter) return false;
      if (divisionFilter !== 'ALL' && c.result.division !== divisionFilter) return false;
      if (q) {
        const hay = `${c.result.studentName} ${c.result.admissionNo}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [analysis, searchQuery, genderFilter, divisionFilter]);

  const handleToggleStatus = async () => {
    if (!schoolId || matchedExams.length === 0) return;
    const anyPublished = matchedExams.some((e) => e.status === 'PUBLISHED');
    const next: ExamStatus = anyPublished ? 'DRAFT' : 'PUBLISHED';
    try {
      await Promise.all(matchedExams.map((e) => updateExamStatus(schoolId, e.id, next)));
      notify(next === 'PUBLISHED' ? ptEx.publishedSuccess : ptEx.draftSuccess);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    }
    setActionsMenuOpen(false);
  };

  const streamBannerLabel =
    selectedStream === 'ALL'
      ? isSw
        ? 'RESULTS FOR ALL STREAMS'
        : 'RESULTS FOR ALL STREAMS'
      : `RESULTS FOR ${selectedBaseClass} ${selectedStream}`;

  const handleExportExcel = () => {
    if (!analysis || analysis.candidates.length === 0) return;
    exportAnalysisToXlsx({
      analysis,
      titleLabel: `${selectedExamTitle} (${selectedBaseClass})`,
      streamLabel: selectedStream === 'ALL' ? 'ALL_STREAMS' : `${selectedBaseClass}_${selectedStream}`,
      isSw,
    });
    notify(
      isSw ? 'Faili la Excel (.xlsx) limepakuliwa!' : 'Excel workbook (.xlsx) exported!',
      'success'
    );
  };

  const handlePrint = () => {
    const prevTitle = document.title;
    document.title = `MRS_${selectedBaseClass}_${selectedExamTitle}`.replace(/[^a-zA-Z0-9]+/g, '_');
    window.setTimeout(() => {
      window.print();
      window.setTimeout(() => {
        document.title = prevTitle;
      }, 600);
    }, 100);
  };

  const logoSrc = resolveSchoolLogoSrc(profile?.schoolLogoBase64);
  const schoolName = (profile?.schoolName || (isSw ? 'SHULE YETU' : 'OUR SCHOOL')).toUpperCase();

  // Scoped subject teachers see only their assigned subject columns
  if (isSubjectScoped && primaryExam && analysis) {
    return (
      <div className="space-y-5 bg-[#FDF7DA] -mx-3 sm:-mx-5 lg:-mx-6 px-3 sm:px-5 lg:px-6 py-4 sm:py-5 rounded-2xl min-h-[calc(100vh-110px)] print:bg-white print:m-0 print:p-0 print:min-h-0">
        {/* Curved MRS Purple Header Banner */}
        <div className="no-print relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#7367EC] via-[#8377EE] to-[#9E94F5] px-5 pt-5 pb-9 text-center text-white shadow-md">
          <div className="relative z-10">
            <div className="text-sm sm:text-lg font-extrabold tracking-wide uppercase">
              {schoolName}
            </div>
            <div className="text-[11px] font-bold tracking-[0.18em] uppercase text-white/90 mt-0.5">
              {t.levels[primaryExam.schoolLevel]}
            </div>
            <div className="text-xs text-white/85 mt-0.5">
              {new Date().toLocaleDateString(isSw ? 'sw-TZ' : 'en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </div>
          </div>
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 100"
            preserveAspectRatio="none"
            className="absolute bottom-0 left-0 w-full h-9 opacity-35"
          >
            <path d="M0,40 C300,95 600,0 900,55 C1050,80 1150,45 1200,30 L1200,100 L0,100 Z" fill="#FFFFFF" />
          </svg>
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 80"
            preserveAspectRatio="none"
            className="absolute -bottom-px left-0 w-full h-6"
          >
            <path d="M0,35 C280,85 560,-10 880,45 C1040,70 1140,40 1200,25 L1200,80 L0,80 Z" fill="#FDF7DA" />
          </svg>
        </div>

        <h2 className="no-print text-xl sm:text-2xl font-extrabold text-[#4A4637]">
          School Results Analysis
        </h2>

        <div className="no-print grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="min-h-[44px] px-3.5 rounded-lg border border-[#E5DEC3] bg-[#FAF6E8] text-sm font-semibold text-[#5C5642]"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <select
            value={selectedBaseClass}
            onChange={(e) => setSelectedBaseClass(e.target.value)}
            className="min-h-[44px] px-3.5 rounded-lg border border-[#D8CFEB] bg-white text-sm font-semibold text-[#43339B]"
          >
            {baseClassOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={selectedStream}
            onChange={(e) => setSelectedStream(e.target.value)}
            className="min-h-[44px] px-3.5 rounded-lg border border-[#E5DEC3] bg-[#FAF6E8] text-sm font-semibold text-[#5C5642]"
          >
            <option value="ALL">All Streams</option>
            {streamOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={selectedExamTitle}
            onChange={(e) => setSelectedExamTitle(e.target.value)}
            className="min-h-[44px] px-3.5 rounded-lg border-2 border-[#7567E8] bg-white text-sm font-bold text-[#43339B]"
          >
            {examTitleOptions.map((ti) => (
              <option key={ti} value={ti}>
                {ti}
              </option>
            ))}
          </select>
        </div>

        <div className="att-report-landscape print-sheet bg-white border-2 border-[#1E293B] rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="print-table w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#B8E6FA] text-[#465866] font-extrabold border-b border-[#9DD5EE]">
                  <th className="py-2.5 px-3 border-r border-[#9DD5EE]">{ptEx.admHeader}</th>
                  <th className="py-2.5 px-3 border-r border-[#9DD5EE]">{ptEx.studentHeader}</th>
                  <th className="py-2.5 px-2 text-center border-r border-[#9DD5EE]">SEX</th>
                  {analysis.subjectCodes.map((code) => (
                    <th key={code} className="py-2.5 px-2 text-center font-mono border-r border-[#9DD5EE]">
                      {code}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {analysis.candidates.map((c, idx) => (
                  <tr
                    key={c.result.id}
                    className={`border-b border-[#CDEAF7] ${idx % 2 === 1 ? 'bg-[#E3F5FC]' : 'bg-white'}`}
                  >
                    <td className="py-2 px-3 font-mono text-[#465866] border-r border-[#CDEAF7]">{c.result.admissionNo}</td>
                    <td className="py-2 px-3 font-bold text-[#0B2545] border-r border-[#CDEAF7]">{c.result.studentName}</td>
                    <td className="py-2 px-2 text-center font-bold border-r border-[#CDEAF7]">{c.result.gender}</td>
                    {analysis.subjectCodes.map((code) => {
                      const sg = c.subjectGrades[code];
                      return (
                        <td
                          key={code}
                          className="py-2 px-2 text-center font-mono font-semibold tabular-nums border-r border-[#CDEAF7] text-[#1E293B]"
                        >
                          {sg ? sg.display : ''}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 bg-[#FDF7DA] -mx-3 sm:-mx-5 lg:-mx-6 px-3 sm:px-5 lg:px-6 py-4 sm:py-5 rounded-2xl min-h-[calc(100vh-110px)] print:bg-white print:m-0 print:p-0 print:min-h-0">
      {/* Curved MRS Purple Header Banner */}
      <div className="no-print relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#7367EC] via-[#8377EE] to-[#9E94F5] px-5 pt-5 pb-9 text-center text-white shadow-md">
        <div className="relative z-10">
          <div className="text-sm sm:text-lg font-extrabold tracking-wide uppercase">
            {schoolName}
          </div>
          <div className="text-[11px] font-bold tracking-[0.18em] uppercase text-white/90 mt-0.5">
            {primaryExam ? t.levels[primaryExam.schoolLevel] : t.levels[profile?.schoolLevel || 'O_LEVEL']}
          </div>
          <div className="text-xs text-white/85 mt-0.5">
            {new Date().toLocaleDateString(isSw ? 'sw-TZ' : 'en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </div>
        </div>
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 100"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 w-full h-9 opacity-35"
        >
          <path d="M0,40 C300,95 600,0 900,55 C1050,80 1150,45 1200,30 L1200,100 L0,100 Z" fill="#FFFFFF" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 80"
          preserveAspectRatio="none"
          className="absolute -bottom-px left-0 w-full h-6"
        >
          <path d="M0,35 C280,85 560,-10 880,45 C1040,70 1140,40 1200,25 L1200,80 L0,80 Z" fill="#FDF7DA" />
        </svg>
      </div>

      {/* Heading & 4-Step Cascaded MRS Filter Panel directly on Cream Canvas */}
      <section className="no-print space-y-4">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#4A4637]">
            {isAnalysisMode ? 'School Results Analysis' : 'School Results'}
          </h2>
          <div className="text-center pt-1">
            <h3 className="text-base sm:text-lg font-extrabold text-[#0B2545] tracking-[0.04em] uppercase">
              {isAnalysisMode ? 'VIEW & ANALYZE SCHOOL RESULTS' : 'SCHOOL RESULTS BROADSHEET'}
            </h3>
            <p className="text-xs sm:text-sm text-[#4A4637]/85 mt-0.5">
              {isAnalysisMode
                ? isSw
                  ? 'Chagua mwaka, darasa, mkondo na mtihani kwa uchambuzi wa masomo, wastani na GPA.'
                  : 'Select year, class, stream and exam for subject performance, averages and GPA analysis.'
                : isSw
                  ? 'Chagua mwaka, darasa, mkondo na mtihani kuona matokeo ya mikondo yote na muhtasari wa divisheni.'
                  : 'Select year, class, stream and exam to view broadsheet results and division summary.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            aria-label={isSw ? 'Mwaka' : 'Year'}
            className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#E5DEC3] bg-[#FAF6E8] text-sm font-semibold text-[#5C5642]"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <select
            value={selectedBaseClass}
            onChange={(e) => {
              setSelectedBaseClass(e.target.value);
              setSelectedStream('ALL');
            }}
            aria-label={isSw ? 'Chagua Darasa' : 'Select Class'}
            className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#D8CFEB] bg-white text-sm font-semibold text-[#43339B]"
          >
            {baseClassOptions.length === 0 ? (
              <option value="">{isSw ? 'Hakuna darasa' : 'Select Class'}</option>
            ) : (
              baseClassOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))
            )}
          </select>

          <select
            value={selectedStream}
            onChange={(e) => setSelectedStream(e.target.value)}
            aria-label={isSw ? 'Mkondo' : 'Stream'}
            className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#E5DEC3] bg-[#FAF6E8] text-sm font-semibold text-[#5C5642]"
          >
            <option value="ALL">All Streams</option>
            {streamOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={selectedExamTitle}
            onChange={(e) => {
              setSelectedExamTitle(e.target.value);
              setDivisionFilter('ALL');
              setGenderFilter('ALL');
            }}
            aria-label={isSw ? 'Chagua Mtihani' : 'Select Exam'}
            className="w-full min-h-[44px] px-3.5 rounded-lg border-2 border-[#7567E8] bg-white text-sm font-bold text-[#43339B] uppercase shadow-xs"
          >
            {examTitleOptions.length === 0 ? (
              <option value="">{isSw ? 'Chagua Mtihani' : 'Select Exam'}</option>
            ) : (
              examTitleOptions.map((ti) => (
                <option key={ti} value={ti}>
                  {ti}
                </option>
              ))
            )}
          </select>
        </div>

        {/* Exact MRS Action Buttons Strip (Gold / Royal Blue / Deep Purple / Forest Green) */}
        {primaryExam && analysis && analysis.candidates.length > 0 && (
          <div className="pt-3 border-t border-dashed border-[#A8CBE0] space-y-3">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {/* Options & Actions dropdown */}
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setActionsMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-2 min-h-[42px] px-5 rounded-lg bg-[#FAD02C] hover:bg-[#EBC11B] text-[#142024] text-xs sm:text-sm font-extrabold cursor-pointer shadow-sm"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>Options & Actions</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>

                {actionsMenuOpen && (
                  <div className="absolute left-0 sm:left-1/2 sm:-translate-x-1/2 mt-1.5 w-60 rounded-xl bg-white border border-[#E5DEC3] shadow-xl py-1.5 z-30 text-xs">
                    <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                      {isSw ? 'Mwonekano wa Alama' : 'Cell Format'}
                    </div>
                    {(
                      [
                        { id: 'combined', label: isSw ? 'Alama + Daraja (83.5A)' : 'Score + Grade (83.5A)' },
                        { id: 'score', label: isSw ? 'Alama Pekee (83.5)' : 'Scores Only (83.5)' },
                        { id: 'grade', label: isSw ? 'Daraja Pekee (A)' : 'Grades Only (A)' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setCellMode(m.id);
                          setActionsMenuOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 hover:bg-[#FAF6E8] cursor-pointer ${
                          cellMode === m.id ? 'font-bold text-[#6C5CE7]' : 'text-[#1E293B]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                    <div className="my-1 border-t border-[#E5DEC3]" />
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={handleToggleStatus}
                        className="w-full text-left px-3 py-2 hover:bg-[#FAF6E8] flex items-center gap-2 text-[#43339B] font-semibold cursor-pointer"
                      >
                        {matchedExams.some((e) => e.status === 'PUBLISHED') ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>{ptEx.unpublish}</span>
                          </>
                        ) : (
                          <>
                            <Globe className="w-3.5 h-3.5" />
                            <span>{ptEx.publish}</span>
                          </>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setActionsMenuOpen(false);
                        onNavigate('exams');
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-[#FAF6E8] flex items-center gap-2 text-[#334155] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{isSw ? 'Hariri Alama (Enter Results)' : 'Enter / Edit Results'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActionsMenuOpen(false);
                        onNavigate('report-cards');
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-[#FAF6E8] flex items-center gap-2 text-[#334155] cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{pt.viewReportCard}</span>
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setActionsMenuOpen(false);
                          onNavigate('certificates');
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-[#FAF6E8] flex items-center gap-2 text-[#B45309] font-semibold cursor-pointer"
                      >
                        <Trophy className="w-3.5 h-3.5" />
                        <span>Certificate Awards</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-2 min-h-[42px] px-5 rounded-lg bg-[#2E73E8] hover:bg-[#235EC4] text-white text-xs sm:text-sm font-bold cursor-pointer shadow-sm"
              >
                <Printer className="w-4 h-4" />
                <span>Print</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-2 min-h-[42px] px-5 rounded-lg bg-[#4B1D9A] hover:bg-[#3D1680] text-white text-xs sm:text-sm font-bold cursor-pointer shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF</span>
              </button>

              <button
                type="button"
                onClick={handleExportExcel}
                className="inline-flex items-center gap-2 min-h-[42px] px-5 rounded-lg bg-[#1B873F] hover:bg-[#156E33] text-white text-xs sm:text-sm font-bold cursor-pointer shadow-sm"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Export Excel (XLSX)</span>
              </button>
            </div>

            {/* Search by name + quick filters */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name..."
                  className="w-full min-h-[42px] pl-10 pr-3 rounded-lg border border-[#E5DEC3] bg-white text-sm text-[#1E293B] placeholder:text-[#7A7460] shadow-xs"
                />
              </div>
              <select
                value={genderFilter}
                onChange={(e) => setGenderFilter(e.target.value as 'ALL' | 'M' | 'F')}
                className="min-h-[42px] px-3 rounded-lg border border-[#E5DEC3] bg-[#FAF6E8] text-xs font-semibold text-[#5C5642]"
              >
                <option value="ALL">{isSw ? 'Jinsia: Zote' : 'Sex: All'}</option>
                <option value="M">MALE (M)</option>
                <option value="F">FEMALE (F)</option>
              </select>
              <select
                value={divisionFilter}
                onChange={(e) => setDivisionFilter(e.target.value)}
                className="min-h-[42px] px-3 rounded-lg border border-[#E5DEC3] bg-[#FAF6E8] text-xs font-semibold text-[#5C5642]"
              >
                <option value="ALL">{isSw ? 'Divisheni: Zote' : 'Division: All'}</option>
                {analysis.divisionKeys.map((dk) => (
                  <option key={dk} value={dk}>
                    {dk}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </section>

      {/* Empty State */}
      {!primaryExam || !analysis || analysis.candidates.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-[#E2D9B8] rounded-2xl py-16 px-6 text-center shadow-xs">
          <div className="w-12 h-12 rounded-xl bg-[#EFEAFE] text-[#6C5CE7] flex items-center justify-center mx-auto mb-3">
            <Award className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-[#43339B]">{pt.noResultsTitle}</h3>
          <p className="text-sm text-[#5C5642] mt-1">{pt.noResultsDesc}</p>
          <button
            type="button"
            onClick={() => onNavigate('exams')}
            className="mt-5 inline-flex items-center gap-2 min-h-[40px] px-5 rounded-lg bg-[#6C5CE7] text-white text-sm font-bold hover:bg-[#5A4AD1] cursor-pointer shadow-sm"
          >
            <span>{pt.goToExams}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <>
          {/* Secondary Navigation Tabs */}
          <div className="no-print inline-flex items-center p-1 rounded-xl bg-[#EAE2C4] flex-wrap gap-1 w-fit">
            {(
              [
                { id: 'overview', sw: 'Division Summary & Results', en: 'Summary & Broadsheet' },
                { id: 'subjects', sw: 'Uchambuzi wa Masomo', en: 'Subject Analysis' },
                { id: 'necta', sw: 'Muundo wa NECTA', en: 'NECTA Format' },
                {
                  id: 'exceptions',
                  sw: `ABS / INC (${analysis.totalAbs + analysis.totalInc})`,
                  en: `ABS / INC (${analysis.totalAbs + analysis.totalInc})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[36px] px-3.5 rounded-lg text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'bg-[#6C5CE7] text-white shadow-sm'
                    : 'text-[#4A4637] hover:text-[#43339B]'
                }`}
              >
                {isSw ? tab.sw : tab.en}
              </button>
            ))}
          </div>

          {/* Printable Sheet */}
          <div className="att-report-landscape print-sheet space-y-5">
            {/* Print-Only Official Dual-Logo Header */}
            <header className="print-only">
              <div className="flex items-center justify-between gap-4 pb-3 border-b-2 border-[#0B2545] mb-4">
                <img
                  src={NATIONAL_EMBLEM_URL}
                  alt="Tanzania National Emblem"
                  className="w-14 h-14 object-contain shrink-0"
                />
                <div className="flex-1 text-center">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#475569]">
                    {isSw
                      ? 'Jamhuri ya Muungano wa Tanzania · Ofisi ya Rais TAMISEMI'
                      : "United Republic of Tanzania · President's Office RALG"}
                  </div>
                  <h2 className="text-xl font-extrabold text-[#0B2545]">{schoolName}</h2>
                  <div className="text-xs font-bold uppercase text-[#0F4C5C]">
                    {selectedExamTitle} — {streamBannerLabel} ({selectedYear})
                  </div>
                </div>
                <img
                  src={logoSrc}
                  alt={schoolName}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 object-contain rounded-lg border border-[#CBD5E1] shrink-0"
                />
              </div>
            </header>

            {/* DEFAULT TAB: EXACT MRS DIVISION SUMMARY + RESULTS FOR ALL STREAMS */}
            {activeTab === 'overview' && (
              <div className="space-y-5">
                {/* 1. DIVISION PERFORMANCE SUMMARY CARD (Exact Screenshot 6!) */}
                <section className="bg-white border border-[#E5DEC3] rounded-xl p-4 sm:p-5 shadow-sm space-y-4">
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#111827]">
                    DIVISION PERFORMANCE SUMMARY
                  </h3>

                  <div className="overflow-x-auto">
                    <table className="print-table w-full text-center border-collapse border-2 border-[#1E293B] text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-[#B8E6FA] text-[#465866] font-extrabold">
                          <th className="py-2.5 px-3 border border-[#1E293B] text-left">GENDER</th>
                          {analysis.divisionKeys.map((dk) => (
                            <th key={dk} className="py-2.5 px-2.5 border border-[#1E293B]">
                              {dk.replace('Div ', '')}
                            </th>
                          ))}
                          <th className="py-2.5 px-2.5 border border-[#1E293B]">INC</th>
                          <th className="py-2.5 px-2.5 border border-[#1E293B]">ABS</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analysis.divisionMatrix.map((row) => (
                          <tr
                            key={row.key}
                            className={
                              row.key === 'F'
                                ? 'bg-[#E3F5FC] font-semibold text-[#111827]'
                                : row.key === 'T'
                                  ? 'bg-white font-extrabold text-[#111827]'
                                  : 'bg-white font-semibold text-[#111827]'
                            }
                          >
                            <td className="py-2.5 px-3 border border-[#1E293B] text-left font-extrabold">
                              {row.key === 'M' ? 'MALE' : row.key === 'F' ? 'FEMALE' : 'TOTAL'}
                            </td>
                            {analysis.divisionKeys.map((dk) => (
                              <td
                                key={dk}
                                className={`py-2.5 px-2.5 border border-[#1E293B] font-mono tabular-nums ${
                                  row.key === 'T' ? 'font-extrabold' : ''
                                }`}
                              >
                                {row.buckets[dk] || 0}
                              </td>
                            ))}
                            <td
                              className={`py-2.5 px-2.5 border border-[#1E293B] font-mono tabular-nums ${
                                row.key === 'T' ? 'font-extrabold' : ''
                              }`}
                            >
                              {row.inc}
                            </td>
                            <td
                              className={`py-2.5 px-2.5 border border-[#1E293B] font-mono tabular-nums ${
                                row.key === 'T' ? 'font-extrabold' : ''
                              }`}
                            >
                              {row.abs}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Exact MRS 3-stat Class Average / GPA / Grade bar */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#E5E7EB] text-xs sm:text-sm">
                    <div className="flex items-center justify-between sm:justify-start gap-2.5 px-3.5 py-2.5 rounded-lg bg-white border border-[#E5DEC3]">
                      <span className="font-bold uppercase tracking-wide text-[#465866]">
                        CLASS AVERAGE:
                      </span>
                      <span className="font-mono font-extrabold text-base text-[#2B43A8] tabular-nums">
                        {analysis.classAverage.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between sm:justify-start gap-2.5 px-3.5 py-2.5 rounded-lg bg-white border border-[#E5DEC3]">
                      <span className="font-bold uppercase tracking-wide text-[#465866]">
                        CLASS GPA:
                      </span>
                      <span className="font-mono font-extrabold text-base text-[#2B43A8] tabular-nums">
                        {analysis.classGpa.toFixed(4)}
                      </span>
                    </div>
                    <div
                      className={`flex items-center justify-between sm:justify-start gap-2.5 px-3.5 py-2.5 rounded-lg border border-[#E5DEC3] ${analysis.classGpaMeta.toneClass}`}
                    >
                      <span className="font-bold uppercase tracking-wide opacity-85">
                        CLASS GRADE/DIV:
                      </span>
                      <span className="font-mono font-extrabold text-base">
                        {analysis.classGpaMeta.grade} ({analysis.passRate.toFixed(1)}%)
                      </span>
                    </div>
                  </div>
                </section>

                {/* 2. RESULTS FOR ALL STREAMS BROADSHEET (Exact Screenshot 5!) */}
                <section className="bg-white border border-[#E5DEC3] rounded-xl p-3 sm:p-4 shadow-sm space-y-2.5">
                  <div className="px-4 py-2.5 bg-[#E5E7EB] border-2 border-[#1E293B] flex items-center justify-between gap-2">
                    <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#111827]">
                      {streamBannerLabel}
                    </h3>
                    <span className="text-[11px] font-mono font-bold text-[#374151]">
                      {filteredCandidates.length} {isSw ? 'wanafunzi' : 'candidates'}
                    </span>
                  </div>

                  <div className="overflow-x-auto border border-[#CDEAF7]">
                    <table className="print-table w-full text-left border-collapse text-[11px] sm:text-xs">
                      <thead>
                        <tr className="bg-[#B8E6FA] text-[#465866] font-extrabold border-b border-[#9DD5EE]">
                          <th className="py-2.5 px-2 text-center border-r border-[#9DD5EE] w-10">
                            POS
                          </th>
                          <th className="py-2.5 px-2.5 sticky left-0 bg-[#B8E6FA] z-10 border-r border-[#9DD5EE] min-w-[165px]">
                            CANDIDATE NAME
                          </th>
                          <th className="py-2.5 px-2 text-center border-r border-[#9DD5EE]">
                            SEX
                          </th>
                          {analysis.subjectCodes.map((code) => (
                            <th
                              key={code}
                              title={analysis.subjectNameMap[code] || code}
                              className="py-2.5 px-2 text-center border-r border-[#9DD5EE] font-mono whitespace-nowrap"
                            >
                              {code}
                            </th>
                          ))}
                          <th className="py-2.5 px-2 text-right border-r border-[#9DD5EE]">TOT</th>
                          <th className="py-2.5 px-2 text-right border-r border-[#9DD5EE]">AVG</th>
                          <th className="py-2.5 px-2 text-center border-r border-[#9DD5EE]">GRD</th>
                          <th className="py-2.5 px-2 text-center border-r border-[#9DD5EE]">PTS</th>
                          <th className="py-2.5 px-2 text-center border-r border-[#9DD5EE]">DIV</th>
                          <th className="py-2.5 px-2 text-center">GPA</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredCandidates.map((c, idx) => (
                          <tr
                            key={c.result.id}
                            className={`border-b border-[#CDEAF7] ${
                              idx % 2 === 1 ? 'bg-[#E3F5FC]' : 'bg-white'
                            } hover:bg-[#D2EFFB]`}
                          >
                            <td className="py-2 px-2 text-center font-mono font-bold tabular-nums border-r border-[#CDEAF7] text-[#43339B]">
                              {c.position}
                            </td>
                            <td
                              className={`py-2 px-2.5 sticky left-0 z-10 font-bold text-[#111827] whitespace-nowrap border-r border-[#CDEAF7] ${
                                idx % 2 === 1 ? 'bg-[#E3F5FC]' : 'bg-white'
                              }`}
                            >
                              <span>{c.result.studentName}</span>
                              {c.isIncomplete && (
                                <span className="ml-1.5 text-[9px] font-bold px-1 py-0.5 rounded bg-[#FEF3C7] text-[#B45309]">
                                  INC
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-2 text-center font-bold text-[#111827] border-r border-[#CDEAF7]">
                              {c.result.gender}
                            </td>
                            {analysis.subjectCodes.map((code) => {
                              const sg = c.subjectGrades[code];
                              return (
                                <td
                                  key={code}
                                  className="py-2 px-2 text-center font-mono font-semibold tabular-nums whitespace-nowrap border-r border-[#CDEAF7] text-[#1E293B]"
                                >
                                  {!sg
                                    ? ''
                                    : cellMode === 'score'
                                      ? formatScore(sg.score)
                                      : cellMode === 'grade'
                                        ? sg.grade
                                        : sg.display}
                                </td>
                              );
                            })}
                            <td className="py-2 px-2 text-right font-mono font-bold tabular-nums border-r border-[#CDEAF7] text-[#111827]">
                              {formatScore(c.exactTotal)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono font-bold tabular-nums border-r border-[#CDEAF7] text-[#111827]">
                              {c.result.average.toFixed(2)}
                            </td>
                            <td className="py-2 px-2 text-center border-r border-[#CDEAF7]">
                              <span
                                className={`inline-block min-w-[20px] px-1 rounded font-mono font-bold ${gradeColorClass(c.result.grade)}`}
                              >
                                {c.result.grade}
                              </span>
                            </td>
                            <td className="py-2 px-2 text-center font-mono font-bold tabular-nums border-r border-[#CDEAF7] text-[#111827]">
                              {c.result.points}
                            </td>
                            <td className="py-2 px-2 text-center whitespace-nowrap border-r border-[#CDEAF7]">
                              <span
                                className={`inline-block px-1.5 py-0.5 rounded font-bold text-[10.5px] ${divisionColorClass(c.result.division)}`}
                              >
                                {c.result.division.replace('Div ', '')}
                              </span>
                            </td>
                            <td className="py-2 px-2 text-center font-mono tabular-nums font-semibold text-[#43339B]">
                              {c.gpa.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}

            {/* TAB 2: SUBJECT ANALYSIS (PRIMARY VIEW FOR SCHOOL RESULTS ANALYSIS) */}
            {activeTab === 'subjects' && (() => {
              const sortedSubs = [...analysis.subjectTable].sort((a, b) => a.gpa - b.gpa);
              const bestSub = sortedSubs[0] || null;
              const weakestSub = sortedSubs.length > 0 ? sortedSubs[sortedSubs.length - 1] : null;
              const totalRow = analysis.divisionMatrix.find((r) => r.key === 'T');
              const totalWithDiv = totalRow
                ? analysis.divisionKeys.reduce((sum, dk) => sum + (totalRow.buckets[dk] || 0), 0)
                : 0;

              return (
                <div className="space-y-5">
                  {/* Analysis KPI Summary Strip */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="bg-white border border-[#E5DEC3] rounded-xl p-3.5 shadow-sm">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#465866]">
                        {isSw ? 'Watahiniwa' : 'Candidates'}
                      </div>
                      <div className="mt-1 text-2xl font-mono font-extrabold text-[#111827] tabular-nums">
                        {analysis.candidates.length}
                      </div>
                      <div className="text-[11px] text-[#5C5642] mt-0.5">
                        INC: {analysis.totalInc} · ABS: {analysis.totalAbs}
                      </div>
                    </div>
                    <div className="bg-white border border-[#E5DEC3] rounded-xl p-3.5 shadow-sm">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#465866]">
                        Class Average
                      </div>
                      <div className="mt-1 text-2xl font-mono font-extrabold text-[#2B43A8] tabular-nums">
                        {analysis.classAverage.toFixed(2)}
                      </div>
                      <div className="text-[11px] text-[#5C5642] mt-0.5">
                        {isSw ? 'Daraja:' : 'Grade:'} <strong>{analysis.classGpaMeta.grade}</strong>
                      </div>
                    </div>
                    <div className="bg-white border border-[#E5DEC3] rounded-xl p-3.5 shadow-sm">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#465866]">
                        Class GPA
                      </div>
                      <div className="mt-1 text-2xl font-mono font-extrabold text-[#6C5CE7] tabular-nums">
                        {analysis.classGpa.toFixed(4)}
                      </div>
                      <div className="text-[11px] text-[#1B873F] font-semibold mt-0.5">
                        {isSw ? 'Ufaulu:' : 'Pass Rate:'} {analysis.passRate.toFixed(1)}%
                      </div>
                    </div>
                    <div className="bg-white border border-[#E5DEC3] rounded-xl p-3.5 shadow-sm">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#465866]">
                        {isSw ? 'Somo Bora / Chini' : 'Top / Lowest Subject'}
                      </div>
                      <div className="mt-1 text-xs font-bold text-[#1B873F] truncate">
                        {bestSub ? `▲ ${bestSub.name} (${bestSub.gpa.toFixed(2)})` : '—'}
                      </div>
                      <div className="text-xs font-bold text-[#B91C1C] truncate mt-1">
                        {weakestSub ? `▼ ${weakestSub.name} (${weakestSub.gpa.toFixed(2)})` : '—'}
                      </div>
                    </div>
                  </div>

                  {/* Division Distribution Bar Breakdown */}
                  {totalRow && totalWithDiv > 0 && (
                    <section className="bg-white border border-[#E5DEC3] rounded-xl p-4 shadow-sm space-y-3">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#111827]">
                        {isSw ? 'MGAWANYO WA DIVISHENI' : 'DIVISION DISTRIBUTION'}
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                        {analysis.divisionKeys.map((dk) => {
                          const count = totalRow.buckets[dk] || 0;
                          const pct = totalWithDiv > 0 ? Math.round((count / totalWithDiv) * 100) : 0;
                          return (
                            <div
                              key={dk}
                              className="rounded-lg border border-[#CDEAF7] bg-[#E3F5FC]/60 p-2.5 space-y-1.5"
                            >
                              <div className="flex items-center justify-between text-xs font-extrabold text-[#111827]">
                                <span>{dk}</span>
                                <span className="font-mono text-[#43339B]">{count}</span>
                              </div>
                              <div className="h-2 rounded-full bg-white overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#6C5CE7]"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <div className="text-[11px] font-mono text-[#465866] text-right">
                                {pct}%
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  <section className="bg-white border border-[#E5DEC3] rounded-xl overflow-hidden shadow-sm">
                    <div className="px-4 py-2.5 bg-[#E5E7EB] border-b-2 border-[#1E293B] text-xs font-extrabold uppercase tracking-wider text-[#111827]">
                      {isSw ? 'UCHAMBUZI WA MASOMO (SUBJECT PERFORMANCE)' : 'SUBJECT PERFORMANCE ANALYSIS'}
                    </div>
                    <div className="overflow-x-auto">
                      <table className="print-table w-full text-center border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#B8E6FA] text-[#465866] font-extrabold border-b border-[#9DD5EE]">
                        <th className="py-2.5 px-2 border-r border-[#9DD5EE]">POS</th>
                        <th className="py-2.5 px-2 text-left border-r border-[#9DD5EE]">CODE</th>
                        <th className="py-2.5 px-3 text-left whitespace-nowrap border-r border-[#9DD5EE]">SUBJECT</th>
                        <th className="py-2.5 px-2 border-r border-[#9DD5EE]">REG</th>
                        <th className="py-2.5 px-2 border-r border-[#9DD5EE]">SAT</th>
                        <th className="py-2.5 px-2 border-r border-[#9DD5EE]">ABS</th>
                        {analysis.gradeKeys.map((gk) => (
                          <th key={gk} className="py-2.5 px-1.5 font-mono border-r border-[#9DD5EE]">
                            {gk}
                          </th>
                        ))}
                        <th className="py-2.5 px-2 border-r border-[#9DD5EE]">PASS</th>
                        <th className="py-2.5 px-2 border-r border-[#9DD5EE]">FAIL</th>
                        <th className="py-2.5 px-2 border-r border-[#9DD5EE]">%PASS</th>
                        <th className="py-2.5 px-2 border-r border-[#9DD5EE]">AVG</th>
                        <th className="py-2.5 px-2 border-r border-[#9DD5EE]">GPA</th>
                        <th className="py-2.5 px-2 border-r border-[#9DD5EE]">GRD</th>
                        <th className="py-2.5 px-3 text-left whitespace-nowrap">TEACHER</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analysis.subjectTable.map((sub, idx) => (
                        <tr
                          key={sub.code}
                          className={`border-b border-[#CDEAF7] ${idx % 2 === 1 ? 'bg-[#E3F5FC]' : 'bg-white'}`}
                        >
                          <td className="py-2 px-2 font-mono font-bold text-[#43339B] border-r border-[#CDEAF7]">{sub.position}</td>
                          <td className="py-2 px-2 text-left font-mono font-semibold text-[#465866] border-r border-[#CDEAF7]">
                            {sub.code}
                          </td>
                          <td className="py-2 px-3 text-left font-bold text-[#111827] whitespace-nowrap border-r border-[#CDEAF7]">
                            {sub.name}
                          </td>
                          <td className="py-2 px-2 font-mono tabular-nums border-r border-[#CDEAF7]">{sub.registered}</td>
                          <td className="py-2 px-2 font-mono tabular-nums font-semibold border-r border-[#CDEAF7]">{sub.sat}</td>
                          <td className="py-2 px-2 font-mono tabular-nums text-[#B45309] border-r border-[#CDEAF7]">{sub.abs}</td>
                          {analysis.gradeKeys.map((gk) => (
                            <td key={gk} className="py-2 px-1.5 font-mono tabular-nums border-r border-[#CDEAF7]">
                              {sub.gradeCounts[gk] || 0}
                            </td>
                          ))}
                          <td className="py-2 px-2 font-mono font-semibold text-[#1B873F] border-r border-[#CDEAF7]">{sub.passCount}</td>
                          <td className="py-2 px-2 font-mono font-semibold text-[#B91C1C] border-r border-[#CDEAF7]">{sub.failCount}</td>
                          <td className="py-2 px-2 font-mono font-bold border-r border-[#CDEAF7]">{sub.passRate.toFixed(1)}%</td>
                          <td className="py-2 px-2 font-mono border-r border-[#CDEAF7]">{sub.average.toFixed(2)}</td>
                          <td className="py-2 px-2 font-mono font-bold text-[#6C5CE7] border-r border-[#CDEAF7]">
                            {sub.gpa.toFixed(4)}
                          </td>
                          <td className="py-2 px-2 border-r border-[#CDEAF7]">
                            <span
                              className={`inline-block min-w-[22px] px-1.5 py-0.5 rounded font-mono font-bold ${gradeColorClass(sub.grade)}`}
                            >
                              {sub.grade}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-left text-[#465866] whitespace-nowrap">
                            {sub.teacherName}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
                </div>
              );
            })()}

            {/* TAB 3: CLASSIC NECTA FORMAT */}
            {activeTab === 'necta' && (
              <section className="bg-white border border-[#E5DEC3] rounded-xl overflow-hidden shadow-sm">
                <div className="px-4 py-2.5 bg-[#E5E7EB] border-b-2 border-[#1E293B] text-xs font-extrabold uppercase tracking-wider text-[#111827]">
                  {isSw ? 'MUUNDO WA NECTA' : 'NECTA FORMAT'}
                </div>
                <div className="overflow-x-auto">
                  <table className="print-table w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#B8E6FA] text-[#465866] font-extrabold uppercase border-b border-[#9DD5EE]">
                        <th className="py-2.5 px-3 whitespace-nowrap border-r border-[#9DD5EE]">CNO</th>
                        <th className="py-2.5 px-3 whitespace-nowrap border-r border-[#9DD5EE]">CANDIDATE NAME</th>
                        <th className="py-2.5 px-2 text-center border-r border-[#9DD5EE]">SEX</th>
                        <th className="py-2.5 px-2 text-center border-r border-[#9DD5EE]">AGGT</th>
                        <th className="py-2.5 px-2 text-center border-r border-[#9DD5EE]">DIV</th>
                        <th className="py-2.5 px-3">DETAILED SUBJECTS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCandidates.map((c, idx) => (
                        <tr
                          key={c.result.id}
                          className={`border-b border-[#CDEAF7] ${idx % 2 === 1 ? 'bg-[#E3F5FC]' : 'bg-white'}`}
                        >
                          <td className="py-2 px-3 font-mono font-semibold text-[#43339B] whitespace-nowrap border-r border-[#CDEAF7]">
                            {c.result.admissionNo}
                          </td>
                          <td className="py-2 px-3 font-bold text-[#111827] whitespace-nowrap border-r border-[#CDEAF7]">
                            {c.result.studentName}
                          </td>
                          <td className="py-2 px-2 text-center font-bold border-r border-[#CDEAF7]">{c.result.gender}</td>
                          <td className="py-2 px-2 text-center font-mono font-bold tabular-nums border-r border-[#CDEAF7]">
                            {c.isIncomplete ? '—' : c.result.points}
                          </td>
                          <td className="py-2 px-2 text-center whitespace-nowrap border-r border-[#CDEAF7]">
                            <span
                              className={`inline-block px-2 py-0.5 rounded font-bold ${
                                c.isIncomplete
                                  ? 'bg-[#FEF3C7] text-[#B45309]'
                                  : divisionColorClass(c.result.division)
                              }`}
                            >
                              {c.isIncomplete ? 'INC' : c.result.division.replace('Div ', '')}
                            </span>
                          </td>
                          <td className="py-2 px-3 font-mono text-[11px] text-[#1E293B]">
                            {c.detailedString || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* TAB 4: ABS / INC & REMEDIAL SUPPORT */}
            {activeTab === 'exceptions' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="border border-[#FCD34D] rounded-xl overflow-hidden bg-white">
                  <div className="px-4 py-2.5 bg-[#FFFBEB] border-b border-[#FDE68A] text-xs font-bold text-[#92400E] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#D97706]" />
                    <span>
                      ABS / INC — {analysis.absentOrIncomplete.length}
                    </span>
                  </div>
                  {analysis.absentOrIncomplete.length === 0 ? (
                    <div className="p-5 text-xs text-[#166534] bg-[#F0FDF4]">
                      {isSw
                        ? 'Wanafunzi wote waliosajiliwa wamekamilisha mtihani.'
                        : 'All registered students completed this exam.'}
                    </div>
                  ) : (
                    <div className="overflow-x-auto max-h-96 overflow-y-auto">
                      <table className="print-table w-full text-left border-collapse text-xs">
                        <thead className="bg-[#FEF3C7]/60 text-[#78350F]">
                          <tr>
                            <th className="py-2 px-3">ADM</th>
                            <th className="py-2 px-3">NAME</th>
                            <th className="py-2 px-2 text-center">SEX</th>
                            <th className="py-2 px-2 text-center">STATUS</th>
                            <th className="py-2 px-3">NOTE</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#FEF3C7]">
                          {analysis.absentOrIncomplete.map((row) => (
                            <tr key={`${row.status}-${row.studentId}`}>
                              <td className="py-2 px-3 font-mono">{row.admissionNo}</td>
                              <td className="py-2 px-3 font-semibold">{row.fullName}</td>
                              <td className="py-2 px-2 text-center">{row.gender}</td>
                              <td className="py-2 px-2 text-center">
                                <span
                                  className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${
                                    row.status === 'ABS'
                                      ? 'bg-[#FEE2E2] text-[#991B1B]'
                                      : 'bg-[#FEF3C7] text-[#B45309]'
                                  }`}
                                >
                                  {row.status}
                                </span>
                              </td>
                              <td className="py-2 px-3 text-[#526369]">{row.missingHint}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="border border-[#FCA5A5] rounded-xl overflow-hidden bg-white">
                  <div className="px-4 py-2.5 bg-[#FEF2F2] border-b border-[#FECACA] text-xs font-bold text-[#991B1B] flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#DC2626]" />
                    <span>
                      {isSw
                        ? 'Wanafunzi 10 Wanaohitaji Msaada wa Ziada'
                        : 'Bottom 10 — Remedial Support'}
                    </span>
                  </div>
                  <div className="overflow-x-auto max-h-96 overflow-y-auto">
                    <table className="print-table w-full text-left border-collapse text-xs">
                      <thead className="bg-[#FEE2E2]/60 text-[#7F1D1D]">
                        <tr>
                          <th className="py-2 px-3">ADM</th>
                          <th className="py-2 px-3">NAME</th>
                          <th className="py-2 px-2 text-right">AVG</th>
                          <th className="py-2 px-2 text-center">PTS</th>
                          <th className="py-2 px-3 text-center">DIV</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#FEE2E2]">
                        {analysis.needSupport.map((c) => (
                          <tr key={c.result.id}>
                            <td className="py-2 px-3 font-mono">{c.result.admissionNo}</td>
                            <td className="py-2 px-3 font-semibold">{c.result.studentName}</td>
                            <td className="py-2 px-2 text-right font-mono font-semibold">
                              {c.result.average.toFixed(2)}
                            </td>
                            <td className="py-2 px-2 text-center font-mono">{c.result.points}</td>
                            <td className="py-2 px-3 text-center">
                              <span
                                className={`inline-block px-2 py-0.5 rounded font-bold ${divisionColorClass(c.result.division)}`}
                              >
                                {c.result.division}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Official Criteria Footer & Signatures */}
            <footer className="bg-white border border-[#E5DEC3] rounded-xl p-4 space-y-3 text-[10.5px] text-[#4A4637]">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
                <div className="lg:col-span-4 space-y-1">
                  <div className="font-bold text-[#43339B] uppercase text-[10px]">
                    {isSw ? 'Vigezo vya Madaraja:' : 'Grade Boundaries:'}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {gradeBands.map((gb) => (
                      <span
                        key={gb.grade}
                        className="px-1.5 py-0.5 rounded border border-[#E5DEC3] bg-[#FAF6E8] font-mono"
                      >
                        <strong>{gb.grade}</strong>:{gb.min}–{gb.max}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="lg:col-span-4 space-y-1">
                  <div className="font-bold text-[#43339B] uppercase text-[10px]">
                    {isSw ? 'Vigezo vya Divisheni:' : 'Division Points:'}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {divisionBands.map((db) => (
                      <span
                        key={db.division}
                        className="px-1.5 py-0.5 rounded border border-[#E5DEC3] bg-[#FAF6E8] font-mono"
                      >
                        <strong>{db.division.replace('Div ', '')}</strong>:{db.range}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="lg:col-span-4 grid grid-cols-2 gap-4 text-center">
                  <div>
                    <div className="border-b border-[#43339B] h-6 mb-1" />
                    <div className="font-bold text-[#43339B]">
                      {isSw ? 'Mwalimu wa Taaluma' : 'Academic Master'}
                    </div>
                  </div>
                  <div>
                    <div className="border-b border-[#43339B] h-6 mb-1" />
                    <div className="font-bold text-[#43339B]">
                      {isSw ? 'Mkuu wa Shule' : 'Head of School'}
                    </div>
                  </div>
                </div>
              </div>
            </footer>
          </div>
        </>
      )}
    </div>
  );
};
