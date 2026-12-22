import React from 'react';
import { ArrowLeft, CalendarClock, CheckCircle2 } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { PHASE_C_ROUTES, type AppRoute } from '../types/models';

interface PlaceholderModulePageProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

export const PlaceholderModulePage: React.FC<PlaceholderModulePageProps> = ({
  route,
  onNavigate,
}) => {
  const { t } = useApp();
  const phase: 'B' | 'C' = PHASE_C_ROUTES.includes(route) ? 'C' : 'B';
  const info = t.placeholders.descriptions[route];

  return (
    <div className="max-w-2xl mx-auto py-6 sm:py-10">
      <div className="bg-white border border-[#C7D4D8] rounded-xl p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-xl bg-[#FDE7C6] text-[#B87014] flex items-center justify-center shrink-0">
            <CalendarClock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-[#B87014]">
              {t.placeholders.phaseLabel[phase]} · {t.placeholders.comingSoonLabel}
            </div>
            <h2 className="text-xl font-bold text-[#142024]">{info?.title || route}</h2>
          </div>
        </div>

        <p className="text-sm text-[#142024] leading-relaxed">{info?.summary}</p>
        <p className="mt-2 text-xs text-[#526369] leading-relaxed">{t.placeholders.readyNote}</p>

        {info?.plannedItems && (
          <ul className="mt-6 space-y-2.5 pt-5 border-t border-[#E7EFF1]">
            {info.plannedItems.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-[#142024]">
                <CheckCircle2 className="w-4 h-4 text-[#0F4C5C] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-7">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.placeholders.returnDashboard}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
