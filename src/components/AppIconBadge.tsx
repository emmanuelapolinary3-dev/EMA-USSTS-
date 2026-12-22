import React from 'react';
import {
  Home,
  Users,
  BookOpen,
  BookOpenCheck,
  UserCheck,
  GraduationCap,
  Settings,
  CalendarCheck,
  CalendarDays,
  FileSpreadsheet,
  Award,
  FileText,
  MessageSquare,
  Wallet,
  CreditCard,
  Mail,
  FileSignature,
  Landmark,
  Layers,
  CalendarRange,
} from 'lucide-react';
import type { AppRoute } from '../types/models';

export interface RouteIconSpec {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  gradient: string;
  hoverRing: string;
  activeColor: string;
}

/**
 * Shared iPhone / macOS-inspired glossy squircle icon specs mapped by route.
 * Multi-stop gradients + colored ambient shadow + inner specular glass sheen.
 */
export const ROUTE_ICON_MAP: Record<AppRoute, RouteIconSpec> = {
  dashboard: {
    icon: Home,
    gradient:
      'bg-gradient-to-b from-[#5AC8FA] via-[#1C9CF6] to-[#0062E3] shadow-[0_6px_14px_-3px_rgba(0,122,255,0.45),0_2px_4px_rgba(0,98,227,0.22),inset_0_1px_0_rgba(255,255,255,0.55)]',
    hoverRing: 'hover:border-[#007AFF]/45 hover:shadow-[0_10px_24px_-8px_rgba(0,122,255,0.32)]',
    activeColor: 'text-[#007AFF]',
  },
  students: {
    icon: Users,
    gradient:
      'bg-gradient-to-b from-[#5EEAD4] via-[#14B8A6] to-[#0F766E] shadow-[0_6px_14px_-3px_rgba(13,148,136,0.45),0_2px_4px_rgba(15,118,110,0.22),inset_0_1px_0_rgba(255,255,255,0.55)]',
    hoverRing: 'hover:border-[#0D9488]/45 hover:shadow-[0_10px_24px_-8px_rgba(13,148,136,0.32)]',
    activeColor: 'text-[#0D9488]',
  },
  subjects: {
    icon: BookOpen,
    gradient:
      'bg-gradient-to-b from-[#FDE047] via-[#FB923C] to-[#EA580C] shadow-[0_6px_14px_-3px_rgba(234,88,12,0.45),0_2px_4px_rgba(234,88,12,0.22),inset_0_1px_0_rgba(255,255,255,0.6)]',
    hoverRing: 'hover:border-[#F97316]/45 hover:shadow-[0_10px_24px_-8px_rgba(249,115,22,0.32)]',
    activeColor: 'text-[#EA580C]',
  },
  teachers: {
    icon: UserCheck,
    gradient:
      'bg-gradient-to-b from-[#A5B4FC] via-[#6366F1] to-[#4338CA] shadow-[0_6px_14px_-3px_rgba(79,70,229,0.45),0_2px_4px_rgba(67,56,202,0.22),inset_0_1px_0_rgba(255,255,255,0.5)]',
    hoverRing: 'hover:border-[#4F46E5]/45 hover:shadow-[0_10px_24px_-8px_rgba(79,70,229,0.32)]',
    activeColor: 'text-[#4F46E5]',
  },
  'subject-teachers': {
    icon: GraduationCap,
    gradient:
      'bg-gradient-to-b from-[#D8B4FE] via-[#A855F7] to-[#7E22CE] shadow-[0_6px_14px_-3px_rgba(147,51,234,0.45),0_2px_4px_rgba(126,34,206,0.22),inset_0_1px_0_rgba(255,255,255,0.52)]',
    hoverRing: 'hover:border-[#9333EA]/45 hover:shadow-[0_10px_24px_-8px_rgba(147,51,234,0.32)]',
    activeColor: 'text-[#9333EA]',
  },
  settings: {
    icon: Settings,
    gradient:
      'bg-gradient-to-b from-[#CBD5E1] via-[#64748B] to-[#334155] shadow-[0_6px_14px_-3px_rgba(51,65,85,0.45),0_2px_4px_rgba(51,65,85,0.22),inset_0_1px_0_rgba(255,255,255,0.55)]',
    hoverRing: 'hover:border-[#475569]/45 hover:shadow-[0_10px_24px_-8px_rgba(71,85,105,0.3)]',
    activeColor: 'text-[#475569]',
  },
  attendance: {
    icon: CalendarCheck,
    gradient:
      'bg-gradient-to-b from-[#86EFAC] via-[#22C55E] to-[#15803D] shadow-[0_6px_14px_-3px_rgba(22,163,74,0.45),0_2px_4px_rgba(21,128,61,0.22),inset_0_1px_0_rgba(255,255,255,0.58)]',
    hoverRing: 'hover:border-[#16A34A]/45 hover:shadow-[0_10px_24px_-8px_rgba(22,163,74,0.32)]',
    activeColor: 'text-[#16A34A]',
  },
  timetable: {
    icon: CalendarDays,
    gradient:
      'bg-gradient-to-b from-[#FDA4AF] via-[#F43F5E] to-[#BE123C] shadow-[0_6px_14px_-3px_rgba(225,29,72,0.45),0_2px_4px_rgba(190,18,60,0.22),inset_0_1px_0_rgba(255,255,255,0.52)]',
    hoverRing: 'hover:border-[#E11D48]/45 hover:shadow-[0_10px_24px_-8px_rgba(225,29,72,0.32)]',
    activeColor: 'text-[#E11D48]',
  },
  exams: {
    icon: FileSpreadsheet,
    gradient:
      'bg-gradient-to-b from-[#93C5FD] via-[#3B82F6] to-[#1D4ED8] shadow-[0_6px_14px_-3px_rgba(37,99,235,0.45),0_2px_4px_rgba(29,78,216,0.22),inset_0_1px_0_rgba(255,255,255,0.55)]',
    hoverRing: 'hover:border-[#2563EB]/45 hover:shadow-[0_10px_24px_-8px_rgba(37,99,235,0.32)]',
    activeColor: 'text-[#2563EB]',
  },
  results: {
    icon: Award,
    gradient:
      'bg-gradient-to-b from-[#FDE68A] via-[#F59E0B] to-[#B45309] shadow-[0_6px_14px_-3px_rgba(217,119,6,0.45),0_2px_4px_rgba(180,83,9,0.22),inset_0_1px_0_rgba(255,255,255,0.62)]',
    hoverRing: 'hover:border-[#D97706]/45 hover:shadow-[0_10px_24px_-8px_rgba(217,119,6,0.32)]',
    activeColor: 'text-[#D97706]',
  },
  'report-cards': {
    icon: FileText,
    gradient:
      'bg-gradient-to-b from-[#7DD3FC] via-[#0EA5E9] to-[#0369A1] shadow-[0_6px_14px_-3px_rgba(2,132,199,0.45),0_2px_4px_rgba(3,105,161,0.22),inset_0_1px_0_rgba(255,255,255,0.55)]',
    hoverRing: 'hover:border-[#0284C7]/45 hover:shadow-[0_10px_24px_-8px_rgba(2,132,199,0.32)]',
    activeColor: 'text-[#0284C7]',
  },
  'parent-sms': {
    icon: MessageSquare,
    gradient:
      'bg-gradient-to-b from-[#6EE7B7] via-[#34D399] to-[#16A34A] shadow-[0_6px_14px_-3px_rgba(22,163,74,0.45),0_2px_4px_rgba(22,163,74,0.22),inset_0_1px_0_rgba(255,255,255,0.6)]',
    hoverRing: 'hover:border-[#16A34A]/45 hover:shadow-[0_10px_24px_-8px_rgba(22,163,74,0.32)]',
    activeColor: 'text-[#16A34A]',
  },
  'head-portal': {
    icon: Landmark,
    gradient:
      'bg-gradient-to-b from-[#60A5FA] via-[#2563EB] to-[#1E3A8A] shadow-[0_6px_14px_-3px_rgba(30,58,138,0.48),0_2px_4px_rgba(30,58,138,0.24),inset_0_1px_0_rgba(255,255,255,0.5)]',
    hoverRing: 'hover:border-[#1E3A8A]/45 hover:shadow-[0_10px_24px_-8px_rgba(30,58,138,0.34)]',
    activeColor: 'text-[#1E3A8A]',
  },
  'academic-portal': {
    icon: BookOpenCheck,
    gradient:
      'bg-gradient-to-b from-[#F0ABFC] via-[#C026D3] to-[#86198F] shadow-[0_6px_14px_-3px_rgba(162,28,175,0.45),0_2px_4px_rgba(134,25,143,0.22),inset_0_1px_0_rgba(255,255,255,0.55)]',
    hoverRing: 'hover:border-[#A21CAF]/45 hover:shadow-[0_10px_24px_-8px_rgba(162,28,175,0.32)]',
    activeColor: 'text-[#A21CAF]',
  },
  'exam-budget': {
    icon: Wallet,
    gradient:
      'bg-gradient-to-b from-[#6EE7B7] via-[#10B981] to-[#047857] shadow-[0_6px_14px_-3px_rgba(5,150,105,0.45),0_2px_4px_rgba(4,120,87,0.22),inset_0_1px_0_rgba(255,255,255,0.58)]',
    hoverRing: 'hover:border-[#059669]/45 hover:shadow-[0_10px_24px_-8px_rgba(5,150,105,0.32)]',
    activeColor: 'text-[#059669]',
  },
  'exam-payments': {
    icon: CreditCard,
    gradient:
      'bg-gradient-to-b from-[#FDBA74] via-[#F97316] to-[#C2410C] shadow-[0_6px_14px_-3px_rgba(234,88,12,0.45),0_2px_4px_rgba(194,65,12,0.22),inset_0_1px_0_rgba(255,255,255,0.55)]',
    hoverRing: 'hover:border-[#EA580C]/45 hover:shadow-[0_10px_24px_-8px_rgba(234,88,12,0.32)]',
    activeColor: 'text-[#EA580C]',
  },
  'budget-letters': {
    icon: Mail,
    gradient:
      'bg-gradient-to-b from-[#7DD3FC] via-[#007AFF] to-[#004EC4] shadow-[0_6px_14px_-3px_rgba(0,122,255,0.45),0_2px_4px_rgba(0,78,196,0.22),inset_0_1px_0_rgba(255,255,255,0.58)]',
    hoverRing: 'hover:border-[#007AFF]/45 hover:shadow-[0_10px_24px_-8px_rgba(0,122,255,0.32)]',
    activeColor: 'text-[#007AFF]',
  },
  'duty-letters': {
    icon: FileSignature,
    gradient:
      'bg-gradient-to-b from-[#FCA5A5] via-[#EF4444] to-[#B91C1C] shadow-[0_6px_14px_-3px_rgba(220,38,38,0.45),0_2px_4px_rgba(185,28,28,0.22),inset_0_1px_0_rgba(255,255,255,0.54)]',
    hoverRing: 'hover:border-[#DC2626]/45 hover:shadow-[0_10px_24px_-8px_rgba(220,38,38,0.32)]',
    activeColor: 'text-[#DC2626]',
  },
};

