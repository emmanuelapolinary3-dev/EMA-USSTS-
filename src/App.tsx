import React, { useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppProvider, useApp } from './contexts/AppContext';
import { AppShell } from './components/AppShell';
import { OfflineIndicator, ToastViewport } from './components/PWAControls';
import { SignInPage } from './pages/SignInPage';
import { DashboardPage } from './pages/DashboardPage';
import { SettingsPage } from './pages/SettingsPage';
import { StudentsPage } from './pages/StudentsPage';
import { SubjectsPage } from './pages/SubjectsPage';
import { TeachersPage } from './pages/TeachersPage';
import { SubjectTeachersPage } from './pages/SubjectTeachersPage';
import { AttendancePage } from './pages/AttendancePage';
import { TimetablePage } from './pages/TimetablePage';
import { ExamsPage } from './pages/ExamsPage';
import { ResultsPage } from './pages/ResultsPage';
import { ReportCardsPage } from './pages/ReportCardsPage';
import { CertificatesPage } from './pages/CertificatesPage';
import { ExamTimetableGeneratorPage } from './pages/ExamTimetableGeneratorPage';
import { ParentSmsPage } from './pages/ParentSmsPage';
import { HeadOfSchoolPortalPage } from './pages/HeadOfSchoolPortalPage';
import { AcademicPortalPage } from './pages/AcademicPortalPage';
import { ExamBudgetPage } from './pages/ExamBudgetPage';
import { ExamPaymentsPage } from './pages/ExamPaymentsPage';
import { BudgetLettersPage } from './pages/BudgetLettersPage';
import { DutyLettersPage } from './pages/DutyLettersPage';
import { PlaceholderModulePage } from './pages/PlaceholderModulePage';
import { PortalLockModal, RoleSwitcherModal } from './components/PortalLockModal';
import {
  ROLE_META,
  canRolesAccessRoute,
  getActiveRole,
  isAdminRoles,
  isLockedPortal,
  isPortalUnlocked,
  lockAllPortals,
  setActiveRole,
  subscribeAccessChange,
  type AccessRole,
  type LockedPortal,
} from './lib/accessControl';
import { PHASE_B_ROUTES, PHASE_C_ROUTES, type AppRoute } from './types/models';

const VALID_ROUTES = new Set<AppRoute>([
  'dashboard',
  'settings',
  'students',
  'subjects',
  'teachers',
  'subject-teachers',
  ...PHASE_B_ROUTES,
  ...PHASE_C_ROUTES,
]);

