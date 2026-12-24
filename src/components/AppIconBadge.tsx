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
  Trophy,
  CalendarClock,
  FilePenLine,
  BarChart3,
} from 'lucide-react';
import type { AppRoute } from '../types/models';

export interface RouteIconSpec {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  /** 3D molded acrylic/glass squircle surface with bottom extrusion rim & ambient shadow. */
  gradient: string;
  /** Frosted tile hover border & luminous colored shadow. */
  hoverRing: string;
  /** Brand accent color for text & mobile tab active state. */
  activeColor: string;
  /** Full-viewport coloured HD ambient radial mesh when this route is opened. */
  pageBg: string;
  /** Saturated HD display gradient banner shown at the top of the opened route. */
  bannerGradient: string;
  /** Soft colored active pill background in sidebar navigation. */
  sidebarActive: string;
  /** Luminous ambient orb tints for subtle HD depth inside the banner. */
  orbColor: string;
}

/**
 * Shared 3D tactile iOS/visionOS-inspired squircle icons & per-route Coloured HD Display palettes.
 * Every icon has:
 *  - Multi-stop diagonal gradient (directional studio lighting top-left -> bottom-right)
 *  - Extruded 3D bottom lip (inset 0 -3px 0 rgba(0,0,0,0.22))
 *  - Specular upper rim highlight (inset 0 2px 1.5px rgba(255,255,255,0.72))
 *  - Layered colored ambient shadow underneath
 */
