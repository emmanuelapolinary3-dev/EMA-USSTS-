import React, { useMemo } from 'react';
import { Layers, Settings, ArrowRight, CalendarRange } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { resolveSchoolLogoSrc } from '../lib/imageUtils';
import {
  AppIconBadge,
  RouteIconBadge,
  EXTRA_ICON_GRADIENTS,
  ROUTE_ICON_MAP,
} from '../components/AppIconBadge';
import type { AppRoute } from '../types/models';

interface DashboardPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const {
    t,
    profile,
    classes,
    students,
    teachers,
    subjects,
    exams,
    smsLogs,
    examBudgets,
    dutyLetters,
    user,
  } = useApp();

  const tileCounts: Partial<Record<AppRoute, number>> = {
    students: students.length,
    subjects: subjects.length,
    teachers: teachers.length,
    exams: exams.length,
    'parent-sms': smsLogs.length,
    'exam-budget': examBudgets.length,
    'duty-letters': dutyLetters.length,
  };

  const stats = useMemo(() => {
    const boys = students.filter((s) => s.gender === 'M').length;
    const girls = students.filter((s) => s.gender === 'F').length;
    const permanent = teachers.filter((tr) => tr.employmentType === 'PERMANENT').length;
    const contract = teachers.filter((tr) => tr.employmentType === 'CONTRACT').length;
    const onDuty = teachers.filter((tr) => tr.role === 'TEACHER_ON_DUTY');
    return { boys, girls, permanent, contract, onDuty };
  }, [students, teachers]);

  const logoSrc = resolveSchoolLogoSrc(profile?.schoolLogoBase64);
  const displaySchoolName = profile?.schoolName || t.dashboard.defaultSchoolName;
  const needsSetup = !profile || classes.length === 0 || profile.schoolName === 'EMA School';

  const kpis: Array<{
    label: string;
    value: number;
    route: AppRoute;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    gradient: string;
  }> = [
    {
      label: t.dashboard.kpiClasses,
      value: classes.length,
      route: 'settings',
      icon: Layers,
      gradient: EXTRA_ICON_GRADIENTS.classes,
    },
    {
      label: t.dashboard.kpiStudents,
      value: students.length,
      route: 'students',
      icon: ROUTE_ICON_MAP.students.icon,
      gradient: ROUTE_ICON_MAP.students.gradient,
    },
    {
      label: t.dashboard.kpiTeachers,
      value: teachers.length,
      route: 'teachers',
      icon: ROUTE_ICON_MAP.teachers.icon,
      gradient: ROUTE_ICON_MAP.teachers.gradient,
    },
    {
      label: t.dashboard.kpiSubjects,
      value: subjects.length,
      route: 'subjects',
      icon: ROUTE_ICON_MAP.subjects.icon,
      gradient: ROUTE_ICON_MAP.subjects.gradient,
    },
  ];

  const phaseAActions: Array<{ route: AppRoute; title: string }> = [
    { route: 'students', title: t.nav.students },
    { route: 'subjects', title: t.nav.subjects },
    { route: 'teachers', title: t.nav.teachers },
    { route: 'subject-teachers', title: t.nav.subjectTeachers },
    { route: 'settings', title: t.nav.settings },
  ];

  const phaseBActions: Array<{ route: AppRoute; title: string }> = [
    { route: 'attendance', title: t.nav.attendance },
    { route: 'timetable', title: t.nav.timetable },
    { route: 'exams', title: t.nav.exams },
    { route: 'results', title: t.nav.results },
    { route: 'report-cards', title: t.nav.reportCards },
    { route: 'parent-sms', title: t.nav.parentSms },
  ];

  const phaseCActions: Array<{ route: AppRoute; title: string }> = [
    { route: 'head-portal', title: t.nav.headPortal },
    { route: 'academic-portal', title: t.nav.academicPortal },
    { route: 'exam-budget', title: t.nav.examBudget },
    { route: 'exam-payments', title: t.nav.examPayments },
    { route: 'budget-letters', title: t.nav.budgetLetters },
    { route: 'duty-letters', title: t.nav.dutyLetters },
  ];

  const totalStudents = students.length || 1;
  const boysPct = Math.round((stats.boys / totalStudents) * 100);
  const girlsPct = students.length ? 100 - boysPct : 0;

  const totalEmployment = stats.permanent + stats.contract || 1;
  const permPct = Math.round((stats.permanent / totalEmployment) * 100);

  return (
    <div className="space-y-6">
      {/* Active School Term & Year Coloured HD Header */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0284C7] via-[#0F4C5C] to-[#1E3A8A] rounded-2xl md:rounded-3xl p-5 sm:p-6 md:p-7 text-white shadow-[0_18px_42px_-16px_rgba(15,76,92,0.48),inset_0_1px_0_rgba(255,255,255,0.34)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-14 w-64 h-64 rounded-full bg-[#38BDF8]/35 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-12 w-72 h-72 rounded-full bg-[#6366F1]/28 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[48%] bg-gradient-to-b from-white/16 to-transparent"
        />

        <div className="relative z-10 flex items-center gap-4 min-w-0">
          <div className="p-1 rounded-2xl bg-white/95 shadow-[0_10px_24px_-6px_rgba(0,0,0,0.3)] ring-1 ring-white/60 shrink-0">
            <img
              src={logoSrc}
              alt={displaySchoolName}
              referrerPolicy="no-referrer"
              className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-xl object-cover bg-white"
            />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-white/80">
              {t.dashboard.welcome}{user?.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}
            </div>
            <h2 className="text-xl sm:text-2xl md:text-[26px] font-bold text-white truncate mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.2)]">
              {displaySchoolName}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm text-white/85">
              <span>{profile ? t.levels[profile.schoolLevel] : t.levels.O_LEVEL}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-semibold text-[#FDE68A]">
                {profile?.academicYear || new Date().getFullYear()}
              </span>
              <span aria-hidden="true">·</span>
              <span>{profile ? t.terms[profile.currentTerm] : t.terms.TERM_1}</span>
              {profile?.region && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{profile.region}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="relative z-10 inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-xl border border-white/30 bg-white/18 hover:bg-white/28 backdrop-blur-md text-white text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm active:scale-95"
        >
          <Settings className="w-4 h-4 text-white" />
          <span>{t.nav.settings}</span>
        </button>
      </section>

      {/* Setup guidance banner when fresh */}
      {needsSetup && (
        <section className="bg-[#CBE7F0]/45 border border-[#0F4C5C]/25 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-semibold text-[#0F4C5C]">
              {t.dashboard.setupBannerTitle}
            </h3>
            <p className="text-xs sm:text-sm text-[#142024]/80 mt-0.5">
              {t.dashboard.setupBannerDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{t.dashboard.setupBannerCta}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      )}

      {/* KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {kpis.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => onNavigate(kpi.route)}
            className="icon-3d-tile bg-white/92 backdrop-blur-md border border-white/80 rounded-2xl md:rounded-3xl p-4 sm:p-5 text-left shadow-[0_8px_22px_-10px_rgba(15,23,42,0.12)] hover:border-[#007AFF]/35 hover:shadow-[0_14px_30px_-10px_rgba(15,76,92,0.2)] cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-medium text-[#526369] truncate">
                {kpi.label}
              </span>
              <AppIconBadge
                icon={kpi.icon}
                gradient={kpi.gradient}
                size="kpi"
              />
            </div>
            <div className="mt-3 text-2xl sm:text-3xl font-bold text-[#142024] tabular-nums font-mono">
              {kpi.value}
            </div>
          </button>
        ))}
      </section>

      {/* Secondary Insights Split */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Student Gender Split */}
        <div className="bg-white/92 backdrop-blur-md border border-white/80 rounded-2xl p-5 shadow-[0_6px_20px_-10px_rgba(15,23,42,0.1)]">
          <h3 className="text-sm font-semibold text-[#142024]">{t.dashboard.genderSplitTitle}</h3>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-xs text-[#526369]">{t.students.boysCount} (M)</span>
            <span className="text-sm font-semibold text-[#0F4C5C] tabular-nums font-mono">
              {stats.boys} {students.length > 0 ? `(${boysPct}%)` : ''}
            </span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-[#E7EFF1] overflow-hidden flex">
            <div className="bg-[#0F4C5C] h-full transition-all" style={{ width: `${students.length ? boysPct : 0}%` }} />
            <div className="bg-[#B87014] h-full transition-all" style={{ width: `${students.length ? girlsPct : 0}%` }} />
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="text-xs text-[#526369]">{t.students.girlsCount} (F)</span>
            <span className="text-sm font-semibold text-[#B87014] tabular-nums font-mono">
              {stats.girls} {students.length > 0 ? `(${girlsPct}%)` : ''}
            </span>
          </div>
        </div>

        {/* Teacher Employment Split */}
        <div className="bg-white/92 backdrop-blur-md border border-white/80 rounded-2xl p-5 shadow-[0_6px_20px_-10px_rgba(15,23,42,0.1)]">
          <h3 className="text-sm font-semibold text-[#142024]">{t.dashboard.staffSplitTitle}</h3>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <div className="text-xs text-[#526369]">{t.employmentTypes.PERMANENT}</div>
              <div className="mt-1 text-xl font-bold text-[#0F4C5C] tabular-nums font-mono">
                {stats.permanent}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#526369]">{t.employmentTypes.CONTRACT}</div>
              <div className="mt-1 text-xl font-bold text-[#B87014] tabular-nums font-mono">
                {stats.contract}
              </div>
            </div>
          </div>
          <div className="mt-3 h-2 rounded-full bg-[#E7EFF1] overflow-hidden">
            <div
              className="bg-[#0F4C5C] h-full transition-all"
              style={{ width: `${stats.permanent + stats.contract > 0 ? permPct : 0}%` }}
            />
          </div>
        </div>

        {/* Duty Roster Snapshot */}
        <div className="bg-white/92 backdrop-blur-md border border-white/80 rounded-2xl p-5 shadow-[0_6px_20px_-10px_rgba(15,23,42,0.1)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#142024]">{t.dashboard.dutySummaryTitle}</h3>
              <AppIconBadge
                icon={CalendarRange}
                gradient={EXTRA_ICON_GRADIENTS.dutyRoster}
                size="sm"
              />
            </div>
            {stats.onDuty.length === 0 ? (
              <p className="mt-3 text-xs text-[#526369]">{t.dashboard.dutyEmpty}</p>
            ) : (
              <ul className="mt-3 divide-y divide-[#E7EFF1]">
                {stats.onDuty.slice(0, 3).map((tr) => (
                  <li key={tr.id} className="py-1.5 flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#142024] truncate">{tr.fullName}</span>
                    <span className="text-[#526369] tabular-nums shrink-0 font-mono">
                      {tr.dutyStartDate || tr.shortCode}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('teachers')}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F4C5C] hover:underline cursor-pointer self-start"
          >
            <span>{t.dashboard.manageDuty}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Core Quick Actions (3D HD SpringBoard Launcher Style) */}
      <section>
        <div className="mb-3">
          <h3 className="text-base font-semibold text-[#142024]">{t.dashboard.quickActionsTitle}</h3>
          <p className="text-xs text-[#526369]">{t.dashboard.quickActionsSubtitle}</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
          {phaseAActions.map((item) => (
            <button
              key={item.route}
              type="button"
              onClick={() => onNavigate(item.route)}
              className={`group icon-3d-tile bg-white/92 backdrop-blur-md border border-white/85 rounded-2xl md:rounded-3xl p-4 md:p-5 shadow-[0_8px_22px_-10px_rgba(15,23,42,0.12)] flex flex-col items-center justify-center gap-2.5 md:gap-3.5 cursor-pointer text-center ${ROUTE_ICON_MAP[item.route].hoverRing}`}
            >
              <RouteIconBadge
                route={item.route}
                size="tile"
                badgeCount={tileCounts[item.route]}
              />
              <span className="text-xs sm:text-sm md:text-[15px] font-semibold text-[#142024] leading-snug">
                {item.title}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Phase B Active Academic Modules */}
      <section>
        <h3 className="text-base font-semibold text-[#142024] mb-3">
          {t.nav.sectionAcademics}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
          {phaseBActions.map((item) => (
            <button
              key={item.route}
              type="button"
              onClick={() => onNavigate(item.route)}
              className={`group icon-3d-tile bg-white/92 backdrop-blur-md border border-white/85 rounded-2xl md:rounded-3xl p-4 md:p-5 shadow-[0_8px_22px_-10px_rgba(15,23,42,0.12)] flex flex-col items-center justify-center gap-2.5 md:gap-3.5 cursor-pointer text-center ${ROUTE_ICON_MAP[item.route].hoverRing}`}
            >
              <RouteIconBadge
                route={item.route}
                size="tile"
                badgeCount={tileCounts[item.route]}
              />
              <span className="text-xs sm:text-sm font-semibold text-[#142024] leading-snug">
                {item.title}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Phase C Active Portals, Budget & Letters */}
      <section>
        <h3 className="text-base font-semibold text-[#142024] mb-3">
          {t.nav.sectionFinance}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
          {phaseCActions.map((item) => (
            <button
              key={item.route}
              type="button"
              onClick={() => onNavigate(item.route)}
              className={`group icon-3d-tile bg-white/92 backdrop-blur-md border border-white/85 rounded-2xl md:rounded-3xl p-4 md:p-5 shadow-[0_8px_22px_-10px_rgba(15,23,42,0.12)] flex flex-col items-center justify-center gap-2.5 md:gap-3.5 cursor-pointer text-center ${ROUTE_ICON_MAP[item.route].hoverRing}`}
            >
              <RouteIconBadge
                route={item.route}
                size="tile"
                badgeCount={tileCounts[item.route]}
              />
              <span className="text-xs sm:text-sm font-semibold text-[#142024] leading-snug">
                {item.title}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
