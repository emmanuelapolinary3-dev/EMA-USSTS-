import React, { useEffect, useMemo, useState } from 'react';
import { Printer, Mail } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { PHASE_C_TRANSLATIONS } from '../i18n/phaseCTranslations';
import { formatLocalizedDate, formatTzs } from '../lib/budgetUtils';
import { OfficialLetterhead } from '../components/OfficialLetterhead';
import type { AppRoute } from '../types/models';

type BudgetScope = 'ALL' | 'PREP' | 'PRODUCTION' | 'COMPILATION' | 'MARKING' | 'INVIGILATION' | 'LAB';

interface BudgetLettersPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const BudgetLettersPage: React.FC<BudgetLettersPageProps> = ({ onNavigate }) => {
  const { language, profile, examBudgets, t } = useApp();
  const pt = PHASE_C_TRANSLATIONS[language].budgetLetters;

  const [selectedBudgetId, setSelectedBudgetId] = useState<string>(() => examBudgets[0]?.id || '');
  const [scope, setScope] = useState<BudgetScope>('ALL');
  const [poBox, setPoBox] = useState('P.O. BOX 211');
  const [location, setLocation] = useState('URAMBO-TABORA');
  const [letterDate, setLetterDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [signerName, setSignerName] = useState('');
  const [signerTitle, setSignerTitle] = useState(pt.defaultSignerTitle);

  useEffect(() => {
    setSignerTitle(pt.defaultSignerTitle);
  }, [pt.defaultSignerTitle]);

  useEffect(() => {
    if (!selectedBudgetId && examBudgets.length > 0) {
      setSelectedBudgetId(examBudgets[0].id);
    } else if (selectedBudgetId && !examBudgets.some((b) => b.id === selectedBudgetId)) {
      setSelectedBudgetId(examBudgets[0]?.id || '');
    }
  }, [examBudgets, selectedBudgetId]);

  const budget = useMemo(
    () => examBudgets.find((b) => b.id === selectedBudgetId) || null,
    [examBudgets, selectedBudgetId]
  );

  const scopeInfo = useMemo(() => {
    if (!budget) return { total: 0, label: '', subjectLine: '', scopePhrase: '' };
    const sectionMap: Record<BudgetScope, { total: number; label: string }> = {
      ALL: { total: budget.grandTotal, label: pt.sectionAll },
      PREP: { total: budget.prepTotal, label: pt.sectionPrep },
      PRODUCTION: { total: budget.productionTotal, label: pt.sectionProduction },
      COMPILATION: { total: budget.compilationTotal, label: pt.sectionCompilation },
      MARKING: { total: budget.markingTotal, label: pt.sectionMarking },
      INVIGILATION: { total: budget.invigilationTotal, label: pt.sectionInvigilation },
      LAB: { total: budget.labPracticalCost, label: pt.sectionLab },
    };
    const chosen = sectionMap[scope];
    const totalStr = formatTzs(chosen.total);
    const titleUpper = budget.examTitle.toUpperCase();
    const cleanSectionUpper = chosen.label.toUpperCase();

    const subjectLine =
      scope === 'ALL'
        ? pt.reBodyAll.replace('{TOTAL}', totalStr).replace('{TITLE}', titleUpper)
        : pt.reBodySection
            .replace('{TOTAL}', totalStr)
            .replace('{SECTION}', cleanSectionUpper)
            .replace('{TITLE}', titleUpper);

    const scopePhrase =
      scope === 'ALL' ? budget.examTitle : `${chosen.label} (${budget.examTitle})`;

    return {
      total: chosen.total,
      totalStr,
      label: chosen.label,
      subjectLine: `${pt.rePrefix} ${subjectLine}`,
      scopePhrase,
    };
  }, [budget, scope, pt]);

  const schoolNameUpper = (profile?.schoolName || t.dashboard.defaultSchoolName).toUpperCase();
  const boxDisplay =
    language === 'SW'
      ? poBox.replace(/^P\.O\.\s*BOX/i, 'S.L.P.').toUpperCase()
      : poBox.toUpperCase();
  const locationUpper = location.toUpperCase();
  const formattedDate = formatLocalizedDate(letterDate, language);

  if (examBudgets.length === 0) {
    return (
      <div className="bg-white border border-dashed border-[#C7D4D8] rounded-xl p-10 text-center">
        <div className="w-12 h-12 rounded-xl bg-[#CBE7F0] text-[#0F4C5C] flex items-center justify-center mx-auto mb-3">
          <Mail className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold text-[#142024]">{pt.noBudgetTitle}</h3>
        <p className="text-sm text-[#526369] mt-1">{pt.noBudgetDesc}</p>
        <button
          type="button"
          onClick={() => onNavigate('exam-budget')}
          className="mt-4 inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer"
        >
          <span>{t.nav.examBudget}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="no-print bg-white border border-[#C7D4D8] rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-[#526369]">{pt.subtitle}</p>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{pt.printLetter}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {pt.selectBudget}
            </label>
            <select
              value={selectedBudgetId}
              onChange={(e) => setSelectedBudgetId(e.target.value)}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
            >
              {examBudgets.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.examTitle} ({formatTzs(b.grandTotal)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {pt.selectSection}
            </label>
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as BudgetScope)}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
            >
              <option value="ALL">{pt.sectionAll}</option>
              <option value="PREP">{pt.sectionPrep}</option>
              <option value="PRODUCTION">{pt.sectionProduction}</option>
              <option value="COMPILATION">{pt.sectionCompilation}</option>
              <option value="MARKING">{pt.sectionMarking}</option>
              <option value="INVIGILATION">{pt.sectionInvigilation}</option>
              <option value="LAB">{pt.sectionLab}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {pt.poBoxLabel}
            </label>
            <input
              type="text"
              value={poBox}
              onChange={(e) => setPoBox(e.target.value)}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {pt.locationLabel}
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {pt.letterDateLabel}
            </label>
            <input
              type="date"
              value={letterDate}
              onChange={(e) => setLetterDate(e.target.value)}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {pt.signerNameLabel}
            </label>
            <input
              type="text"
              value={signerName}
              onChange={(e) => setSignerName(e.target.value)}
              placeholder="________________________"
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {pt.signerTitleLabel}
            </label>
            <input
              type="text"
              value={signerTitle}
              onChange={(e) => setSignerTitle(e.target.value)}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm"
            />
          </div>
        </div>
      </div>

      {/* Formal Printable White A4 Budget Request Letter */}
      {budget && (
        <article className="print-sheet bg-white border border-[#C7D4D8] rounded-xl p-8 sm:p-11 max-w-[820px] mx-auto text-[#142024] font-sans leading-relaxed shadow-xs print:max-w-none print:p-6">
          <OfficialLetterhead officeLine={pt.senderOffice} />

          {/* Sender Address (right-aligned bold block) */}
          <div className="flex justify-end mb-7">
            <div className="text-right text-[13px] font-bold space-y-0.5 min-w-[240px]">
              <div>{pt.senderOffice},</div>
              <div>{schoolNameUpper},</div>
              <div>{boxDisplay},</div>
              <div>{locationUpper}.</div>
              <div className="pt-1">
                {language === 'SW' ? 'Tarehe:' : 'Date:'} {formattedDate}
              </div>
            </div>
          </div>

          {/* Recipient Address (left-aligned) */}
          <div className="text-left text-[13px] space-y-0.5 mb-6">
            <div className="font-bold">{pt.recipientTitle},</div>
            <div>{schoolNameUpper},</div>
            <div>{boxDisplay},</div>
            <div>{locationUpper}.</div>
          </div>

          {/* Salutation */}
          <div className="text-[13px] font-semibold mb-4">{pt.salutation}</div>

          {/* Subject Line */}
          <div className="text-[13px] font-bold underline underline-offset-4 uppercase tracking-wide text-center mb-5 leading-snug">
            {scopeInfo.subjectLine}
          </div>

          {/* Numbered body paragraphs starting at 2. */}
          <div className="space-y-4 text-[13px] text-justify leading-[1.65]">
            <p>
              <strong>2.</strong>{' '}
              {pt.para2
                .replace('{TOTAL}', scopeInfo.totalStr || formatTzs(0))
                .replace('{SCOPE}', scopeInfo.scopePhrase)}
            </p>
            <p>
              <strong>3.</strong> {pt.para3}
            </p>
            <p>
              <strong>4.</strong> {pt.para4}
            </p>
            <p>
              <strong>5.</strong> {pt.para5}
            </p>
          </div>

          {/* Closing Signature Block */}
          <div className="mt-14 text-[13px] print-avoid-break">
            <div className="font-bold">{pt.closing}</div>
            <div className="mt-12 w-56 border-b border-dotted border-[#142024]" />
            <div className="mt-1.5 font-bold uppercase">
              {signerName.trim() || '________________________'}
            </div>
            <div className="font-bold uppercase text-[12px]">{signerTitle}</div>
            <div className="text-[11px] uppercase text-[#475569]">{schoolNameUpper}</div>
          </div>

          {/* Footer Line */}
          <div className="mt-12 pt-3 border-t border-[#CBD5E1] text-[10px] text-[#64748B] tracking-wide">
            {language === 'SW'
              ? 'EMA (USSTS) • BARUA YA MAOMBI YA BAJETI YA MTIHANI • 1/1'
              : 'EMA (USSTS) • EXAMINATION BUDGET REQUEST LETTER • 1/1'}
          </div>
        </article>
      )}
    </div>
  );
};
