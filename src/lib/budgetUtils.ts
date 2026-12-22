import {
  DEFAULT_PAID_ROLE_CODES,
  type BudgetPayeeItem,
  type ExamBudget,
  type InvigilationItem,
  type Language,
  type MarkingItem,
  type PrepItem,
  type SchoolProfile,
  type TeacherRole,
} from '../types/models';

export function formatTzs(amount: number): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  return `TZS ${safe.toLocaleString('en-US')}`;
}

export function formatNumber(amount: number): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  return safe.toLocaleString('en-US');
}

/**
 * Round up to the nearest 1,000 TZS for Tanzanian school budget approximations.
 */
export function roundUpApprox1000(amount: number): number {
  const safe = Math.max(0, Math.round(Number.isFinite(amount) ? amount : 0));
  if (safe === 0) return 0;
  return Math.ceil(safe / 1000) * 1000;
}

export function computePrepItemTotal(item: Pick<PrepItem, 'paperOption' | 'markingSchemeCount' | 'unitCost'>): number {
  const papers = item.paperOption === 'BOTH' ? 2 : 1;
  const qty = Math.max(0, Math.round(item.markingSchemeCount || 0));
  const unit = Math.max(0, Math.round(item.unitCost || 0));
  // Each paper counts toward the setting charge; marking scheme adds to unit qty if > 0
  const effectiveQty = qty > 0 ? qty : papers;
  return effectiveQty * unit;
}

export function computePrepItemPayTotal(item: PrepItem): number {
  if (item.hasPayOverride) {
    if (typeof item.payTotalCost === 'number' && Number.isFinite(item.payTotalCost)) {
      return Math.max(0, Math.round(item.payTotalCost));
    }
    return Math.max(0, Math.round((item.payQty ?? 1) * (item.payUnitCost ?? item.unitCost)));
  }
  return Math.max(0, Math.round(item.totalCost));
}

export function computeMarkingItemPayTotal(item: MarkingItem): number {
  if (item.hasPayOverride) {
    if (typeof item.payTotalCost === 'number' && Number.isFinite(item.payTotalCost)) {
      return Math.max(0, Math.round(item.payTotalCost));
    }
    return Math.max(
      0,
      Math.round((item.payScriptsCount ?? item.scriptsCount) * (item.payUnitCost ?? item.unitCost))
    );
  }
  return Math.max(0, Math.round(item.totalCost));
}

export function computeInvigilationItemPayCost(item: InvigilationItem): number {
  if (item.hasPayOverride) {
    if (typeof item.payCost === 'number' && Number.isFinite(item.payCost)) {
      return Math.max(0, Math.round(item.payCost));
    }
    return Math.max(0, Math.round((item.payQty ?? 1) * (item.payUnitCost ?? item.cost)));
  }
  return Math.max(0, Math.round(item.cost));
}

export function computePayeeListTotal(payees?: BudgetPayeeItem[]): number {
  if (!Array.isArray(payees)) return 0;
  return payees.reduce((sum, p) => sum + Math.max(0, Math.round(p.amount || 0)), 0);
}

export interface ComputedBudgetTotals {
  prepTotal: number;
  productionTotal: number;
  productionApprox: number;
  compilationTotal: number;
  compilationApprox: number;
  markingTotal: number;
  markingApproxTotal: number;
  invigilationTotal: number;
  labPracticalCost: number;
  grandTotal: number;
}

export function recomputeBudgetTotals(params: {
  prepItems: PrepItem[];
  productionCopiesCount: number;
  productionUnitCost: number;
  compilationStudentsCount: number;
  compilationUnitCost: number;
  markingItems: MarkingItem[];
  invigilationItems: InvigilationItem[];
  labPracticalCost: number;
}): ComputedBudgetTotals {
  const prepTotal = params.prepItems.reduce((sum, it) => sum + Math.max(0, Math.round(it.totalCost || 0)), 0);
  const productionTotal =
    Math.max(0, Math.round(params.productionCopiesCount || 0)) *
    Math.max(0, Math.round(params.productionUnitCost || 0));
  const productionApprox = roundUpApprox1000(productionTotal);

  const compilationTotal =
    Math.max(0, Math.round(params.compilationStudentsCount || 0)) *
    Math.max(0, Math.round(params.compilationUnitCost || 0));
  const compilationApprox = roundUpApprox1000(compilationTotal);

  const markingTotal = params.markingItems.reduce(
    (sum, it) => sum + Math.max(0, Math.round(it.totalCost || 0)),
    0
  );
  const markingApproxTotal = params.markingItems.reduce(
    (sum, it) => sum + Math.max(0, Math.round(it.approximatedCost || roundUpApprox1000(it.totalCost || 0))),
    0
  );

  const invigilationTotal = params.invigilationItems.reduce(
    (sum, it) => sum + Math.max(0, Math.round(it.cost || 0)),
    0
  );

  const labPracticalCost = Math.max(0, Math.round(params.labPracticalCost || 0));

  const grandTotal =
    prepTotal + productionTotal + compilationTotal + markingTotal + invigilationTotal + labPracticalCost;

  return {
    prepTotal,
    productionTotal,
    productionApprox,
    compilationTotal,
    compilationApprox,
    markingTotal,
    markingApproxTotal,
    invigilationTotal,
    labPracticalCost,
    grandTotal,
  };
}