export const EXTRA_ICON_GRADIENTS = {
  classes:
    'bg-gradient-to-b from-[#67E8F9] via-[#06B6D4] to-[#0E7490] shadow-[0_6px_14px_-3px_rgba(8,145,178,0.45),0_2px_4px_rgba(14,116,144,0.22),inset_0_1px_0_rgba(255,255,255,0.58)]',
  dutyRoster:
    'bg-gradient-to-b from-[#FDA4AF] via-[#E11D48] to-[#9F1239] shadow-[0_6px_14px_-3px_rgba(190,18,60,0.45),0_2px_4px_rgba(159,18,57,0.22),inset_0_1px_0_rgba(255,255,255,0.52)]',
  iosShare:
    'bg-gradient-to-b from-[#5AC8FA] via-[#1C9CF6] to-[#0062E3] shadow-[0_6px_14px_-3px_rgba(0,122,255,0.45),0_2px_4px_rgba(0,98,227,0.22),inset_0_1px_0_rgba(255,255,255,0.56)]',
  iosAdd:
    'bg-gradient-to-b from-[#93C5FD] via-[#2563EB] to-[#1E40AF] shadow-[0_6px_14px_-3px_rgba(37,99,235,0.45),0_2px_4px_rgba(30,64,175,0.22),inset_0_1px_0_rgba(255,255,255,0.54)]',
};

