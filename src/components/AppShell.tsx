import React, { useEffect, useState } from 'react';
import { Menu, X, LogOut, ArrowLeft, Lock, UserCog } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { PWAInstallButton } from './PWAControls';
import { RouteIconBadge, ROUTE_ICON_MAP } from './AppIconBadge';
import { resolveSchoolLogoSrc } from '../lib/imageUtils';
import {
  canRolesAccessRoute,
  formatRolesLabel,
  isLockedPortal,
  isPortalUnlocked,
  subscribeAccessChange,
  type AccessRole,
} from '../lib/accessControl';
import type { AppRoute } from '../types/models';

interface NavItem {
  route: AppRoute;
  labelKey: keyof ReturnType<typeof useApp>['t']['nav'];
  phase?: 'B' | 'C';
}

const CORE_NAV: NavItem[] = [
  { route: 'dashboard', labelKey: 'dashboard' },
  { route: 'students', labelKey: 'students' },
  { route: 'subjects', labelKey: 'subjects' },
  { route: 'teachers', labelKey: 'teachers' },
  { route: 'subject-teachers', labelKey: 'subjectTeachers' },
  { route: 'settings', labelKey: 'settings' },
];

const PHASE_B_NAV: NavItem[] = [
  { route: 'attendance', labelKey: 'attendance' },
  { route: 'timetable', labelKey: 'timetable' },
  { route: 'exams', labelKey: 'exams' },
  { route: 'results', labelKey: 'results' },
  { route: 'results-analysis', labelKey: 'resultsAnalysis' },
  { route: 'report-cards', labelKey: 'reportCards' },
  { route: 'certificates', labelKey: 'certificates' },
  { route: 'exam-timetable', labelKey: 'examTimetable' },
  { route: 'parent-sms', labelKey: 'parentSms' },
];

const PHASE_C_NAV: NavItem[] = [
  { route: 'head-portal', labelKey: 'headPortal' },
  { route: 'academic-portal', labelKey: 'academicPortal' },
  { route: 'exam-budget', labelKey: 'examBudget' },
  { route: 'exam-payments', labelKey: 'examPayments' },
  { route: 'budget-letters', labelKey: 'budgetLetters' },
  { route: 'duty-letters', labelKey: 'dutyLetters' },
];

const MOBILE_BOTTOM_TABS: NavItem[] = [
  { route: 'dashboard', labelKey: 'dashboard' },
  { route: 'students', labelKey: 'students' },
  { route: 'teachers', labelKey: 'teachers' },
  { route: 'subjects', labelKey: 'subjects' },
  { route: 'settings', labelKey: 'settings' },
];

