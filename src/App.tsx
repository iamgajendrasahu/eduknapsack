import { useState, useMemo, useEffect, type FormEvent } from 'react';
import {
  Calculator,
  TrendingDown,
  BookOpen,
  Cpu,
  Download,
  Printer,
  Plus,
  Award,
  Sliders,
  ShieldCheck,
  FileText,
  Info,
  ExternalLink,
  CheckCircle2,
  ArrowLeft,
  Trash2,
  Copy,
  Check,
} from 'lucide-react';
import {
  STUDENT_PRESETS,
  FUNDING_CATALOG,
  solveFundingKnapsack,
  runStressComparison,
  type StudentProfile,
  type FundingItem,
  type EvaluatedFundingItem,
  type StressComparison,
} from './engine';

type TabId = 'optimizer' | 'stress' | 'coach' | 'math';
type PageId = 'workspace' | 'about' | 'privacy' | 'terms';
type Currency = 'USD' | 'INR';
type AppStatus = 'Not Started' | 'Drafting' | 'Submitted';

const CURRENCY_META: Record<Currency, { symbol: string; rate: number; locale: string }> = {
  USD: { symbol: '$', rate: 1, locale: 'en-US' },
  INR: { symbol: '₹', rate: 86, locale: 'en-IN' },
};

function fmtMoney(n: number, currency: Currency): string {
  const meta = CURRENCY_META[currency];
  return meta.symbol + Math.round((n || 0) * meta.rate).toLocaleString(meta.locale);
}

function fmtAxis(val: number, currency: Currency): string {
  const converted = Math.round(val * CURRENCY_META[currency].rate);
  if (currency === 'INR') {
    return '₹' + (converted / 100000).toFixed(1) + 'L';
  }
  return '$' + Math.round(converted / 1000) + 'k';
}

function DebtTrajectoryChart({
  comparison,
  currency,
}: {
  comparison: StressComparison;
  currency: Currency;
}) {
  const w = 660;
  const h = 240;
  const padL = 62;
  const padR = 20;
  const padT = 18;
  const padB = 34;

  const maxVal = Math.max(
    10000,
    comparison.stressed.yearlyBalances[0]?.balance ?? 0,
    comparison.baseline.yearlyBalances[0]?.balance ?? 0,
    comparison.optimized.yearlyBalances[0]?.balance ?? 0
  );

  const toX = (yr: number) => padL + (yr / 10) * (w - padL - padR);
  const toY = (val: number) => h - padB - (val / maxVal) * (h - padT - padB);
  const makePath = (pts: { year: number; balance: number }[]) =>
    pts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'}${toX(p.year).toFixed(1)},${toY(p.balance).toFixed(1)}`)
      .join(' ');

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full min-w-[460px] h-auto">
        {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
          const val = Math.round(maxVal * t);
          const y = toY(val);
          return (
            <g key={idx}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeWidth="1" />
              <text x={padL - 10} y={y + 4} fill="#64748b" fontSize="10.5" textAnchor="end">
                {fmtAxis(val, currency)}
              </text>
            </g>
          );
        })}
        {[0, 2, 4, 6, 8, 10].map((yr) => (
          <text key={yr} x={toX(yr)} y={h - 10} fill="#64748b" fontSize="10.5" textAnchor="middle">
            Yr {yr}
          </text>
        ))}
        <path
          d={makePath(comparison.stressed.yearlyBalances)}
          fill="none"
          stroke="#e11d48"
          strokeWidth="2.4"
          strokeDasharray="6 4"
        />
        <path
          d={makePath(comparison.baseline.yearlyBalances)}
          fill="none"
          stroke="#d97706"
          strokeWidth="2.4"
        />
        <path
          d={makePath(comparison.optimized.yearlyBalances)}
          fill="none"
          stroke="#059669"
          strokeWidth="3.2"
        />
      </svg>
      <div className="flex flex-wrap gap-5 text-xs text-slate-600 mt-3 px-2">
        <span className="flex items-center gap-2">
          <span className="w-3.5 h-1 bg-rose-600 inline-block rounded-full" /> Stressed (APR Shock + Delay)
        </span>
        <span className="flex items-center gap-2">
          <span className="w-3.5 h-1 bg-amber-600 inline-block rounded-full" /> Unoptimized Baseline
        </span>
        <span className="flex items-center gap-2">
          <span className="w-3.5 h-1 bg-emerald-600 inline-block rounded-full" /> EduKnapsack Optimal Plan
        </span>
      </div>
    </div>
  );
}

