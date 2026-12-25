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
type AppStatus = 'Not Started' | 'Drafting' | 'Submitted';

function fmtMoney(n: number): string {
  return '$' + Math.round(n || 0).toLocaleString('en-US');
}

function DebtTrajectoryChart({ comparison }: { comparison: StressComparison }) {
  const w = 640;
  const h = 230;
  const padL = 56;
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
    pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${toX(p.year).toFixed(1)},${toY(p.balance).toFixed(1)}`).join(' ');

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full min-w-[460px] h-auto">
        {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
          const val = Math.round(maxVal * t);
          const y = toY(val);
          return (
            <g key={idx}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#1e293b" strokeWidth="1" />
              <text x={padL - 8} y={y + 4} fill="#94a3b8" fontSize="10" textAnchor="end">
                ${Math.round(val / 1000)}k
              </text>
            </g>
          );
        })}
        {[0, 2, 4, 6, 8, 10].map((yr) => (
          <text key={yr} x={toX(yr)} y={h - 10} fill="#94a3b8" fontSize="10" textAnchor="middle">
            Yr {yr}
          </text>
        ))}
        <path d={makePath(comparison.stressed.yearlyBalances)} fill="none" stroke="#f43f5e" strokeWidth="2.5" strokeDasharray="6 4" />
        <path d={makePath(comparison.baseline.yearlyBalances)} fill="none" stroke="#f59e0b" strokeWidth="2.5" />
        <path d={makePath(comparison.optimized.yearlyBalances)} fill="none" stroke="#10b981" strokeWidth="3.2" />
      </svg>
      <div className="flex flex-wrap gap-4 text-[11px] text-slate-300 mt-2 px-2">
        <span className="flex items-center gap-1.5"><span className="w-3 h-1 bg-rose-500 inline-block" /> Stressed (Shock + Delay)</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-1 bg-amber-500 inline-block" /> Unoptimized Baseline</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-1 bg-emerald-500 inline-block" /> EduKnapsack Optimal Plan</span>
      </div>
    </div>
  );
}

export default function App() {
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

  useEffect(() => {
    localStorage.setItem('ek_status', JSON.stringify(statusMap));
  }, [statusMap]);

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

  const exportPlan = () => {
    const report = {
      app: 'EduKnapsack — React + TypeScript Edition (Cosmo Hacks 2026)',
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
    <div className="min-h-screen bg-slate-950 text-slate-100 antialiased">
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center font-black text-slate-950 text-sm shadow-lg shadow-emerald-500/20">
                EK
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-white">EduKnapsack</h1>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                React + TypeScript + Vite
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                Cosmo Hacks 2026
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 mt-1.5">
              Pack your optimal college funding stack using 0/1 Dynamic Programming — maximize debt-free aid per hour of effort and stress-test 10-year loan risk.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 no-print">
            <button onClick={exportPlan} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white border border-slate-700 transition">
              <Download className="w-3.5 h-3.5" /> Export JSON
            </button>
            <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white transition">
              <Printer className="w-3.5 h-3.5" /> Print / PDF
            </button>
          </div>
        </header>

        <section className="flex flex-wrap items-center gap-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-3 no-print">
          <span className="text-xs font-bold text-slate-400 px-2">1-Click Demo Profiles:</span>
          {STUDENT_PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => setProfile(p)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                profile.id === p.id
                  ? 'bg-emerald-600 text-white shadow'
                  : 'bg-slate-950 text-slate-300 hover:bg-slate-800 border border-slate-800'
              }`}
            >
              {p.name}
            </button>
          ))}
        </section>

        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Gross {profile.years}-Yr Cost</div>
            <div className="text-2xl font-extrabold text-white mt-1">{fmtMoney(knapsack.grossDegreeCost)}</div>
            <div className="text-[11px] text-slate-400 mt-1">{fmtMoney(profile.annualCost)}/yr · {aidCoveragePct}% debt-free covered</div>
          </div>
          <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl p-4">
            <div className="text-[11px] uppercase tracking-wider text-emerald-400 font-semibold">Optimal Free Aid</div>
            <div className="text-2xl font-extrabold text-emerald-300 mt-1">{fmtMoney(knapsack.expectedFreeAid)}</div>
            <div className="text-[11px] text-slate-400 mt-1">{knapsack.selectedItems.length} awards · {knapsack.totalEffortUsed}/{knapsack.effortCapacity} hrs used</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <div className="text-[11px] uppercase tracking-wider text-amber-400 font-semibold">Net Loan Needed</div>
            <div className="text-2xl font-extrabold text-white mt-1">{fmtMoney(knapsack.optimizedLoan)}</div>
            <div className="text-[11px] text-slate-400 mt-1">Down from {fmtMoney(knapsack.baselineLoan)} baseline</div>
          </div>
          <div className="bg-gradient-to-br from-emerald-600/20 to-indigo-600/20 border border-indigo-500/30 rounded-2xl p-4">
            <div className="text-[11px] uppercase tracking-wider text-indigo-300 font-semibold">10-Yr Stress Savings</div>
            <div className="text-2xl font-extrabold text-white mt-1">{fmtMoney(comparison.totalSavingsVsStressed)}</div>
            <div className="text-[11px] text-slate-300 mt-1">Monthly: {fmtMoney(comparison.optimized.monthlyPayment)} ({comparison.optimizedDti}% DTI)</div>
          </div>
        </section>

        <div className="flex gap-2 border-b border-slate-800 pb-3 overflow-x-auto no-print">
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
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  tab === t.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {tab === 'optimizer' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-400" /> Financial Constraints
              </h2>
              <div>
                <div className="flex justify-between text-xs mb-1"><span className="text-slate-300">Annual College Cost</span><span className="font-bold text-emerald-400">{fmtMoney(profile.annualCost)}</span></div>
                <input type="range" min={8000} max={85000} step={500} value={profile.annualCost} onChange={(e) => updateField('annualCost', Number(e.target.value))} className="w-full accent-emerald-500" />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1"><span className="text-slate-300">Effort Budget (Capacity)</span><span className="font-bold text-emerald-400">{profile.effortBudget} hrs</span></div>
                <input type="range" min={10} max={90} step={1} value={profile.effortBudget} onChange={(e) => updateField('effortBudget', Number(e.target.value))} className="w-full accent-emerald-500" />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1"><span className="text-slate-300">Family / Personal Savings</span><span className="font-bold text-emerald-400">{fmtMoney(profile.savings)}</span></div>
                <input type="range" min={0} max={50000} step={500} value={profile.savings} onChange={(e) => updateField('savings', Number(e.target.value))} className="w-full accent-emerald-500" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">GPA (0–4.0)</label>
                  <input type="number" step={0.1} min={1} max={4} value={profile.gpa} onChange={(e) => updateField('gpa', Number(e.target.value))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Degree Years</label>
                  <select value={profile.years} onChange={(e) => updateField('years', Number(e.target.value))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white">
                    {[2, 3, 4, 5].map((y) => <option key={y} value={y}>{y} Years</option>)}
                  </select>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer pt-1">
                <input type="checkbox" checked={profile.firstGen} onChange={(e) => updateField('firstGen', e.target.checked)} className="accent-emerald-500" />
                First-Generation College Student
              </label>

              <form onSubmit={addCustomGrant} className="pt-3 border-t border-slate-800 space-y-2.5">
                <div className="text-xs font-bold text-indigo-300 flex items-center gap-1"><Plus className="w-3.5 h-3.5" /> Add Custom Scholarship</div>
                <input value={newGrant.name} onChange={(e) => setNewGrant({ ...newGrant, name: e.target.value })} placeholder="Award name (e.g. Local Rotary Grant)" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" value={newGrant.amount} onChange={(e) => setNewGrant({ ...newGrant, amount: Number(e.target.value) })} placeholder="Amount $" className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
                  <input type="number" value={newGrant.effortHours} onChange={(e) => setNewGrant({ ...newGrant, effortHours: Number(e.target.value) })} placeholder="Hours" className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
                </div>
                <button type="submit" className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white">Add to DP Solver</button>
              </form>
            </div>

            <div className="lg:col-span-8 space-y-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-emerald-400 flex items-center gap-2">
                    <Award className="w-4 h-4" /> Optimal Packed Funding Stack ({knapsack.selectedItems.length} Selected)
                  </h2>
                  <span className="text-xs text-slate-400">Effort Used: <strong className="text-white">{knapsack.totalEffortUsed} / {knapsack.effortCapacity} hrs</strong></span>
                </div>
                <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full" style={{ width: `${Math.min(100, Math.round((knapsack.totalEffortUsed / knapsack.effortCapacity) * 100))}%` }} />
                </div>
                <div className="space-y-2.5 pt-1">
                  {knapsack.selectedItems.map((item) => (
                    <div key={item.id} className="p-3.5 rounded-xl bg-slate-950 border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-white">{item.name}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">{item.category}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {item.effortHours} hrs effort · {Math.round(item.winProb * 100)}% probability · <strong className="text-emerald-300">{fmtMoney(item.roiPerHour)}/hr ROI</strong>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-extrabold text-emerald-300">{fmtMoney(item.expectedValue)}</div>
                        <div className="text-[10px] text-slate-500">Expected {profile.years}-yr value</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Skipped by Optimizer (Lower $/hr ROI or Ineligible)</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {knapsack.skippedItems.map((item) => (
                    <div key={item.id} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex justify-between items-center gap-2 opacity-80">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-300 truncate">{item.name}</div>
                        <div className="text-[10px] text-slate-500">{!item.eligible ? 'Ineligible (GPA / First-Gen)' : `${item.effortHours} hrs · ${fmtMoney(item.roiPerHour)}/hr`}</div>
                      </div>
                      <span className="text-xs font-bold text-slate-400 shrink-0">{fmtMoney(item.expectedValue)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'stress' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <h2 className="text-sm font-bold text-white">Real-World Risk Simulator</h2>
              <p className="text-xs text-slate-400">Simulate how interest rate spikes and post-graduation job delays impact your 10-year student debt.</p>
              <div>
                <div className="flex justify-between text-xs mb-1"><span className="text-slate-300">Interest Rate Shock</span><span className="font-bold text-rose-400">+{rateShock.toFixed(1)}% APR</span></div>
                <input type="range" min={0} max={4} step={0.5} value={rateShock} onChange={(e) => setRateShock(Number(e.target.value))} className="w-full accent-rose-500" />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1"><span className="text-slate-300">Post-Grad Job Search Delay</span><span className="font-bold text-rose-400">{jobDelay} months</span></div>
                <input type="range" min={0} max={12} step={1} value={jobDelay} onChange={(e) => setJobDelay(Number(e.target.value))} className="w-full accent-rose-500" />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1"><span className="text-slate-300">Expected Starting Salary</span><span className="font-bold text-emerald-400">{fmtMoney(profile.expectedSalary)}/yr</span></div>
                <input type="range" min={35000} max={140000} step={2500} value={profile.expectedSalary} onChange={(e) => updateField('expectedSalary', Number(e.target.value))} className="w-full accent-emerald-500" />
              </div>
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 text-xs">
                <div className="flex justify-between"><span className="text-slate-400">Stressed Monthly:</span><strong className="text-rose-400">{fmtMoney(comparison.stressed.monthlyPayment)} ({comparison.stressedDti}% DTI)</strong></div>
                <div className="flex justify-between"><span className="text-slate-400">Optimal Monthly:</span><strong className="text-emerald-400">{fmtMoney(comparison.optimized.monthlyPayment)} ({comparison.optimizedDti}% DTI)</strong></div>
                <div className="flex justify-between pt-1.5 border-t border-slate-800"><span className="text-slate-300">Debt-to-Income Health:</span><strong className={comparison.optimizedDti <= 10 ? 'text-emerald-400' : 'text-amber-400'}>{comparison.optimizedDti <= 10 ? 'Safe (<10%)' : 'Moderate'}</strong></div>
              </div>
            </div>

            <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="text-sm font-bold text-white">10-Year Remaining Loan Balance Trajectory</h2>
                <span className="text-xs font-bold text-emerald-400">Saves {fmtMoney(comparison.totalSavingsVsStressed)} over 10 yrs</span>
              </div>
              <DebtTrajectoryChart comparison={comparison} />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="p-3.5 rounded-xl bg-slate-950 border border-rose-500/30">
                  <div className="text-[10px] uppercase text-rose-400 font-bold">Stressed Worst-Case</div>
                  <div className="text-lg font-extrabold text-white mt-0.5">{fmtMoney(comparison.stressed.totalPaid)}</div>
                  <div className="text-[11px] text-slate-400">Interest: {fmtMoney(comparison.stressed.totalInterest)}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950 border border-amber-500/30">
                  <div className="text-[10px] uppercase text-amber-400 font-bold">Unoptimized Baseline</div>
                  <div className="text-lg font-extrabold text-white mt-0.5">{fmtMoney(comparison.baseline.totalPaid)}</div>
                  <div className="text-[11px] text-slate-400">Interest: {fmtMoney(comparison.baseline.totalInterest)}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950 border border-emerald-500/30">
                  <div className="text-[10px] uppercase text-emerald-400 font-bold">EduKnapsack Optimal</div>
                  <div className="text-lg font-extrabold text-emerald-300 mt-0.5">{fmtMoney(comparison.optimized.totalPaid)}</div>
                  <div className="text-[11px] text-slate-400">Interest: {fmtMoney(comparison.optimized.totalInterest)}</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'coach' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-white">Application Execution Tracker (Persisted Locally)</h2>
              <div className="space-y-2.5">
                {knapsack.selectedItems.map((item) => {
                  const st = statusMap[item.id] ?? 'Not Started';
                  const badge = st === 'Submitted' ? 'bg-emerald-500/20 text-emerald-300' : st === 'Drafting' ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-800 text-slate-300';
                  return (
                    <div key={item.id} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-white">{item.name}</div>
                        <div className="text-[11px] text-slate-400">Expected Value: {fmtMoney(item.expectedValue)} · Est. {item.effortHours} hrs</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => setEssayTarget(item)} className="px-2.5 py-1 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 text-[11px] font-bold border border-indigo-500/30">Essay Outline</button>
                        <button onClick={() => cycleStatus(item.id)} className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${badge}`}>{st}</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-indigo-300">Tailored Scholarship Essay Blueprint</h2>
              {essayTarget ? (
                <div className="space-y-3 text-xs text-slate-300">
                  <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-200 font-bold">{essayTarget.name} ({fmtMoney(essayTarget.amount)}/yr)</div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <strong className="text-emerald-400">1. Hook (50 words):</strong> Connect your journey in <strong>{profile.major}</strong> {profile.firstGen ? 'as a first-generation student ' : ''}with a real problem you want to solve.
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <strong className="text-emerald-400">2. Evidence of Grit (150 words):</strong> Highlight maintaining a <strong>{profile.gpa} GPA</strong> while actively closing a <strong>{fmtMoney(knapsack.baselineLoan)}</strong> funding gap.
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <strong className="text-emerald-400">3. Measurable Impact (100 words):</strong> Explain how this <strong>{essayTarget.category}</strong> award reduces borrowing and enables debt-free graduation.
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400">Click <strong>Essay Outline</strong> on any optimal funding award on the left to generate a tailored essay structure.</p>
              )}
            </div>
          </div>
        )}

        {tab === 'math' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-white">0/1 Knapsack Dynamic Programming Solver (TypeScript Engine)</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              EduKnapsack models college funding as a classic <strong>0/1 Knapsack Optimization Problem</strong>: each eligible grant, scholarship, or work-study package has a time weight <em>w_i</em> (hours) and risk-adjusted expected value <em>v_i = Amount × Years × WinProbability</em>.
            </p>
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-emerald-300 overflow-x-auto">
              dp[i][w] = max( dp[i-1][w], dp[i-1][w - effort_i] + expectedValue_i )
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-slate-400">DP States Evaluated Live</div>
                <div className="text-xl font-extrabold text-white mt-1">{knapsack.statesEvaluated}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-slate-400">Time Complexity</div>
                <div className="text-xl font-extrabold text-indigo-300 mt-1">O(N × W)</div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-slate-400">Subsidized Loan Cap First</div>
                <div className="text-xl font-extrabold text-emerald-300 mt-1">{fmtMoney(knapsack.subsidizedLoan)}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