export const ROUTE_ICON_MAP: Record<AppRoute, RouteIconSpec> = {
  dashboard: {
    icon: Home,
    gradient:
      'bg-gradient-to-br from-[#7DD3FC] via-[#0EA5E9] to-[#0051CC] shadow-[0_10px_20px_-6px_rgba(0,112,243,0.58),0_4px_8px_-2px_rgba(0,81,204,0.34),inset_0_2px_1.5px_rgba(255,255,255,0.72),inset_0_-3.5px_0_rgba(0,48,135,0.34)]',
    hoverRing:
      'hover:border-[#007AFF]/50 hover:shadow-[0_14px_30px_-10px_rgba(0,122,255,0.38)]',
    activeColor: 'text-[#0066E0]',
    pageBg:
      'bg-[radial-gradient(ellipse_at_8%_0%,rgba(56,189,248,0.24)_0%,transparent_48%),radial-gradient(ellipse_at_92%_6%,rgba(99,102,241,0.18)_0%,transparent_46%),radial-gradient(ellipse_at_50%_100%,rgba(14,165,233,0.14)_0%,transparent_55%),linear-gradient(180deg,#EAF5FF_0%,#F2F7FD_48%,#EDF4FA_100%)]',
    bannerGradient: 'bg-gradient-to-br from-[#0EA5E9] via-[#0070F3] to-[#1D4ED8]',
    sidebarActive: 'bg-[#E0F2FE] text-[#0353A4] shadow-[inset_0_0_0_1px_rgba(3,83,164,0.16)]',
    orbColor: 'bg-[#7DD3FC]/40',
  },
  students: {
    icon: Users,
    gradient:
      'bg-gradient-to-br from-[#99F6E4] via-[#14B8A6] to-[#0F6E65] shadow-[0_10px_20px_-6px_rgba(13,148,136,0.58),0_4px_8px_-2px_rgba(15,110,101,0.34),inset_0_2px_1.5px_rgba(255,255,255,0.74),inset_0_-3.5px_0_rgba(10,72,66,0.34)]',
    hoverRing:
      'hover:border-[#0D9488]/50 hover:shadow-[0_14px_30px_-10px_rgba(13,148,136,0.38)]',
    activeColor: 'text-[#0F766E]',
    pageBg:
      'bg-[radial-gradient(ellipse_at_10%_0%,rgba(45,212,191,0.28)_0%,transparent_50%),radial-gradient(ellipse_at_92%_10%,rgba(16,185,129,0.2)_0%,transparent_48%),radial-gradient(ellipse_at_40%_100%,rgba(6,182,212,0.16)_0%,transparent_55%),linear-gradient(180deg,#E6FAF6_0%,#EFFAF8_50%,#EAF6F5_100%)]',
    bannerGradient: 'bg-gradient-to-br from-[#14B8A6] via-[#0D9488] to-[#0F4C5C]',
    sidebarActive: 'bg-[#CCFBF1] text-[#0F6E65] shadow-[inset_0_0_0_1px_rgba(15,110,101,0.16)]',
    orbColor: 'bg-[#5EEAD4]/40',
  },
  subjects: {
    icon: BookOpen,
    gradient:
      'bg-gradient-to-br from-[#FEF08A] via-[#FB923C] to-[#C2410C] shadow-[0_10px_20px_-6px_rgba(234,88,12,0.58),0_4px_8px_-2px_rgba(194,65,12,0.34),inset_0_2px_1.5px_rgba(255,255,255,0.78),inset_0_-3.5px_0_rgba(124,45,18,0.36)]',
    hoverRing:
      'hover:border-[#F97316]/50 hover:shadow-[0_14px_30px_-10px_rgba(249,115,22,0.38)]',
    activeColor: 'text-[#C2410C]',
    pageBg:
      'bg-[radial-gradient(ellipse_at_8%_0%,rgba(251,146,60,0.28)_0%,transparent_50%),radial-gradient(ellipse_at_92%_8%,rgba(250,204,21,0.24)_0%,transparent_48%),radial-gradient(ellipse_at_50%_100%,rgba(249,115,22,0.14)_0%,transparent_55%),linear-gradient(180deg,#FFF3E6_0%,#FFF8F0_50%,#FBF3EB_100%)]',
    bannerGradient: 'bg-gradient-to-br from-[#F59E0B] via-[#EA580C] to-[#9A3412]',
    sidebarActive: 'bg-[#FFEDD5] text-[#C2410C] shadow-[inset_0_0_0_1px_rgba(194,65,12,0.16)]',
    orbColor: 'bg-[#FDE047]/40',
  },
  teachers: {
    icon: UserCheck,
    gradient:
      'bg-gradient-to-br from-[#C7D2FE] via-[#6366F1] to-[#3730A3] shadow-[0_10px_20px_-6px_rgba(79,70,229,0.58),0_4px_8px_-2px_rgba(55,48,163,0.34),inset_0_2px_1.5px_rgba(255,255,255,0.72),inset_0_-3.5px_0_rgba(49,46,129,0.38)]',
    hoverRing:
      'hover:border-[#4F46E5]/50 hover:shadow-[0_14px_30px_-10px_rgba(79,70,229,0.38)]',
    activeColor: 'text-[#4338CA]',
    pageBg:
      'bg-[radial-gradient(ellipse_at_8%_0%,rgba(129,140,248,0.28)_0%,transparent_50%),radial-gradient(ellipse_at_92%_8%,rgba(167,139,250,0.24)_0%,transparent_48%),radial-gradient(ellipse_at_50%_100%,rgba(99,102,241,0.15)_0%,transparent_55%),linear-gradient(180deg,#ECEEFF_0%,#F3F4FF_50%,#EEF0FB_100%)]',
    bannerGradient: 'bg-gradient-to-br from-[#6366F1] via-[#4F46E5] to-[#312E81]',
    sidebarActive: 'bg-[#E0E7FF] text-[#3730A3] shadow-[inset_0_0_0_1px_rgba(55,48,163,0.16)]',
    orbColor: 'bg-[#A5B4FC]/45',
  },
  'subject-teachers': {
    icon: GraduationCap,
    gradient:
      'bg-gradient-to-br from-[#E9D5FF] via-[#A855F7] to-[#6B21A8] shadow-[0_10px_20px_-6px_rgba(147,51,234,0.58),0_4px_8px_-2px_rgba(107,33,168,0.34),inset_0_2px_1.5px_rgba(255,255,255,0.72),inset_0_-3.5px_0_rgba(88,28,135,0.38)]',
    hoverRing:
      'hover:border-[#9333EA]/50 hover:shadow-[0_14px_30px_-10px_rgba(147,51,234,0.38)]',
    activeColor: 'text-[#7E22CE]',
    pageBg:
      'bg-[radial-gradient(ellipse_at_8%_0%,rgba(192,132,252,0.28)_0%,transparent_50%),radial-gradient(ellipse_at_92%_8%,rgba(232,121,249,0.22)_0%,transparent_48%),radial-gradient(ellipse_at_50%_100%,rgba(168,85,247,0.14)_0%,transparent_55%),linear-gradient(180deg,#F5ECFF_0%,#F9F4FF_50%,#F2ECF9_100%)]',
    bannerGradient: 'bg-gradient-to-br from-[#A855F7] via-[#7E22CE] to-[#4C1D95]',
    sidebarActive: 'bg-[#F3E8FF] text-[#6B21A8] shadow-[inset_0_0_0_1px_rgba(107,33,168,0.16)]',
    orbColor: 'bg-[#D8B4FE]/45',
  },
  settings: {
    icon: Settings,
    gradient:
      'bg-gradient-to-br from-[#E2E8F0] via-[#64748B] to-[#1E293B] shadow-[0_10px_20px_-6px_rgba(51,65,85,0.56),0_4px_8px_-2px_rgba(30,41,59,0.34),inset_0_2px_1.5px_rgba(255,255,255,0.75),inset_0_-3.5px_0_rgba(15,23,42,0.42)]',
    hoverRing:
      'hover:border-[#475569]/50 hover:shadow-[0_14px_30px_-10px_rgba(71,85,105,0.35)]',
    activeColor: 'text-[#334155]',
    pageBg:
      'bg-[radial-gradient(ellipse_at_8%_0%,rgba(148,163,184,0.28)_0%,transparent_50%),radial-gradient(ellipse_at_92%_8%,rgba(100,116,139,0.18)_0%,transparent_48%),radial-gradient(ellipse_at_50%_100%,rgba(56,189,248,0.12)_0%,transparent_55%),linear-gradient(180deg,#E9EEF3_0%,#F1F5F8_50%,#E9EEF2_100%)]',
    bannerGradient: 'bg-gradient-to-br from-[#475569] via-[#334155] to-[#0F172A]',
    sidebarActive: 'bg-[#E2E8F0] text-[#1E293B] shadow-[inset_0_0_0_1px_rgba(30,41,59,0.16)]',
    orbColor: 'bg-[#CBD5E1]/35',
  },
  attendance: {
    icon: CalendarCheck,
    gradient:
      'bg-gradient-to-br from-[#BBF7D0] via-[#22C55E] to-[#15803D] shadow-[0_10px_20px_-6px_rgba(22,163,74,0.58),0_4px_8px_-2px_rgba(21,128,61,0.34),inset_0_2px_1.5px_rgba(255,255,255,0.75),inset_0_-3.5px_0_rgba(20,83,45,0.36)]',
    hoverRing:
      'hover:border-[#16A34A]/50 hover:shadow-[0_14px_30px_-10px_rgba(22,163,74,0.38)]',
    activeColor: 'text-[#15803D]',
    pageBg:
      'bg-[radial-gradient(ellipse_at_8%_0%,rgba(74,222,128,0.28)_0%,transparent_50%),radial-gradient(ellipse_at_92%_8%,rgba(16,185,129,0.22)_0%,transparent_48%),radial-gradient(ellipse_at_50%_100%,rgba(34,197,94,0.14)_0%,transparent_55%),linear-gradient(180deg,#E8FBE9_0%,#F1FAF2_50%,#EAF6EC_100%)]',
    bannerGradient: 'bg-gradient-to-br from-[#22C55E] via-[#15803D] to-[#14532D]',
    sidebarActive: 'bg-[#DCFCE7] text-[#166534] shadow-[inset_0_0_0_1px_rgba(22,101,52,0.16)]',
    orbColor: 'bg-[#86EFAC]/45',
  },
  timetable: {
    icon: CalendarDays,
    gradient:
      'bg-gradient-to-br from-[#FECDD3] via-[#F43F5E] to-[#9F1239] shadow-[0_10px_20px_-6px_rgba(225,29,72,0.58),0_4px_8px_-2px_rgba(159,18,57,0.34),inset_0_2px_1.5px_rgba(255,255,255,0.74),inset_0_-3.5px_0_rgba(136,19,55,0.38)]',
    hoverRing:
      'hover:border-[#E11D48]/50 hover:shadow-[0_14px_30px_-10px_rgba(225,29,72,0.38)]',
    activeColor: 'text-[#BE123C]',
    pageBg:
      'bg-[radial-gradient(ellipse_at_8%_0%,rgba(251,113,133,0.28)_0%,transparent_50%),radial-gradient(ellipse_at_92%_8%,rgba(244,63,94,0.2)_0%,transparent_48%),radial-gradient(ellipse_at_50%_100%,rgba(251,146,60,0.12)_0%,transparent_55%),linear-gradient(180deg,#FFECEF_0%,#FFF4F5_50%,#FAEEF0_100%)]',
    bannerGradient: 'bg-gradient-to-br from-[#F43F5E] via-[#BE123C] to-[#881337]',
    sidebarActive: 'bg-[#FFE4E6] text-[#9F1239] shadow-[inset_0_0_0_1px_rgba(159,18,57,0.16)]',
    orbColor: 'bg-[#FDA4AF]/45',
  },
  exams: {
    icon: FilePenLine,
    gradient:
      'bg-gradient-to-br from-[#C4B5FD] via-[#7367EC] to-[#43339B] shadow-[0_10px_20px_-6px_rgba(108,92,231,0.58),0_4px_8px_-2px_rgba(67,51,155,0.34),inset_0_2px_1.5px_rgba(255,255,255,0.78),inset_0_-3.5px_0_rgba(52,38,125,0.4)]',
    hoverRing:
      'hover:border-[#6C5CE7]/55 hover:shadow-[0_14px_30px_-10px_rgba(108,92,231,0.4)]',
    activeColor: 'text-[#43339B]',
    pageBg:
      'bg-[radial-gradient(ellipse_at_8%_0%,rgba(131,119,238,0.2)_0%,transparent_50%),radial-gradient(ellipse_at_92%_8%,rgba(184,230,250,0.35)_0%,transparent_48%),linear-gradient(180deg,#FDF7DA_0%,#FAF4D4_100%)]',
    bannerGradient: 'bg-gradient-to-br from-[#7367EC] via-[#8377EE] to-[#9E94F5]',
    sidebarActive: 'bg-[#EFEAFE] text-[#43339B] shadow-[inset_0_0_0_1px_rgba(108,92,231,0.2)]',
    orbColor: 'bg-[#C4B5FD]/45',
  },
  results: {
    icon: Award,
    gradient:
      'bg-gradient-to-br from-[#FEF3C7] via-[#F59E0B] to-[#92400E] shadow-[0_10px_20px_-6px_rgba(217,119,6,0.58),0_4px_8px_-2px_rgba(146,64,14,0.34),inset_0_2px_1.5px_rgba(255,255,255,0.78),inset_0_-3.5px_0_rgba(120,53,15,0.38)]',
    hoverRing:
      'hover:border-[#D97706]/50 hover:shadow-[0_14px_30px_-10px_rgba(217,119,6,0.38)]',
    activeColor: 'text-[#B45309]',
    pageBg:
      'bg-[radial-gradient(ellipse_at_8%_0%,rgba(251,191,36,0.22)_0%,transparent_50%),radial-gradient(ellipse_at_92%_8%,rgba(184,230,250,0.35)_0%,transparent_48%),linear-gradient(180deg,#FDF7DA_0%,#FAF4D4_100%)]',
    bannerGradient: 'bg-gradient-to-br from-[#7367EC] via-[#8377EE] to-[#9E94F5]',
    sidebarActive: 'bg-[#FEF3C7] text-[#92400E] shadow-[inset_0_0_0_1px_rgba(146,64,14,0.16)]',
    orbColor: 'bg-[#FDE68A]/48',
  },
  'results-analysis': {
    icon: BarChart3,
    gradient:
      'bg-gradient-to-br from-[#BAE6FD] via-[#2E73E8] to-[#1E3A8A] shadow-[0_10px_20px_-6px_rgba(46,115,232,0.58),0_4px_8px_-2px_rgba(30,58,138,0.34),inset_0_2px_1.5px_rgba(255,255,255,0.78),inset_0_-3.5px_0_rgba(23,37,84,0.4)]',
    hoverRing:
      'hover:border-[#2E73E8]/55 hover:shadow-[0_14px_30px_-10px_rgba(46,115,232,0.4)]',
    activeColor: 'text-[#1D4ED8]',
    pageBg:
      'bg-[radial-gradient(ellipse_at_8%_0%,rgba(184,230,250,0.38)_0%,transparent_50%),radial-gradient(ellipse_at_92%_8%,rgba(131,119,238,0.2)_0%,transparent_48%),linear-gradient(180deg,#FDF7DA_0%,#FAF4D4_100%)]',
    bannerGradient: 'bg-gradient-to-br from-[#7367EC] via-[#8377EE] to-[#9E94F5]',
    sidebarActive: 'bg-[#E3F5FC] text-[#1D4ED8] shadow-[inset_0_0_0_1px_rgba(46,115,232,0.2)]',
    orbColor: 'bg-[#B8E6FA]/50',
  },
  'report-cards': {
    icon: FileText,
    gradient:
      'bg-gradient-to-br from-[#BAE6FD] via-[#0EA5E9] to-[#075985] shadow-[0_10px_20px_-6px_rgba(2,132,199,0.58),0_4px_8px_-2px_rgba(7,89,133,0.34),inset_0_2px_1.5px_rgba(255,255,255,0.74),inset_0_-3.5px_0_rgba(12,74,110,0.38)]',
    hoverRing:
      'hover:border-[#0284C7]/50 hover:shadow-[0_14px_30px_-10px_rgba(2,132,199,0.38)]',
    activeColor: 'text-[#0369A1]',
    pageBg:
      'bg-[radial-gradient(ellipse_at_8%_0%,rgba(56,189,248,0.28)_0%,transparent_50%),radial-gradient(ellipse_at_92%_8%,rgba(14,165,233,0.2)_0%,transparent_48%),radial-gradient(ellipse_at_50%_100%,rgba(6,182,212,0.14)_0%,transparent_55%),linear-gradient(180deg,#E6F6FE_0%,#F0F9FF_50%,#E8F4FA_100%)]',
    bannerGradient: 'bg-gradient-to-br from-[#0EA5E9] via-[#0284C7] to-[#0C4A6E]',
    sidebarActive: 'bg-[#E0F2FE] text-[#075985] shadow-[inset_0_0_0_1px_rgba(7,89,133,0.16)]',
    orbColor: 'bg-[#7DD3FC]/45',
  },
  certificates: {
    icon: Trophy,
    gradient:
      'bg-gradient-to-br from-[#FEF9C3] via-[#D97706] to-[#7F1D1D] shadow-[0_10px_22px_-6px_rgba(180,83,9,0.62),0_4px_10px_-2px_rgba(127,29,29,0.38),inset_0_2px_1.5px_rgba(255,255,255,0.82),inset_0_-3.5px_0_rgba(100,20,20,0.42)]',
    hoverRing:
      'hover:border-[#B45309]/55 hover:shadow-[0_14px_30px_-10px_rgba(180,83,9,0.42)]',
    activeColor: 'text-[#92400E]',
    pageBg:
      'bg-[radial-gradient(ellipse_at_8%_0%,rgba(251,191,36,0.28)_0%,transparent_48%),radial-gradient(ellipse_at_92%_6%,rgba(190,18,60,0.14)_0%,transparent_46%),radial-gradient(ellipse_at_50%_100%,rgba(217,119,6,0.12)_0%,transparent_55%),linear-gradient(180deg,#FDF8EC_0%,#FAF6EE_52%,#F6F1E6_100%)]',
    bannerGradient: 'bg-gradient-to-br from-[#B45309] via-[#92400E] to-[#7F1D1D]',
    sidebarActive: 'bg-[#FEF3C7] text-[#78350F] shadow-[inset_0_0_0_1px_rgba(146,64,14,0.2)]',
    orbColor: 'bg-[#FDE68A]/50',
  },
  'exam-timetable': {
    icon: CalendarClock,
    gradient:
      'bg-gradient-to-br from-[#A5F3FC] via-[#4F46E5] to-[#1E1B4B] shadow-[0_10px_22px_-6px_rgba(67,56,202,0.6),0_4px_10px_-2px_rgba(30,27,75,0.36),inset_0_2px_1.5px_rgba(255,255,255,0.8),inset_0_-3.5px_0_rgba(30,27,75,0.42)]',
    hoverRing:
      'hover:border-[#4F46E5]/55 hover:shadow-[0_14px_30px_-10px_rgba(67,56,202,0.4)]',
    activeColor: 'text-[#4338CA]',
    pageBg:
      'bg-[radial-gradient(ellipse_at_8%_0%,rgba(99,102,241,0.22)_0%,transparent_48%),radial-gradient(ellipse_at_92%_6%,rgba(14,165,233,0.18)_0%,transparent_46%),radial-gradient(ellipse_at_50%_100%,rgba(129,140,248,0.12)_0%,transparent_55%),linear-gradient(180deg,#EEF2FF_0%,#F4F6FC_52%,#EDF1FA_100%)]',
    bannerGradient: 'bg-gradient-to-br from-[#0EA5E9] via-[#4F46E5] to-[#1E1B4B]',
    sidebarActive: 'bg-[#E0E7FF] text-[#3730A3] shadow-[inset_0_0_0_1px_rgba(67,56,202,0.2)]',
    orbColor: 'bg-[#A5F3FC]/45',
  },
  'parent-sms': {
    icon: MessageSquare,
    gradient:
      'bg-gradient-to-br from-[#A7F3D0] via-[#10B981] to-[#14532D] shadow-[0_10px_20px_-6px_rgba(5,150,105,0.58),0_4px_8px_-2px_rgba(20,83,45,0.34),inset_0_2px_1.5px_rgba(255,255,255,0.75),inset_0_-3.5px_0_rgba(6,78,59,0.38)]',
    hoverRing:
      'hover:border-[#16A34A]/50 hover:shadow-[0_14px_30px_-10px_rgba(22,163,74,0.38)]',
    activeColor: 'text-[#15803D]',
    pageBg:
      'bg-[radial-gradient(ellipse_at_8%_0%,rgba(52,211,153,0.28)_0%,transparent_50%),radial-gradient(ellipse_at_92%_8%,rgba(74,222,128,0.22)_0%,transparent_48%),radial-gradient(ellipse_at_50%_100%,rgba(20,184,166,0.14)_0%,transparent_55%),linear-gradient(180deg,#E6FBF2_0%,#F0FBF6_50%,#E9F7F1_100%)]',
    bannerGradient: 'bg-gradient-to-br from-[#10B981] via-[#059669] to-[#064E3B]',
    sidebarActive: 'bg-[#D1FAE5] text-[#065F46] shadow-[inset_0_0_0_1px_rgba(6,95,70,0.16)]',
    orbColor: 'bg-[#6EE7B7]/45',
  },
  'head-portal': {
    icon: Landmark,
    gradient:
      'bg-gradient-to-br from-[#93C5FD] via-[#2563EB] to-[#172554] shadow-[0_10px_20px_-6px_rgba(30,58,138,0.62),0_4px_8px_-2px_rgba(23,37,84,0.36),inset_0_2px_1.5px_rgba(255,255,255,0.72),inset_0_-3.5px_0_rgba(15,23,42,0.42)]',
    hoverRing:
      'hover:border-[#1E3A8A]/50 hover:shadow-[0_14px_30px_-10px_rgba(30,58,138,0.4)]',
    activeColor: 'text-[#1E3A8A]',
    pageBg:
      'bg-[radial-gradient(ellipse_at_8%_0%,rgba(59,130,246,0.28)_0%,transparent_50%),radial-gradient(ellipse_at_92%_8%,rgba(30,64,175,0.2)_0%,transparent_48%),radial-gradient(ellipse_at_50%_100%,rgba(14,165,233,0.14)_0%,transparent_55%),linear-gradient(180deg,#E7EEFA_0%,#EFF3FA_50%,#E9EEF8_100%)]',
    bannerGradient: 'bg-gradient-to-br from-[#2563EB] via-[#1E3A8A] to-[#0F172A]',
    sidebarActive: 'bg-[#DBEAFE] text-[#1E3A8A] shadow-[inset_0_0_0_1px_rgba(30,58,138,0.18)]',
    orbColor: 'bg-[#60A5FA]/40',
  },
  'academic-portal': {
    icon: BookOpenCheck,
    gradient:
      'bg-gradient-to-br from-[#F5D0FE] via-[#C026D3] to-[#701A75] shadow-[0_10px_20px_-6px_rgba(162,28,175,0.58),0_4px_8px_-2px_rgba(112,26,117,0.34),inset_0_2px_1.5px_rgba(255,255,255,0.74),inset_0_-3.5px_0_rgba(74,4,78,0.38)]',
    hoverRing:
      'hover:border-[#A21CAF]/50 hover:shadow-[0_14px_30px_-10px_rgba(162,28,175,0.38)]',
    activeColor: 'text-[#86198F]',
    pageBg:
      'bg-[radial-gradient(ellipse_at_8%_0%,rgba(232,121,249,0.28)_0%,transparent_50%),radial-gradient(ellipse_at_92%_8%,rgba(192,38,211,0.2)_0%,transparent_48%),radial-gradient(ellipse_at_50%_100%,rgba(168,85,247,0.15)_0%,transparent_55%),linear-gradient(180deg,#FAEAFE_0%,#FDF2FF_50%,#F6ECF9_100%)]',
    bannerGradient: 'bg-gradient-to-br from-[#D946EF] via-[#A21CAF] to-[#581C87]',
    sidebarActive: 'bg-[#FAE8FF] text-[#86198F] shadow-[inset_0_0_0_1px_rgba(134,25,143,0.16)]',
    orbColor: 'bg-[#F0ABFC]/45',
  },
  'exam-budget': {
    icon: Wallet,
    gradient:
      'bg-gradient-to-br from-[#A7F3D0] via-[#10B981] to-[#065F46] shadow-[0_10px_20px_-6px_rgba(5,150,105,0.58),0_4px_8px_-2px_rgba(6,95,70,0.34),inset_0_2px_1.5px_rgba(255,255,255,0.75),inset_0_-3.5px_0_rgba(6,78,59,0.38)]',
    hoverRing:
      'hover:border-[#059669]/50 hover:shadow-[0_14px_30px_-10px_rgba(5,150,105,0.38)]',
    activeColor: 'text-[#047857]',
    pageBg:
      'bg-[radial-gradient(ellipse_at_8%_0%,rgba(52,211,153,0.28)_0%,transparent_50%),radial-gradient(ellipse_at_92%_8%,rgba(16,185,129,0.2)_0%,transparent_48%),radial-gradient(ellipse_at_50%_100%,rgba(250,204,21,0.12)_0%,transparent_55%),linear-gradient(180deg,#E5FAF2_0%,#EFFBF6_50%,#E8F6F0_100%)]',
    bannerGradient: 'bg-gradient-to-br from-[#10B981] via-[#047857] to-[#064E3B]',
    sidebarActive: 'bg-[#D1FAE5] text-[#065F46] shadow-[inset_0_0_0_1px_rgba(6,95,70,0.16)]',
    orbColor: 'bg-[#6EE7B7]/45',
  },
  'exam-payments': {
    icon: CreditCard,
    gradient:
      'bg-gradient-to-br from-[#FED7AA] via-[#F97316] to-[#9A3412] shadow-[0_10px_20px_-6px_rgba(234,88,12,0.58),0_4px_8px_-2px_rgba(154,52,18,0.34),inset_0_2px_1.5px_rgba(255,255,255,0.76),inset_0_-3.5px_0_rgba(124,45,18,0.38)]',
    hoverRing:
      'hover:border-[#EA580C]/50 hover:shadow-[0_14px_30px_-10px_rgba(234,88,12,0.38)]',
    activeColor: 'text-[#C2410C]',
    pageBg:
      'bg-[radial-gradient(ellipse_at_8%_0%,rgba(251,146,60,0.28)_0%,transparent_50%),radial-gradient(ellipse_at_92%_8%,rgba(245,158,11,0.2)_0%,transparent_48%),radial-gradient(ellipse_at_50%_100%,rgba(239,68,68,0.12)_0%,transparent_55%),linear-gradient(180deg,#FFF1E6_0%,#FFF7F0_50%,#F9F0E8_100%)]',
    bannerGradient: 'bg-gradient-to-br from-[#F97316] via-[#C2410C] to-[#7C2D12]',
    sidebarActive: 'bg-[#FFEDD5] text-[#9A3412] shadow-[inset_0_0_0_1px_rgba(154,52,18,0.16)]',
    orbColor: 'bg-[#FDBA74]/45',
  },
  'budget-letters': {
    icon: Mail,
    gradient:
      'bg-gradient-to-br from-[#BAE6FD] via-[#007AFF] to-[#003E9C] shadow-[0_10px_20px_-6px_rgba(0,122,255,0.58),0_4px_8px_-2px_rgba(0,62,156,0.34),inset_0_2px_1.5px_rgba(255,255,255,0.75),inset_0_-3.5px_0_rgba(0,48,135,0.38)]',
    hoverRing:
      'hover:border-[#007AFF]/50 hover:shadow-[0_14px_30px_-10px_rgba(0,122,255,0.38)]',
    activeColor: 'text-[#0062E3]',
    pageBg:
      'bg-[radial-gradient(ellipse_at_8%_0%,rgba(56,189,248,0.28)_0%,transparent_50%),radial-gradient(ellipse_at_92%_8%,rgba(0,122,255,0.2)_0%,transparent_48%),radial-gradient(ellipse_at_50%_100%,rgba(99,102,241,0.14)_0%,transparent_55%),linear-gradient(180deg,#E8F3FF_0%,#F1F7FF_50%,#E9F1FA_100%)]',
    bannerGradient: 'bg-gradient-to-br from-[#007AFF] via-[#0055CC] to-[#1E3A8A]',
    sidebarActive: 'bg-[#E0F2FE] text-[#0051CC] shadow-[inset_0_0_0_1px_rgba(0,81,204,0.16)]',
    orbColor: 'bg-[#7DD3FC]/45',
  },
  'duty-letters': {
    icon: FileSignature,
    gradient:
      'bg-gradient-to-br from-[#FECACA] via-[#EF4444] to-[#991B1B] shadow-[0_10px_20px_-6px_rgba(220,38,38,0.58),0_4px_8px_-2px_rgba(153,27,27,0.34),inset_0_2px_1.5px_rgba(255,255,255,0.74),inset_0_-3.5px_0_rgba(127,29,29,0.4)]',
    hoverRing:
      'hover:border-[#DC2626]/50 hover:shadow-[0_14px_30px_-10px_rgba(220,38,38,0.38)]',
    activeColor: 'text-[#B91C1C]',
    pageBg:
      'bg-[radial-gradient(ellipse_at_8%_0%,rgba(248,113,113,0.28)_0%,transparent_50%),radial-gradient(ellipse_at_92%_8%,rgba(239,68,68,0.18)_0%,transparent_48%),radial-gradient(ellipse_at_50%_100%,rgba(244,63,94,0.12)_0%,transparent_55%),linear-gradient(180deg,#FFECEC_0%,#FFF4F4_50%,#F9EDED_100%)]',
    bannerGradient: 'bg-gradient-to-br from-[#EF4444] via-[#B91C1C] to-[#7F1D1D]',
    sidebarActive: 'bg-[#FEE2E2] text-[#991B1B] shadow-[inset_0_0_0_1px_rgba(153,27,27,0.16)]',
    orbColor: 'bg-[#FCA5A5]/45',
  },
};