export default function App() {
  const [page, setPage] = useState<PageId>('workspace');
  const [currency, setCurrency] = useState<Currency>('USD');
  const [profile, setProfile] = useState<StudentProfile>(STUDENT_PRESETS[0]);
  const [tab, setTab] = useState<TabId>('optimizer');
  const [rateShock, setRateShock] = useState<number>(2.0);
  const [jobDelay, setJobDelay] = useState<number>(6);
  const [customItems, setCustomItems] = useState<FundingItem[]>(FUNDING_CATALOG);
  const [newGrant, setNewGrant] = useState({ name: '', amount: 3500, effortHours: 6, winProb: 0.7 });
  const [statusMap, setStatusMap] = useState<Record<string, AppStatus>>(() => {
    try {
      return JSON.parse(localStorage.getItem('ek_status') || '{}') as Record<string, AppStatus>;
    } catch {
      return {};
    }
  });
  const [essayTarget, setEssayTarget] = useState<EvaluatedFundingItem | null>(null);
  const [copiedEssay, setCopiedEssay] = useState(false);
  const [clearedNotice, setClearedNotice] = useState(false);

  useEffect(() => {
    localStorage.setItem('ek_status', JSON.stringify(statusMap));
  }, [statusMap]);

  const navigateTo = (nextPage: PageId) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const knapsack = useMemo(() => solveFundingKnapsack(profile, customItems), [profile, customItems]);
  const comparison = useMemo(
    () => runStressComparison(knapsack, profile, rateShock, jobDelay),
    [knapsack, profile, rateShock, jobDelay]
  );

  const updateField = <K extends keyof StudentProfile>(key: K, val: StudentProfile[K]) => {
    setProfile((prev) => ({ ...prev, [key]: val }));
  };

  const addCustomGrant = (e: FormEvent) => {
    e.preventDefault();
    if (!newGrant.name.trim()) return;
    const item: FundingItem = {
      id: `custom-${Date.now()}`,
      name: newGrant.name.trim(),
      category: 'Custom',
      amount: Number(newGrant.amount) || 2000,
      effortHours: Math.max(1, Number(newGrant.effortHours) || 5),
      winProb: Math.min(1, Math.max(0.1, Number(newGrant.winProb) || 0.7)),
      minGpa: 0,
      firstGenOnly: false,
      recurring: false,
    };
    setCustomItems((prev) => [item, ...prev]);
    setNewGrant({ name: '', amount: 3500, effortHours: 6, winProb: 0.7 });
  };

  const cycleStatus = (id: string) => {
    const order: AppStatus[] = ['Not Started', 'Drafting', 'Submitted'];
    const cur = statusMap[id] ?? 'Not Started';
    const next = order[(order.indexOf(cur) + 1) % order.length];
    setStatusMap((prev) => ({ ...prev, [id]: next }));
  };

  const copyEssayBlueprint = () => {
    if (!essayTarget) return;
    const text = [
      `Scholarship Essay Blueprint: ${essayTarget.name} (${fmtMoney(essayTarget.amount, currency)}/yr)`,
      `1. Hook (50 words): Connect your journey in ${profile.major}${profile.firstGen ? ' as a first-generation student' : ''} with a specific real-world challenge you aim to solve.`,
      `2. Evidence of Grit (150 words): Highlight maintaining a ${profile.gpa} GPA while actively closing a ${fmtMoney(knapsack.baselineLoan, currency)} funding gap through disciplined planning.`,
      `3. Measurable Impact (100 words): Explain how this ${essayTarget.category} award lowers long-term borrowing and allows you to focus on research, leadership, and community impact.`,
    ].join('\n\n');
    navigator.clipboard?.writeText(text);
    setCopiedEssay(true);
    setTimeout(() => setCopiedEssay(false), 1800);
  };

  const clearSavedData = () => {
    localStorage.removeItem('ek_status');
    setStatusMap({});
    setClearedNotice(true);
    setTimeout(() => setClearedNotice(false), 2500);
  };

  const exportPlan = () => {
    const report = {
      application: 'EduKnapsack — College Funding Optimization Suite',
      currency,
      studentProfile: profile,
      knapsackOptimization: {
        grossDegreeCost: knapsack.grossDegreeCost,
        expectedFreeAidUnlocked: knapsack.expectedFreeAid,
        optimizedLoanNeeded: knapsack.optimizedLoan,
        effortHoursUsed: knapsack.totalEffortUsed,
        dpStatesEvaluated: knapsack.statesEvaluated,
        selectedFundingStack: knapsack.selectedItems.map((i) => ({
          name: i.name,
          expectedValue: i.expectedValue,
          effortHours: i.effortHours,
          roiPerHour: i.roiPerHour,
        })),
      },
      tenYearStressTest: {
        optimizedMonthlyPayment: comparison.optimized.monthlyPayment,
        stressedMonthlyPayment: comparison.stressed.monthlyPayment,
        totalLifetimeSavingsVsStressed: comparison.totalSavingsVsStressed,
        optimizedDebtToIncomePct: comparison.optimizedDti,
      },
      generatedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'eduknapsack-funding-plan.json';
    a.click();
  };

  const aidCoveragePct =
    knapsack.grossDegreeCost > 0
      ? Math.min(100, Math.round(((knapsack.expectedFreeAid + profile.savings) / knapsack.grossDegreeCost) * 100))
      : 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col antialiased">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <button onClick={() => navigateTo('workspace')} className="flex items-center gap-3 text-left group">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-sm shadow-sm group-hover:bg-blue-700 transition">
              EK
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-base tracking-tight text-slate-900">EduKnapsack</span>
                <span className="hidden sm:inline-block text-[11px] font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  v2.0
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block">College Funding &amp; Loan Optimization Suite</p>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-1">
            {(
              [
                { id: 'workspace', label: 'Workspace' },
                { id: 'about', label: 'About' },
                { id: 'privacy', label: 'Privacy Policy' },
                { id: 'terms', label: 'Terms' },
              ] as const
            ).map((nav) => (
              <button
                key={nav.id}
                onClick={() => navigateTo(nav.id)}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition ${
                  page === nav.id
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {nav.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
              {(['USD', 'INR'] as const).map((cur) => (
                <button
                  key={cur}
                  onClick={() => setCurrency(cur)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                    currency === cur
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cur === 'USD' ? 'USD ($)' : 'INR (₹)'}
                </button>
              ))}
            </div>

            <button
              onClick={exportPlan}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 border border-slate-300 transition"
            >
              <Download className="w-3.5 h-3.5" /> Export
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white shadow-xs transition"
            >
              <Printer className="w-3.5 h-3.5" /> PDF
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {page === 'workspace' && (
          <div className="space-y-6">
            <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full mb-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                    0/1 Dynamic Programming Engine · Cosmo Hacks 2026
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                    Optimize your college funding with exact mathematics.
                  </h1>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    Allocate your limited scholarship application hours for maximum debt-free aid, simulate 10-year loan stress scenarios, and manage your application pipeline in one workspace.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 no-print">
                  {STUDENT_PRESETS.map((p) => {
                    const active = profile.id === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => setProfile(p)}
                        className={`px-3.5 py-2.5 rounded-xl text-left border transition ${
                          active
                            ? 'bg-blue-50 border-blue-600 ring-1 ring-blue-600'
                            : 'bg-slate-50 border-slate-200 hover:bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className={`text-xs font-semibold ${active ? 'text-blue-800' : 'text-slate-800'}`}>
                          {p.name}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          GPA {p.gpa} · {p.years} yrs · {p.effortBudget} hrs
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                <div className="text-xs font-medium text-slate-500">Gross {profile.years}-Year Cost</div>
                <div className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                  {fmtMoney(knapsack.grossDegreeCost, currency)}
                </div>
                <div className="text-xs text-slate-500 mt-1.5">
                  {fmtMoney(profile.annualCost, currency)}/yr · {aidCoveragePct}% debt-free covered
                </div>
              </div>

              <div className="bg-white border border-emerald-200 rounded-2xl p-5 shadow-xs">
                <div className="text-xs font-medium text-emerald-700">Optimal Free Aid Unlocked</div>
                <div className="text-2xl font-bold text-emerald-700 mt-1.5 tabular-nums">
                  {fmtMoney(knapsack.expectedFreeAid, currency)}
                </div>
                <div className="text-xs text-slate-600 mt-1.5">
                  {knapsack.selectedItems.length} awards · {knapsack.totalEffortUsed}/{knapsack.effortCapacity} hrs used
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                <div className="text-xs font-medium text-slate-500">Net Loan Required</div>
                <div className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                  {fmtMoney(knapsack.optimizedLoan, currency)}
                </div>
                <div className="text-xs text-slate-500 mt-1.5">
                  Down from {fmtMoney(knapsack.baselineLoan, currency)} unoptimized
                </div>
              </div>

              <div className="bg-blue-600 border border-blue-700 rounded-2xl p-5 shadow-xs text-white">
                <div className="text-xs font-medium text-blue-100">10-Year Stress-Test Savings</div>
                <div className="text-2xl font-bold mt-1.5 tabular-nums">
                  {fmtMoney(comparison.totalSavingsVsStressed, currency)}
                </div>
                <div className="text-xs text-blue-100 mt-1.5">
                  Monthly: {fmtMoney(comparison.optimized.monthlyPayment, currency)} ({comparison.optimizedDti}% DTI)
                </div>
              </div>
            </section>

            <div className="bg-white border border-slate-200 rounded-xl p-1.5 inline-flex flex-wrap gap-1 shadow-xs no-print">
              {(
                [
                  { id: 'optimizer', label: '1. Knapsack Optimizer', icon: Calculator },
                  { id: 'stress', label: '2. 10-Yr Stress-Tester', icon: TrendingDown },
                  { id: 'coach', label: '3. Tracker & Essay Coach', icon: BookOpen },
                  { id: 'math', label: '4. DP Telemetry', icon: Cpu },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
                      tab === t.id
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            {tab === 'optimizer' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                    <Sliders className="w-4 h-4 text-blue-600" />
                    <h2 className="text-sm font-semibold text-slate-900">Student Financial Constraints</h2>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-slate-600 font-medium">Annual College Cost</span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {fmtMoney(profile.annualCost, currency)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={8000}
                      max={85000}
                      step={500}
                      value={profile.annualCost}
                      onChange={(e) => updateField('annualCost', Number(e.target.value))}
                      className="w-full accent-blue-600"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-slate-600 font-medium">Effort Budget (Knapsack Capacity)</span>
                      <span className="font-semibold text-blue-700 tabular-nums">{profile.effortBudget} hrs</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={90}
                      step={1}
                      value={profile.effortBudget}
                      onChange={(e) => updateField('effortBudget', Number(e.target.value))}
                      className="w-full accent-blue-600"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-slate-600 font-medium">Family / Personal Savings</span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {fmtMoney(profile.savings, currency)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={50000}
                      step={500}
                      value={profile.savings}
                      onChange={(e) => updateField('savings', Number(e.target.value))}
                      className="w-full accent-blue-600"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-slate-600 block mb-1">GPA (0–4.0)</label>
                      <input
                        type="number"
                        step={0.1}
                        min={1}
                        max={4}
                        value={profile.gpa}
                        onChange={(e) => updateField('gpa', Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600 block mb-1">Degree Duration</label>
                      <select
                        value={profile.years}
                        onChange={(e) => updateField('years', Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {[2, 3, 4, 5].map((y) => (
                          <option key={y} value={y}>
                            {y} Years
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={profile.firstGen}
                      onChange={(e) => updateField('firstGen', e.target.checked)}
                      className="rounded accent-blue-600 w-4 h-4"
                    />
                    First-Generation College Student
                  </label>

                  <form onSubmit={addCustomGrant} className="pt-4 border-t border-slate-200 space-y-2.5">
                    <div className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                      <Plus className="w-3.5 h-3.5 text-blue-600" /> Add Custom Scholarship (USD base)
                    </div>
                    <input
                      value={newGrant.name}
                      onChange={(e) => setNewGrant({ ...newGrant, name: e.target.value })}
                      placeholder="e.g. Regional Merit Foundation Grant"
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        value={newGrant.amount}
                        onChange={(e) => setNewGrant({ ...newGrant, amount: Number(e.target.value) })}
                        placeholder="Amount ($)"
                        className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900"
                      />
                      <input
                        type="number"
                        value={newGrant.effortHours}
                        onChange={(e) => setNewGrant({ ...newGrant, effortHours: Number(e.target.value) })}
                        placeholder="Effort hrs"
                        className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white transition"
                    >
                      Add to Optimization Pool
                    </button>
                  </form>
                </div>

                <div className="lg:col-span-8 space-y-5">
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                        <Award className="w-4 h-4 text-emerald-600" />
                        Optimal Packed Funding Stack ({knapsack.selectedItems.length} Selected)
                      </h2>
                      <span className="text-xs text-slate-600">
                        Capacity Utilized:{' '}
                        <strong className="text-slate-900">
                          {knapsack.totalEffortUsed} / {knapsack.effortCapacity} hrs
                        </strong>
                      </span>
                    </div>

                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.min(100, Math.round((knapsack.totalEffortUsed / knapsack.effortCapacity) * 100))}%`,
                        }}
                      />
                    </div>

                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                      {knapsack.selectedItems.map((item) => (
                        <div
                          key={item.id}
                          className="p-4 bg-white hover:bg-slate-50/80 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              <span className="text-sm font-semibold text-slate-900">{item.name}</span>
                              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                                {item.category}
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 mt-1 pl-6">
                              {item.effortHours} hrs effort · {Math.round(item.winProb * 100)}% probability ·{' '}
                              <strong className="text-emerald-700">
                                {fmtMoney(item.roiPerHour, currency)}/hr effective ROI
                              </strong>
                            </div>
                          </div>
                          <div className="sm:text-right pl-6 sm:pl-0 shrink-0">
                            <div className="text-base font-bold text-emerald-700 tabular-nums">
                              {fmtMoney(item.expectedValue, currency)}
                            </div>
                            <div className="text-[11px] text-slate-500">Expected {profile.years}-yr value</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Excluded by Solver (Lower $/hr Yield or Eligibility Constraints)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {knapsack.skippedItems.map((item) => (
                        <div
                          key={item.id}
                          className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex justify-between items-center gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-700 truncate">{item.name}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {!item.eligible
                                ? 'Ineligible (GPA / First-Gen rule)'
                                : `${item.effortHours} hrs · ${fmtMoney(item.roiPerHour, currency)}/hr`}
                            </div>
                          </div>
                          <span className="text-xs font-semibold text-slate-600 tabular-nums shrink-0">
                            {fmtMoney(item.expectedValue, currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === 'stress' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Macroeconomic Risk Controls</h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Stress-test how APR hikes and post-graduation employment delays compound over a 10-year repayment horizon.
                    </p>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-slate-600 font-medium">Interest Rate Shock</span>
                      <span className="font-semibold text-rose-600 tabular-nums">+{rateShock.toFixed(1)}% APR</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={4}
                      step={0.5}
                      value={rateShock}
                      onChange={(e) => setRateShock(Number(e.target.value))}
                      className="w-full accent-rose-600"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-slate-600 font-medium">Post-Grad Job Search Delay</span>
                      <span className="font-semibold text-rose-600 tabular-nums">{jobDelay} months</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={12}
                      step={1}
                      value={jobDelay}
                      onChange={(e) => setJobDelay(Number(e.target.value))}
                      className="w-full accent-rose-600"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-slate-600 font-medium">Expected Starting Salary</span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {fmtMoney(profile.expectedSalary, currency)}/yr
                      </span>
                    </div>
                    <input
                      type="range"
                      min={35000}
                      max={140000}
                      step={2500}
                      value={profile.expectedSalary}
                      onChange={(e) => updateField('expectedSalary', Number(e.target.value))}
                      className="w-full accent-blue-600"
                    />
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Stressed Monthly:</span>
                      <strong className="text-rose-600 tabular-nums">
                        {fmtMoney(comparison.stressed.monthlyPayment, currency)} ({comparison.stressedDti}% DTI)
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Optimal Monthly:</span>
                      <strong className="text-emerald-700 tabular-nums">
                        {fmtMoney(comparison.optimized.monthlyPayment, currency)} ({comparison.optimizedDti}% DTI)
                      </strong>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-slate-200">
                      <span className="text-slate-700 font-medium">Debt-to-Income Status:</span>
                      <strong className={comparison.optimizedDti <= 10 ? 'text-emerald-700' : 'text-amber-700'}>
                        {comparison.optimizedDti <= 10 ? 'Healthy (<10%)' : 'Moderate'}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h2 className="text-sm font-semibold text-slate-900">
                      10-Year Remaining Loan Balance Trajectory
                    </h2>
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Saves {fmtMoney(comparison.totalSavingsVsStressed, currency)} over 10 yrs
                    </span>
                  </div>

                  <DebtTrajectoryChart comparison={comparison} currency={currency} />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                    <div className="p-4 rounded-xl bg-rose-50/60 border border-rose-200">
                      <div className="text-[11px] uppercase tracking-wider text-rose-700 font-semibold">
                        Stressed Worst-Case
                      </div>
                      <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                        {fmtMoney(comparison.stressed.totalPaid, currency)}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        Interest: {fmtMoney(comparison.stressed.totalInterest, currency)}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200">
                      <div className="text-[11px] uppercase tracking-wider text-amber-800 font-semibold">
                        Unoptimized Baseline
                      </div>
                      <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                        {fmtMoney(comparison.baseline.totalPaid, currency)}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        Interest: {fmtMoney(comparison.baseline.totalInterest, currency)}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
                      <div className="text-[11px] uppercase tracking-wider text-emerald-800 font-semibold">
                        EduKnapsack Optimal
                      </div>
                      <div className="text-xl font-bold text-emerald-800 mt-1 tabular-nums">
                        {fmtMoney(comparison.optimized.totalPaid, currency)}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        Interest: {fmtMoney(comparison.optimized.totalInterest, currency)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === 'coach' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">Application Execution Pipeline</h2>
                    <span className="text-xs text-slate-500">Saved locally in browser</span>
                  </div>

                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                    {knapsack.selectedItems.map((item) => {
                      const st = statusMap[item.id] ?? 'Not Started';
                      const badge =
                        st === 'Submitted'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : st === 'Drafting'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200';
                      return (
                        <div
                          key={item.id}
                          className="p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div>
                            <div className="text-sm font-semibold text-slate-900">{item.name}</div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              Expected Value: {fmtMoney(item.expectedValue, currency)} · Est. {item.effortHours} hrs
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => setEssayTarget(item)}
                              className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold border border-blue-200 transition"
                            >
                              Essay Outline
                            </button>
                            <button
                              onClick={() => cycleStatus(item.id)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${badge}`}
                            >
                              {st}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">Tailored Scholarship Essay Blueprint</h2>
                    {essayTarget && (
                      <button
                        onClick={copyEssayBlueprint}
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
                      >
                        {copiedEssay ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedEssay ? 'Copied' : 'Copy'}
                      </button>
                    )}
                  </div>

                  {essayTarget ? (
                    <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
                      <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 font-semibold">
                        {essayTarget.name} ({fmtMoney(essayTarget.amount, currency)}/yr)
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                        <strong className="text-slate-900 block mb-1">1. Opening Hook (50 words)</strong>
                        Connect your academic path in <strong>{profile.major}</strong>{' '}
                        {profile.firstGen ? 'as a first-generation college student ' : ''}with a concrete real-world problem you intend to solve.
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                        <strong className="text-slate-900 block mb-1">2. Evidence of Grit (150 words)</strong>
                        Highlight maintaining a <strong>{profile.gpa} GPA</strong> while strategically closing a{' '}
                        <strong>{fmtMoney(knapsack.baselineLoan, currency)}</strong> funding gap via structured financial planning.
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                        <strong className="text-slate-900 block mb-1">3. Measurable Impact (100 words)</strong>
                        Show how this <strong>{essayTarget.category}</strong> award lowers long-term debt obligations so you can focus on community impact and graduation.
                      </div>
                    </div>
                  ) : (
                    <div className="p-6 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center text-xs text-slate-500">
                      Select <strong>Essay Outline</strong> on any award in your pipeline to generate a tailored 3-part narrative framework.
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'math' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    0/1 Knapsack Dynamic Programming Architecture
                  </h2>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed max-w-3xl">
                    EduKnapsack models higher education funding as a discrete <strong>0/1 Knapsack Optimization Problem</strong>. Each eligible scholarship, grant, or work-study opportunity has an application effort cost <em>w_i</em> (hours) and a risk-adjusted expected financial yield <em>v_i = Amount × Years × WinProbability</em>. Unlike greedy heuristics, bottom-up dynamic programming guarantees the globally optimal subset for any time budget.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-900 text-emerald-300 font-mono text-xs overflow-x-auto">
                  dp[i][w] = max( dp[i-1][w], dp[i-1][w - effort_i] + expectedValue_i )
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-500 font-medium">DP States Evaluated Live</div>
                    <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                      {knapsack.statesEvaluated}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-500 font-medium">Asymptotic Time Complexity</div>
                    <div className="text-2xl font-bold text-blue-700 mt-1 font-mono">O(N × W)</div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-500 font-medium">Subsidized Loan Cap First</div>
                    <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
                      {fmtMoney(knapsack.subsidizedLoan, currency)}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {page === 'about' && (
          <article className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 shadow-xs space-y-6">
            <button
              onClick={() => navigateTo('workspace')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Optimizer Workspace
            </button>

            <div className="flex items-center gap-3 border-b border-slate-200 pb-5">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center">
                <Info className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">About EduKnapsack</h1>
                <p className="text-xs text-slate-500">Algorithmic Financial Planning for Students Worldwide</p>
              </div>
            </div>

            <section className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
              <h2 className="text-base font-semibold text-slate-900">Our Mission</h2>
              <p>
                Paying for college is one of the highest-stakes optimization decisions students and families ever make, yet most students navigate scholarships and education loans through guesswork. EduKnapsack replaces guesswork with transparent, deterministic mathematics—combining a 0/1 Knapsack Dynamic Programming solver with a 10-year monthly compound loan stress-tester.
              </p>
            </section>

            <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <h3 className="text-sm font-semibold text-slate-900">About the Creator</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Built by <strong>Gajendra Sahu</strong> for <strong>Cosmo Hacks 2026</strong> (Main Division &amp; GradBuddy Track) to help students in both US and international markets evaluate debt-free funding strategies with clarity.
                </p>
                <a
                  href="https://github.com/iamgajendrasahu/eduknapsack"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline pt-1"
                >
                  View Source on GitHub <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <h3 className="text-sm font-semibold text-slate-900">Engineering Stack</h3>
                <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside">
                  <li>React 18 with Strict TypeScript verification</li>
                  <li>Vite 6 production bundling &amp; Tailwind CSS v4</li>
                  <li>Pure client-side DP &amp; amortization engine</li>
                  <li>Automated GitHub Actions CI/CD deployment</li>
                </ul>
              </div>
            </section>
          </article>
        )}

        {page === 'privacy' && (
          <article className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 shadow-xs space-y-6">
            <button
              onClick={() => navigateTo('workspace')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Optimizer Workspace
            </button>

            <div className="flex items-center gap-3 border-b border-slate-200 pb-5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Privacy Policy</h1>
                <p className="text-xs text-slate-500">Effective Date: December 2026 · Local-First Architecture</p>
              </div>
            </div>

            <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
              <div>
                <h2 className="text-base font-semibold text-slate-900 mb-1">1. Zero Server-Side Data Collection</h2>
                <p>
                  EduKnapsack executes all optimization calculations, financial projections, and essay blueprint generation strictly inside your browser. We do not collect, transmit, sell, or store your GPA, family savings, tuition numbers, or scholarship statuses on any remote server.
                </p>
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900 mb-1">2. Local Browser Storage</h2>
                <p>
                  Your scholarship application tracker progress is saved exclusively in your browser&apos;s <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">localStorage</code> under the key <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">ek_status</code> so your checklist persists across refreshes.
                </p>
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900 mb-1">3. Your Data Controls</h2>
                <p className="mb-3">
                  You can export your complete funding plan as a portable JSON file at any time, or permanently erase all locally stored tracker data with a single click below.
                </p>
                <button
                  onClick={clearSavedData}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold border border-rose-200 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear All Local Browser Data
                </button>
                {clearedNotice && (
                  <span className="ml-3 text-xs font-medium text-emerald-700">
                    Local tracker data cleared.
                  </span>
                )}
              </div>
            </div>
          </article>
        )}

        {page === 'terms' && (
          <article className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 shadow-xs space-y-6">
            <button
              onClick={() => navigateTo('workspace')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Optimizer Workspace
            </button>

            <div className="flex items-center gap-3 border-b border-slate-200 pb-5">
              <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Terms &amp; Conditions</h1>
                <p className="text-xs text-slate-500">Last Updated: December 2026</p>
              </div>
            </div>

            <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
              <div>
                <h2 className="text-base font-semibold text-slate-900 mb-1">1. Educational Simulation Purpose</h2>
                <p>
                  EduKnapsack is an educational decision-support tool. All expected aid figures, currency conversions, interest amortizations, and Debt-to-Income ratios are mathematical estimates and do not constitute licensed financial, tax, or legal advice.
                </p>
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900 mb-1">2. No Guarantee of Scholarship Awards</h2>
                <p>
                  Win probabilities and catalog amounts are illustrative models designed to help prioritize student effort. Students must verify official eligibility criteria, deadlines, and loan terms directly with universities, government agencies, and scholarship providers.
                </p>
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900 mb-1">3. Open-Source Availability</h2>
                <p>
                  This software is provided &ldquo;as is&rdquo; without warranty of any kind. Source code is publicly inspectable on GitHub for transparency and educational review.
                </p>
              </div>
            </div>
          </article>
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 mt-14 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-blue-600 text-white font-bold text-xs flex items-center justify-center">
                EK
              </div>
              <span className="font-semibold text-sm text-slate-900">EduKnapsack</span>
            </div>
            <p className="text-xs text-slate-500 max-w-md leading-relaxed">
              Mathematical college funding optimizer powered by 0/1 Knapsack Dynamic Programming and 10-year compound loan amortization stress-testing. Built for students to graduate with clarity and minimal debt.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 mb-3">Platform</h3>
            <ul className="space-y-2 text-xs text-slate-600">
              <li>
                <button
                  onClick={() => {
                    setTab('optimizer');
                    navigateTo('workspace');
                  }}
                  className="hover:text-blue-700 transition"
                >
                  Knapsack Optimizer
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setTab('stress');
                    navigateTo('workspace');
                  }}
                  className="hover:text-blue-700 transition"
                >
                  10-Year Loan Stress-Tester
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setTab('coach');
                    navigateTo('workspace');
                  }}
                  className="hover:text-blue-700 transition"
                >
                  Tracker &amp; Essay Coach
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setTab('math');
                    navigateTo('workspace');
                  }}
                  className="hover:text-blue-700 transition"
                >
                  DP Algorithm Telemetry
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 mb-3">Legal &amp; Info</h3>
            <ul className="space-y-2 text-xs text-slate-600">
              <li>
                <button onClick={() => navigateTo('about')} className="hover:text-blue-700 transition">
                  About &amp; Creator
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('privacy')} className="hover:text-blue-700 transition">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('terms')} className="hover:text-blue-700 transition">
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <a
                  href="https://github.com/iamgajendrasahu/eduknapsack"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-blue-700 transition"
                >
                  GitHub Repository <ExternalLink className="w-3 h-3" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-slate-500">
            <span>© 2026 EduKnapsack · Built by Gajendra Sahu for Cosmo Hacks 2026</span>
            <span>React 18 · TypeScript · Vite 6 · Tailwind CSS v4</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
