export interface StudentProfile {
  id: string;
  name: string;
  major: string;
  gpa: number;
  annualCost: number;
  years: number;
  savings: number;
  effortBudget: number;
  expectedSalary: number;
  baseApr: number;
  firstGen: boolean;
}

export interface FundingItem {
  id: string;
  name: string;
  category: string;
  amount: number;
  effortHours: number;
  winProb: number;
  minGpa: number;
  firstGenOnly: boolean;
  recurring: boolean;
}

export interface EvaluatedFundingItem extends FundingItem {
  eligible: boolean;
  totalPotential: number;
  expectedValue: number;
  roiPerHour: number;
}

export interface KnapsackResult {
  grossDegreeCost: number;
  expectedFreeAid: number;
  baselineLoan: number;
  optimizedLoan: number;
  subsidizedLoan: number;
  unsubsidizedLoan: number;
  totalEffortUsed: number;
  effortCapacity: number;
  selectedItems: EvaluatedFundingItem[];
  skippedItems: EvaluatedFundingItem[];
  statesEvaluated: number;
}

export interface YearlyBalance {
  year: number;
  balance: number;
}

export interface AmortizationResult {
  monthlyPayment: number;
  totalPaid: number;
  totalInterest: number;
  yearlyBalances: YearlyBalance[];
}

export interface StressComparison {
  baseline: AmortizationResult;
  stressed: AmortizationResult;
  optimized: AmortizationResult;
  totalSavingsVsBaseline: number;
  totalSavingsVsStressed: number;
  optimizedDti: number;
  stressedDti: number;
}

export const STUDENT_PRESETS: StudentProfile[] = [
  {
    id: 'cs-public',
    name: 'Aarav — CS Undergrad (Public Univ)',
    major: 'Computer Science',
    gpa: 3.7,
    annualCost: 28000,
    years: 4,
    savings: 6000,
    effortBudget: 45,
    expectedSalary: 82000,
    baseApr: 5.5,
    firstGen: false,
  },
  {
    id: 'premed-private',
    name: 'Maya — First-Gen Pre-Med (Private)',
    major: 'Biology / Pre-Med',
    gpa: 3.9,
    annualCost: 54000,
    years: 4,
    savings: 4000,
    effortBudget: 60,
    expectedSalary: 74000,
    baseApr: 6.8,
    firstGen: true,
  },
  {
    id: 'transfer-eng',
    name: 'Liam — Transfer Engineering',
    major: 'Mechanical Engineering',
    gpa: 3.4,
    annualCost: 18500,
    years: 2,
    savings: 3500,
    effortBudget: 35,
    expectedSalary: 76000,
    baseApr: 5.0,
    firstGen: true,
  },
];

export const FUNDING_CATALOG: FundingItem[] = [
  { id: 'pell-need', name: 'Federal / Need-Based Tuition Grant', category: 'Grant', amount: 7395, effortHours: 4, winProb: 0.92, minGpa: 2.0, firstGenOnly: false, recurring: true },
  { id: 'state-merit', name: 'State Academic Excellence Award', category: 'Merit', amount: 5000, effortHours: 5, winProb: 0.78, minGpa: 3.5, firstGenOnly: false, recurring: true },
  { id: 'stem-fellow', name: 'National STEM Innovators Scholarship', category: 'STEM', amount: 6500, effortHours: 12, winProb: 0.48, minGpa: 3.4, firstGenOnly: false, recurring: true },
  { id: 'firstgen-bridge', name: 'First-Gen Future Leaders Fund', category: 'Access', amount: 5500, effortHours: 8, winProb: 0.68, minGpa: 3.0, firstGenOnly: true, recurring: true },
  { id: 'campus-ra', name: 'Campus Lab / Peer Tutor Work-Study', category: 'Work-Study', amount: 4800, effortHours: 14, winProb: 0.88, minGpa: 2.8, firstGenOnly: false, recurring: true },
  { id: 'local-civic', name: 'Community Civic Foundation Award', category: 'Local', amount: 2500, effortHours: 4, winProb: 0.74, minGpa: 2.5, firstGenOnly: false, recurring: false },
  { id: 'dept-honors', name: 'Departmental Honors Tuition Waiver', category: 'Merit', amount: 4200, effortHours: 7, winProb: 0.65, minGpa: 3.6, firstGenOnly: false, recurring: true },
  { id: 'summer-coop', name: 'Paid Summer Industry Internship', category: 'Co-op', amount: 8500, effortHours: 20, winProb: 0.6, minGpa: 3.0, firstGenOnly: false, recurring: true },
  { id: 'micro-essay', name: 'Open Education Micro-Scholarship', category: 'Micro-Grant', amount: 1500, effortHours: 3, winProb: 0.8, minGpa: 2.0, firstGenOnly: false, recurring: false },
  { id: 'hackathon-bounty', name: 'Student Builder & Research Stipend', category: 'STEM', amount: 3000, effortHours: 9, winProb: 0.62, minGpa: 2.5, firstGenOnly: false, recurring: false },
];

