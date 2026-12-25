export type RegionId = 'US' | 'IN';

export interface RegionConfig {
  id: RegionId;
  label: string;
  currencyCode: 'USD' | 'INR';
  symbol: '$' | '₹';
  locale: 'en-US' | 'en-IN';
  annualCostMin: number;
  annualCostMax: number;
  annualCostStep: number;
  savingsMax: number;
  savingsStep: number;
  salaryMin: number;
  salaryMax: number;
  salaryStep: number;
  subsidizedCapPerYear: number;
  subsidizedLabel: string;
  customDefaultAmount: number;
}

export interface StudentProfile {
  id: string;
  region: RegionId;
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

export interface FrontierPoint {
  hours: number;
  optimalAid: number;
}

export interface KnapsackResult {
  grossDegreeCost: number;
  expectedFreeAid: number;
  greedyFreeAid: number;
  greedyEffortUsed: number;
  dpAdvantageOverGreedy: number;
  baselineLoan: number;
  optimizedLoan: number;
  subsidizedLoan: number;
  unsubsidizedLoan: number;
  totalEffortUsed: number;
  effortCapacity: number;
  selectedItems: EvaluatedFundingItem[];
  skippedItems: EvaluatedFundingItem[];
  effortFrontier: FrontierPoint[];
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

export interface TermOptionSummary {
  years: number;
  monthlyPayment: number;
  totalInterest: number;
  totalPaid: number;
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

export interface VerificationCheck {
  name: string;
  passed: boolean;
  detail: string;
}

export const REGIONS: Record<RegionId, RegionConfig> = {
  US: {
    id: 'US',
    label: 'United States (USD)',
    currencyCode: 'USD',
    symbol: '$',
    locale: 'en-US',
    annualCostMin: 8000,
    annualCostMax: 85000,
    annualCostStep: 500,
    savingsMax: 50000,
    savingsStep: 500,
    salaryMin: 35000,
    salaryMax: 140000,
    salaryStep: 2500,
    subsidizedCapPerYear: 5500,
    subsidizedLabel: 'Federal Subsidized Loan Cap',
    customDefaultAmount: 3500,
  },
  IN: {
    id: 'IN',
    label: 'India (INR)',
    currencyCode: 'INR',
    symbol: '₹',
    locale: 'en-IN',
    annualCostMin: 60000,
    annualCostMax: 1200000,
    annualCostStep: 10000,
    savingsMax: 1000000,
    savingsStep: 10000,
    salaryMin: 300000,
    salaryMax: 2800000,
    salaryStep: 50000,
    subsidizedCapPerYear: 150000,
    subsidizedLabel: 'PM-Vidyalaxmi / CSIS Subsidy Cap',
    customDefaultAmount: 50000,
  },
};

export const STUDENT_PRESETS_BY_REGION: Record<RegionId, StudentProfile[]> = {
  US: [
    {
      id: 'cs-public',
      region: 'US',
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
      region: 'US',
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
      region: 'US',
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
  ],
  IN: [
    {
      id: 'in-iit-btech',
      region: 'IN',
      name: 'Rohan — B.Tech CSE (IIT / NIT)',
      major: 'Computer Science & Engineering',
      gpa: 3.7,
      annualCost: 260000,
      years: 4,
      savings: 150000,
      effortBudget: 42,
      expectedSalary: 1400000,
      baseApr: 8.5,
      firstGen: false,
    },
    {
      id: 'in-private-eng',
      region: 'IN',
      name: 'Ananya — First-Gen Private B.Tech',
      major: 'Electronics & AI Engineering',
      gpa: 3.8,
      annualCost: 520000,
      years: 4,
      savings: 200000,
      effortBudget: 55,
      expectedSalary: 950000,
      baseApr: 10.2,
      firstGen: true,
    },
    {
      id: 'in-pg-mba',
      region: 'IN',
      name: 'Kabir — M.Tech / MBA Postgrad',
      major: 'Data Science & Management',
      gpa: 3.5,
      annualCost: 650000,
      years: 2,
      savings: 180000,
      effortBudget: 36,
      expectedSalary: 1600000,
      baseApr: 9.2,
      firstGen: true,
    },
  ],
};

export const FUNDING_CATALOG_BY_REGION: Record<RegionId, FundingItem[]> = {
  US: [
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
  ],
  IN: [
    { id: 'nsp-central', name: 'NSP Central Sector Merit Scholarship', category: 'Govt Grant', amount: 20000, effortHours: 4, winProb: 0.88, minGpa: 3.0, firstGenOnly: false, recurring: true },
    { id: 'reliance-ug', name: 'Reliance Foundation UG Scholarship', category: 'Merit', amount: 50000, effortHours: 7, winProb: 0.62, minGpa: 3.4, firstGenOnly: false, recurring: true },
    { id: 'hdfc-parivartan', name: 'HDFC Bank Parivartan ECSS Program', category: 'Access', amount: 75000, effortHours: 8, winProb: 0.66, minGpa: 2.8, firstGenOnly: true, recurring: true },
    { id: 'aicte-tech', name: 'AICTE Pragati / Saksham Tech Grant', category: 'STEM', amount: 50000, effortHours: 5, winProb: 0.78, minGpa: 3.0, firstGenOnly: false, recurring: true },
    { id: 'tata-trusts', name: 'Tata Trusts Higher Education Grant', category: 'Grant', amount: 100000, effortHours: 12, winProb: 0.5, minGpa: 3.3, firstGenOnly: false, recurring: true },
    { id: 'ongc-merit', name: 'ONGC Foundation Merit Scholarship', category: 'Merit', amount: 48000, effortHours: 6, winProb: 0.7, minGpa: 3.2, firstGenOnly: false, recurring: true },
    { id: 'campus-ta-in', name: 'Campus Lab / Teaching Assistantship', category: 'Work-Study', amount: 96000, effortHours: 16, winProb: 0.84, minGpa: 3.1, firstGenOnly: false, recurring: true },
    { id: 'summer-intern-in', name: 'Paid Summer Industry Tech Internship', category: 'Co-op', amount: 180000, effortHours: 20, winProb: 0.6, minGpa: 3.0, firstGenOnly: false, recurring: true },
    { id: 'state-postmatric', name: 'State Post-Matric & E-Kalyan Aid', category: 'Local', amount: 35000, effortHours: 4, winProb: 0.82, minGpa: 2.2, firstGenOnly: false, recurring: true },
    { id: 'sih-research', name: 'Student Innovation & Research Stipend', category: 'STEM', amount: 60000, effortHours: 9, winProb: 0.64, minGpa: 2.5, firstGenOnly: false, recurring: false },
  ],
};

export function solveFundingKnapsack(
  profile: StudentProfile,
  items?: FundingItem[]
): KnapsackResult {
  const catalog = items ?? FUNDING_CATALOG_BY_REGION[profile.region];
  const regionCfg = REGIONS[profile.region];
  const capacity = Math.max(1, Math.min(120, Math.round(profile.effortBudget || 40)));

  const pool: EvaluatedFundingItem[] = catalog.map((item) => {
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

  const greedySorted = [...eligibleItems].sort((a, b) => b.roiPerHour - a.roiPerHour || b.expectedValue - a.expectedValue);
  let greedyRem = capacity;
  let greedyFreeAid = 0;
  let greedyEffortUsed = 0;
  for (const item of greedySorted) {
    const wt = Math.max(1, Math.round(item.effortHours));
    if (wt <= greedyRem) {
      greedyRem -= wt;
      greedyEffortUsed += wt;
      greedyFreeAid += item.expectedValue;
    }
  }

  const step = Math.max(1, Math.round(capacity / 10));
  const effortFrontier: FrontierPoint[] = [];
  for (let w = 0; w <= capacity; w += step) {
    effortFrontier.push({ hours: w, optimalAid: dp[n][w] });
  }
  if (effortFrontier[effortFrontier.length - 1]?.hours !== capacity) {
    effortFrontier.push({ hours: capacity, optimalAid: dp[n][capacity] });
  }

  const selectedItems = pool.filter((it) => selectedIds.has(it.id)).sort((a, b) => b.roiPerHour - a.roiPerHour);
  const skippedItems = pool.filter((it) => !selectedIds.has(it.id)).sort((a, b) => b.roiPerHour - a.roiPerHour);

  const grossDegreeCost = profile.annualCost * profile.years;
  const expectedFreeAid = selectedItems.reduce((sum, it) => sum + it.expectedValue, 0);
  const totalEffortUsed = selectedItems.reduce((sum, it) => sum + it.effortHours, 0);
  const baselineLoan = Math.max(0, grossDegreeCost - profile.savings);
  const optimizedLoan = Math.max(0, grossDegreeCost - profile.savings - expectedFreeAid);
  const subsidizedLoan = Math.min(optimizedLoan, regionCfg.subsidizedCapPerYear * profile.years);
  const unsubsidizedLoan = Math.max(0, optimizedLoan - subsidizedLoan);

  return {
    grossDegreeCost,
    expectedFreeAid,
    greedyFreeAid,
    greedyEffortUsed,
    dpAdvantageOverGreedy: Math.max(0, expectedFreeAid - greedyFreeAid),
    baselineLoan,
    optimizedLoan,
    subsidizedLoan,
    unsubsidizedLoan,
    totalEffortUsed,
    effortCapacity: capacity,
    selectedItems,
    skippedItems,
    effortFrontier,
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

export function compareRepaymentTerms(principal: number, annualApr: number): TermOptionSummary[] {
  return [5, 10, 15, 20].map((years) => {
    const sim = simulateAmortization(principal, annualApr, years, 0);
    return {
      years,
      monthlyPayment: sim.monthlyPayment,
      totalInterest: sim.totalInterest,
      totalPaid: sim.totalPaid,
    };
  });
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

export function runBuiltInVerificationTests(): VerificationCheck[] {
  const trapProfile: StudentProfile = {
    id: 'verify-dp',
    region: 'US',
    name: 'Verification Case',
    major: 'CS',
    gpa: 3.8,
    annualCost: 20000,
    years: 1,
    savings: 0,
    effortBudget: 10,
    expectedSalary: 70000,
    baseApr: 5.5,
    firstGen: false,
  };
  const trapCatalog: FundingItem[] = [
    { id: 'g1', name: 'Greedy Trap', category: 'Merit', amount: 6000, effortHours: 6, winProb: 1, minGpa: 2, firstGenOnly: false, recurring: false },
    { id: 'p1', name: 'Optimal A', category: 'Grant', amount: 4500, effortHours: 5, winProb: 1, minGpa: 2, firstGenOnly: false, recurring: false },
    { id: 'p2', name: 'Optimal B', category: 'Grant', amount: 4500, effortHours: 5, winProb: 1, minGpa: 2, firstGenOnly: false, recurring: false },
  ];
  const trapRes = solveFundingKnapsack(trapProfile, trapCatalog);

  const lowGpaProfile = { ...STUDENT_PRESETS_BY_REGION.US[0], gpa: 2.2, firstGen: false };
  const eligRes = solveFundingKnapsack(lowGpaProfile);
  const eligOk = eligRes.selectedItems.every((it) => it.minGpa <= 2.2 && !it.firstGenOnly);

  const inRes = solveFundingKnapsack(STUDENT_PRESETS_BY_REGION.IN[0]);
  const monoOk = inRes.effortFrontier.every(
    (pt, idx, arr) => idx === 0 || pt.optimalAid >= arr[idx - 1].optimalAid
  );

  const terms = compareRepaymentTerms(500000, 9.0);
  const termsOk =
    terms.length === 4 &&
    terms[0].totalInterest < terms[1].totalInterest &&
    terms[1].totalInterest < terms[2].totalInterest &&
    terms[2].totalInterest < terms[3].totalInterest;

  return [
    {
      name: '0/1 DP Beats Greedy Counterexample',
      passed: trapRes.expectedFreeAid === 9000 && trapRes.greedyFreeAid === 6000,
      detail: `DP selected $${trapRes.expectedFreeAid.toLocaleString()} vs Greedy $${trapRes.greedyFreeAid.toLocaleString()} within 10h cap`,
    },
    {
      name: 'GPA & First-Gen Eligibility Guards',
      passed: eligOk,
      detail: 'All selected awards strictly satisfy minGPA <= 2.2 and non-first-gen rules',
    },
    {
      name: 'India (INR) Monotonic Effort Frontier',
      passed: monoOk && inRes.totalEffortUsed <= STUDENT_PRESETS_BY_REGION.IN[0].effortBudget,
      detail: `Verified non-decreasing DP frontier across ${inRes.effortFrontier.length} capacity steps`,
    },
    {
      name: 'Compound Amortization Term Escalation',
      passed: termsOk,
      detail: 'Confirmed strict lifetime interest escalation across 5, 10, 15, and 20-year terms',
    },
  ];
}