/**
 * Responsive sizes: normal/compact on mobile phones, noticeably larger & bolder on desktop/computer.
 */
export type BadgeSize = 'sm' | 'md' | 'lg' | 'nav' | 'kpi' | 'tile' | 'header';

const SIZE_CLASSES: Record<BadgeSize, { box: string; icon: string; badgeOffset: string }> = {
  sm: {
    box: 'w-7 h-7 rounded-[8px]',
    icon: 'w-[15px] h-[15px]',
    badgeOffset: '-top-1 -right-1',
  },
  md: {
    box: 'w-9 h-9 md:w-11 md:h-11 rounded-[10px] md:rounded-[13px]',
    icon: 'w-[18px] h-[18px] md:w-[22px] md:h-[22px]',
    badgeOffset: '-top-1.5 -right-1.5',
  },
  lg: {
    box: 'w-12 h-12 md:w-16 md:h-16 rounded-[13px] md:rounded-[18px]',
    icon: 'w-[24px] h-[24px] md:w-[32px] md:h-[32px]',
    badgeOffset: '-top-1.5 -right-1.5 md:-top-2 md:-right-2',
  },
  nav: {
    box: 'w-7 h-7 md:w-9 md:h-9 rounded-[8px] md:rounded-[11px]',
    icon: 'w-[15px] h-[15px] md:w-[19px] md:h-[19px]',
    badgeOffset: '-top-1 -right-1',
  },
  kpi: {
    box: 'w-10 h-10 md:w-12 md:h-12 lg:w-14 lg:h-14 rounded-[11px] md:rounded-[14px] lg:rounded-[16px]',
    icon: 'w-[20px] h-[20px] md:w-[24px] md:h-[24px] lg:w-[28px] lg:h-[28px]',
    badgeOffset: '-top-1.5 -right-1.5',
  },
  tile: {
    box: 'w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 lg:w-[74px] lg:h-[74px] rounded-[13px] sm:rounded-[15px] md:rounded-[18px] lg:rounded-[20px]',
    icon: 'w-[24px] h-[24px] sm:w-[27px] sm:h-[27px] md:w-[32px] md:h-[32px] lg:w-[36px] lg:h-[36px]',
    badgeOffset: '-top-1.5 -right-1.5 md:-top-2 md:-right-2',
  },
  header: {
    box: 'w-7 h-7 md:w-9 md:h-9 rounded-[8px] md:rounded-[11px]',
    icon: 'w-[15px] h-[15px] md:w-[19px] md:h-[19px]',
    badgeOffset: '-top-1 -right-1',
  },
};

