import React from 'react';
import { useApp } from '../contexts/AppContext';
import { OfficialLetterhead } from './OfficialLetterhead';

interface PrintHeaderProps {
  title: string;
  subtitle?: string;
  metaLine?: string;
}

export const PrintHeader: React.FC<PrintHeaderProps> = ({ title, subtitle, metaLine }) => {
  const { profile, t } = useApp();
  const autoMeta = [
    profile ? t.levels[profile.schoolLevel] : t.levels.O_LEVEL,
    profile?.region || '',
    profile?.academicYear ? String(profile.academicYear) : '',
    profile?.currentTerm ? t.terms[profile.currentTerm] : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="mb-5 print-avoid-break font-sans">
      <OfficialLetterhead subtitle={subtitle || autoMeta} />
      <div className="text-center -mt-1">
        <h2 className="text-sm sm:text-base font-bold text-[#111827] uppercase tracking-wide underline underline-offset-4">
          {title}
        </h2>
        {metaLine && <div className="mt-1.5 text-xs text-[#475569]">{metaLine}</div>}
      </div>
    </div>
  );
};