export const EXTRA_ICON_GRADIENTS = {
  classes:
    'bg-gradient-to-br from-[#A5F3FC] via-[#06B6D4] to-[#155E75] shadow-[0_10px_20px_-6px_rgba(8,145,178,0.58),0_4px_8px_-2px_rgba(21,94,117,0.34),inset_0_2px_1.5px_rgba(255,255,255,0.74),inset_0_-3.5px_0_rgba(22,78,99,0.38)]',
  dutyRoster:
    'bg-gradient-to-br from-[#FECDD3] via-[#E11D48] to-[#881337] shadow-[0_10px_20px_-6px_rgba(190,18,60,0.58),0_4px_8px_-2px_rgba(136,19,55,0.34),inset_0_2px_1.5px_rgba(255,255,255,0.74),inset_0_-3.5px_0_rgba(136,19,55,0.4)]',
  iosShare:
    'bg-gradient-to-br from-[#7DD3FC] via-[#0EA5E9] to-[#0051CC] shadow-[0_10px_20px_-6px_rgba(0,112,243,0.58),0_4px_8px_-2px_rgba(0,81,204,0.34),inset_0_2px_1.5px_rgba(255,255,255,0.72),inset_0_-3.5px_0_rgba(0,48,135,0.34)]',
  iosAdd:
    'bg-gradient-to-br from-[#BFDBFE] via-[#2563EB] to-[#1E3A8A] shadow-[0_10px_20px_-6px_rgba(37,99,235,0.58),0_4px_8px_-2px_rgba(30,58,138,0.34),inset_0_2px_1.5px_rgba(255,255,255,0.74),inset_0_-3.5px_0_rgba(23,37,84,0.38)]',
};

