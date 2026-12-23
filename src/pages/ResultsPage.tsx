import React, { useEffect, useMemo, useState } from 'react';
import { Printer, Globe, EyeOff, FileText, ArrowRight, Award, Download } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { isAdminRoles } from '../lib/accessControl';
import { PHASE_B_TRANSLATIONS } from '../i18n/phaseBTranslations';
import { updateExamStatus } from '../lib/firestoreService';
import { divisionColorClass, gradeColorClass, rankResults } from '../lib/necta';
import type { AppRoute, ExamStatus } from '../types/models';
import { PrintHeader } from '../components/PrintHeader';

function escapeCsvCell(value: unknown): string {
  let str = String(value ?? '');
  // Neutralize spreadsheet formula injection characters
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

interface ResultsPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const ResultsPage: React.FC<ResultsPageProps> = ({ onNavigate }) => {
  const {
    schoolId,
    isSchoolOwner,
    serverRoles,
    assignedSubjectCodes,
    language,
    exams,
    examResults,
    t,
    notify,
  } = useApp();
  const isAdmin = isSchoolOwner || isAdminRoles(serverRoles);
  const subjectScopeSet = useMemo(
    () => new Set(assignedSubjectCodes.map((c) => c.toUpperCase())),
    [assignedSubjectCodes]
  );
  const isSubjectScoped = !isAdmin && subjectScopeSet.size > 0;
  const pt = PHASE_B_TRANSLATIONS[language].results;
  const ptEx = PHASE_B_TRANSLATIONS[language].exams;

  const [selectedExamId, setSelectedExamId] = useState<string>(() => exams[0]?.id || '');

  useEffect(() => {
    if (!selectedExamId && exams.length > 0) setSelectedExamId(exams[0].id);
  }, [exams, selectedExamId]);

  const selectedExam = useMemo(
    () => exams.find((e) => e.id === selectedExamId) || null,
    [exams, selectedExamId]
  );

  const rankedResults = useMemo(() => {
    if (!selectedExam) return [];
    const list = examResults.filter((r) => r.examId === selectedExam.id);
    return rankResults(list);
  }, [examResults, selectedExam]);

  const subjectCodes = useMemo(() => {
    if (isSubjectScoped) {
      return Array.from(subjectScopeSet).sort();
    }
    const set = new Set<string>();
    for (const r of rankedResults) {
      for (const k of Object.keys(r.scores || {})) {
        set.add(k.toUpperCase());
      }
    }
    return Array.from(set).sort();
  }, [rankedResults, isSubjectScoped, subjectScopeSet]);

  const summary = useMemo(() => {
    if (rankedResults.length === 0 || !selectedExam) {
      return { avg: 0, passRate: 0, buckets: [] as Array<{ label: string; count: number }> };
    }
    const avg =
      Math.round(
        (rankedResults.reduce((sum, r) => sum + r.average, 0) / rankedResults.length) * 10
      ) / 10;

    const passCount =
      selectedExam.schoolLevel === 'PRIMARY'
        ? rankedResults.filter((r) => r.division !== 'E').length
        : rankedResults.filter((r) => r.division !== 'Div 0').length;
    const passRate = Math.round((passCount / rankedResults.length) * 100);

    const keys =
      selectedExam.schoolLevel === 'PRIMARY'
        ? ['A', 'B', 'C', 'D', 'E']
        : ['Div I', 'Div II', 'Div III', 'Div IV', 'Div 0'];

    const buckets = keys.map((label) => ({
      label,
      count: rankedResults.filter((r) => r.division === label).length,
    }));

    return { avg, passRate, buckets };
  }, [rankedResults, selectedExam]);

  const handleToggleStatus = async () => {
    if (!schoolId || !selectedExam) return;
    const next: ExamStatus = selectedExam.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try {
      await updateExamStatus(schoolId, selectedExam.id, next);
      notify(next === 'PUBLISHED' ? ptEx.publishedSuccess : ptEx.draftSuccess);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    }
  };

  const handleDownloadCsv = () => {
    if (!selectedExam || rankedResults.length === 0) return;
    const headers = isSubjectScoped
      ? ['Adm No', 'Student Name', 'Gender', ...subjectCodes]
      : ['Pos', 'Adm No', 'Student Name', 'Gender', ...subjectCodes, 'Total', 'Average', 'Grade', 'Points', 'Division', 'Remarks'];
    const rows = rankedResults.map((r) =>
      isSubjectScoped
        ? [r.admissionNo, r.studentName, r.gender, ...subjectCodes.map((c) => r.scores?.[c] ?? '')]
        : [
            r.position,
            r.admissionNo,
            r.studentName,
            r.gender,
            ...subjectCodes.map((c) => r.scores?.[c] ?? ''),
            r.totalMarks,
            r.average.toFixed(1),
            r.grade,
            r.points,
            r.division,
            r.remarks || '',
          ]
    );
    const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = `${selectedExam.title}_${selectedExam.className}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 50);
    link.href = url;
    link.download = `matokeo-${safeName || 'shule'}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify(language === 'SW' ? 'Matokeo yamepakuliwa (CSV).' : 'Results downloaded (CSV).', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedExamId}
            onChange={(e) => setSelectedExamId(e.target.value)}
            aria-label={pt.filterExam}
            className="min-h-[40px] px-3.5 rounded-lg border border-[#C7D4D8] bg-white text-sm font-semibold min-w-[220px]"
          >
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.title} — {ex.className} ({ex.year})
              </option>
            ))}
          </select>

          {selectedExam && (
            <span
              className={`px-2.5 py-1 rounded text-xs font-semibold ${
                selectedExam.status === 'PUBLISHED'
                  ? 'bg-[#CBE7F0] text-[#0F4C5C]'
                  : 'bg-[#FDE7C6] text-[#B87014]'
              }`}
            >
              {ptEx.statuses[selectedExam.status]}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {selectedExam && isAdmin && (
            <button
              type="button"
              onClick={handleToggleStatus}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-[#C7D4D8] bg-white text-[#0F4C5C] text-xs font-semibold hover:bg-[#CBE7F0]/40 cursor-pointer"
            >
              {selectedExam.status === 'PUBLISHED' ? (
                <>
                  <EyeOff className="w-4 h-4" />
                  <span>{ptEx.unpublish}</span>
                </>
              ) : (
                <>
                  <Globe className="w-4 h-4" />
                  <span>{ptEx.publish}</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={rankedResults.length === 0}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-[#16A34A] bg-white text-[#15803D] text-xs sm:text-sm font-semibold hover:bg-[#F0FDF4] disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{language === 'SW' ? 'Pakua CSV' : 'Download CSV'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={rankedResults.length === 0}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-lg bg-[#0F4C5C] text-white text-xs sm:text-sm font-semibold hover:bg-[#0B3A46] disabled:opacity-50 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{pt.printResults}</span>
          </button>
        </div>
      </div>

      {!selectedExam || rankedResults.length === 0 ? (
        <div className="bg-white border border-[#C7D4D8] rounded-xl py-14 px-6 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#E7EFF1] text-[#0F4C5C] flex items-center justify-center mx-auto mb-3">
            <Award className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-[#142024]">{pt.noResultsTitle}</h3>
          <p className="text-sm text-[#526369] mt-1">{pt.noResultsDesc}</p>
          <button
            type="button"
            onClick={() => onNavigate('exams')}
            className="mt-5 inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer"
          >
            <span>{pt.goToExams}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="print-sheet space-y-5">
          <div className="print-only">
            <PrintHeader
              title={pt.reportTitle}
              subtitle={`${selectedExam.title} · ${selectedExam.className}`}
              metaLine={`${t.levels[selectedExam.schoolLevel]} · ${t.terms[selectedExam.term]} ${selectedExam.year} · ${pt.candidatesCount}: ${rankedResults.length} · ${pt.classAverage}: ${summary.avg}% · ${pt.passRate}: ${summary.passRate}%`}
            />
          </div>

          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
            <div className="bg-white border border-[#C7D4D8] rounded-xl p-3">
              <div className="text-[11px] text-[#526369]">{pt.candidatesCount}</div>
              <div className="text-lg font-bold font-mono tabular-nums text-[#142024]">
                {rankedResults.length}
              </div>
            </div>
            <div className="bg-white border border-[#C7D4D8] rounded-xl p-3">
              <div className="text-[11px] text-[#526369]">{pt.classAverage}</div>
              <div className="text-lg font-bold font-mono tabular-nums text-[#0F4C5C]">
                {summary.avg.toFixed(1)}%
              </div>
            </div>
            <div className="bg-white border border-[#C7D4D8] rounded-xl p-3">
              <div className="text-[11px] text-[#526369]">{pt.passRate}</div>
              <div className="text-lg font-bold font-mono tabular-nums text-[#0F4C5C]">
                {summary.passRate}%
              </div>
            </div>
            {summary.buckets.map((b) => (
              <div key={b.label} className="bg-white border border-[#C7D4D8] rounded-xl p-3">
                <div className="text-[11px] font-semibold text-[#526369]">{b.label}</div>
                <div className="text-lg font-bold font-mono tabular-nums text-[#142024]">
                  {b.count}
                </div>
              </div>
            ))}
          </div>

          {/* Full Ranked Sheet */}
          <div className="bg-white border border-[#C7D4D8] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="print-table w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#E7EFF1] border-b border-[#C7D4D8] text-[#526369] font-semibold">
                    <th className="py-2.5 pl-3 pr-2 text-center w-12">{ptEx.posHeader}</th>
                    <th className="py-2.5 px-2 whitespace-nowrap">{ptEx.admHeader}</th>
                    <th className="py-2.5 px-2 whitespace-nowrap">{ptEx.studentHeader}</th>
                    <th className="py-2.5 px-1.5 text-center">G</th>
                    {subjectCodes.map((code) => (
                      <th key={code} className="py-2.5 px-1.5 text-center font-mono">
                        {code}
                      </th>
                    ))}
                    <th className="py-2.5 px-2 text-right">{ptEx.totalHeader}</th>
                    <th className="py-2.5 px-2 text-right">{ptEx.avgHeader}</th>
                    <th className="py-2.5 px-2 text-center">{ptEx.gradeHeader}</th>
                    <th className="py-2.5 px-2 text-center">{ptEx.ptsHeader}</th>
                    <th className="py-2.5 px-2 text-center">{ptEx.divHeader}</th>
                    <th className="py-2.5 px-2 whitespace-nowrap">{ptEx.remarksHeader}</th>
                    {!isSubjectScoped && (
                      <th className="no-print py-2.5 pl-2 pr-3 text-right">{t.common.actions}</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7EFF1]">
                  {rankedResults.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F5F8F9]">
                      <td className="py-2 pl-3 pr-2 text-center font-mono font-bold tabular-nums text-[#0F4C5C]">
                        {r.position}
                      </td>
                      <td className="py-2 px-2 font-mono text-[#526369] tabular-nums whitespace-nowrap">
                        {r.admissionNo}
                      </td>
                      <td className="py-2 px-2 font-medium text-[#142024] whitespace-nowrap">
                        {r.studentName}
                      </td>
                      <td className="py-2 px-1.5 text-center font-semibold">{r.gender}</td>
                      {subjectCodes.map((code) => (
                        <td key={code} className="py-2 px-1.5 text-center font-mono tabular-nums">
                          {r.scores?.[code] ?? '—'}
                        </td>
                      ))}
                      <td className="py-2 px-2 text-right font-mono font-semibold tabular-nums">
                        {r.totalMarks}
                      </td>
                      <td className="py-2 px-2 text-right font-mono font-semibold tabular-nums">
                        {r.average.toFixed(1)}
                      </td>
                      <td className="py-2 px-2 text-center">
                        <span
                          className={`inline-block min-w-[22px] px-1.5 py-0.5 rounded font-mono font-bold ${gradeColorClass(
                            r.grade
                          )}`}
                        >
                          {r.grade}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-center font-mono tabular-nums">{r.points}</td>
                      <td className="py-2 px-2 text-center whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded font-semibold ${divisionColorClass(
                            r.division
                          )}`}
                        >
                          {r.division}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-[#526369] whitespace-nowrap">{r.remarks || '—'}</td>
                      {!isSubjectScoped && (
                        <td className="no-print py-2 pl-2 pr-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onNavigate('report-cards')}
                            className="inline-flex items-center gap-1 min-h-[28px] px-2 rounded bg-[#CBE7F0]/55 text-[#0F4C5C] text-[11px] font-semibold hover:bg-[#CBE7F0] cursor-pointer"
                          >
                            <FileText className="w-3 h-3" />
                            <span>{pt.viewReportCard}</span>
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