interface AppShellProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  pageTitle: string;
  activeRole: AccessRole;
  activeRoles?: AccessRole[];
  onOpenRoleSwitcher?: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  currentRoute,
  onNavigate,
  pageTitle,
  activeRole,
  activeRoles,
  onOpenRoleSwitcher,
  children,
}) => {
  const {
    language,
    setLanguage,
    t,
    profile,
    user,
    signOut,
    students,
    subjects,
    teachers,
    exams,
    examBudgets,
    dutyLetters,
  } = useApp();
  const effectiveRoles = activeRoles !== undefined ? activeRoles : [activeRole];
  const roleLabel =
    effectiveRoles.length === 0
      ? language === 'SW'
        ? 'Haijaunganishwa'
        : 'Not linked'
      : formatRolesLabel(effectiveRoles, language);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [, setLockTick] = useState(0);

  useEffect(() => subscribeAccessChange(() => setLockTick((n) => n + 1)), []);

  const logoSrc = resolveSchoolLogoSrc(profile?.schoolLogoBase64);

  const navCounts: Partial<Record<AppRoute, number>> = {
    students: students.length,
    subjects: subjects.length,
    teachers: teachers.length,
    exams: exams.length,
    'exam-budget': examBudgets.length,
    'duty-letters': dutyLetters.length,
  };

  const handleSelectRoute = (route: AppRoute) => {
    onNavigate(route);
    setDrawerOpen(false);
  };

  const renderNavSection = (title: string, items: NavItem[], muted = false) => {
    const visibleItems = items.filter((item) => canRolesAccessRoute(effectiveRoles, item.route));
    if (visibleItems.length === 0) return null;
    return (
      <div className="mb-5 md:mb-6">
        <div className="px-3 mb-2 text-[11px] font-semibold text-[#526369] uppercase tracking-wider">
          {title}
        </div>
        <div className="space-y-1 md:space-y-1.5">
          {visibleItems.map((item) => {
            const active = currentRoute === item.route;
            const itemSpec = ROUTE_ICON_MAP[item.route];
            const count = navCounts[item.route];
            const locked = isLockedPortal(item.route) && !isPortalUnlocked(item.route);
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleSelectRoute(item.route)}
                className={`group w-full flex items-center gap-3 px-2.5 py-1.5 md:py-2 min-h-[42px] md:min-h-[50px] rounded-xl md:rounded-2xl text-sm md:text-[15px] transition-all duration-150 cursor-pointer text-left ${
                  active
                    ? `${itemSpec.sidebarActive} font-semibold`
                    : muted
                      ? 'text-[#526369] hover:bg-[#E7EFF1]/80 hover:text-[#142024]'
                      : 'text-[#142024] hover:bg-[#E7EFF1]/75'
                }`}
              >
                <RouteIconBadge
                  route={item.route}
                  size="nav"
                />
                <span className="truncate flex-1">{t.nav[item.labelKey]}</span>
                {locked && (
                  <Lock className="w-3.5 h-3.5 text-[#B87014] shrink-0" aria-label="Locked" />
                )}
                {typeof count === 'number' && count > 0 && (
                  <span
                    className={`text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-full shrink-0 ${
                      active
                        ? 'bg-[#0F4C5C] text-white'
                        : 'bg-[#E7EFF1] text-[#526369] group-hover:bg-white'
                    }`}
                  >
                    {count > 99 ? '99+' : count}
                  </span>
                )}
                {item.phase && (
                  <span className="text-[10px] font-semibold text-[#B87014] shrink-0">
                    {item.phase}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white">
      {/* Brand Header */}
      <div className="h-16 md:h-[72px] px-4 border-b border-[#E7EFF1] flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={() => handleSelectRoute('dashboard')}
          className="flex items-center gap-3 min-w-0 cursor-pointer text-left group"
        >
          <img
            src={logoSrc}
            alt={profile?.schoolName || t.app.name}
            referrerPolicy="no-referrer"
            className="w-9 h-9 md:w-11 md:h-11 rounded-xl md:rounded-[13px] object-cover border border-[#C7D4D8] bg-white shadow-sm shrink-0 group-hover:scale-105 transition-transform"
          />
          <div className="min-w-0">
            <div className="text-sm md:text-[15px] font-bold text-[#0F4C5C] leading-tight truncate">
              {profile?.schoolShortName || t.app.name}
            </div>
            <div className="text-[11px] text-[#526369] truncate">
              {profile?.academicYear ? `${profile.academicYear} · ${t.terms[profile.currentTerm]}` : t.app.subtitle}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label={t.nav.closeMenu}
          className="md:hidden min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-[#526369] hover:bg-[#E7EFF1] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {renderNavSection(t.nav.sectionCore, CORE_NAV)}
        {renderNavSection(t.nav.sectionAcademics, PHASE_B_NAV)}
        {renderNavSection(t.nav.sectionFinance, PHASE_C_NAV)}
      </nav>

      {/* Sidebar Footer */}
      <div className="p-3 border-t border-[#E7EFF1] space-y-2.5 shrink-0">
        {onOpenRoleSwitcher ? (
          <button
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              onOpenRoleSwitcher();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl border border-[#C7D4D8] bg-[#F5F8F9] hover:bg-[#E7EFF1] text-left transition-colors cursor-pointer"
          >
            <UserCog className="w-4 h-4 text-[#0F4C5C] shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-medium text-[#526369] uppercase tracking-wider leading-none">
                {language === 'SW' ? 'Wajibu' : 'Role'}
              </div>
              <div className="text-xs font-bold text-[#0F4C5C] truncate mt-0.5">
                {roleLabel}
              </div>
            </div>
          </button>
        ) : (
          <div className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl border border-[#CBE7F0] bg-[#F0F9FF] text-left">
            <UserCog className="w-4 h-4 text-[#0F4C5C] shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-medium text-[#526369] uppercase tracking-wider leading-none">
                {language === 'SW' ? 'Wajibu Wako' : 'Your Role'}
              </div>
              <div className="text-xs font-bold text-[#0F4C5C] truncate mt-0.5">
                {roleLabel}
              </div>
            </div>
          </div>
        )}
        <PWAInstallButton variant="sidebar" />
        <div className="px-2 py-1 flex items-center gap-2.5 min-w-0">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'User'}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover border border-[#C7D4D8] shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-[#CBE7F0] text-[#0F4C5C] text-xs font-bold flex items-center justify-center shrink-0">
              {(user?.displayName || user?.email || 'U').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-[#142024] truncate">
              {user?.displayName || 'EMA User'}
            </div>
            <div className="text-[11px] text-[#526369] truncate">{user?.email}</div>
          </div>
        </div>
      </div>
    </div>
  );

  const activeSpec = ROUTE_ICON_MAP[currentRoute];
  const schoolSubtitle = profile?.schoolName
    ? `${profile.schoolName}${profile.academicYear ? ` · ${profile.academicYear}` : ''}${
        profile.currentTerm ? ` · ${t.terms[profile.currentTerm]}` : ''
      }`
    : t.app.subtitle;

  return (
    <div
      className={`hd-page-canvas min-h-screen flex transition-[background] duration-300 ${activeSpec.pageBg}`}
    >
      {/* Desktop Persistent Sidebar */}
      <aside className="no-print hidden md:flex md:flex-col md:w-[276px] lg:w-[292px] border-r border-white/80 bg-white/90 backdrop-blur-xl shadow-[4px_0_24px_-12px_rgba(15,23,42,0.08)] fixed inset-y-0 left-0 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {drawerOpen && (
        <div
          className="no-print fixed inset-0 z-50 md:hidden flex"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-[#142024]/45 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-white border-r border-[#C7D4D8] shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 md:pl-[276px] lg:pl-[292px] print:pl-0">
        {/* Top Bar (compact 52px on mobile, 68px on desktop, frosted HD glass) */}
        <header className="no-print sticky top-0 z-20 h-[52px] md:h-[68px] bg-white/78 backdrop-blur-xl border-b border-white/75 shadow-[0_4px_20px_-10px_rgba(15,23,42,0.08)] px-3 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={t.nav.menu}
              className="md:hidden min-w-[40px] min-h-[40px] -ml-1 rounded-lg flex items-center justify-center text-[#142024] hover:bg-[#E7EFF1] cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <RouteIconBadge route={currentRoute} size="header" className="hidden sm:inline-flex" />
            <h1 className="text-base sm:text-lg md:text-xl font-bold text-[#142024] truncate whitespace-nowrap">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* SW / EN Language Pill Toggle */}
            <div
              className="inline-flex items-center p-0.5 rounded-full bg-[#E7EFF1] border border-[#C7D4D8] shrink-0"
              role="group"
              aria-label="Language toggle"
            >
              <button
                type="button"
                onClick={() => setLanguage('SW')}
                className={`min-h-[30px] md:min-h-[32px] px-2.5 md:px-3 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  language === 'SW'
                    ? 'bg-[#0F4C5C] text-white'
                    : 'text-[#526369] hover:text-[#142024]'
                }`}
              >
                SW
              </button>
              <button
                type="button"
                onClick={() => setLanguage('EN')}
                className={`min-h-[30px] md:min-h-[32px] px-2.5 md:px-3 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  language === 'EN'
                    ? 'bg-[#0F4C5C] text-white'
                    : 'text-[#526369] hover:text-[#142024]'
                }`}
              >
                EN
              </button>
            </div>

            {/* Sign Out */}
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-1.5 min-h-[34px] md:min-h-[38px] px-2.5 md:px-3.5 rounded-lg border border-[#C7D4D8] bg-white text-[#9E2A2B] hover:bg-[#FCDAD9]/60 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{t.app.signOut}</span>
            </button>
          </div>
        </header>

        {/* Scrollable Page Content */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 pb-20 md:pb-8 print:max-w-none print:p-0">
          {/* Coloured HD Display Banner when opening any module icon */}
          {currentRoute !== 'dashboard' && (
            <div
              className={`hd-page-banner no-print relative overflow-hidden rounded-2xl md:rounded-3xl p-4 sm:p-5 md:p-6 mb-5 sm:mb-6 text-white shadow-[0_18px_40px_-16px_rgba(15,23,42,0.34),inset_0_1px_0_rgba(255,255,255,0.38)] ${activeSpec.bannerGradient}`}
            >
              {/* Crisp Retina/HD Ambient Orbs & Glass Sheen */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute -top-16 -right-12 w-56 h-56 rounded-full blur-3xl opacity-80 ${activeSpec.orbColor}`}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-20 -left-10 w-64 h-64 rounded-full bg-white/12 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[50%] bg-gradient-to-b from-white/18 to-transparent"
              />

              <div className="relative z-10 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                  <div className="icon-3d-interactive shrink-0">
                    <RouteIconBadge route={currentRoute} size="lg" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-white tracking-tight truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.2)]">
                      {pageTitle}
                    </h2>
                    <p className="text-xs sm:text-sm text-white/85 truncate mt-0.5">
                      {schoolSubtitle}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3 sm:px-4 rounded-xl bg-white/18 hover:bg-white/28 border border-white/30 backdrop-blur-md text-white text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm active:scale-95"
                >
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">{t.nav.dashboard}</span>
                </button>
              </div>
            </div>
          )}

          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (filtered by active role(s), compact 58px) */}
      {(() => {
        const visibleTabs = MOBILE_BOTTOM_TABS.filter((item) =>
          canRolesAccessRoute(effectiveRoles, item.route)
        );
        if (visibleTabs.length <= 1) return null;
        const colClass =
          visibleTabs.length <= 2
            ? 'grid-cols-2'
            : visibleTabs.length === 3
              ? 'grid-cols-3'
              : visibleTabs.length === 4
                ? 'grid-cols-4'
                : 'grid-cols-5';
        return (
          <nav
            aria-label="Mobile navigation"
            className={`no-print md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#C7D4D8] grid ${colClass} h-[58px] pb-safe`}
          >
            {visibleTabs.map((item) => {
              const spec = ROUTE_ICON_MAP[item.route];
              const Icon = spec.icon;
              const active = currentRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => onNavigate(item.route)}
                  className={`flex flex-col items-center justify-center gap-0.5 px-1 transition-colors cursor-pointer ${
                    active ? `${spec.activeColor} font-semibold` : 'text-[#526369]'
                  }`}
                >
                  {active ? (
                    <RouteIconBadge route={item.route} size="sm" />
                  ) : (
                    <span className={`w-7 h-7 flex items-center justify-center ${spec.activeColor} opacity-75`}>
                      <Icon className="w-[20px] h-[20px]" strokeWidth={2} />
                    </span>
                  )}
                  <span className="text-[10px] truncate max-w-full leading-tight">
                    {t.nav[item.labelKey]}
                  </span>
                </button>
              );
            })}
          </nav>
        );
      })()}
    </div>
  );
};