export function getEffectivePaidRoleCodes(profile: SchoolProfile | null): Set<TeacherRole> {
  if (profile && Array.isArray(profile.paidRoleCodes)) {
    return new Set(profile.paidRoleCodes as TeacherRole[]);
  }
  return new Set(DEFAULT_PAID_ROLE_CODES);
}

/**
 * Returns the selected exam budget when explicitly configured, or the latest budget (Auto).
 */
export function resolveRelevantBudget(
  budgets: ExamBudget[],
  selectedBudgetId?: string
): ExamBudget | null {
  if (budgets.length === 0) return null;
  const trimmed = (selectedBudgetId || '').trim();
  if (trimmed) {
    const matched = budgets.find((b) => b.id === trimmed);
    if (matched) return matched;
  }
  return budgets[0];
}

export interface RoleEntitlement {
  amount: number;
  budgetTitle: string;
  matchedTeacher: boolean;
}

const norm = (v?: string) => (v || '').trim().toLowerCase();

/**
 * Resolves the SINGLE-PERSON entitlement from a single selected exam budget.
 * Strictly never returns a combined/aggregate budget total for multi-person roles.
 */
export function resolveSinglePersonEntitlement(
  role: TeacherRole,
  budget: ExamBudget | null,
  teacherId?: string,
  teacherName?: string
): RoleEntitlement | null {
  if (!budget) return null;
  const tId = norm(teacherId);
  const tName = norm(teacherName);
  const matchesTeacher = (id?: string, name?: string) =>
    (tId && norm(id) === tId) || (tName && norm(name) === tName);

  switch (role) {
    case 'EXAM_SUPERVISOR': {
      const items = budget.invigilationItems.filter((i) => i.roleStatus === 'Supervisor');
      if (items.length === 0) return null;
      const mine = items.find((i) => matchesTeacher(i.teacherId, i.teacherName));
      const pick = mine || items[0];
      return {
        amount: computeInvigilationItemPayCost(pick),
        budgetTitle: budget.examTitle,
        matchedTeacher: !!mine,
      };
    }
    case 'EXAM_INVIGILATOR': {
      const items = budget.invigilationItems.filter((i) => i.roleStatus === 'Invigilator');
      if (items.length === 0) return null;
      const mine = items.find((i) => matchesTeacher(i.teacherId, i.teacherName));
      const pick = mine || items[0];
      return {
        amount: computeInvigilationItemPayCost(pick),
        budgetTitle: budget.examTitle,
        matchedTeacher: !!mine,
      };
    }
    case 'EXAM_MARKER': {
      const allShares: Array<{ teacherId: string; teacherName: string; amount: number }> = [];
      for (const m of budget.markingItems) {
        allShares.push({
          teacherId: m.teacherId,
          teacherName: m.teacherName,
          amount: computeMarkingItemPayTotal(m),
        });
        for (const extra of m.extraMarkers || []) {
          allShares.push({
            teacherId: extra.teacherId,
            teacherName: extra.teacherName,
            amount: Math.max(0, Math.round(extra.amount || 0)),
          });
        }
      }
      if (allShares.length === 0) return null;
      const mine = allShares.filter((s) => matchesTeacher(s.teacherId, s.teacherName));
      if (mine.length > 0) {
        const sumMine = mine.reduce((acc, s) => acc + s.amount, 0);
        return { amount: sumMine, budgetTitle: budget.examTitle, matchedTeacher: true };
      }
      return { amount: allShares[0].amount, budgetTitle: budget.examTitle, matchedTeacher: false };
    }
    case 'EXAM_CONSTRUCTOR': {
      const items = budget.prepItems;
      if (items.length === 0) return null;
      const mine = items.filter((i) => matchesTeacher(i.teacherId, i.teacherName));
      if (mine.length > 0) {
        const sumMine = mine.reduce((acc, i) => acc + computePrepItemPayTotal(i), 0);
        return { amount: sumMine, budgetTitle: budget.examTitle, matchedTeacher: true };
      }
      return {
        amount: computePrepItemPayTotal(items[0]),
        budgetTitle: budget.examTitle,
        matchedTeacher: false,
      };
    }
    case 'LAB_TECHNICIAN': {
      const labPayees = budget.labPayees || [];
      const mine = labPayees.filter((p) => matchesTeacher(p.teacherId, p.teacherName));
      if (mine.length > 0) {
        const sumMine = mine.reduce((acc, p) => acc + Math.max(0, Math.round(p.amount || 0)), 0);
        return { amount: sumMine, budgetTitle: budget.examTitle, matchedTeacher: true };
      }
      if (budget.labPracticalCost > 0) {
        return {
          amount: Math.max(0, Math.round(budget.labPracticalCost)),
          budgetTitle: budget.examTitle,
          matchedTeacher: Boolean(
            matchesTeacher(budget.labTechnicianId, budget.labTechnicianName)
          ),
        };
      }
      return null;
    }
    default: {
      // Check if teacher appears in production/compilation/lab payees for non-exam roles toggled Paid
      const customPayees = [
        ...(budget.productionPayees || []),
        ...(budget.compilationPayees || []),
        ...(budget.labPayees || []),
      ];
      const mine = customPayees.filter((p) => matchesTeacher(p.teacherId, p.teacherName));
      if (mine.length > 0) {
        const sumMine = mine.reduce((acc, p) => acc + Math.max(0, Math.round(p.amount || 0)), 0);
        return { amount: sumMine, budgetTitle: budget.examTitle, matchedTeacher: true };
      }
      return null;
    }
  }
}

