import React from 'react';
import {
  NATIONAL_EMBLEM_URL,
  resolveSchoolLogoSrc,
} from '../lib/imageUtils';
import {
  formatDateReadable,
  statusCodeChar,
  type AttendanceReportData,
} from '../lib/attendanceReport';
import { PrintHeader } from './PrintHeader';
import type {
  AttendanceStatus,
  Language,
  SchoolProfile,
} from '../types/models';

interface AttendanceReportViewProps {
  data: AttendanceReportData;
  profile: SchoolProfile | null;
  schoolLevelLabel: string;
  termLabel: string;
  classLabel: string;
  attendanceTypeLabel: string;
  language: Language;
  includeCoverPage: boolean;
  preparedByName?: string;
}

function statusBadgeStyle(status: AttendanceStatus | undefined): string {
  switch (status) {
    case 'PRESENT':
      return 'bg-[#DCFCE7] text-[#166534] font-bold';
    case 'EXCUSED':
      return 'bg-[#E0F2FE] text-[#075985] font-bold';
    case 'LATE':
      return 'bg-[#FEF3C7] text-[#92400E] font-bold';
    case 'ABSENT':
      return 'bg-[#FEE2E2] text-[#991B1B] font-bold';
    default:
      return 'text-[#94A3B8]';
  }
}

function statusWord(status: AttendanceStatus | undefined, language: Language): string {
  if (!status) return '—';
  const mapSW: Record<AttendanceStatus, string> = {
    PRESENT: 'Yupo',
    EXCUSED: 'Ruhusa',
    LATE: 'Kachelewa',
    ABSENT: 'Hayupo',
  };
  const mapEN: Record<AttendanceStatus, string> = {
    PRESENT: 'Present',
    EXCUSED: 'Excused',
    LATE: 'Late',
    ABSENT: 'Absent',
  };
  return language === 'SW' ? mapSW[status] : mapEN[status];
}

/**
 * Luminous, publication-grade A4 Portrait cover page for Monthly Attendance PDFs.
 * Uses crisp inline SVGs for geometric daylight ribbons, concentric watermark rings,
 * attendance donut gauge, weekly bar chart, and national flag divider so PDF exports
 * render with razor-sharp vector clarity.
 */
