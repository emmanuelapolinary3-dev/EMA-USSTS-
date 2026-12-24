import React from 'react';
import { NATIONAL_EMBLEM_URL, resolveSchoolLogoSrc } from '../lib/imageUtils';
import {
  formatTermShort,
  type CertificateAward,
  type CertificateTheme,
} from '../lib/certificateEngine';
import type { Language, SchoolProfile } from '../types/models';

interface ThemePalette {
  paperBg: string;
  outerBorder: string;
  innerBorder: string;
  accent: string;
  accentDark: string;
  accentLight: string;
  ink: string;
  muted: string;
  sealPrimary: string;
  sealSecondary: string;
  sealRibbon: string;
  sealText: string;
  kickerText: string;
}

const THEME_PALETTES: Record<CertificateTheme, ThemePalette> = {
  'royal-gold': {
    paperBg:
      'radial-gradient(ellipse at 50% 42%, #FFFFFF 0%, #FDFBF5 55%, #F6EFE0 100%)',
    outerBorder: '#8B6514',
    innerBorder: '#C8A24B',
    accent: '#B6862C',
    accentDark: '#6E4C0B',
    accentLight: '#E8CF8E',
    ink: '#1C160C',
    muted: '#5D4E32',
    sealPrimary: '#D4A843',
    sealSecondary: '#8A5E14',
    sealRibbon: '#7F1D1D',
    sealText: '#FFF8E1',
    kickerText: '#7A520B',
  },
  'imperial-navy': {
    paperBg:
      'radial-gradient(ellipse at 50% 42%, #FFFFFF 0%, #F7FAFD 58%, #EBF1F8 100%)',
    outerBorder: '#0B2545',
    innerBorder: '#C49A38',
    accent: '#173A67',
    accentDark: '#0B2545',
    accentLight: '#D9BC73',
    ink: '#0F1B2D',
    muted: '#415268',
    sealPrimary: '#1E3A8A',
    sealSecondary: '#0B1D47',
    sealRibbon: '#B4882A',
    sealText: '#FEF3C7',
    kickerText: '#1E3A8A',
  },
  'emerald-laurel': {
    paperBg:
      'radial-gradient(ellipse at 50% 42%, #FFFFFF 0%, #F6FBF8 58%, #E9F3EE 100%)',
    outerBorder: '#0F5132',
    innerBorder: '#B88B32',
    accent: '#0F5132',
    accentDark: '#08331F',
    accentLight: '#D7B970',
    ink: '#102119',
    muted: '#445C50',
    sealPrimary: '#0F5132',
    sealSecondary: '#062C1A',
    sealRibbon: '#B88B32',
    sealText: '#FEF3C7',
    kickerText: '#0F5132',
  },
};

/** Ornate engraved vector corner filigree rotated across all 4 corners. */
const CornerFiligree: React.FC<{ color: string; accent: string; className: string }> = ({
  color,
  accent,
  className,
}) => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    aria-hidden="true"
    className={`pointer-events-none select-none ${className}`}
  >
    <path d="M6 112V24C6 14 14 6 24 6H112" stroke={color} strokeWidth="2.4" />
    <path d="M14 102V28C14 20 20 14 28 14H102" stroke={accent} strokeWidth="1" strokeDasharray="3 2.5" />
    <path
      d="M6 6L30 30M6 34C18 34 28 24 34 6M14 52C26 52 38 40 52 14"
      stroke={color}
      strokeWidth="1.2"
      opacity="0.7"
    />
    <path
      d="M22 22C26 14 38 14 40 24C42 34 30 42 22 36C14 30 18 22 22 22Z"
      stroke={accent}
      strokeWidth="1.3"
      fill={accent}
      fillOpacity="0.14"
    />
    <circle cx="24" cy="24" r="3.4" fill={color} />
    <circle cx="48" cy="14" r="2" fill={accent} />
    <circle cx="14" cy="48" r="2" fill={accent} />
    <circle cx="72" cy="6" r="2.2" fill={color} />
    <circle cx="6" cy="72" r="2.2" fill={color} />
    <path d="M56 12C64 20 74 18 82 10" stroke={color} strokeWidth="1.1" strokeLinecap="round" />
    <path d="M12 56C20 64 18 74 10 82" stroke={color} strokeWidth="1.1" strokeLinecap="round" />
  </svg>
);