export function solveFundingKnapsack(
  profile: StudentProfile,
  items: FundingItem[] = FUNDING_CATALOG
): KnapsackResult {
  const capacity = Math.max(1, Math.min(120, Math.round(profile.effortBudget || 40)));
  const pool: EvaluatedFundingItem[] = items.map((item) => {
    const gpaOk = profile.gpa >= item.minGpa;
    const fgOk = !item.firstGenOnly || profile.firstGen;
    const eligible = gpaOk && fgOk;
    const multiplier = item.recurring ? profile.years : 1;
    const totalPotential = item.amount * multiplier;
    const expectedValue = Math.round(totalPotential * item.winProb);
    const roiPerHour = Math.round(expectedValue / Math.max(1, item.effortHours));
    return { ...item, eligible, totalPotential, expectedValue, roiPerHour };
  });

  const eligibleItems = pool.filter((x) => x.eligible);
  const n = eligibleItems.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(capacity + 1).fill(0));

  let statesEvaluated = 0;
  for (let i = 1; i <= n; i++) {
    const wt = Math.max(1, Math.round(eligibleItems[i - 1].effortHours));
    const val = eligibleItems[i - 1].expectedValue;
    for (let w = 0; w <= capacity; w++) {
      statesEvaluated++;
      if (wt <= w) {
        dp[i][w] = Math.max(dp[i - 1][w], dp[i - 1][w - wt] + val);
      } else {
        dp[i][w] = dp[i - 1][w];
      }
    }
  }

  const selectedIds = new Set<string>();
  let remW = capacity;
  for (let i = n; i > 0; i--) {
    if (dp[i][remW] !== dp[i - 1][remW]) {
      const chosen = eligibleItems[i - 1];
      selectedIds.add(chosen.id);
      remW -= Math.max(1, Math.round(chosen.effortHours));
    }
  }

  const selectedItems = pool.filter((it) => selectedIds.has(it.id)).sort((a, b) => b.roiPerHour - a.roiPerHour);
  const skippedItems = pool.filter((it) => !selectedIds.has(it.id)).sort((a, b) => b.roiPerHour - a.roiPerHour);

  const grossDegreeCost = profile.annualCost * profile.years;
  const expectedFreeAid = selectedItems.reduce((sum, it) => sum + it.expectedValue, 0);
  const totalEffortUsed = selectedItems.reduce((sum, it) => sum + it.effortHours, 0);
  const baselineLoan = Math.max(0, grossDegreeCost - profile.savings);
  const optimizedLoan = Math.max(0, grossDegreeCost - profile.savings - expectedFreeAid);
  const subsidizedLoan = Math.min(optimizedLoan, 5500 * profile.years);
  const unsubsidizedLoan = Math.max(0, optimizedLoan - subsidizedLoan);

  return {
    grossDegreeCost,
    expectedFreeAid,
    baselineLoan,
    optimizedLoan,
    subsidizedLoan,
    unsubsidizedLoan,
    totalEffortUsed,
    effortCapacity: capacity,
    selectedItems,
    skippedItems,
    statesEvaluated,
  };
}

export function simulateAmortization(
  principal: number,
  annualApr: number,
  termYears: number,
  delayMonths: number
): AmortizationResult {
  const months = termYears * 12;
  const r = annualApr / 100 / 12;
  const accruedPrincipal = principal * Math.pow(1 + r, delayMonths || 0);

  if (accruedPrincipal <= 0) {
    return {
      monthlyPayment: 0,
      totalPaid: 0,
      totalInterest: 0,
      yearlyBalances: Array.from({ length: termYears + 1 }, (_, idx) => ({ year: idx, balance: 0 })),
    };
  }

  const monthlyPayment =
    r === 0
      ? accruedPrincipal / months
      : (accruedPrincipal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);

  let balance = accruedPrincipal;
  const yearlyBalances: YearlyBalance[] = [{ year: 0, balance: Math.round(balance) }];

  for (let m = 1; m <= months; m++) {
    const interest = balance * r;
    const principalPaid = monthlyPayment - interest;
    balance = Math.max(0, balance - principalPaid);
    if (m % 12 === 0) {
      yearlyBalances.push({ year: m / 12, balance: Math.round(balance) });
    }
  }

  const totalPaid = monthlyPayment * months;
  return {
    monthlyPayment: Math.round(monthlyPayment),
    totalPaid: Math.round(totalPaid),
    totalInterest: Math.round(Math.max(0, totalPaid - principal)),
    yearlyBalances,
  };
}

export function runStressComparison(
  knapsackResult: KnapsackResult,
  profile: StudentProfile,
  rateShock: number,
  jobDelayMonths: number
): StressComparison {
  const baseApr = profile.baseApr || 5.5;
  const baseline = simulateAmortization(knapsackResult.baselineLoan, baseApr, 10, 0);
  const stressed = simulateAmortization(knapsackResult.baselineLoan, baseApr + rateShock, 10, jobDelayMonths);
  const optimized = simulateAmortization(knapsackResult.optimizedLoan, Math.max(3.5, baseApr - 0.5), 10, 0);

  const monthlyIncome = (profile.expectedSalary || 70000) / 12;
  const optimizedDti = monthlyIncome > 0 ? Math.round((optimized.monthlyPayment / monthlyIncome) * 1000) / 10 : 0;
  const stressedDti = monthlyIncome > 0 ? Math.round((stressed.monthlyPayment / monthlyIncome) * 1000) / 10 : 0;

  return {
    baseline,
    stressed,
    optimized,
    totalSavingsVsBaseline: Math.max(0, baseline.totalPaid - optimized.totalPaid),
    totalSavingsVsStressed: Math.max(0, stressed.totalPaid - optimized.totalPaid),
    optimizedDti,
    stressedDti,
  };
}