export function isExamSecurityRole(role: TeacherRole): boolean {
  return role === 'EXAM_SUPERVISOR' || role === 'EXAM_INVIGILATOR';
}

export function defaultDutiesForRole(role: TeacherRole, lang: Language): string {
  if (lang === 'SW') {
    const swMap: Record<TeacherRole, string> = {
      CLASS_TEACHER:
        'Kusimamia mahudhurio ya kila siku ya wanafunzi, nidhamu ya darasa, usafi, na ufuatiliaji wa maendeleo ya taaluma na kutoa taarifa kwa wazazi na Ofisi ya Taaluma.',
      SUBJECT_TEACHER:
        'Kuandaa maazimio ya kazi na maandalio ya masomo, kufundisha kwa wakati, kutoa na kusahihisha mazoezi na majaribio, na kuingiza alama za wanafunzi.',
      ACADEMIC:
        'Kuratibu ratiba ya masomo, kusimamia mitihani ya ndani na nje, kuchakata matokeo na kutoa ushauri wa kitaaluma kwa walimu na uongozi wa shule.',
      TEACHER_ON_DUTY:
        'Kusimamia nidhamu na utaratibu wa shule wakati wote wa zamu, kuongoza ukaguzi wa usafi na mikusanyiko, na kuandaa ripoti ya kila siku ya zamu.',
      DISCIPLINE:
        'Kusimamia nidhamu ya wanafunzi, kushughulikia kesi za kinidhamu kwa haki na uwazi, kushirikiana na wazazi na kutoa taarifa kwa Mkuu wa Shule.',
      COUNSELOR:
        'Kutoa ushauri nasaha na mwongozo wa kisaikolojia na kitaaluma kwa wanafunzi, kusikiliza changamoto zao na kuhifadhi usiri wa taarifa zao.',
      MAINTENANCE:
        'Kukagua na kuratibu matengenezo ya majengo, samani, mifumo ya maji na umeme shuleni na kuwasilisha mahitaji ya ukarabati kwa uongozi.',
      ACCOUNTANT:
        'Kutunza kumbukumbu za fedha za shule, kuandaa malipo na risiti halali, kusimamia bajeti na kuwasilisha taarifa za mapato na matumizi.',
      STOREKEEPER:
        'Kupokea, kutunza na kutoa vifaa vya shule kwa kumbukumbu sahihi (leja), kufanya ukaguzi wa stoo na kutoa taarifa ya mahitaji mapya.',
      EXAM_CONSTRUCTOR:
        'Kutunga maswali ya mtihani kulingana na mtaala na jedwali la vipimo, kuandaa mwongozo wa usahihishaji (marking scheme), na kuhifadhi usiri wa mtihani.',
      EXAM_SUPERVISOR:
        'Kusimamia mwenendo mzima wa mtihani, kuhakikisha usalama na usiri wa karatasi za mtihani, kugawa na kukusanya karatasi za majibu kwa wakati.',
      EXAM_INVIGILATOR:
        'Kusimamia watahiniwa ndani ya chumba cha mtihani, kuzuia udanganyifu wa aina yoyote, kufuatilia muda wa mtihani na kukusanya karatasi zote za majibu.',
      EXAM_MARKER:
        'Kusahihisha karatasi za majibu kwa uadilifu na usawa kulingana na mwongozo wa usahihishaji, kuhesabu alama kwa usahihi na kuziwasilisha kwa Ofisi ya Taaluma.',
      LAB_TECHNICIAN:
        'Kuandaa vifaa na kemikali za majaribio ya maabara kwa ajili ya mitihani ya vitendo, kuhakikisha usalama wa maabara na kutunza kumbukumbu za vifaa.',
    };
    return swMap[role];
  }

  const enMap: Record<TeacherRole, string> = {
    CLASS_TEACHER:
      'Oversee daily student attendance, classroom discipline, cleanliness, academic progress tracking, and timely liaison with parents and the Academic Office.',
    SUBJECT_TEACHER:
      'Prepare schemes of work and lesson plans, deliver scheduled lessons, set and mark assignments and tests, and submit accurate student marks on time.',
    ACADEMIC:
      'Coordinate the teaching timetable, supervise internal and external examinations, process results, and advise staff and school leadership on academic standards.',
    TEACHER_ON_DUTY:
      'Supervise overall school order, punctuality, assemblies, and cleanliness throughout the duty period, and submit a signed daily duty report.',
    DISCIPLINE:
      'Maintain student discipline, handle conduct cases fairly and transparently, engage parents where required, and report matters to the Head of School.',
    COUNSELOR:
      'Provide academic, personal, and psychosocial guidance and counseling to students while maintaining strict confidentiality.',
    MAINTENANCE:
      'Inspect and coordinate routine maintenance of school buildings, furniture, water, and electrical facilities, reporting repair needs promptly.',
    ACCOUNTANT:
      'Maintain accurate school financial records, process authorized payments and receipts, monitor budgets, and submit financial reports.',
    STOREKEEPER:
      'Receive, safeguard, and issue school supplies with proper ledger records, conduct stock checks, and report replenishment requirements.',
    EXAM_CONSTRUCTOR:
      'Draft examination papers aligned to the syllabus and table of specifications, prepare the marking scheme, and preserve strict confidentiality.',
    EXAM_SUPERVISOR:
      'Oversee overall conduct of the examination session, safeguard question papers and scripts, and ensure orderly distribution and collection.',
    EXAM_INVIGILATOR:
      'Supervise candidates inside the examination room, prevent any form of malpractice, monitor examination timing, and collect all answer scripts.',
    EXAM_MARKER:
      'Mark answer scripts fairly and consistently using the approved marking scheme, total scores accurately, and submit marks to the Academic Office.',
    LAB_TECHNICIAN:
      'Prepare laboratory apparatus and reagents for practical examinations, enforce safety protocols, and keep accurate equipment records.',
  };
  return enMap[role];
}

export function formatLocalizedDate(dateStr: string | Date, lang: Language): string {
  const date = typeof dateStr === 'string' ? new Date(`${dateStr.slice(0, 10)}T12:00:00`) : dateStr;
  if (Number.isNaN(date.getTime())) return String(dateStr);
  const locale = lang === 'SW' ? 'sw-TZ' : 'en-GB';
  return date.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function generateDefaultRefNo(role: TeacherRole, year: number, lang: Language): string {
  const tag = lang === 'SW' ? 'KUMB' : 'REF';
  const shortRole = role.replace(/^EXAM_/, '').slice(0, 4).toUpperCase();
  const suffix = String(Math.floor(100 + Math.random() * 900));
  return `EMA/${tag}/${year}/${shortRole}/${suffix}`;
}
