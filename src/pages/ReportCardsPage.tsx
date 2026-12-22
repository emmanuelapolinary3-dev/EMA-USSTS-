import React, { useEffect, useMemo, useState } from 'react';
import { Printer, FileText } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { PHASE_B_TRANSLATIONS } from '../i18n/phaseBTranslations';
import { gradeForScore, rankResults, remarkForGrade, gradeColorClass, divisionColorClass } from '../lib/necta';
import { PrintHeader } from '../components/PrintHeader';

export const ReportCardsPage: React.FC = () => {
  const { language, exams, examResults, subjects, t } = useApp();
  const pt = PHASE_B_TRANSLATIONS[language].reportCards;

  const [selectedExamId, setSelectedExamId] = useState<string>(() => exams[0]?.id || '');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('ALL');

  useEffect(() => {
    if (!selectedExamId && exams.length > 0) setSelectedExamId(exams[0].id);
  }, [exams, selectedExamId]);

  const selectedExam = useMemo(
    () => exams.find((e) => e.id === selectedExamId) || null,
    [exams, selectedExamId]
  );

  const ranked = useMemo(() => {
    if (!selectedExam) return [];
    const list = examResults.filter((r) => r.examId === selectedExam.id);
    return rankResults(list);
  }, [examResults, selectedExam]);

  const cardsToRender = useMemo(() => {
    if (selectedStudentId === 'ALL') return ranked;
    return ranked.filter((r) => r.studentId === selectedStudentId);
  }, [ranked, selectedStudentId]);

  const subjectNameByCode = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of subjects) {
      map.set(s.code.toUpperCase(), s.name);
    }
    return map;
  }, [subjects]);

  const gradingScaleText = (level: string) => {
    if (level === 'PRIMARY') return 'A: 81–100 (1) · B: 61–80 (2) · C: 41–60 (3) · D: 21–40 (4) · E: 0–20 (5)';
    if (level === 'A_LEVEL')
      return 'A: 80–100 (1) · B: 70–79 (2) · C: 60–69 (3) · D: 50–59 (4) · E: 40–49 (5) · S: 35–39 (6) · F: 0–34 (7)';
    return 'A: 75–100 (1) · B: 65–74 (2) · C: 45–64 (3) · D: 30–44 (4) · F: 0–29 (5)';
  };

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedExamId}
            onChange={(e) => {
              setSelectedExamId(e.target.value);
              setSelectedStudentId('ALL');
            }}
            aria-label={pt.selectExam}
            className="min-h-[40px] px-3.5 rounded-lg border border-[#C7D4D8] bg-white text-sm font-semibold min-w-[210px]"
          >
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.title} — {ex.className}
              </option>
            ))}
          </select>

          <select
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            aria-label={pt.selectStudent}
            className="min-h-[40px] px-3.5 rounded-lg border border-[#C7D4D8] bg-white text-sm min-w-[200px]"
          >
            <option value="ALL">
              {pt.allStudentsOption} ({ranked.length})
            </option>
            {ranked.map((r) => (
              <option key={r.id} value={r.studentId}>
                #{r.position} {r.studentName}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          disabled={cardsToRender.length === 0}
          className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] disabled:opacity-50 cursor-pointer shrink-0"
        >
          <Printer className="w-4 h-4" />
          <span>{selectedStudentId === 'ALL' ? pt.printAll : pt.printSingle}</span>
        </button>
      </div>

      {!selectedExam || cardsToRender.length === 0 ? (
        <div className="bg-white border border-[#C7D4D8] rounded-xl py-14 px-6 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#E7EFF1] text-[#0F4C5C] flex items-center justify-center mx-auto mb-3">
            <FileText className="w-6 h-6" />
          </div>
          <p className="text-sm text-[#526369]">{pt.noData}</p>
        </div>
      ) : (
        <div className="space-y-6">
          {cardsToRender.map((res, idx) => {
            const scoreEntries = Object.entries(res.scores || {}).sort(([a], [b]) =>
              a.localeCompare(b)
            );
            const isLast = idx === cardsToRender.length - 1;
            return (
              <article
                key={res.id}
                className={`print-sheet bg-white border border-[#C7D4D8] rounded-xl p-6 sm:p-8 max-w-4xl mx-auto ${
                  !isLast ? 'print-page-break' : ''
                }`}
              >
                <PrintHeader
                  title={pt.cardTitle}
                  subtitle={`${selectedExam.title} · ${t.terms[selectedExam.term]} ${selectedExam.year}`}
                  metaLine={`${t.levels[selectedExam.schoolLevel]}`}
                />

                {/* Student Info Block */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 px-4 rounded-lg bg-[#F5F8F9] border border-[#E7EFF1] text-xs mb-5">
                  <div>
                    <div className="text-[#526369]">{language === 'SW' ? 'Jina la Mwanafunzi' : 'Student Name'}</div>
                    <div className="font-bold text-[#142024] mt-0.5">{res.studentName}</div>
                  </div>
                  <div>
                    <div className="text-[#526369]">{language === 'SW' ? 'Namba ya Usajili' : 'Admission No'}</div>
                    <div className="font-bold font-mono text-[#142024] mt-0.5">{res.admissionNo}</div>
                  </div>
                  <div>
                    <div className="text-[#526369]">{language === 'SW' ? 'Darasa' : 'Class'}</div>
                    <div className="font-bold text-[#142024] mt-0.5">{selectedExam.className}</div>
                  </div>
                  <div>
                    <div className="text-[#526369]">{language === 'SW' ? 'Jinsia' : 'Gender'}</div>
                    <div className="font-bold text-[#142024] mt-0.5">{t.genders[res.gender]}</div>
                  </div>
                </div>

                {/* Subject Marks Table */}
                <table className="print-table w-full text-left border-collapse text-sm mb-5">
                  <thead>
                    <tr className="bg-[#E7EFF1] border border-[#C7D4D8] text-xs font-semibold text-[#142024]">
                      <th className="py-2 px-3">{pt.subjectColumn}</th>
                      <th className="py-2 px-3 text-center w-24">{pt.marksColumn}</th>
                      <th className="py-2 px-3 text-center w-20">{pt.gradeColumn}</th>
                      <th className="py-2 px-3 text-center w-20">{pt.pointsColumn}</th>
                      <th className="py-2 px-3">{pt.remarksColumn}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7EFF1] border-x border-b border-[#C7D4D8]">
                    {scoreEntries.map(([code, mark]) => {
                      const info = gradeForScore(mark, selectedExam.schoolLevel);
                      return (
                        <tr key={code}>
                          <td className="py-2 px-3">
                            <span className="font-mono font-semibold text-[#0F4C5C] mr-2">{code}</span>
                            <span className="text-[#142024]">
                              {subjectNameByCode.get(code.toUpperCase()) || code}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-center font-mono font-semibold tabular-nums">
                            {mark}
                          </td>
                          <td className="py-2 px-3 text-center">
                            <span
                              className={`inline-block min-w-[26px] px-1.5 py-0.5 rounded font-mono text-xs font-bold ${gradeColorClass(
                                info.grade
                              )}`}
                            >
                              {info.grade}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-center font-mono tabular-nums">{info.point}</td>
                          <td className="py-2 px-3 text-xs text-[#526369]">
                            {remarkForGrade(info.grade, language)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {/* Overall Summary Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-5">
                  <div className="p-3 rounded-lg border border-[#C7D4D8] bg-[#F5F8F9]">
                    <div className="text-[11px] text-[#526369]">{pt.summaryTotal}</div>
                    <div className="text-lg font-bold font-mono tabular-nums text-[#142024]">
                      {res.totalMarks}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-[#C7D4D8] bg-[#F5F8F9]">
                    <div className="text-[11px] text-[#526369]">{pt.summaryAverage}</div>
                    <div className="text-lg font-bold font-mono tabular-nums text-[#0F4C5C]">
                      {res.average.toFixed(1)}%
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-[#C7D4D8] bg-[#F5F8F9]">
                    <div className="text-[11px] text-[#526369]">{pt.summaryPoints}</div>
                    <div className="text-lg font-bold font-mono tabular-nums text-[#142024]">
                      {res.points}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-[#C7D4D8] bg-[#F5F8F9]">
                    <div className="text-[11px] text-[#526369]">{pt.summaryDivision}</div>
                    <div className="mt-0.5">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-sm font-bold ${divisionColorClass(
                          res.division
                        )}`}
                      >
                        {res.division}
                      </span>
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-[#C7D4D8] bg-[#F5F8F9] col-span-2 sm:col-span-1">
                    <div className="text-[11px] text-[#526369]">{pt.summaryPosition}</div>
                    <div className="text-lg font-bold font-mono tabular-nums text-[#0F4C5C]">
                      {res.position}{' '}
                      <span className="text-xs font-normal text-[#526369]">
                        {pt.outOf} {ranked.length}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Overall Remarks */}
                <div className="p-3 rounded-lg border border-[#E7EFF1] bg-[#F5F8F9]/60 text-xs mb-6">
                  <span className="font-semibold text-[#526369]">{pt.summaryRemark}: </span>
                  <span className="font-semibold text-[#142024]">
                    {remarkForGrade(res.grade, language)} ({res.grade})
                  </span>
                </div>

                {/* Signatures */}
                <div className="grid grid-cols-3 gap-6 text-xs text-[#142024] pt-6 mb-5 print-avoid-break">
                  <div>
                    <div className="border-b border-[#142024] h-8 mb-1.5" />
                    <div className="font-semibold">{pt.classTeacherSign}</div>
                  </div>
                  <div>
                    <div className="border-b border-[#142024] h-8 mb-1.5" />
                    <div className="font-semibold">{pt.headTeacherSign}</div>
                  </div>
                  <div>
                    <div className="border-b border-[#142024] h-8 mb-1.5" />
                    <div className="font-semibold">{pt.parentSign}</div>
                  </div>
                </div>

                {/* Grading Key Footer */}
                <div className="pt-3 border-t border-[#E7EFF1] text-[10px] text-[#526369] flex flex-wrap justify-between gap-2">
                  <span>
                    <strong>{pt.gradingKeyTitle}:</strong> {gradingScaleText(selectedExam.schoolLevel)}
                  </span>
                  <span className="font-mono">
                    {pt.dateLabel}: {new Date().toISOString().slice(0, 10)}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
