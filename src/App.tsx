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
import { ParentSmsPage } from './pages/ParentSmsPage';
import { HeadOfSchoolPortalPage } from './pages/HeadOfSchoolPortalPage';
import { AcademicPortalPage } from './pages/AcademicPortalPage';
import { ExamBudgetPage } from './pages/ExamBudgetPage';
import { ExamPaymentsPage } from './pages/ExamPaymentsPage';
import { BudgetLettersPage } from './pages/BudgetLettersPage';
import { DutyLettersPage } from './pages/DutyLettersPage';
import { PlaceholderModulePage } from './pages/PlaceholderModulePage';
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
  const { user, authReady, dataLoading, t } = useApp();
  const [route, setRoute] = useState<AppRoute>(() => readRouteFromHash());
  const [pendingBudgetId, setPendingBudgetId] = useState<string>('');

  useEffect(() => {
    const onHashChange = () => setRoute(readRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (next: AppRoute) => {
    setRoute(next);
    window.location.hash = `/${next}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    'report-cards': t.nav.reportCards,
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
        return <ResultsPage onNavigate={navigate} />;
      case 'report-cards':
        return <ReportCardsPage />;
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
      <AppShell currentRoute={route} onNavigate={navigate} pageTitle={pageTitles[route]}>
        {renderPage()}
      </AppShell>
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