/**
 * Responsive sizes: normal/compact on mobile phones, noticeably larger & bolder on desktop/computer.
 */
export type BadgeSize = 'sm' | 'md' | 'lg' | 'nav' | 'kpi' | 'tile' | 'header';

const SIZE_CLASSES: Record<BadgeSize, { box: string; icon: string; badgeOffset: string }> = {
  sm: {
    box: 'w-7 h-7 rounded-[9px]',
    icon: 'w-[15px] h-[15px]',
    badgeOffset: '-top-1 -right-1',
  },
  md: {
    box: 'w-9 h-9 md:w-11 md:h-11 rounded-[11px] md:rounded-[14px]',
    icon: 'w-[18px] h-[18px] md:w-[22px] md:h-[22px]',
    badgeOffset: '-top-1.5 -right-1.5',
  },
  lg: {
    box: 'w-12 h-12 md:w-16 md:h-16 rounded-[15px] md:rounded-[20px]',
    icon: 'w-[24px] h-[24px] md:w-[32px] md:h-[32px]',
    badgeOffset: '-top-1.5 -right-1.5 md:-top-2 md:-right-2',
  },
  nav: {
    box: 'w-7 h-7 md:w-9 md:h-9 rounded-[9px] md:rounded-[12px]',
    icon: 'w-[15px] h-[15px] md:w-[19px] md:h-[19px]',
    badgeOffset: '-top-1 -right-1',
  },
  kpi: {
    box: 'w-10 h-10 md:w-12 md:h-12 lg:w-14 lg:h-14 rounded-[12px] md:rounded-[15px] lg:rounded-[17px]',
    icon: 'w-[20px] h-[20px] md:w-[24px] md:h-[24px] lg:w-[28px] lg:h-[28px]',
    badgeOffset: '-top-1.5 -right-1.5',
  },
  tile: {
    box: 'w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 lg:w-[76px] lg:h-[76px] rounded-[14px] sm:rounded-[16px] md:rounded-[19px] lg:rounded-[22px]',
    icon: 'w-[24px] h-[24px] sm:w-[27px] sm:h-[27px] md:w-[32px] md:h-[32px] lg:w-[37px] lg:h-[37px]',
    badgeOffset: '-top-1.5 -right-1.5 md:-top-2 md:-right-2',
  },
  header: {
    box: 'w-8 h-8 md:w-9 md:h-9 rounded-[10px] md:rounded-[12px]',
    icon: 'w-[16px] h-[16px] md:w-[19px] md:h-[19px]',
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
 * Renders a vibrant, molded 3D glass/acrylic squircle icon with:
 * - Curved upper dome specular reflection
 * - Soft lower caustic bounce glow
 * - Extruded 3D bottom lip & crisp inner rim
 * - Embossed white symbol floating inside
 * - Optional iOS 3D notification count badge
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
        className={`icon-3d-badge relative overflow-hidden inline-flex items-center justify-center text-white ring-1 ring-inset ring-white/40 ${dims.box} ${gradient}`}
      >
        {/* Curved glossy top dome reflection */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-[14%] -inset-x-[18%] h-[62%] rounded-b-[100%] bg-gradient-to-b from-white/55 via-white/22 to-transparent"
        />
        {/* Diagonal studio rim light */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-black/20"
        />
        {/* Bottom inner caustic bounce glow */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1 bottom-[3px] h-[24%] rounded-full bg-gradient-to-t from-white/30 to-transparent"
        />
        {/* Crisp embossed 3D glyph */}
        <Icon
          className={`icon-3d-glyph relative z-10 ${dims.icon}`}
          strokeWidth={2.25}
        />
      </span>
      {showCount && (
        <span
          className={`absolute z-20 min-w-[18px] h-[18px] md:min-w-[22px] md:h-[22px] px-1 md:px-1.5 rounded-full bg-gradient-to-b from-[#FF5E57] to-[#D70015] text-white text-[10px] md:text-[11px] font-bold leading-none flex items-center justify-center ring-2 ring-white shadow-[0_3px_8px_rgba(215,0,21,0.48),inset_0_1px_0_rgba(255,255,255,0.45)] tabular-nums ${dims.badgeOffset}`}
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
