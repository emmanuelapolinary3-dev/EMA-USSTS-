import React, { useEffect, useMemo, useState } from 'react';
import { Layers, Settings, ArrowRight, CalendarRange, Tv, Lock, AlertTriangle, RefreshCw } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { NATIONAL_EMBLEM_URL, resolveSchoolLogoSrc } from '../lib/imageUtils';
import {
  AppIconBadge,
  RouteIconBadge,
  EXTRA_ICON_GRADIENTS,
  ROUTE_ICON_MAP,
} from '../components/AppIconBadge';
import { AnnouncementDisplayCard } from '../components/AnnouncementDisplayCard';
import { JoinSchoolCard } from '../components/SchoolMembersSettingsCard';
import {
  canRolesAccessRoute,
  formatRolesLabel,
  getActiveRole,
  isAdminRoles,
  isLockedPortal,
  isPortalUnlocked,
  subscribeAccessChange,
  type AccessRole,
} from '../lib/accessControl';
import type { AppRoute } from '../types/models';

interface DashboardPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const {
    t,
    language,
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
    isSchoolOwner,
    serverRoles,
    assignedClassId,
    assignedStream,
    assignedSubjectCodes,
    sharedSchool,
    isUnlinkedAccount,
    claimNewSchoolOwner,
    syncError,
    refreshMembership,
  } = useApp();
  const [activeRole, setActiveRole] = useState<AccessRole>(() => getActiveRole());
  const [, setLockTick] = useState(0);
  const [retryingSync, setRetryingSync] = useState(false);

  useEffect(() => {
    return subscribeAccessChange(() => {
      setActiveRole(getActiveRole());
      setLockTick((n) => n + 1);
    });
  }, []);

  const isAdmin = isSchoolOwner || isAdminRoles(serverRoles);
  const effectiveRoles: AccessRole[] = isAdmin ? [activeRole] : serverRoles;
  const isEffectiveAdmin = isAdmin && isAdminRoles(effectiveRoles);
  const canSeeSettings = canRolesAccessRoute(effectiveRoles, 'settings');
  const canSeeTeachers = canRolesAccessRoute(effectiveRoles, 'teachers');
  const isClassOnly = !isEffectiveAdmin && effectiveRoles.includes('CLASS_TEACHER');
  const isSubjectTeacher = !isEffectiveAdmin && effectiveRoles.includes('SUBJECT_TEACHER');

  const assignedClassLabel = useMemo(() => {
    if (!assignedClassId) return '';
    const cls = classes.find((c) => c.id === assignedClassId);
    if (!cls) return '';
    const streamPart = assignedStream || cls.stream || '';
    return `${cls.name}${streamPart ? ` ${streamPart}` : ''}`;
  }, [classes, assignedClassId, assignedStream]);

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

  const tickerSegments = useMemo(() => {
    const classCounts = new Map<string, { total: number; boys: number; girls: number }>();
    for (const s of students) {
      const current = classCounts.get(s.classId) || { total: 0, boys: 0, girls: 0 };
      current.total += 1;
      if (s.gender === 'M') current.boys += 1;
      else if (s.gender === 'F') current.girls += 1;
      classCounts.set(s.classId, current);
    }

    const palette = [
      { label: 'text-[#4ADE80]', value: 'text-white', dot: 'text-[#4ADE80]' },
      { label: 'text-[#FDE047]', value: 'text-white', dot: 'text-[#FDE047]' },
      { label: 'text-[#38BDF8]', value: 'text-white', dot: 'text-[#38BDF8]' },
      { label: 'text-[#F472B6]', value: 'text-white', dot: 'text-[#F472B6]' },
      { label: 'text-[#C4B5FD]', value: 'text-white', dot: 'text-[#C4B5FD]' },
      { label: 'text-[#FB923C]', value: 'text-white', dot: 'text-[#FB923C]' },
    ];

    const items: Array<{ key: string; label: string; detail: string; colorClass: string; dotClass: string }> = [
      {
        key: 'teachers-total',
        label: language === 'SW' ? 'WALIMU WOTE' : 'TOTAL TEACHERS',
        detail: `${teachers.length} (${language === 'SW' ? 'Kudumu' : 'Perm'}: ${stats.permanent} · ${language === 'SW' ? 'Mkataba' : 'Contr'}: ${stats.contract})`,
        colorClass: 'text-[#38BDF8]',
        dotClass: 'text-[#FACC15]',
      },
      {
        key: 'teachers-duty',
        label: language === 'SW' ? 'WALIMU WA ZAMU' : 'ON DUTY',
        detail: `${stats.onDuty.length}`,
        colorClass: 'text-[#FB7185]',
        dotClass: 'text-[#FACC15]',
      },
      {
        key: 'students-total',
        label: language === 'SW' ? 'WANAFUNZI WOTE' : 'TOTAL STUDENTS',
        detail: `${students.length} (M: ${stats.boys} · F: ${stats.girls})`,
        colorClass: 'text-[#4ADE80]',
        dotClass: 'text-[#FACC15]',
      },
    ];

    const sortedClasses = [...classes].sort((a, b) => a.name.localeCompare(b.name));
    sortedClasses.forEach((cls, idx) => {
      const c = classCounts.get(cls.id) || { total: 0, boys: 0, girls: 0 };
      const tone = palette[idx % palette.length];
      items.push({
        key: `cls-${cls.id}`,
        label: cls.stream ? `${cls.name} ${cls.stream}`.toUpperCase() : cls.name.toUpperCase(),
        detail: `${c.total} (M: ${c.boys} · F: ${c.girls})`,
        colorClass: tone.label,
        dotClass: tone.dot,
      });
    });

    items.push({
      key: 'subjects-total',
      label: language === 'SW' ? 'MASOMO' : 'SUBJECTS',
      detail: `${subjects.length}`,
      colorClass: 'text-[#FDE047]',
      dotClass: 'text-[#38BDF8]',
    });

    return items;
  }, [classes, students, teachers.length, subjects.length, stats, language]);

  const logoSrc = resolveSchoolLogoSrc(profile?.schoolLogoBase64);
  const displaySchoolName = profile?.schoolName || t.dashboard.defaultSchoolName;
  const needsSetup = !profile || classes.length === 0 || profile.schoolName === 'EMA School';
  const isOfflineErrorMsg = Boolean(syncError && syncError.toLowerCase().includes('offline'));

  const handleRetrySync = () => {
    setRetryingSync(true);
    void refreshMembership();
    window.setTimeout(() => setRetryingSync(false), 1200);
  };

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
    { route: 'results-analysis', title: t.nav.resultsAnalysis },
    { route: 'report-cards', title: t.nav.reportCards },
    { route: 'certificates', title: t.nav.certificates },
    { route: 'exam-timetable', title: t.nav.examTimetable },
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

  if (isUnlinkedAccount) {
    return (
      <div className="max-w-2xl mx-auto space-y-5 py-2 sm:py-6">
        {/* Live Firestore / Offline Error Banner */}
        {syncError && (
          <section
            role="alert"
            className="rounded-2xl border-2 border-[#EF4444]/40 bg-[#FEF2F2] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-[#991B1B]">
                  {language === 'SW'
                    ? isOfflineErrorMsg
                      ? 'Mtandao / Firestore haipatikani kwa sasa'
                      : 'Imeshindwa kusoma data za shule'
                    : isOfflineErrorMsg
                      ? 'Network / Firestore is currently unreachable'
                      : 'Could not load school data'}
                </h3>
                <p className="mt-0.5 text-xs sm:text-sm text-[#7F1D1D] break-words">
                  {language === 'SW' ? 'Sababu:' : 'Reason:'}{' '}
                  <strong className="font-mono">{syncError}</strong>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRetrySync}
              disabled={retryingSync}
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs sm:text-sm font-semibold shrink-0 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${retryingSync ? 'animate-spin' : ''}`} />
              <span>{language === 'SW' ? 'Jaribu Tena' : 'Retry'}</span>
            </button>
          </section>
        )}

        {/* Focused Unlinked Teacher Card (Zero Admin Icons) */}
        <section className="rounded-2xl border-2 border-[#F59E0B]/45 bg-white p-5 sm:p-7 space-y-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold text-[#142024]">
                  {language === 'SW'
                    ? isOfflineErrorMsg
                      ? 'Inasubiri muunganisho wa data za shule'
                      : 'Akaunti hii bado haijaunganishwa na shule'
                    : isOfflineErrorMsg
                      ? 'Waiting to connect to school data'
                      : 'This account is not linked to a school yet'}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[#475569] leading-relaxed break-words">
                  {language === 'SW' ? (
                    <>
                      Umeingia kwa <strong>{user?.email || 'akaunti hii'}</strong>. Kwa usalama,
                      icon za mfumo zitafunguka mara tu akaunti hii itakapounganishwa na wajibu
                      (role) wako. Fungua <strong>link ya mwaliko</strong> moja kwa moja, weka{' '}
                      <strong>msimbo wa shule</strong> hapa chini, au mwambie Mkuu wa Shule /
                      Taaluma aongeze Gmail hii kwenye{' '}
                      <strong>Mipangilio → Mfumo wa Pamoja wa Shule</strong>.
                    </>
                  ) : (
                    <>
                      Signed in as <strong>{user?.email || 'this account'}</strong>. For security,
                      system icons stay hidden until this account is linked with your assigned
                      role. Open your <strong>invite link</strong> directly, enter the{' '}
                      <strong>school code</strong> below, or ask the Head of School / Academic to
                      add this Gmail under <strong>Settings → Shared School System</strong>.
                    </>
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRetrySync}
              disabled={retryingSync}
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A46] text-white text-xs sm:text-sm font-semibold shrink-0 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${retryingSync ? 'animate-spin' : ''}`} />
              <span>{language === 'SW' ? 'Angalia Uanachama' : 'Check Membership'}</span>
            </button>
          </div>

          <JoinSchoolCard compact />

          {!isOfflineErrorMsg && (
            <div className="pt-3 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-[#64748B]">
                {language === 'SW'
                  ? 'Wewe ni Mkuu wa Shule mpya unayetaka kuanzisha mfumo wa shule yako?'
                  : 'Are you a new Head of School setting up your own school?'}
              </p>
              <button
                type="button"
                onClick={claimNewSchoolOwner}
                className="inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#E2E8F0] text-xs font-semibold text-[#334155] shrink-0 cursor-pointer"
              >
                <span>
                  {language === 'SW' ? 'Anzisha Shule Yangu Mpya' : 'Create My New School'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Live Firestore Read/Permission Error Banner */}
      {syncError && (
        <section
          role="alert"
          className="rounded-2xl border-2 border-[#EF4444]/40 bg-[#FEF2F2] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-[#991B1B]">
                {language === 'SW'
                  ? 'Imeshindwa kusoma data za shule'
                  : 'Could not load school data'}
              </h3>
              <p className="mt-0.5 text-xs sm:text-sm text-[#7F1D1D] break-words">
                {language === 'SW' ? 'Sababu:' : 'Reason:'}{' '}
                <strong className="font-mono">{syncError}</strong>
              </p>
              <p className="mt-1 text-xs text-[#991B1B]/80">
                {language === 'SW'
                  ? 'Bonyeza "Jaribu Tena". Tatizo likiendelea, tuma ujumbe huu mfupi ulio hapo juu.'
                  : 'Tap "Retry". If this keeps appearing, share the short reason shown above.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRetrySync}
            disabled={retryingSync}
            className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs sm:text-sm font-semibold shrink-0 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${retryingSync ? 'animate-spin' : ''}`} />
            <span>{language === 'SW' ? 'Jaribu Tena' : 'Retry'}</span>
          </button>
        </section>
      )}

      {/* Active School Term & Year — Luminous Dual-Logo HD Showcase */}
      <section className="p-[3.5px] rounded-[26px] md:rounded-[32px] bg-gradient-to-r from-[#16A34A] via-[#FACC15] to-[#0EA5E9] shadow-[0_22px_48px_-18px_rgba(14,165,233,0.34),0_12px_28px_-14px_rgba(22,163,74,0.28)]">
        <div className="relative overflow-hidden rounded-[23px] md:rounded-[29px] bg-[radial-gradient(ellipse_at_10%_18%,rgba(22,163,74,0.16)_0%,transparent_48%),radial-gradient(ellipse_at_90%_16%,rgba(14,165,233,0.2)_0%,transparent_48%),radial-gradient(ellipse_at_50%_96%,rgba(250,204,21,0.2)_0%,transparent_54%),linear-gradient(135deg,#FFFFFF_0%,#F4FAFF_50%,#F1FBF5_100%)]">
          {/* Subtle HD Glass Light Sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[44%] bg-gradient-to-b from-white/75 via-white/25 to-transparent"
          />

          <div className="relative z-10 px-5 py-5 sm:px-7 sm:py-6 md:px-9 md:py-7">
            {/* Desktop/Tablet 3-Zone Layout | Mobile Stacked Dual-Logo Top Row */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-6 md:gap-8">
              {/* Mobile Top Pair of Both Large Logos */}
              <div className="flex sm:hidden items-center justify-center gap-6 w-full">
                <div className="p-2 rounded-2xl bg-white border-2 border-[#16A34A]/35 shadow-[0_12px_24px_-8px_rgba(22,163,74,0.3),0_4px_10px_rgba(15,23,42,0.06)] shrink-0">
                  <img
                    src={NATIONAL_EMBLEM_URL}
                    alt={language === 'SW' ? 'Nembo ya Taifa' : 'Tanzania National Emblem'}
                    loading="eager"
                    decoding="sync"
                    className="w-[74px] h-[74px] object-contain"
                  />
                </div>
                <div className="p-2 rounded-2xl bg-white border-2 border-[#0EA5E9]/35 shadow-[0_12px_24px_-8px_rgba(14,165,233,0.32),0_4px_10px_rgba(15,23,42,0.06)] shrink-0">
                  <img
                    src={logoSrc}
                    alt={displaySchoolName}
                    referrerPolicy="no-referrer"
                    loading="eager"
                    decoding="sync"
                    className="w-[74px] h-[74px] rounded-xl object-contain bg-white"
                  />
                </div>
              </div>

              {/* Left: Large Bright National Emblem (sm+) */}
              <div className="hidden sm:flex p-2 md:p-2.5 rounded-[20px] md:rounded-[24px] bg-white border-2 border-[#16A34A]/35 shadow-[0_16px_32px_-10px_rgba(22,163,74,0.3),0_4px_12px_rgba(15,23,42,0.06),inset_0_2px_0_rgba(255,255,255,0.95)] shrink-0 transition-transform duration-200 hover:scale-105">
                <img
                  src={NATIONAL_EMBLEM_URL}
                  alt={language === 'SW' ? 'Nembo ya Taifa' : 'Tanzania National Emblem'}
                  loading="eager"
                  decoding="sync"
                  className="w-[88px] h-[88px] md:w-[108px] md:h-[108px] object-contain"
                />
              </div>

              {/* Center: Crisp Official School Display */}
              <div className="flex-1 min-w-0 text-center">
                <div className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.14em] text-[#15803D]">
                  {language === 'SW' ? 'Ofisi ya Rais · TAMISEMI' : "President's Office · RALG"}
                </div>
                <h2 className="mt-1 text-xl sm:text-2xl md:text-[30px] font-extrabold text-[#0B2545] tracking-tight leading-tight">
                  {displaySchoolName}
                </h2>
                <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-xs sm:text-sm text-[#334155]">
                  <span className="font-medium">
                    {t.dashboard.welcome}
                    {user?.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}
                  </span>
                  <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                  <span>{profile ? t.levels[profile.schoolLevel] : t.levels.O_LEVEL}</span>
                  <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                  <span className="tabular-nums font-bold text-[#0284C7]">
                    {profile?.academicYear || new Date().getFullYear()}
                  </span>
                  <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                  <span className="font-medium text-[#B45309]">
                    {profile ? t.terms[profile.currentTerm] : t.terms.TERM_1}
                  </span>
                  {profile?.region && (
                    <>
                      <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                      <span>{profile.region}</span>
                    </>
                  )}
                </div>

                {canSeeSettings && (
                  <div className="mt-4 flex justify-center">
                    <button
                      type="button"
                      onClick={() => onNavigate('settings')}
                      className="inline-flex items-center justify-center gap-2 min-h-[40px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#0EA5E9] to-[#0284C7] hover:from-[#0284C7] hover:to-[#0369A1] text-white text-xs sm:text-sm font-semibold shadow-[0_8px_20px_-6px_rgba(2,132,199,0.55),inset_0_1px_0_rgba(255,255,255,0.4)] transition-all whitespace-nowrap shrink-0 cursor-pointer active:scale-95"
                    >
                      <Settings className="w-4 h-4 text-white" />
                      <span>{t.nav.settings}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Right: Large Bright School Logo (sm+) */}
              <div className="hidden sm:flex p-2 md:p-2.5 rounded-[20px] md:rounded-[24px] bg-white border-2 border-[#0EA5E9]/35 shadow-[0_16px_32px_-10px_rgba(14,165,233,0.34),0_4px_12px_rgba(15,23,42,0.06),inset_0_2px_0_rgba(255,255,255,0.95)] shrink-0 transition-transform duration-200 hover:scale-105">
                <img
                  src={logoSrc}
                  alt={displaySchoolName}
                  referrerPolicy="no-referrer"
                  loading="eager"
                  decoding="sync"
                  className="w-[88px] h-[88px] md:w-[108px] md:h-[108px] rounded-2xl object-contain bg-white"
                />
              </div>
            </div>
          </div>

          {/* Crisp Bottom Tanzania National Flag HD Accent Bar */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1000 12"
            preserveAspectRatio="none"
            className="block w-full h-[6px]"
          >
            <rect x="0" y="0" width="290" height="12" fill="#1EB53A" />
            <rect x="290" y="0" width="100" height="12" fill="#FCD116" />
            <rect x="390" y="0" width="220" height="12" fill="#000000" />
            <rect x="610" y="0" width="100" height="12" fill="#FCD116" />
            <rect x="710" y="0" width="290" height="12" fill="#00A3DD" />
          </svg>
        </div>
      </section>

      {/* HD TV-News Broadcast Summary Ticker Card */}
      <section
        aria-label={language === 'SW' ? 'Muhtasari wa walimu na madarasa' : 'Teachers and classes summary ticker'}
        className="ema-ticker-bar no-print p-[2.5px] rounded-2xl bg-gradient-to-r from-[#EF4444] via-[#FACC15] to-[#0EA5E9] shadow-[0_16px_34px_-14px_rgba(11,31,58,0.52)]"
      >
        <div className="relative flex items-stretch overflow-hidden rounded-[13.5px] bg-gradient-to-r from-[#07162C] via-[#0E2747] to-[#07162C]">
          {/* Left TV Broadcast Label */}
          <div className="relative z-10 flex items-center gap-2.5 px-4 sm:px-6 py-3.5 sm:py-4 bg-gradient-to-r from-[#DC2626] via-[#E11D48] to-[#BE123C] text-white shrink-0 shadow-[4px_0_16px_rgba(0,0,0,0.38)]">
            <Tv className="w-5 h-5 sm:w-[22px] sm:h-[22px] shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)]" />
            <span className="text-xs sm:text-sm md:text-[15px] font-extrabold uppercase tracking-[0.12em] whitespace-nowrap">
              {language === 'SW' ? 'MUHTASARI' : 'SUMMARY'}
            </span>
          </div>

          {/* Smooth Infinite Scrolling Coloured News Crawl */}
          <div className="ema-ticker-viewport relative flex-1 min-w-0 overflow-hidden flex items-center">
            {/* Soft HD edge fades */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-[#07162C] to-transparent z-10"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#07162C] to-transparent z-10"
            />

            <div className="ema-ticker-track py-3.5 sm:py-4">
              {[0, 1].map((dupIdx) => (
                <div
                  key={dupIdx}
                  aria-hidden={dupIdx === 1}
                  className="flex items-center shrink-0"
                >
                  {tickerSegments.map((seg) => (
                    <span
                      key={`${dupIdx}-${seg.key}`}
                      className="inline-flex items-center gap-2.5 px-5 sm:px-7 text-sm sm:text-base md:text-[17px] font-semibold tracking-wide whitespace-nowrap"
                    >
                      <span aria-hidden="true" className={`text-xs ${seg.dotClass}`}>
                        ◆
                      </span>
                      <span className={`font-extrabold ${seg.colorClass}`}>{seg.label}:</span>
                      <span className="font-mono tabular-nums font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)]">
                        {seg.detail}
                      </span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* HD Announcement Poster Display Card (Managed from Academic Portal) */}
      <AnnouncementDisplayCard onNavigate={onNavigate} />

      {/* Setup guidance banner when fresh (admin roles only) */}
      {needsSetup && canSeeSettings && (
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

      {/* Scope summary strip for assigned non-admin teachers */}
      {!isEffectiveAdmin && (isClassOnly || isSubjectTeacher) && (
        <section className="bg-white/95 border border-[#CBE7F0] rounded-2xl px-4 py-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[#0F4C5C]">
          <span className="font-bold">
            {formatRolesLabel(effectiveRoles, language)}
          </span>
          {assignedClassLabel && (
            <span className="text-[#334155]">
              · {language === 'SW' ? 'Darasa/Mkondo' : 'Class/Stream'}: <strong>{assignedClassLabel}</strong>
            </span>
          )}
          {assignedSubjectCodes.length > 0 && (
            <span className="text-[#334155]">
              · {language === 'SW' ? 'Somo' : 'Subject'}:{' '}
              <strong className="font-mono">{assignedSubjectCodes.join(', ')}</strong>
            </span>
          )}
        </section>
      )}

      {/* KPI Row — Admin Roles Only (keeps Class/Subject Teacher dashboard clean & strictly scoped) */}
      {isEffectiveAdmin && (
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
      )}

      {/* Secondary Insights Split — Admin Roles Only */}
      {isEffectiveAdmin && (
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
          {canSeeTeachers && (
            <button
              type="button"
              onClick={() => onNavigate('teachers')}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F4C5C] hover:underline cursor-pointer self-start"
            >
              <span>{t.dashboard.manageDuty}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </section>
      )}

      {/* Core Quick Actions (filtered by effective role(s)) */}
      {(() => {
        const visible = phaseAActions.filter((item) => canRolesAccessRoute(effectiveRoles, item.route));
        if (visible.length === 0) return null;
        return (
          <section>
            <div className="mb-3">
              <h3 className="text-base font-semibold text-[#142024]">{t.dashboard.quickActionsTitle}</h3>
              <p className="text-xs text-[#526369]">{t.dashboard.quickActionsSubtitle}</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
              {visible.map((item) => (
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
        );
      })()}

      {/* Phase B Active Academic Modules (filtered by effective role(s)) */}
      {(() => {
        const visible = phaseBActions.filter((item) => canRolesAccessRoute(effectiveRoles, item.route));
        if (visible.length === 0) return null;
        return (
          <section>
            <h3 className="text-base font-semibold text-[#142024] mb-3">
              {t.nav.sectionAcademics}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
              {visible.map((item) => (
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
        );
      })()}

      {/* Phase C Active Portals, Budget & Letters (filtered by effective role(s) + lock badge) */}
      {(() => {
        const visible = phaseCActions.filter((item) => canRolesAccessRoute(effectiveRoles, item.route));
        if (visible.length === 0) return null;
        return (
          <section>
            <h3 className="text-base font-semibold text-[#142024] mb-3">
              {t.nav.sectionFinance}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
              {visible.map((item) => {
                const locked = isLockedPortal(item.route) && !isPortalUnlocked(item.route);
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => onNavigate(item.route)}
                    className={`group relative icon-3d-tile bg-white/92 backdrop-blur-md border border-white/85 rounded-2xl md:rounded-3xl p-4 md:p-5 shadow-[0_8px_22px_-10px_rgba(15,23,42,0.12)] flex flex-col items-center justify-center gap-2.5 md:gap-3.5 cursor-pointer text-center ${ROUTE_ICON_MAP[item.route].hoverRing}`}
                  >
                    {locked && (
                      <span
                        title={language === 'SW' ? 'Inahitaji ufunguo wa siri' : 'Secret key required'}
                        className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shadow-sm"
                      >
                        <Lock className="w-3.5 h-3.5" />
                      </span>
                    )}
                    <RouteIconBadge
                      route={item.route}
                      size="tile"
                      badgeCount={tileCounts[item.route]}
                    />
                    <span className="text-xs sm:text-sm font-semibold text-[#142024] leading-snug">
                      {item.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })()}
    </div>
  );
};
