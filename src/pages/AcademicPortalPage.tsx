import React, { useMemo } from 'react';
import { Wallet, FileSignature, ArrowRight, Wand2 } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { PHASE_C_TRANSLATIONS } from '../i18n/phaseCTranslations';
import { formatTzs } from '../lib/budgetUtils';
import { RouteIconBadge, ROUTE_ICON_MAP } from '../components/AppIconBadge';
import { AnnouncementManagerCard } from '../components/AnnouncementManagerCard';
import type { AppRoute } from '../types/models';

interface AcademicPortalPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const AcademicPortalPage: React.FC<AcademicPortalPageProps> = ({ onNavigate }) => {
  const {
    language,
    classes,
    subjects,
    teachers,
    timetableSlots,
    exams,
    examBudgets,
    dutyLetters,
    t,
  } = useApp();
  const pt = PHASE_C_TRANSLATIONS[language].academicPortal;

  const coverageByClass = useMemo(() => {
    const counts = new Map<string, number>();
    for (const slot of timetableSlots) {
      counts.set(slot.classId, (counts.get(slot.classId) || 0) + 1);
    }
    return classes.map((cls) => {
      const count = counts.get(cls.id) || 0;
      const pct = Math.min(100, Math.round((count / 40) * 100)); // 5 days × 8 periods = 40
      return {
        id: cls.id,
        label: cls.stream ? `${cls.name} ${cls.stream}` : cls.name,
        count,
        pct,
      };
    });
  }, [classes, timetableSlots]);