/** Crisp vector laurel branch pair framing the award emblem or seal. */
const LaurelPair: React.FC<{ color: string; className?: string }> = ({ color, className = '' }) => (
  <svg viewBox="0 0 220 44" fill="none" aria-hidden="true" className={className}>
    <path d="M104 22H18" stroke={color} strokeWidth="1" opacity="0.55" />
    <path d="M116 22H202" stroke={color} strokeWidth="1" opacity="0.55" />
    {/* Left flourish */}
    <path d="M98 22C88 12 72 10 62 22C72 34 88 32 98 22Z" fill={color} fillOpacity="0.14" stroke={color} strokeWidth="1.1" />
    <path d="M56 22C49 16 39 15 34 22C39 29 49 28 56 22Z" fill={color} fillOpacity="0.2" stroke={color} strokeWidth="0.9" />
    {/* Right flourish */}
    <path d="M122 22C132 12 148 10 158 22C148 34 132 32 122 22Z" fill={color} fillOpacity="0.14" stroke={color} strokeWidth="1.1" />
    <path d="M164 22C171 16 181 15 186 22C181 29 171 28 164 22Z" fill={color} fillOpacity="0.2" stroke={color} strokeWidth="0.9" />
    {/* Center diamond star */}
    <path d="M110 8L114.5 17.5L124 22L114.5 26.5L110 36L105.5 26.5L96 22L105.5 17.5L110 8Z" fill={color} />
    <circle cx="110" cy="22" r="2.2" fill="#FFFFFF" />
  </svg>
);

/** Embossed scalloped metallic wax seal with crossed ceremonial ribbons. */
const CeremonialSeal: React.FC<{
  palette: ThemePalette;
  year: number;
  label: string;
  gradId: string;
}> = ({ palette, year, label, gradId }) => {
  // 24-point scalloped starburst rosette path
  const points: string[] = [];
  const cx = 60;
  const cy = 54;
  const spikes = 24;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? 44 : 38.5;
    const angle = (Math.PI * i) / spikes - Math.PI / 2;
    points.push(`${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`);
  }

  return (
    <svg viewBox="0 0 120 132" className="w-[78px] h-[86px] sm:w-[92px] sm:h-[102px] shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.accentLight} />
          <stop offset="45%" stopColor={palette.sealPrimary} />
          <stop offset="100%" stopColor={palette.sealSecondary} />
        </linearGradient>
        <radialGradient id={`${gradId}-core`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor={palette.accentLight} stopOpacity="0.85" />
          <stop offset="55%" stopColor={palette.sealPrimary} />
          <stop offset="100%" stopColor={palette.sealSecondary} />
        </radialGradient>
      </defs>

      {/* Crossed ribbon tails */}
      <path d="M40 82L25 126L41 117L50 129L58 90Z" fill={palette.sealRibbon} />
      <path d="M80 82L95 126L79 117L70 129L62 90Z" fill={palette.sealRibbon} />
      <path d="M43 86L32 119" stroke={palette.accentLight} strokeWidth="0.9" opacity="0.55" />
      <path d="M77 86L88 119" stroke={palette.accentLight} strokeWidth="0.9" opacity="0.55" />

      {/* Outer scalloped metallic disc */}
      <polygon
        points={points.join(' ')}
        fill={`url(#${gradId})`}
        stroke={palette.sealSecondary}
        strokeWidth="1.2"
      />
      {/* Concentric engraved inner rings */}
      <circle cx={cx} cy={cy} r="33" fill={`url(#${gradId}-core)`} stroke={palette.sealText} strokeWidth="1" strokeOpacity="0.65" />
      <circle cx={cx} cy={cy} r="28" fill="none" stroke={palette.sealText} strokeWidth="0.9" strokeDasharray="2 2" strokeOpacity="0.7" />

      {/* Center star */}
      <path
        d="M60 32L62.6 38.2L69.2 38.8L64.1 43.2L65.7 49.7L60 46.2L54.3 49.7L55.9 43.2L50.8 38.8L57.4 38.2L60 32Z"
        fill={palette.sealText}
        fillOpacity="0.95"
      />

      <text
        x={cx}
        y="61"
        textAnchor="middle"
        fill={palette.sealText}
        fontSize="8.2"
        fontWeight="700"
        letterSpacing="1.1"
        style={{ fontFamily: 'Cinzel, Georgia, serif' }}
      >
        {label}
      </text>
      <text
        x={cx}
        y="72"
        textAnchor="middle"
        fill={palette.sealText}
        fontSize="9.8"
        fontWeight="700"
        letterSpacing="0.8"
        style={{ fontFamily: 'JetBrains Mono, monospace' }}
      >
        {year}
      </text>
    </svg>
  );
};