interface AppIconBadgeProps {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  gradient: string;
  size?: BadgeSize;
  badgeCount?: number;
  className?: string;
}

/**
 * Renders a vibrant, glossy iPhone/macOS-style squircle icon badge with glass top sheen,
 * subtle inner rim, crisp white dropped-shadow symbol, and optional iOS notification count pill.
 */
export const AppIconBadge: React.FC<AppIconBadgeProps> = ({
  icon: Icon,
  gradient,
  size = 'md',
  badgeCount,
  className = '',
}) => {
  const dims = SIZE_CLASSES[size];
  const showCount = typeof badgeCount === 'number' && badgeCount > 0;

  return (
    <span className={`relative inline-flex shrink-0 ${className}`}>
      <span
        className={`relative overflow-hidden inline-flex items-center justify-center text-white ring-1 ring-inset ring-white/30 transition-all duration-200 ease-out ${dims.box} ${gradient}`}
      >
        {/* Subtle top glossy glass sheen matching iOS/macOS app icons */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[48%] bg-gradient-to-b from-white/35 via-white/10 to-transparent"
        />
        <Icon
          className={`relative z-10 drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.22)] ${dims.icon}`}
          strokeWidth={2.15}
        />
      </span>
      {showCount && (
        <span
          className={`absolute z-20 min-w-[18px] h-[18px] md:min-w-[22px] md:h-[22px] px-1 md:px-1.5 rounded-full bg-[#FF3B30] text-white text-[10px] md:text-[11px] font-bold leading-none flex items-center justify-center ring-2 ring-white shadow-sm tabular-nums ${dims.badgeOffset}`}
        >
          {badgeCount > 99 ? '99+' : badgeCount}
        </span>
      )}
    </span>
  );
};

interface RouteIconBadgeProps {
  route: AppRoute;
  size?: BadgeSize;
  badgeCount?: number;
  className?: string;
}

export const RouteIconBadge: React.FC<RouteIconBadgeProps> = ({
  route,
  size = 'md',
  badgeCount,
  className = '',
}) => {
  const spec = ROUTE_ICON_MAP[route];
  return (
    <AppIconBadge
      icon={spec.icon}
      gradient={spec.gradient}
      size={size}
      badgeCount={badgeCount}
      className={className}
    />
  );
};

export { Layers, CalendarRange };
