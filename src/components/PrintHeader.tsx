import React from 'react';
import { useApp } from '../contexts/AppContext';
import { resolveSchoolLogoSrc } from '../lib/imageUtils';

interface PrintHeaderProps {
  title: string;
  subtitle?: string;
  metaLine?: string;
}

export const PrintHeader: React.FC<PrintHeaderProps> = ({ title, subtitle, metaLine }) => {
  const { profile, t } = useApp();
  const logoSrc = resolveSchoolLogoSrc(profile?.schoolLogoBase64);

  return (
    <div className="text-center border-b-2 border-[#0F4C5C] pb-4 mb-5 print-avoid-break">
      <div className="flex items-center justify-center gap-4">
        <img
          src={logoSrc}
          alt={profile?.schoolName || t.app.name}
          referrerPolicy="no-referrer"
          className="w-16 h-16 object-contain rounded-lg border border-[#C7D4D8] bg-white p-0.5 shrink-0"
        />
        <div className="text-left">
          <div className="text-lg sm:text-xl font-bold text-[#0F4C5C] uppercase tracking-tight leading-tight">
            {profile?.schoolName || t.dashboard.defaultSchoolName}
          </div>
          <div className="text-xs text-[#526369] mt-0.5">
            {profile ? t.levels[profile.schoolLevel] : t.levels.O_LEVEL}
            {profile?.region ? ` · ${profile.region}` : ''}
            {profile?.academicYear ? ` · ${profile.academicYear}` : ''}
            {profile?.currentTerm ? ` · ${t.terms[profile.currentTerm]}` : ''}
          </div>
          {subtitle && <div className="text-xs font-medium text-[#142024] mt-0.5">{subtitle}</div>}
        </div>
      </div>
      <h2 className="mt-3 text-base font-bold text-[#142024] uppercase tracking-wide">{title}</h2>
      {metaLine && <div className="mt-1 text-xs text-[#526369]">{metaLine}</div>}
    </div>
  );
};
