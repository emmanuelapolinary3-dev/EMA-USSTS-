import React, { useEffect, useMemo, useState } from 'react';
import { Layers, Save, Globe, EyeOff, ArrowRight } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { PHASE_C_TRANSLATIONS } from '../i18n/phaseCTranslations';
import { saveSchoolProfile, updateExamStatus } from '../lib/firestoreService';
import { resolveSchoolLogoSrc } from '../lib/imageUtils';
import { formatTzs } from '../lib/budgetUtils';
import {
  AppIconBadge,
  RouteIconBadge,
  EXTRA_ICON_GRADIENTS,
  ROUTE_ICON_MAP,
} from '../components/AppIconBadge';
import {
  FIELD_LIMITS,
  type AcademicTerm,
  type AppRoute,
  type ExamStatus,
  type SchoolLevel,
} from '../types/models';

interface HeadOfSchoolPortalPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const HeadOfSchoolPortalPage: React.FC<HeadOfSchoolPortalPageProps> = ({ onNavigate }) => {
  const {
    user,
    language,
    profile,
    classes,
    students,
    teachers,
    exams,
    attendanceRecords,
    smsLogs,
    examBudgets,
    dutyLetters,
    t,
    notify,
  } = useApp();
  const pt = PHASE_C_TRANSLATIONS[language].headPortal;

