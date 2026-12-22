import React from 'react';
import { useApp } from '../contexts/AppContext';
import { NATIONAL_EMBLEM_URL, resolveSchoolLogoSrc } from '../lib/imageUtils';

interface OfficialLetterheadProps {
  /** Optional 4th line override (defaults to OFFICE OF THE HEAD OF SCHOOL / OFISI YA MKUU WA SHULE). */
  officeLine?: string;
  /** Optional extra line below the office line (e.g. subtitle for reports). */
  subtitle?: string;
  /** Extra classes on outer container. */
  className?: string;
}

/**
 * Official Tanzanian PO-RALG dual-logo letterhead matching the printed government template:
 * - Left: Boxed Tanzania National Emblem (Coat of Arms)
 * - Center: President's Office / RALG / School Name / Office of the Head of School
 * - Right: Boxed School Logo (custom Base64 logo or fallback emblem)
 * - Bottom: Thick solid deep teal (#0F4C5C) rule
 */
export const OfficialLetterhead: React.FC<OfficialLetterheadProps> = ({
  officeLine,
  subtitle,
  className = '',
}) => {
  const { profile, t, language } = useApp();
  const logoSrc = resolveSchoolLogoSrc(profile?.schoolLogoBase64);
  const schoolNameUpper = (profile?.schoolName || t.dashboard.defaultSchoolName).toUpperCase();

  const line1 = language === 'SW' ? 'OFISI YA RAIS' : "PRESIDENT'S OFFICE";
  const line2 =
    language === 'SW'
      ? 'TAWALA ZA MIKOA NA SERIKALI ZA MITAA'
      : 'REGIONAL ADMINISTRATION AND LOCAL GOVERNMENT';
  const line4 =
    officeLine ||
    (language === 'SW' ? 'OFISI YA MKUU WA SHULE' : 'OFFICE OF THE HEAD OF SCHOOL');
  const nationalAlt = language === 'SW' ? 'Nembo ya Taifa' : 'Tanzania National Emblem';

  return (
    <div className={`mb-5 print-avoid-break ${className}`}>
      <div className="flex items-center justify-between gap-3 sm:gap-4 pb-3">
        {/* Left: Boxed Tanzania National Emblem */}
        <div className="w-[62px] h-[62px] sm:w-[74px] sm:h-[74px] print:w-[72px] print:h-[72px] border border-[#CBD5E1] rounded-md bg-white p-1 flex items-center justify-center shrink-0">
          <img
            src={NATIONAL_EMBLEM_URL}
            alt={nationalAlt}
            loading="eager"
            decoding="sync"
            className="w-full h-full object-contain"
          />
        </div>

        {/* Center: Official 4-Line PO-RALG & School Heading */}
        <div className="flex-1 min-w-0 text-center px-1 sm:px-2 font-sans">
          <div className="text-[10px] sm:text-[11px] font-semibold text-[#142024] uppercase tracking-wide leading-snug">
            {line1}
          </div>
          <div className="text-[10px] sm:text-[11px] font-semibold text-[#142024] uppercase tracking-wide leading-snug">
            {line2}
          </div>
          <div className="text-[15px] sm:text-[20px] font-extrabold text-[#111827] uppercase tracking-tight leading-tight mt-0.5">
            {schoolNameUpper}
          </div>
          <div className="text-[10px] sm:text-[11px] font-medium text-[#334155] uppercase tracking-wide leading-snug mt-0.5">
            {line4}
          </div>
          {subtitle && (
            <div className="text-[11px] font-medium text-[#0F4C5C] mt-0.5">{subtitle}</div>
          )}
        </div>

        {/* Right: Boxed School Logo */}
        <div className="w-[62px] h-[62px] sm:w-[74px] sm:h-[74px] print:w-[72px] print:h-[72px] border border-[#CBD5E1] rounded-md bg-white p-1 flex items-center justify-center shrink-0">
          <img
            src={logoSrc}
            alt={schoolNameUpper}
            referrerPolicy="no-referrer"
            loading="eager"
            decoding="sync"
            className="w-full h-full object-contain"
          />
        </div>
      </div>

      {/* Tanzania National Flag Color Divider Bar (Inline SVG so colors ALWAYS print in PDFs) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1000 12"
        preserveAspectRatio="none"
        className="block w-full h-[6px] rounded-full overflow-hidden"
      >
        <rect x="0" y="0" width="290" height="12" fill="#1EB53A" />
        <rect x="290" y="0" width="100" height="12" fill="#FCD116" />
        <rect x="390" y="0" width="220" height="12" fill="#000000" />
        <rect x="610" y="0" width="100" height="12" fill="#FCD116" />
        <rect x="710" y="0" width="290" height="12" fill="#00A3DD" />
      </svg>
    </div>
  );
};