const MonthlyAttendanceCoverPage: React.FC<{
  data: AttendanceReportData;
  profile: SchoolProfile | null;
  schoolLevelLabel: string;
  termLabel: string;
  classLabel: string;
  attendanceTypeLabel: string;
  language: Language;
  preparedByName?: string;
}> = ({
  data,
  profile,
  schoolLevelLabel,
  termLabel,
  classLabel,
  attendanceTypeLabel,
  language,
  preparedByName,
}) => {
  const isSw = language === 'SW';
  const logoSrc = resolveSchoolLogoSrc(profile?.schoolLogoBase64);
  const schoolName = (profile?.schoolName || 'EMA SCHOOL').toUpperCase();
  const todayIso = new Date().toISOString().slice(0, 10);
  const issuedDate = formatDateReadable(todayIso, language);

  // Donut gauge geometry
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(100, data.overallRate));
  const strokeOffset = circumference - (pct / 100) * circumference;

  const totalSess = data.totalSessionsCount || 1;
  const pPct = data.totalSessionsCount ? Math.round((data.presentTotal / totalSess) * 100) : 0;
  const ePct = data.totalSessionsCount ? Math.round((data.excusedTotal / totalSess) * 100) : 0;
  const lPct = data.totalSessionsCount ? Math.round((data.lateTotal / totalSess) * 100) : 0;
  const aPct = data.totalSessionsCount
    ? Math.max(0, 100 - pPct - ePct - lPct)
    : 0;

  const weekCount = Math.max(1, data.weeklyTrend.length);

  return (
    <section
      className="att-cover-page relative bg-white overflow-hidden border border-[#CBD5E1] rounded-2xl shadow-[0_24px_60px_-24px_rgba(11,37,69,0.22)] mx-auto max-w-[210mm] flex flex-col justify-between"
      style={{ minHeight: '296mm' }}
    >
      {/* Luminous Architectural Backdrop Artwork (Inline Vector SVG — Prints Razor Sharp) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 794 1123"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full"
      >
        <defs>
          <linearGradient id="covCanvas" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F0FDFA" />
            <stop offset="32%" stopColor="#FFFFFF" />
            <stop offset="68%" stopColor="#F8FCFF" />
            <stop offset="100%" stopColor="#FFFBEB" />
          </linearGradient>
          <linearGradient id="covRibbonMain" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="38%" stopColor="#0EA5E9" />
            <stop offset="72%" stopColor="#0F4C5C" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
          <linearGradient id="covRibbonSoft" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.16" />
            <stop offset="55%" stopColor="#0EA5E9" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#FACC15" stopOpacity="0.14" />
          </linearGradient>
          <radialGradient id="covSunGlow" cx="84%" cy="14%" r="44%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.22" />
            <stop offset="52%" stopColor="#34D399" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="covWarmGlow" cx="12%" cy="86%" r="42%">
            <stop offset="0%" stopColor="#FCD34D" stopOpacity="0.22" />
            <stop offset="55%" stopColor="#10B981" stopOpacity="0.07" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
          <pattern id="covDots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.1" fill="#0EA5E9" fillOpacity="0.14" />
          </pattern>
        </defs>

        <rect width="794" height="1123" fill="url(#covCanvas)" />
        <rect width="794" height="1123" fill="url(#covSunGlow)" />
        <rect width="794" height="1123" fill="url(#covWarmGlow)" />
        <rect x="0" y="130" width="794" height="360" fill="url(#covDots)" />

        {/* Sweeping top diagonal daylight prisms */}
        <path d="M0,0 L794,0 L794,165 C620,120 430,210 0,140 Z" fill="url(#covRibbonSoft)" />
        <path d="M0,0 L794,0 L794,20 L0,20 Z" fill="url(#covRibbonMain)" />
        <path d="M0,20 L540,20 C420,42 220,48 0,34 Z" fill="#FACC15" fillOpacity="0.55" />

        {/* Delicate editorial concentric rings behind hero */}
        <circle cx="397" cy="410" r="185" fill="none" stroke="#0EA5E9" strokeOpacity="0.14" strokeWidth="1.2" />
        <circle cx="397" cy="410" r="235" fill="none" stroke="#10B981" strokeOpacity="0.12" strokeWidth="1" strokeDasharray="6 6" />
        <circle cx="397" cy="410" r="290" fill="none" stroke="#F59E0B" strokeOpacity="0.10" strokeWidth="1" />

        {/* Clean fine inner frame */}
        <rect x="26" y="34" width="742" height="1052" rx="18" fill="none" stroke="#0F4C5C" strokeOpacity="0.15" strokeWidth="1.2" />
      </svg>

      {/* Top Content Area */}
      <div className="relative z-10 px-8 sm:px-12 pt-11 pb-4 flex flex-col gap-6">
        {/* Official Dual-Logo Header */}
        <div className="flex items-center justify-between gap-4 pb-5 border-b-2 border-[#0F4C5C]/15">
          <div className="w-[74px] h-[74px] sm:w-[86px] sm:h-[86px] rounded-2xl bg-white border-2 border-[#10B981]/35 p-2 shadow-[0_10px_24px_-12px_rgba(16,185,129,0.45)] flex items-center justify-center shrink-0">
            <img
              src={NATIONAL_EMBLEM_URL}
              alt={isSw ? 'Nembo ya Taifa' : 'Tanzania National Emblem'}
              loading="eager"
              decoding="sync"
              className="w-full h-full object-contain"
            />
          </div>

          <div className="flex-1 min-w-0 text-center">
            <div className="text-[10px] sm:text-[11px] font-bold tracking-[0.22em] text-[#059669] uppercase">
              {isSw
                ? 'OFISI YA RAIS · TAMISEMI'
                : "PRESIDENT'S OFFICE · PO-RALG"}
            </div>
            <div className="mt-1 text-lg sm:text-[22px] font-extrabold text-[#0B2545] tracking-tight leading-tight">
              {schoolName}
            </div>
            <div className="mt-1 text-[11px] font-medium text-[#475569] tracking-wide">
              {[schoolLevelLabel, profile?.region || '', termLabel]
                .filter(Boolean)
                .join('  ·  ')}
            </div>
          </div>

          <div className="w-[74px] h-[74px] sm:w-[86px] sm:h-[86px] rounded-2xl bg-white border-2 border-[#0EA5E9]/35 p-2 shadow-[0_10px_24px_-12px_rgba(14,165,233,0.45)] flex items-center justify-center shrink-0">
            <img
              src={logoSrc}
              alt={schoolName}
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="sync"
              className="w-full h-full object-contain rounded-lg"
            />
          </div>
        </div>

        {/* Centerpiece Hero Title Block */}
        <div className="text-center pt-4 pb-3 space-y-3">
          <div className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.28em] text-[#0284C7]">
            <span className="inline-block w-8 h-[2px] bg-[#10B981] rounded-full" />
            <span>
              {isSw
                ? 'TAARIFA RASMI YA MAHUDHURIO'
                : 'OFFICIAL ATTENDANCE REGISTER'}
            </span>
            <span className="inline-block w-8 h-[2px] bg-[#F59E0B] rounded-full" />
          </div>

          <h1 className="text-4xl sm:text-[54px] font-black tracking-tight text-[#0B2545] uppercase leading-none">
            {data.periodTitle}
          </h1>

          {/* Crisp SVG gradient accent rule */}
          <div className="flex justify-center pt-1">
            <svg viewBox="0 0 260 8" className="w-56 h-2" aria-hidden="true">
              <defs>
                <linearGradient id="covTitleRule" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#10B981" />
                  <stop offset="50%" stopColor="#0EA5E9" />
                  <stop offset="100%" stopColor="#F59E0B" />
                </linearGradient>
              </defs>
              <rect x="0" y="1" width="260" height="6" rx="3" fill="url(#covTitleRule)" />
            </svg>
          </div>

          {/* Crisp metadata readout line (zero pill bloat) */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs sm:text-sm text-[#334155]">
            <span>
              <span className="text-[#64748B] font-medium">
                {isSw ? 'Darasa:' : 'Class:'}{' '}
              </span>
              <strong className="text-[#0B2545] font-extrabold">{classLabel}</strong>
            </span>
            <span aria-hidden="true" className="text-[#CBD5E1]">|</span>
            <span>
              <span className="text-[#64748B] font-medium">
                {isSw ? 'Aina:' : 'Type:'}{' '}
              </span>
              <strong className="text-[#0F4C5C] font-bold">{attendanceTypeLabel}</strong>
            </span>
            <span aria-hidden="true" className="text-[#CBD5E1]">|</span>
            <span className="font-mono text-xs text-[#475569]">
              {data.startKey} → {data.endKey}
            </span>
          </div>
        </div>

        {/* Hero KPI Showcase: Donut Attendance Gauge + 3 Bright Stat Cards */}
        <div className="grid grid-cols-12 gap-4 items-stretch pt-2">
          {/* Left Featured Gauge Card */}
          <div className="col-span-12 sm:col-span-5 rounded-2xl bg-white/95 border border-[#0EA5E9]/25 p-5 shadow-[0_12px_28px_-16px_rgba(14,165,233,0.35)] flex flex-col items-center justify-center text-center">
            <svg viewBox="0 0 112 112" className="w-28 h-28" aria-hidden="true">
              <defs>
                <linearGradient id="covDonutGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#10B981" />
                  <stop offset="55%" stopColor="#0EA5E9" />
                  <stop offset="100%" stopColor="#0F4C5C" />
                </linearGradient>
              </defs>
              <circle
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="10"
              />
              <circle
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke="url(#covDonutGrad)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                transform="rotate(-90 56 56)"
              />
              <text
                x="56"
                y="54"
                textAnchor="middle"
                className="font-mono font-black fill-[#0B2545]"
                style={{ fontSize: '23px' }}
              >
                {data.totalSessionsCount > 0 ? `${pct}%` : '—'}
              </text>
              <text
                x="56"
                y="70"
                textAnchor="middle"
                className="font-sans font-semibold fill-[#64748B]"
                style={{ fontSize: '8px', letterSpacing: '0.08em' }}
              >
                {isSw ? 'WASTANI' : 'AVERAGE'}
              </text>
            </svg>
            <div className="mt-2 text-xs font-bold uppercase tracking-wider text-[#0F4C5C]">
              {isSw ? 'Ufanisi wa Mahudhurio' : 'Attendance Rate'}
            </div>
            <div className="mt-1 text-[11px] text-[#475569] font-mono tabular-nums">
              {isSw ? 'Wav' : 'M'}: <strong>{data.boysRate}%</strong> ·{' '}
              {isSw ? 'Was' : 'F'}: <strong>{data.girlsRate}%</strong>
            </div>
          </div>

          {/* Right 2x2 Bright Executive Metric Grid */}
          <div className="col-span-12 sm:col-span-7 grid grid-cols-2 gap-3.5">
            <div className="rounded-2xl bg-white/95 border border-[#E2E8F0] border-t-4 border-t-[#0EA5E9] p-4 shadow-[0_8px_20px_-14px_rgba(15,23,42,0.18)] flex flex-col justify-between">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                {isSw ? 'Jumla ya Wanafunzi' : 'Total Students'}
              </div>
              <div className="mt-2 text-3xl font-black font-mono tabular-nums text-[#0B2545]">
                {data.totalStudents}
              </div>
              <div className="mt-1 text-[11px] text-[#475569] font-mono tabular-nums">
                {isSw ? 'Wav' : 'M'}: {data.boysCount} · {isSw ? 'Was' : 'F'}: {data.girlsCount}
              </div>
            </div>

            <div className="rounded-2xl bg-white/95 border border-[#E2E8F0] border-t-4 border-t-[#10B981] p-4 shadow-[0_8px_20px_-14px_rgba(15,23,42,0.18)] flex flex-col justify-between">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                {isSw ? 'Siku Zilizorekodiwa' : 'Recorded Days'}
              </div>
              <div className="mt-2 text-3xl font-black font-mono tabular-nums text-[#059669]">
                {data.recordedDaysCount}
              </div>
              <div className="mt-1 text-[11px] text-[#475569] font-mono tabular-nums">
                {data.matchingRecords.length}{' '}
                {isSw ? 'vikao vya mahudhurio' : 'rollcall sessions'}
              </div>
            </div>

            <div className="rounded-2xl bg-white/95 border border-[#E2E8F0] border-t-4 border-t-[#F59E0B] p-4 shadow-[0_8px_20px_-14px_rgba(15,23,42,0.18)] flex flex-col justify-between">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                {isSw ? 'Waliofika 100%' : 'Perfect Attendance'}
              </div>
              <div className="mt-2 text-3xl font-black font-mono tabular-nums text-[#B45309]">
                {data.perfectAttendanceCount}
              </div>
              <div className="mt-1 text-[11px] text-[#475569]">
                {isSw ? 'Bila kukosa siku hata moja' : 'Zero absences recorded'}
              </div>
            </div>

            <div className="rounded-2xl bg-white/95 border border-[#E2E8F0] border-t-4 border-t-[#EF4444] p-4 shadow-[0_8px_20px_-14px_rgba(15,23,42,0.18)] flex flex-col justify-between">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                {isSw ? 'Jumla ya Utoro' : 'Total Absences'}
              </div>
              <div className="mt-2 text-3xl font-black font-mono tabular-nums text-[#DC2626]">
                {data.absentTotal}
              </div>
              <div className="mt-1 text-[11px] text-[#475569] font-mono tabular-nums">
                {isSw ? 'Ruhusa' : 'Excused'}: {data.excusedTotal} ·{' '}
                {isSw ? 'Kuchelewa' : 'Late'}: {data.lateTotal}
              </div>
            </div>
          </div>
        </div>

        {/* Visual Distribution & Weekly Bar Chart Row */}
        <div className="grid grid-cols-12 gap-4 pt-1">
          {/* Status Distribution Horizontal Breakdown */}
          <div className="col-span-12 sm:col-span-6 rounded-2xl bg-white/95 border border-[#E2E8F0] p-4 shadow-[0_8px_20px_-14px_rgba(15,23,42,0.14)]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F4C5C] mb-3">
              {isSw ? 'Mgawanyo wa Hali ya Mahudhurio' : 'Attendance Status Mix'}
            </div>

            {/* Inline SVG stacked percentage bar */}
            <svg viewBox="0 0 300 18" className="w-full h-4 rounded-full overflow-hidden" aria-hidden="true">
              <rect x="0" y="0" width="300" height="18" rx="9" fill="#E2E8F0" />
              {data.totalSessionsCount > 0 && (() => {
                const wP = (pPct / 100) * 300;
                const wE = (ePct / 100) * 300;
                const wL = (lPct / 100) * 300;
                const wA = Math.max(0, 300 - wP - wE - wL);
                return (
                  <>
                    <rect x="0" y="0" width={wP} height="18" fill="#10B981" />
                    <rect x={wP} y="0" width={wE} height="18" fill="#0EA5E9" />
                    <rect x={wP + wE} y="0" width={wL} height="18" fill="#F59E0B" />
                    <rect x={wP + wE + wL} y="0" width={wA} height="18" fill="#EF4444" />
                  </>
                );
              })()}
            </svg>

            <div className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[#334155]">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#10B981] inline-block" />
                  {isSw ? 'Yupo (P)' : 'Present (P)'}
                </span>
                <strong className="font-mono tabular-nums text-[#0B2545]">
                  {data.presentTotal} ({pPct}%)
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[#334155]">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#0EA5E9] inline-block" />
                  {isSw ? 'Ruhusa (E)' : 'Excused (E)'}
                </span>
                <strong className="font-mono tabular-nums text-[#0B2545]">
                  {data.excusedTotal} ({ePct}%)
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[#334155]">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#F59E0B] inline-block" />
                  {isSw ? 'Kachelewa (L)' : 'Late (L)'}
                </span>
                <strong className="font-mono tabular-nums text-[#0B2545]">
                  {data.lateTotal} ({lPct}%)
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[#334155]">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#EF4444] inline-block" />
                  {isSw ? 'Hayupo (A)' : 'Absent (A)'}
                </span>
                <strong className="font-mono tabular-nums text-[#0B2545]">
                  {data.absentTotal} ({aPct}%)
                </strong>
              </div>
            </div>
          </div>

          {/* Weekly Attendance Rate Bar Chart */}
          <div className="col-span-12 sm:col-span-6 rounded-2xl bg-white/95 border border-[#E2E8F0] p-4 shadow-[0_8px_20px_-14px_rgba(15,23,42,0.14)]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F4C5C] mb-2">
              {isSw ? 'Mwenendo wa Wiki kwa Wiki' : 'Weekly Attendance Trend'}
            </div>
            <svg viewBox="0 0 320 116" className="w-full h-[106px]" aria-hidden="true">
              <defs>
                <linearGradient id="covBarGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#0EA5E9" />
                  <stop offset="100%" stopColor="#10B981" />
                </linearGradient>
              </defs>
              {/* Soft guide lines */}
              <line x1="12" y1="20" x2="308" y2="20" stroke="#E2E8F0" strokeDasharray="3 3" strokeWidth="1" />
              <line x1="12" y1="54" x2="308" y2="54" stroke="#E2E8F0" strokeDasharray="3 3" strokeWidth="1" />
              <line x1="12" y1="88" x2="308" y2="88" stroke="#CBD5E1" strokeWidth="1.2" />

              {data.weeklyTrend.map((wk, idx) => {
                const slot = 296 / weekCount;
                const barW = Math.min(34, slot * 0.54);
                const x = 12 + idx * slot + (slot - barW) / 2;
                const barH = wk.sessions > 0 ? Math.max(6, (wk.rate / 100) * 66) : 4;
                const y = 88 - barH;
                return (
                  <g key={wk.label}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={barH}
                      rx="6"
                      fill={wk.sessions > 0 ? 'url(#covBarGrad)' : '#E2E8F0'}
                    />
                    <text
                      x={x + barW / 2}
                      y={y - 5}
                      textAnchor="middle"
                      className="font-mono font-bold fill-[#0B2545]"
                      style={{ fontSize: '9px' }}
                    >
                      {wk.sessions > 0 ? `${wk.rate}%` : '—'}
                    </text>
                    <text
                      x={x + barW / 2}
                      y="102"
                      textAnchor="middle"
                      className="font-sans font-semibold fill-[#334155]"
                      style={{ fontSize: '8.5px' }}
                    >
                      {wk.label}
                    </text>
                    <text
                      x={x + barW / 2}
                      y="112"
                      textAnchor="middle"
                      className="font-mono fill-[#64748B]"
                      style={{ fontSize: '7px' }}
                    >
                      {wk.rangeLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Highlight / Note Line for Head & Academic */}
        {data.atRiskStudents.length > 0 && (
          <div className="rounded-xl bg-[#FFFBEB] border border-[#FCD34D] px-4 py-3 text-xs text-[#78350F] flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold uppercase tracking-wide text-[#92400E]">
              {isSw ? 'Ufuatiliaji wa Utoro:' : 'Attendance Follow-Up:'}
            </span>
            <span className="truncate max-w-full">
              {data.atRiskStudents
                .slice(0, 3)
                .map((r) => `${r.student.fullName} (${r.absent})`)
                .join(' · ')}
            </span>
          </div>
        )}
      </div>

      {/* Bottom Signatures & Flag Ribbon */}
      <div className="relative z-10 px-8 sm:px-12 pb-7 pt-4">
        <div className="grid grid-cols-3 gap-6 pt-5 border-t border-[#CBD5E1]/90 text-xs text-[#1E293B]">
          <div>
            <div className="border-b border-[#475569] h-9 mb-1.5" />
            <div className="font-bold text-[#0B2545]">
              {isSw ? 'Mwalimu wa Darasa' : 'Class Teacher'}
            </div>
            <div className="text-[10px] text-[#64748B]">
              {preparedByName || (isSw ? 'Sahihi & Tarehe' : 'Signature & Date')}
            </div>
          </div>
          <div>
            <div className="border-b border-[#475569] h-9 mb-1.5" />
            <div className="font-bold text-[#0B2545]">
              {isSw ? 'Mtaaluma / Academic' : 'Academic Master'}
            </div>
            <div className="text-[10px] text-[#64748B]">
              {isSw ? 'Uhakiki & Sahihi' : 'Verification & Sign'}
            </div>
          </div>
          <div>
            <div className="border-b border-[#475569] h-9 mb-1.5" />
            <div className="font-bold text-[#0B2545]">
              {isSw ? 'Mkuu wa Shule' : 'Head of School'}
            </div>
            <div className="text-[10px] text-[#64748B]">
              {isSw ? 'Muhuri & Sahihi' : 'Official Stamp & Sign'}
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between text-[10px] text-[#64748B]">
          <span>
            {isSw ? 'Imetolewa tarehe:' : 'Issued on:'}{' '}
            <strong className="text-[#334155]">{issuedDate}</strong>
          </span>
          <span className="font-semibold text-[#0F4C5C] tracking-wide">
            {schoolName} · {data.periodTitle}
          </span>
        </div>

        {/* Crisp Tanzania Flag Accent Bar */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1000 12"
          preserveAspectRatio="none"
          className="mt-3 block w-full h-[7px] rounded-full overflow-hidden"
        >
          <rect x="0" y="0" width="290" height="12" fill="#1EB53A" />
          <rect x="290" y="0" width="100" height="12" fill="#FCD116" />
          <rect x="390" y="0" width="220" height="12" fill="#000000" />
          <rect x="610" y="0" width="100" height="12" fill="#FCD116" />
          <rect x="710" y="0" width="290" height="12" fill="#00A3DD" />
        </svg>
      </div>
    </section>
  );
};

export const AttendanceReportView: React.FC<AttendanceReportViewProps> = ({
  data,
  profile,
  schoolLevelLabel,
  termLabel,
  classLabel,
  attendanceTypeLabel,
  language,
  includeCoverPage,
  preparedByName,
}) => {
  const isSw = language === 'SW';
  const isMonthly = data.mode === 'monthly';
  const isDaily = data.mode === 'daily';

  const summaryMeta = `${isSw ? 'Darasa' : 'Class'}: ${classLabel} · ${data.periodTitle} · ${attendanceTypeLabel} · ${isSw ? 'Wastani' : 'Avg'}: ${data.totalSessionsCount > 0 ? `${data.overallRate}%` : '—'}`;

  return (
    <div className="space-y-6 print:space-y-0">
      {/* Luminous Monthly Cover Page (only when mode === 'monthly' AND switch is ON) */}
      {isMonthly && includeCoverPage && (
        <MonthlyAttendanceCoverPage
          data={data}
          profile={profile}
          schoolLevelLabel={schoolLevelLabel}
          termLabel={termLabel}
          classLabel={classLabel}
          attendanceTypeLabel={attendanceTypeLabel}
          language={language}
          preparedByName={preparedByName}
        />
      )}

      {/* Main Report Sheet (Portrait for Daily/Weekly, Wide Landscape for Monthly Register) */}
      <section
        className={`print-sheet bg-white border border-[#C7D4D8] rounded-2xl p-4 sm:p-6 shadow-xs ${
          isMonthly ? 'att-report-landscape' : 'att-report-portrait'
        }`}
      >
        <PrintHeader
          title={data.periodSubtitle}
          subtitle={`${classLabel} · ${data.periodTitle}`}
          metaLine={summaryMeta}
        />

        {/* Compact Report Summary KPI Strip */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-4 print-avoid-break">
          <div className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-2 text-center">
            <div className="text-[10px] font-semibold uppercase text-[#64748B]">
              {isSw ? 'Wanafunzi' : 'Students'}
            </div>
            <div className="text-sm sm:text-base font-extrabold font-mono text-[#0B2545]">
              {data.totalStudents}
            </div>
          </div>
          <div className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-2 text-center">
            <div className="text-[10px] font-semibold uppercase text-[#64748B]">
              {isSw ? 'Siku' : 'Days'}
            </div>
            <div className="text-sm sm:text-base font-extrabold font-mono text-[#0B2545]">
              {data.recordedDaysCount}
            </div>
          </div>
          <div className="rounded-lg border border-[#86EFAC] bg-[#F0FDF4] px-2.5 py-2 text-center">
            <div className="text-[10px] font-semibold uppercase text-[#166534]">
              {isSw ? 'Yupo (P)' : 'Present'}
            </div>
            <div className="text-sm sm:text-base font-extrabold font-mono text-[#166534]">
              {data.presentTotal}
            </div>
          </div>
          <div className="rounded-lg border border-[#7DD3FC] bg-[#F0F9FF] px-2.5 py-2 text-center">
            <div className="text-[10px] font-semibold uppercase text-[#075985]">
              {isSw ? 'Ruhusa (E)' : 'Excused'}
            </div>
            <div className="text-sm sm:text-base font-extrabold font-mono text-[#075985]">
              {data.excusedTotal}
            </div>
          </div>
          <div className="rounded-lg border border-[#FCD34D] bg-[#FFFBEB] px-2.5 py-2 text-center">
            <div className="text-[10px] font-semibold uppercase text-[#92400E]">
              {isSw ? 'Kachelewa (L)' : 'Late'}
            </div>
            <div className="text-sm sm:text-base font-extrabold font-mono text-[#92400E]">
              {data.lateTotal}
            </div>
          </div>
          <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-2.5 py-2 text-center">
            <div className="text-[10px] font-semibold uppercase text-[#991B1B]">
              {isSw ? 'Hayupo (A)' : 'Absent'}
            </div>
            <div className="text-sm sm:text-base font-extrabold font-mono text-[#991B1B]">
              {data.absentTotal}
            </div>
          </div>
        </div>

        {/* Report Body */}
        {data.rows.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#526369] border border-dashed border-[#CBD5E1] rounded-xl">
            {isSw
              ? 'Hakuna wanafunzi kwenye darasa au mkondo uliochagua.'
              : 'No students found for the selected class or stream.'}
          </div>
        ) : isDaily ? (
          /* Daily clean list table */
          <div className="overflow-x-auto">
            <table className="print-table w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#E7EFF1] text-[#0B2545] border-b border-[#94A3B8]">
                  <th className="py-2 px-2 w-9 text-center">#</th>
                  <th className="py-2 px-2 whitespace-nowrap">
                    {isSw ? 'Usajili' : 'Adm No'}
                  </th>
                  <th className="py-2 px-2">{isSw ? 'Jina Kamili' : 'Full Name'}</th>
                  <th className="py-2 px-2 text-center w-10">G</th>
                  <th className="py-2 px-2 text-center whitespace-nowrap">
                    {isSw ? 'Hali' : 'Status'}
                  </th>
                  <th className="py-2 px-2">{isSw ? 'Maoni' : 'Remarks'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {data.rows.map((row, idx) => {
                  const st = row.byDate[data.startKey];
                  return (
                    <tr key={row.student.id}>
                      <td className="py-1.5 px-2 text-center font-mono text-xs text-[#64748B]">
                        {idx + 1}
                      </td>
                      <td className="py-1.5 px-2 font-mono text-xs text-[#475569] whitespace-nowrap">
                        {row.student.admissionNo}
                      </td>
                      <td className="py-1.5 px-2 font-medium text-[#0B2545] whitespace-nowrap">
                        {row.student.fullName}
                      </td>
                      <td className="py-1.5 px-2 text-center text-xs font-semibold">
                        {row.student.gender}
                      </td>
                      <td className="py-1.5 px-2 text-center whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-xs ${statusBadgeStyle(
                            st
                          )}`}
                        >
                          {statusWord(st, language)}
                        </span>
                      </td>
                      <td className="py-1.5 px-2 text-xs text-[#475569]">
                        {row.notesByDate[data.startKey] || ''}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* Weekly / Monthly Attendance Register Matrix */
          <div className="overflow-x-auto">
            <table
              className={`print-table w-full border-collapse text-left ${
                isMonthly ? 'text-[10px] sm:text-[11px] print:text-[9px]' : 'text-xs'
              }`}
            >
              <thead>
                <tr className="bg-[#E7EFF1] text-[#0B2545] border-b border-[#94A3B8]">
                  <th className="py-1.5 px-1.5 text-center w-7">#</th>
                  <th className="py-1.5 px-2 whitespace-nowrap">
                    {isSw ? 'Jina Kamili' : 'Full Name'}
                  </th>
                  <th className="py-1.5 px-1 text-center w-6">G</th>
                  {data.dateColumns.map((col) => (
                    <th
                      key={col.dateKey}
                      title={col.dateKey}
                      className={`py-1 px-0.5 text-center font-mono leading-tight ${
                        isMonthly ? 'min-w-[19px] print:min-w-[16px]' : 'min-w-[40px]'
                      } ${col.hasRecord ? 'text-[#0B2545] font-bold' : 'text-[#94A3B8]'}`}
                    >
                      <div>{isMonthly ? col.dayInitial : col.dayLabel}</div>
                      <div className="text-[9px]">{col.dayNum}</div>
                    </th>
                  ))}
                  <th className="py-1.5 px-1 text-center text-[#166534] bg-[#DCFCE7]/60">P</th>
                  <th className="py-1.5 px-1 text-center text-[#075985] bg-[#E0F2FE]/60">E</th>
                  <th className="py-1.5 px-1 text-center text-[#92400E] bg-[#FEF3C7]/60">L</th>
                  <th className="py-1.5 px-1 text-center text-[#991B1B] bg-[#FEE2E2]/60">A</th>
                  <th className="py-1.5 px-1.5 text-center font-bold">%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {data.rows.map((row, idx) => (
                  <tr key={row.student.id}>
                    <td className="py-1 px-1.5 text-center font-mono text-[#64748B]">
                      {idx + 1}
                    </td>
                    <td className="py-1 px-2 font-medium text-[#0B2545] whitespace-nowrap">
                      {row.student.fullName}
                    </td>
                    <td className="py-1 px-1 text-center font-semibold">
                      {row.student.gender}
                    </td>
                    {data.dateColumns.map((col) => {
                      const st = row.byDate[col.dateKey];
                      return (
                        <td
                          key={col.dateKey}
                          className={`py-1 px-0.5 text-center font-mono ${statusBadgeStyle(st)}`}
                        >
                          {statusCodeChar(st)}
                        </td>
                      );
                    })}
                    <td className="py-1 px-1 text-center font-mono font-bold text-[#166534]">
                      {row.present}
                    </td>
                    <td className="py-1 px-1 text-center font-mono text-[#075985]">
                      {row.excused}
                    </td>
                    <td className="py-1 px-1 text-center font-mono font-bold text-[#92400E]">
                      {row.late}
                    </td>
                    <td className="py-1 px-1 text-center font-mono font-bold text-[#991B1B]">
                      {row.absent}
                    </td>
                    <td className="py-1 px-1.5 text-center font-mono font-extrabold text-[#0B2545]">
                      {row.totalSessions > 0 ? `${row.rate}%` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Helpful Empty-Data Note */}
        {data.recordedDaysCount === 0 && (
          <div className="no-print mt-3 rounded-xl bg-[#FFFBEB] border border-[#FCD34D] px-4 py-2.5 text-xs text-[#78350F]">
            {isSw
              ? 'Hakuna mahudhurio yaliyorekodiwa katika kipindi hiki bado — jedwali linatoka likiwa tupu kama sajili rasmi iliyo tayari kujazwa.'
              : 'No attendance records were found for this period yet — the sheet prints as a clean ready-to-fill official register.'}
          </div>
        )}

        {/* Legend & Follow-up Footer */}
        <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#475569] print-avoid-break">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              <strong className="text-[#166534]">P</strong> = {isSw ? 'Yupo' : 'Present'}
            </span>
            <span>
              <strong className="text-[#075985]">E</strong> = {isSw ? 'Ruhusa' : 'Excused'}
            </span>
            <span>
              <strong className="text-[#92400E]">L</strong> = {isSw ? 'Kachelewa' : 'Late'}
            </span>
            <span>
              <strong className="text-[#991B1B]">A</strong> = {isSw ? 'Hayupo' : 'Absent'}
            </span>
            <span>
              <strong>—</strong> = {isSw ? 'Hakuna rekodi' : 'No record'}
            </span>
          </div>
          <div className="font-mono text-[10px]">
            {isSw ? 'Wastani' : 'Rate'} = (P + L) / {isSw ? 'Siku' : 'Days'} ·{' '}
            {isSw ? 'Wastani wa Darasa' : 'Class Avg'}:{' '}
            <strong>{data.totalSessionsCount > 0 ? `${data.overallRate}%` : '—'}</strong>
          </div>
        </div>

        {/* Signatures Band */}
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 gap-8 text-xs text-[#1E293B] print-avoid-break">
          <div>
            <div className="border-b border-[#334155] h-8 mb-1.5" />
            <div className="font-bold text-[#0B2545]">
              {isSw ? 'Mwalimu wa Darasa' : 'Class Teacher'}
            </div>
          </div>
          <div>
            <div className="border-b border-[#334155] h-8 mb-1.5" />
            <div className="font-bold text-[#0B2545]">
              {isSw ? 'Mtaaluma / Academic' : 'Academic Master'}
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <div className="border-b border-[#334155] h-8 mb-1.5" />
            <div className="font-bold text-[#0B2545]">
              {isSw ? 'Mkuu wa Shule' : 'Head of School'}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