  const [schoolName, setSchoolName] = useState(profile?.schoolName || '');
  const [schoolShortName, setSchoolShortName] = useState(profile?.schoolShortName || '');
  const [region, setRegion] = useState(profile?.region || '');
  const [schoolLevel, setSchoolLevel] = useState<SchoolLevel>(profile?.schoolLevel || 'O_LEVEL');
  const [academicYear, setAcademicYear] = useState<number>(
    profile?.academicYear || new Date().getFullYear()
  );
  const [currentTerm, setCurrentTerm] = useState<AcademicTerm>(profile?.currentTerm || 'TERM_1');
  const [savingProfile, setSavingProfile] = useState(false);
  const [togglingExamId, setTogglingExamId] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setSchoolName(profile.schoolName || '');
      setSchoolShortName(profile.schoolShortName || '');
      setRegion(profile.region || '');
      setSchoolLevel(profile.schoolLevel || 'O_LEVEL');
      setAcademicYear(profile.academicYear || new Date().getFullYear());
      setCurrentTerm(profile.currentTerm || 'TERM_1');
    }
  }, [profile]);

  const todayKey = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const publishedExamsCount = useMemo(
    () => exams.filter((e) => e.status === 'PUBLISHED').length,
    [exams]
  );
  const attendanceToday = useMemo(
    () => attendanceRecords.filter((r) => r.dateKey === todayKey).length,
    [attendanceRecords, todayKey]
  );
  const draftLettersCount = useMemo(
    () => dutyLetters.filter((l) => l.status === 'DRAFT').length,
    [dutyLetters]
  );
  const issuedLettersCount = useMemo(
    () => dutyLetters.filter((l) => l.status === 'ISSUED').length,
    [dutyLetters]
  );
  const latestBudget = examBudgets[0] || null;
  const logoSrc = resolveSchoolLogoSrc(profile?.schoolLogoBase64);

  const handleSaveQuickProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    if (!schoolName.trim()) {
      notify(t.settings.validationSchoolName, 'error');
      return;
    }
    setSavingProfile(true);
    try {
      await saveSchoolProfile(user.uid, profile, {
        schoolName,
        schoolShortName,
        region,
        schoolLevel,
        academicYear,
        currentTerm,
        language,
      });
      notify(pt.quickProfileSaved);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleToggleExamStatus = async (examId: string, nextStatus: ExamStatus) => {
    if (!user?.uid) return;
    setTogglingExamId(examId);
    try {
      await updateExamStatus(user.uid, examId, nextStatus);
      notify(t.common.updatedSuccess);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setTogglingExamId(null);
    }
  };

  const kpis = [
    { label: pt.kpiClasses, value: classes.length, icon: Layers, gradient: EXTRA_ICON_GRADIENTS.classes },
    { label: pt.kpiStudents, value: students.length, icon: ROUTE_ICON_MAP.students.icon, gradient: ROUTE_ICON_MAP.students.gradient },
    { label: pt.kpiTeachers, value: teachers.length, icon: ROUTE_ICON_MAP.teachers.icon, gradient: ROUTE_ICON_MAP.teachers.gradient },
    { label: pt.kpiPublishedExams, value: publishedExamsCount, icon: ROUTE_ICON_MAP.results.icon, gradient: ROUTE_ICON_MAP.results.gradient },
    { label: pt.kpiAttendanceToday, value: attendanceToday, icon: ROUTE_ICON_MAP.attendance.icon, gradient: ROUTE_ICON_MAP.attendance.gradient },
    { label: pt.kpiSmsSent, value: smsLogs.length, icon: ROUTE_ICON_MAP['parent-sms'].icon, gradient: ROUTE_ICON_MAP['parent-sms'].gradient },
  ];

  const shortcuts: Array<{ route: AppRoute; label: string }> = [
    { route: 'academic-portal', label: t.nav.academicPortal },
    { route: 'exam-budget', label: t.nav.examBudget },
    { route: 'exam-payments', label: t.nav.examPayments },
    { route: 'budget-letters', label: t.nav.budgetLetters },
    { route: 'duty-letters', label: t.nav.dutyLetters },
    { route: 'results', label: t.nav.results },
    { route: 'parent-sms', label: t.nav.parentSms },
    { route: 'settings', label: t.nav.settings },
  ];

  return (
    <div className="space-y-6">
      {/* Banner Header */}
      <section className="bg-white border border-[#C7D4D8] rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <img
            src={logoSrc}
            alt={profile?.schoolName || t.app.name}
            referrerPolicy="no-referrer"
            className="w-14 h-14 rounded-2xl object-contain bg-white border border-[#C7D4D8] p-0.5 shadow-sm shrink-0"
          />
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-[#142024] truncate">{pt.title}</h2>
            <p className="text-xs sm:text-sm text-[#526369] mt-0.5">{pt.subtitle}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <div className="px-3.5 py-2 rounded-lg bg-[#F5F8F9] border border-[#C7D4D8] text-xs">
            <div className="text-[#526369]">{pt.latestBudgetLabel}</div>
            <div className="font-bold text-[#0F4C5C] tabular-nums font-mono mt-0.5">
              {latestBudget ? formatTzs(latestBudget.grandTotal) : pt.noBudgetYet}
            </div>
          </div>
          <div className="px-3.5 py-2 rounded-lg bg-[#F5F8F9] border border-[#C7D4D8] text-xs">
            <div className="text-[#526369]">{pt.issuedLettersLabel}</div>
            <div className="font-bold text-[#142024] tabular-nums font-mono mt-0.5">
              {issuedLettersCount} <span className="text-[#526369] font-normal">({draftLettersCount} {pt.draftLettersLabel.toLowerCase()})</span>
            </div>
          </div>
        </div>
      </section>

      {/* 6 Summary KPIs */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="group bg-white border border-[#C7D4D8] rounded-2xl p-4 md:p-5 hover:shadow-sm transition-all"
          >
            <AppIconBadge
              icon={kpi.icon}
              gradient={kpi.gradient}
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

      {/* Main Split: Quick Profile Edit + Exam Publishing Control */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleSaveQuickProfile}
          className="bg-white border border-[#C7D4D8] rounded-xl p-5 sm:p-6 space-y-4"
        >
          <h3 className="text-base font-semibold text-[#142024]">{pt.quickProfileTitle}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.settings.schoolName} *
              </label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                maxLength={FIELD_LIMITS.schoolName}
                required
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.settings.schoolShortName}
              </label>
              <input
                type="text"
                value={schoolShortName}
                onChange={(e) => setSchoolShortName(e.target.value)}
                maxLength={FIELD_LIMITS.schoolShortName}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.settings.region}
              </label>
              <input
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                maxLength={FIELD_LIMITS.region}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.settings.academicYear}
              </label>
              <input
                type="number"
                value={academicYear}
                onChange={(e) => setAcademicYear(Number(e.target.value))}
                min={FIELD_LIMITS.academicYearMin}
                max={FIELD_LIMITS.academicYearMax}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm tabular-nums font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.settings.currentTerm}
              </label>
              <select
                value={currentTerm}
                onChange={(e) => setCurrentTerm(e.target.value as AcademicTerm)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
              >
                <option value="TERM_1">{t.terms.TERM_1}</option>
                <option value="TERM_2">{t.terms.TERM_2}</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{savingProfile ? t.common.saving : t.common.save}</span>
            </button>
          </div>
        </form>

        {/* Exam Publishing Control */}
        <div className="bg-white border border-[#C7D4D8] rounded-xl p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-base font-semibold text-[#142024]">{pt.examsControlTitle}</h3>
            <button
              type="button"
              onClick={() => onNavigate('exams')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C5C] hover:underline cursor-pointer"
            >
              <span>{t.nav.exams}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {exams.length === 0 ? (
            <div className="flex-1 flex items-center justify-center p-6 rounded-xl bg-[#F5F8F9] border border-dashed border-[#C7D4D8] text-sm text-[#526369]">
              {pt.noExams}
            </div>
          ) : (
            <div className="divide-y divide-[#E7EFF1] max-h-[320px] overflow-y-auto">
              {exams.map((exam) => {
                const isPublished = exam.status === 'PUBLISHED';
                return (
                  <div
                    key={exam.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#142024] truncate">
                        {exam.title}
                      </div>
                      <div className="text-xs text-[#526369]">
                        {exam.className} · {t.terms[exam.term]} · {exam.year}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={togglingExamId === exam.id}
                      onClick={() =>
                        handleToggleExamStatus(exam.id, isPublished ? 'DRAFT' : 'PUBLISHED')
                      }
                      className={`inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                        isPublished
                          ? 'bg-[#CBE7F0] border-[#0F4C5C]/25 text-[#0F4C5C] hover:bg-[#E7EFF1]'
                          : 'bg-[#FDE7C6]/60 border-[#B87014]/30 text-[#B87014] hover:bg-[#FDE7C6]'
                      }`}
                    >
                      {isPublished ? <EyeOff className="w-3.5 h-3.5" /> : <Globe className="w-3.5 h-3.5" />}
                      <span>{isPublished ? pt.unpublish : pt.publish}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Shortcuts Grid */}
      <section>
        <h3 className="text-base font-semibold text-[#142024] mb-3">{pt.shortcutsTitle}</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4">
          {shortcuts.map((item) => (
            <button
              key={item.route}
              type="button"
              onClick={() => onNavigate(item.route)}
              className={`group bg-white border border-[#C7D4D8] rounded-2xl md:rounded-3xl p-4 md:p-5 flex flex-col items-center justify-center gap-2.5 md:gap-3 transition-all duration-200 cursor-pointer text-center active:scale-[0.97] ${ROUTE_ICON_MAP[item.route].hoverRing}`}
            >
              <RouteIconBadge
                route={item.route}
                size="tile"
                className="group-hover:scale-110 group-hover:-translate-y-1 transition-transform duration-200"
              />
              <span className="text-xs sm:text-sm font-semibold text-[#142024] leading-snug">
                {item.label}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