function readRouteFromHash(): AppRoute {
  const cleaned = window.location.hash.replace(/^#\/?/, '').trim() as AppRoute;
  return VALID_ROUTES.has(cleaned) ? cleaned : 'dashboard';
}

const AppRouter: React.FC = () => {
  const {
    user,
    isSchoolOwner,
    isUnlinkedAccount,
    serverRoles,
    authReady,
    dataLoading,
    language,
    notify,
    t,
  } = useApp();
  const [route, setRoute] = useState<AppRoute>(() => readRouteFromHash());
  const [pendingBudgetId, setPendingBudgetId] = useState<string>('');
  const [activeRole, setActiveRoleState] = useState<AccessRole>(() => getActiveRole());
  const isAdmin = !isUnlinkedAccount && (isSchoolOwner || isAdminRoles(serverRoles));
  const effectiveRoles: AccessRole[] = isUnlinkedAccount
    ? []
    : isAdmin
      ? [activeRole]
      : serverRoles;
  const effectiveRole: AccessRole = effectiveRoles[0] || activeRole;
  const [lockModalPortal, setLockModalPortal] = useState<LockedPortal | null>(null);
  const [pendingRouteAfterUnlock, setPendingRouteAfterUnlock] = useState<AppRoute | null>(null);
  const [pendingRoleAfterUnlock, setPendingRoleAfterUnlock] = useState<AccessRole | null>(null);
  const [roleSwitcherOpen, setRoleSwitcherOpen] = useState(false);

  useEffect(() => {
    const syncAccess = () => {
      const nextRole = getActiveRole();
      setActiveRoleState(nextRole);
    };
    return subscribeAccessChange(syncAccess);
  }, []);

  useEffect(() => {
    if (!canRolesAccessRoute(effectiveRoles, route)) {
      setRoute('dashboard');
      window.location.hash = '/dashboard';
    }
  }, [effectiveRoles.join(','), route]);

  useEffect(() => {
    const onHashChange = () => {
      const next = readRouteFromHash();
      const rolesNow = isUnlinkedAccount ? [] : isAdmin ? [getActiveRole()] : serverRoles;
      if (!canRolesAccessRoute(rolesNow, next)) {
        setRoute('dashboard');
        window.location.hash = '/dashboard';
        return;
      }
      if (isLockedPortal(next) && !isPortalUnlocked(next)) {
        setPendingRouteAfterUnlock(next);
        setPendingRoleAfterUnlock(null);
        setLockModalPortal(next);
        return;
      }
      setRoute(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [isAdmin, isUnlinkedAccount, serverRoles]);

  useEffect(() => {
    if (!user) {
      lockAllPortals();
    }
  }, [user]);

  const navigate = (next: AppRoute) => {
    if (!canRolesAccessRoute(effectiveRoles, next)) {
      notify(
        language === 'SW'
          ? 'Wajibu wako wa sasa hauna ruhusa ya kufungua ukurasa huu.'
          : 'Your current role does not have access to this page.',
        'info'
      );
      return;
    }
    if (isLockedPortal(next) && !isPortalUnlocked(next)) {
      setPendingRouteAfterUnlock(next);
      setPendingRoleAfterUnlock(null);
      setLockModalPortal(next);
      return;
    }
    setRoute(next);
    window.location.hash = `/${next}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectRole = (nextRole: AccessRole) => {
    if (!isAdmin) return;
    const requiredPortal = ROLE_META[nextRole].requiresKey;
    if (requiredPortal && !isPortalUnlocked(requiredPortal) && nextRole !== activeRole) {
      setRoleSwitcherOpen(false);
      setPendingRoleAfterUnlock(nextRole);
      setPendingRouteAfterUnlock(null);
      setLockModalPortal(requiredPortal);
      return;
    }
    setActiveRole(nextRole);
    setActiveRoleState(nextRole);
    setRoleSwitcherOpen(false);
    if (!canRolesAccessRoute([nextRole], route)) {
      setRoute('dashboard');
      window.location.hash = '/dashboard';
    }
    notify(
      language === 'SW'
        ? `Umeingia kama: ${ROLE_META[nextRole].sw}`
        : `Switched role to: ${ROLE_META[nextRole].en}`,
      'success'
    );
  };

  const handlePortalUnlocked = () => {
    const nextRoute = pendingRouteAfterUnlock;
    const nextRole = pendingRoleAfterUnlock;
    setLockModalPortal(null);
    setPendingRouteAfterUnlock(null);
    setPendingRoleAfterUnlock(null);

    if (nextRole) {
      setActiveRole(nextRole);
      setActiveRoleState(nextRole);
      notify(
        language === 'SW'
          ? `Umeingia kama: ${ROLE_META[nextRole].sw}`
          : `Switched role to: ${ROLE_META[nextRole].en}`,
        'success'
      );
    }
    if (nextRoute) {
      setRoute(nextRoute);
      window.location.hash = `/${nextRoute}`;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const openPaymentsForBudget = (budgetId: string) => {
    setPendingBudgetId(budgetId);
    navigate('exam-payments');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F5F8F9] flex flex-col items-center justify-center gap-3 p-6">
        <div className="w-10 h-10 rounded-full border-3 border-[#CBE7F0] border-t-[#0F4C5C] animate-spin" />
        <p className="text-sm font-medium text-[#526369]">{t.app.loading}</p>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <SignInPage />
        <OfflineIndicator />
        <ToastViewport />
      </>
    );
  }

  const pageTitles: Record<AppRoute, string> = {
    dashboard: t.nav.dashboard,
    settings: t.nav.settings,
    students: t.nav.students,
    subjects: t.nav.subjects,
    teachers: t.nav.teachers,
    'subject-teachers': t.nav.subjectTeachers,
    attendance: t.nav.attendance,
    timetable: t.nav.timetable,
    exams: t.nav.exams,
    results: t.nav.results,
    'results-analysis': t.nav.resultsAnalysis,
    'report-cards': t.nav.reportCards,
    certificates: t.nav.certificates,
    'exam-timetable': t.nav.examTimetable,
    'parent-sms': t.nav.parentSms,
    'head-portal': t.nav.headPortal,
    'academic-portal': t.nav.academicPortal,
    'exam-budget': t.nav.examBudget,
    'exam-payments': t.nav.examPayments,
    'budget-letters': t.nav.budgetLetters,
    'duty-letters': t.nav.dutyLetters,
  };

  const renderPage = () => {
    if (dataLoading) {
      return (
        <div className="space-y-4">
          <div className="h-24 rounded-xl bg-white border border-[#C7D4D8] animate-pulse" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-24 rounded-xl bg-white border border-[#C7D4D8] animate-pulse" />
            ))}
          </div>
          <div className="h-48 rounded-xl bg-white border border-[#C7D4D8] animate-pulse" />
        </div>
      );
    }

    switch (route) {
      case 'dashboard':
        return <DashboardPage onNavigate={navigate} />;
      case 'settings':
        return <SettingsPage />;
      case 'students':
        return <StudentsPage onNavigate={navigate} />;
      case 'subjects':
        return <SubjectsPage />;
      case 'teachers':
        return <TeachersPage />;
      case 'subject-teachers':
        return <SubjectTeachersPage />;
      case 'attendance':
        return <AttendancePage />;
      case 'timetable':
        return <TimetablePage />;
      case 'exams':
        return <ExamsPage />;
      case 'results':
        return <ResultsPage onNavigate={navigate} mode="results" />;
      case 'results-analysis':
        return <ResultsPage onNavigate={navigate} mode="analysis" />;
      case 'report-cards':
        return <ReportCardsPage />;
      case 'certificates':
        return <CertificatesPage onNavigate={navigate} />;
      case 'exam-timetable':
        return <ExamTimetableGeneratorPage onNavigate={navigate} />;
      case 'parent-sms':
        return <ParentSmsPage />;
      case 'head-portal':
        return <HeadOfSchoolPortalPage onNavigate={navigate} />;
      case 'academic-portal':
        return <AcademicPortalPage onNavigate={navigate} />;
      case 'exam-budget':
        return (
          <ExamBudgetPage
            onNavigate={navigate}
            onOpenPaymentsForBudget={openPaymentsForBudget}
          />
        );
      case 'exam-payments':
        return <ExamPaymentsPage onNavigate={navigate} initialBudgetId={pendingBudgetId} />;
      case 'budget-letters':
        return <BudgetLettersPage onNavigate={navigate} />;
      case 'duty-letters':
        return <DutyLettersPage />;
      default:
        return <PlaceholderModulePage route={route} onNavigate={navigate} />;
    }
  };

  return (
    <>
      <AppShell
        currentRoute={route}
        onNavigate={navigate}
        pageTitle={pageTitles[route]}
        activeRole={effectiveRole}
        activeRoles={effectiveRoles}
        onOpenRoleSwitcher={isAdmin ? () => setRoleSwitcherOpen(true) : undefined}
      >
        {renderPage()}
      </AppShell>
      <PortalLockModal
        open={!!lockModalPortal}
        portal={lockModalPortal}
        onClose={() => {
          setLockModalPortal(null);
          setPendingRouteAfterUnlock(null);
          setPendingRoleAfterUnlock(null);
        }}
        onUnlocked={handlePortalUnlocked}
      />
      <RoleSwitcherModal
        open={roleSwitcherOpen}
        activeRole={activeRole}
        onClose={() => setRoleSwitcherOpen(false)}
        onSelectRole={handleSelectRole}
      />
      <OfflineIndicator />
      <ToastViewport />
    </>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppRouter />
      </AppProvider>
    </ErrorBoundary>
  );
}