  const kpis: Array<{ label: string; value: number; route: AppRoute }> = [
    { label: pt.kpiSubjects, value: subjects.length, route: 'subjects' },
    { label: pt.kpiTeachers, value: teachers.length, route: 'teachers' },
    { label: pt.kpiTimetableSlots, value: timetableSlots.length, route: 'timetable' },
    { label: pt.kpiExams, value: exams.length, route: 'exams' },
    { label: pt.kpiBudgets, value: examBudgets.length, route: 'exam-budget' },
    { label: pt.kpiDutyLetters, value: dutyLetters.length, route: 'duty-letters' },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-white border border-[#C7D4D8] rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#142024]">{pt.title}</h2>
          <p className="text-xs sm:text-sm text-[#526369] mt-0.5">{pt.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('timetable')}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg bg-[#0F4C5C] text-white text-xs sm:text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer"
          >
            <Wand2 className="w-4 h-4" />
            <span>{pt.openTimetable}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('exam-budget')}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg border border-[#0F4C5C] text-[#0F4C5C] bg-white text-xs sm:text-sm font-semibold hover:bg-[#CBE7F0]/40 cursor-pointer"
          >
            <Wallet className="w-4 h-4" />
            <span>{pt.openExamBudget}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('duty-letters')}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg border border-[#B87014] text-[#B87014] bg-white text-xs sm:text-sm font-semibold hover:bg-[#FDE7C6]/40 cursor-pointer"
          >
            <FileSignature className="w-4 h-4" />
            <span>{pt.openDutyLetters}</span>
          </button>
        </div>
      </section>

      {/* HD School Announcement Manager (Displayed on Dashboard) */}
      <AnnouncementManagerCard />

      {/* KPIs */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="group bg-white border border-[#C7D4D8] rounded-2xl p-4 md:p-5 hover:shadow-sm transition-all"
          >
            <RouteIconBadge
              route={kpi.route}
              size="kpi"
              className="group-hover:scale-105 transition-transform duration-200"
            />
            <div className="mt-3 text-2xl font-bold text-[#142024] tabular-nums font-mono">
              {kpi.value}
            </div>
            <div className="text-xs text-[#526369] mt-0.5 truncate">{kpi.label}</div>
          </div>
        ))}
      </section>

      {/* Quick Action Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
        {([
          { route: 'timetable', label: pt.openTimetable, count: timetableSlots.length },
          { route: 'exams', label: pt.openExams, count: exams.length },
          { route: 'results', label: pt.openResults },
          { route: 'results-analysis', label: 'School Results Analysis' },
          { route: 'exam-budget', label: pt.openExamBudget, count: examBudgets.length },
          { route: 'budget-letters', label: pt.openBudgetLetters },
          { route: 'duty-letters', label: pt.openDutyLetters, count: dutyLetters.length },
        ] as Array<{ route: AppRoute; label: string; count?: number }>).map((item) => (
          <button
            key={item.route}
            type="button"
            onClick={() => onNavigate(item.route)}
            className={`group icon-3d-tile bg-white/92 backdrop-blur-md border border-white/85 rounded-2xl md:rounded-3xl p-4 md:p-5 shadow-[0_8px_22px_-10px_rgba(15,23,42,0.12)] flex flex-col items-center justify-center gap-2.5 md:gap-3 cursor-pointer text-center ${ROUTE_ICON_MAP[item.route].hoverRing}`}
          >
            <RouteIconBadge route={item.route} size="tile" badgeCount={item.count} />
            <span className="text-xs sm:text-sm font-semibold text-[#142024] leading-snug">
              {item.label}
            </span>
          </button>
        ))}
      </section>

      {/* Split Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Timetable Coverage */}
        <div className="bg-white border border-[#C7D4D8] rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h3 className="text-sm font-semibold text-[#142024]">{pt.timetableCoverageTitle}</h3>
            <button
              type="button"
              onClick={() => onNavigate('timetable')}
              className="text-xs font-semibold text-[#0F4C5C] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-[#526369] mb-4">{pt.timetableCoverageDesc}</p>

          {coverageByClass.length === 0 ? (
            <p className="text-xs text-[#526369]">{t.settings.registeredClassesEmpty}</p>
          ) : (
            <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
              {coverageByClass.map((item) => (
                <div key={item.id}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-[#142024] truncate">{item.label}</span>
                    <span className="text-[#526369] font-mono tabular-nums shrink-0">
                      {item.count}/40 {pt.slotsConfigured}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#E7EFF1] overflow-hidden">
                    <div
                      className={`h-full transition-all ${item.count > 0 ? 'bg-[#0F4C5C]' : 'bg-[#C7D4D8]'}`}
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Exams */}
        <div className="bg-white border border-[#C7D4D8] rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-[#142024]">{pt.recentExamsTitle}</h3>
            <button
              type="button"
              onClick={() => onNavigate('exams')}
              className="text-xs font-semibold text-[#0F4C5C] hover:underline cursor-pointer"
            >
              {t.nav.exams}
            </button>
          </div>
          {exams.length === 0 ? (
            <p className="text-xs text-[#526369] py-6 text-center">{pt.noRecentExams}</p>
          ) : (
            <ul className="divide-y divide-[#E7EFF1]">
              {exams.slice(0, 6).map((exam) => (
                <li key={exam.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#142024] truncate">{exam.title}</div>
                    <div className="text-xs text-[#526369]">
                      {exam.className} · {exam.year}
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded shrink-0 ${
                      exam.status === 'PUBLISHED'
                        ? 'bg-[#CBE7F0] text-[#0F4C5C]'
                        : 'bg-[#FDE7C6] text-[#B87014]'
                    }`}
                  >
                    {exam.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent Budgets */}
        <div className="bg-white border border-[#C7D4D8] rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-[#142024]">{pt.recentBudgetsTitle}</h3>
            <button
              type="button"
              onClick={() => onNavigate('exam-budget')}
              className="text-xs font-semibold text-[#0F4C5C] hover:underline cursor-pointer"
            >
              {t.nav.examBudget}
            </button>
          </div>
          {examBudgets.length === 0 ? (
            <p className="text-xs text-[#526369] py-6 text-center">{pt.noRecentBudgets}</p>
          ) : (
            <ul className="divide-y divide-[#E7EFF1]">
              {examBudgets.slice(0, 6).map((b) => (
                <li key={b.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#142024] truncate">{b.examTitle}</div>
                    <div className="text-xs text-[#526369]">{b.className}</div>
                  </div>
                  <span className="text-xs font-bold text-[#0F4C5C] font-mono tabular-nums shrink-0">
                    {formatTzs(b.grandTotal)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