export interface CertificateCardProps {
  award: CertificateAward;
  profile: SchoolProfile | null;
  language: Language;
  theme: CertificateTheme;
  issueDate: string;
  leftSignatoryTitle: string;
  leftSignatoryName: string;
  rightSignatoryTitle: string;
  rightSignatoryName: string;
  recipientOverride?: string;
  isPrintSheet?: boolean;
}

export const CertificateCard: React.FC<CertificateCardProps> = ({
  award,
  profile,
  language,
  theme,
  issueDate,
  leftSignatoryTitle,
  leftSignatoryName,
  rightSignatoryTitle,
  rightSignatoryName,
  recipientOverride,
  isPrintSheet = false,
}) => {
  const palette = THEME_PALETTES[theme];
  const isSw = language === 'SW';
  const schoolName = (profile?.schoolName || (isSw ? 'Shule Yetu' : 'Our School')).toUpperCase();
  const logoSrc = resolveSchoolLogoSrc(profile?.schoolLogoBase64);
  const sealGradId = `seal-${award.id.replace(/[^a-zA-Z0-9]/g, '')}-${isPrintSheet ? 'p' : 's'}`;

  const recipientName =
    (recipientOverride && recipientOverride.trim()) ||
    (award.kind === 'teacher'
      ? award.teacherName ||
        (isSw ? `Mwalimu wa Somo la ${award.subjectName}` : `${award.subjectName} Teacher`)
      : award.recipientName);

  const isTeacher = award.kind === 'teacher';
  const mainTitle = isTeacher
    ? isSw
      ? 'CHETI CHA HESHIMA NA UFAULU BORA'
      : 'CERTIFICATE OF TEACHING EXCELLENCE'
    : award.category === 'BEST_SUBJECT'
      ? isSw
        ? 'CHETI CHA BINGWA WA SOMO'
        : 'CERTIFICATE OF SUBJECT EXCELLENCE'
      : isSw
        ? 'CHETI CHA HESHIMA YA TAALUMA'
        : 'CERTIFICATE OF ACADEMIC EXCELLENCE';

  const kickerText = isSw ? award.badgeLabelSw : award.badgeLabelEn;
  const presentedTo = isSw
    ? 'Cheti hiki kinatolewa kwa heshima kubwa kwa'
    : 'This prestigious certificate is proudly presented to';
  const citation = isSw ? award.citationSw : award.citationEn;
  const termText = formatTermShort(award.examTerm, language);

  const formattedDate = (() => {
    try {
      const dt = new Date(`${issueDate}T12:00:00`);
      if (Number.isNaN(dt.getTime())) return issueDate;
      return dt.toLocaleDateString(isSw ? 'sw-TZ' : 'en-GB', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return issueDate;
    }
  })();

  const metrics: Array<{ label: string; value: string }> = isTeacher
    ? [
        {
          label: isSw ? 'Wastani wa Somo' : 'Subject Mean',
          value: `${award.avgScore.toFixed(1)}%`,
        },
        {
          label: isSw ? 'Ufaulu (Pass Rate)' : 'Pass Rate',
          value: `${award.passRate.toFixed(1)}%`,
        },
        {
          label: isSw ? 'GPA ya Somo' : 'Subject GPA',
          value: award.subjectGpa.toFixed(2),
        },
        {
          label: isSw ? 'Watahiniwa' : 'Candidates',
          value: `${award.satCount} (A: ${award.aCount})`,
        },
      ]
    : award.category === 'BEST_SUBJECT'
      ? [
          {
            label: isSw ? 'Somo' : 'Subject',
            value: award.subjectCode || award.subjectName || '—',
          },
          {
            label: isSw ? 'Alama' : 'Score',
            value: `${award.subjectScore ?? 0}%`,
          },
          {
            label: isSw ? 'Daraja' : 'Grade',
            value: award.subjectGrade || award.grade,
          },
          {
            label: isSw ? 'Nafasi' : 'Position',
            value: `#${award.rank}`,
          },
        ]
      : [
          {
            label: isSw ? 'Wastani' : 'Average',
            value: `${award.average.toFixed(1)}%`,
          },
          {
            label: isSw ? 'Jumla ya Alama' : 'Total Marks',
            value: `${award.totalMarks}`,
          },
          {
            label: isSw ? 'Daraja' : 'Division',
            value: award.division,
          },
          {
            label: isSw ? 'Nafasi' : 'Rank',
            value: `#${award.rank}`,
          },
        ];

  return (
    <article
      style={{
        background: palette.paperBg,
        color: palette.ink,
      }}
      className={`relative overflow-hidden flex flex-col justify-between select-none ${
        isPrintSheet
          ? 'cert-print-page w-[297mm] h-[209.5mm]'
          : 'w-full aspect-[297/210] rounded-xl shadow-[0_24px_56px_-18px_rgba(15,23,42,0.28)] border border-[#D6CEBE]'
      }`}
    >
      {/* Subtle geometric guilloché hairline frame layers */}
      <div
        aria-hidden="true"
        style={{ borderColor: palette.outerBorder }}
        className="pointer-events-none absolute inset-[10px] sm:inset-[14px] border-[3px]"
      />
      <div
        aria-hidden="true"
        style={{ borderColor: palette.innerBorder }}
        className="pointer-events-none absolute inset-[17px] sm:inset-[22px] border-[1.25px]"
      />
      <div
        aria-hidden="true"
        style={{ borderColor: palette.accentLight }}
        className="pointer-events-none absolute inset-[21px] sm:inset-[26px] border-[0.75px]"
      />

      {/* Four ornate engraved SVG filigree corners */}
      <CornerFiligree
        color={palette.outerBorder}
        accent={palette.innerBorder}
        className="absolute top-[11px] left-[11px] sm:top-[15px] sm:left-[15px] w-16 h-16 sm:w-24 sm:h-24"
      />
      <CornerFiligree
        color={palette.outerBorder}
        accent={palette.innerBorder}
        className="absolute top-[11px] right-[11px] sm:top-[15px] sm:right-[15px] w-16 h-16 sm:w-24 sm:h-24 -scale-x-100"
      />
      <CornerFiligree
        color={palette.outerBorder}
        accent={palette.innerBorder}
        className="absolute bottom-[15px] left-[11px] sm:bottom-[19px] sm:left-[15px] w-16 h-16 sm:w-24 sm:h-24 -scale-y-100"
      />
      <CornerFiligree
        color={palette.outerBorder}
        accent={palette.innerBorder}
        className="absolute bottom-[15px] right-[11px] sm:bottom-[19px] sm:right-[15px] w-16 h-16 sm:w-24 sm:h-24 -scale-x-100 -scale-y-100"
      />

      {/* Inner Content Container */}
      <div className="relative z-10 flex-1 flex flex-col justify-between px-9 py-7 sm:px-16 sm:py-10">
        {/* Top Masthead: Dual Logos + Official School Name */}
        <header className="flex items-center justify-between gap-4">
          <img
            src={NATIONAL_EMBLEM_URL}
            alt={isSw ? 'Nembo ya Taifa' : 'Tanzania National Emblem'}
            className="w-12 h-12 sm:w-16 sm:h-16 object-contain shrink-0"
          />

          <div className="flex-1 min-w-0 text-center">
            <div
              style={{ color: palette.muted }}
              className="text-[8px] sm:text-[10px] font-semibold uppercase tracking-[0.22em]"
            >
              {isSw
                ? 'Jamhuri ya Muungano wa Tanzania · Ofisi ya Rais TAMISEMI'
                : "United Republic of Tanzania · President's Office RALG"}
            </div>
            <h2
              style={{ color: palette.ink }}
              className="cert-font-display mt-0.5 sm:mt-1 text-sm sm:text-[22px] font-extrabold tracking-[0.06em] leading-tight truncate"
            >
              {schoolName}
            </h2>
            <div
              style={{ color: palette.muted }}
              className="mt-0.5 text-[8px] sm:text-[10.5px] font-medium tracking-[0.08em]"
            >
              {[
                profile?.region,
                termText,
                `${award.examYear}`,
                award.serialNo,
              ]
                .filter(Boolean)
                .join('  ·  ')}
            </div>
          </div>

          <img
            src={logoSrc}
            alt={schoolName}
            referrerPolicy="no-referrer"
            className="w-12 h-12 sm:w-16 sm:h-16 rounded-lg object-contain bg-white border border-black/10 p-0.5 shrink-0"
          />
        </header>

        {/* Center Hero: Title, Flourish, Recipient Name, Citation & Ledger Metrics */}
        <section className="flex flex-col items-center text-center my-auto py-1 sm:py-2">
          <div
            style={{ color: palette.kickerText }}
            className="cert-font-display text-[9px] sm:text-[11px] font-bold uppercase tracking-[0.24em]"
          >
            {kickerText}
          </div>

          <h1
            style={{ color: palette.accentDark }}
            className="cert-font-display mt-1 sm:mt-1.5 text-lg sm:text-[31px] font-bold tracking-[0.07em] leading-tight"
          >
            {mainTitle}
          </h1>

          <LaurelPair color={palette.innerBorder} className="w-40 sm:w-56 h-7 sm:h-9 mt-0.5 sm:mt-1" />

          <p
            style={{ color: palette.muted }}
            className="cert-font-serif italic text-xs sm:text-[16px] mt-0.5"
          >
            {presentedTo}
          </p>

          {/* Grand Calligraphic Recipient Name */}
          <div className="w-full max-w-[82%] mt-1 sm:mt-2">
            <div
              style={{ color: palette.ink }}
              className="cert-font-serif font-bold italic text-2xl sm:text-[44px] leading-[1.08] tracking-[0.01em] px-2 truncate"
            >
              {recipientName}
            </div>
            <div
              style={{
                background: `linear-gradient(90deg, transparent 0%, ${palette.innerBorder} 20%, ${palette.outerBorder} 50%, ${palette.innerBorder} 80%, transparent 100%)`,
              }}
              className="h-[1.8px] w-full mt-1"
            />
            <div
              style={{ color: palette.muted }}
              className="mt-1 text-[8.5px] sm:text-[11px] font-medium tracking-[0.12em] uppercase"
            >
              {isTeacher
                ? `${award.subjectName} (${award.subjectCode})  ·  ${award.classLabel}  ·  ${award.examTitle}`
                : `${isSw ? 'Namba ya Usajili' : 'Adm No'}: ${award.admissionNo}  ·  ${award.classLabel}  ·  ${award.examTitle}`}
            </div>
          </div>

          {/* Citation Prose */}
          <p
            style={{ color: palette.ink }}
            className="cert-font-serif mt-2 sm:mt-3 max-w-[78%] text-[11px] sm:text-[16px] leading-[1.45] font-medium"
          >
            {citation}
          </p>

          {/* Clean Archival Hairline Metrics Strip (Zero Pills!) */}
          <div
            style={{ borderColor: palette.accentLight }}
            className="mt-2.5 sm:mt-4 w-full max-w-[76%] border-t border-b py-1.5 sm:py-2.5 grid grid-cols-4 divide-x"
          >
            {metrics.map((m) => (
              <div
                key={m.label}
                style={{ borderColor: palette.accentLight }}
                className="px-2 sm:px-3 text-center"
              >
                <div
                  style={{ color: palette.muted }}
                  className="text-[7px] sm:text-[9px] uppercase tracking-[0.14em] font-semibold truncate"
                >
                  {m.label}
                </div>
                <div
                  style={{ color: palette.accentDark }}
                  className="mt-0.5 font-mono tabular-nums font-bold text-[10px] sm:text-[14.5px] leading-tight"
                >
                  {m.value}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Footer: Dual Signatures + Center Ceremonial Embossed Seal + Date */}
        <footer className="flex items-end justify-between gap-4 pt-1 sm:pt-2">
          <div className="w-[34%] text-center">
            <div
              style={{ borderColor: palette.outerBorder }}
              className="border-b h-6 sm:h-8 mb-1"
            />
            <div
              style={{ color: palette.ink }}
              className="cert-font-display text-[8.5px] sm:text-[11px] font-bold tracking-[0.06em] truncate"
            >
              {leftSignatoryName || '________________________'}
            </div>
            <div
              style={{ color: palette.muted }}
              className="text-[7.5px] sm:text-[9.5px] uppercase tracking-[0.14em] mt-0.5 truncate"
            >
              {leftSignatoryTitle}
            </div>
          </div>

          <div className="flex flex-col items-center justify-end shrink-0 -mb-1 sm:-mb-2">
            <CeremonialSeal
              palette={palette}
              year={award.examYear}
              label={isTeacher ? 'HONOR' : 'MERIT'}
              gradId={sealGradId}
            />
            <div
              style={{ color: palette.muted }}
              className="mt-0.5 text-[7px] sm:text-[9px] font-mono tabular-nums tracking-[0.08em]"
            >
              {formattedDate}
            </div>
          </div>

          <div className="w-[34%] text-center">
            <div
              style={{ borderColor: palette.outerBorder }}
              className="border-b h-6 sm:h-8 mb-1"
            />
            <div
              style={{ color: palette.ink }}
              className="cert-font-display text-[8.5px] sm:text-[11px] font-bold tracking-[0.06em] truncate"
            >
              {rightSignatoryName || '________________________'}
            </div>
            <div
              style={{ color: palette.muted }}
              className="text-[7.5px] sm:text-[9.5px] uppercase tracking-[0.14em] mt-0.5 truncate"
            >
              {rightSignatoryTitle}
            </div>
          </div>
        </footer>
      </div>

      {/* Crisp Tanzania National Flag Bottom Ribbon */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1000 10"
        preserveAspectRatio="none"
        className="block w-full h-[5px] sm:h-[6px] shrink-0 relative z-20"
      >
        <rect x="0" y="0" width="295" height="10" fill="#1EB53A" />
        <rect x="295" y="0" width="90" height="10" fill="#FCD116" />
        <rect x="385" y="0" width="230" height="10" fill="#000000" />
        <rect x="615" y="0" width="90" height="10" fill="#FCD116" />
        <rect x="705" y="0" width="295" height="10" fill="#00A3DD" />
      </svg>
    </article>
  );
};
