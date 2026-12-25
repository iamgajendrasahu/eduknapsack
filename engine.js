(function (global) {
  const STUDENT_PRESETS = [
    {
      id: "cs-public",
      name: "Aarav — CS Undergrad (Public Univ)",
      major: "Computer Science",
      gpa: 3.7,
      annualCost: 28000,
      years: 4,
      savings: 6000,
      effortBudget: 45,
      expectedSalary: 82000,
      baseApr: 5.5,
      firstGen: false
    },
    {
      id: "premed-private",
      name: "Maya — First-Gen Pre-Med (Private)",
      major: "Biology / Pre-Med",
      gpa: 3.9,
      annualCost: 54000,
      years: 4,
      savings: 4000,
      effortBudget: 60,
      expectedSalary: 74000,
      baseApr: 6.8,
      firstGen: true
    },
    {
      id: "transfer-eng",
      name: "Liam — Transfer Engineering",
      major: "Mechanical Engineering",
      gpa: 3.4,
      annualCost: 18500,
      years: 2,
      savings: 3500,
      effortBudget: 35,
      expectedSalary: 76000,
      baseApr: 5.0,
      firstGen: true
    }
  ];

  const FUNDING_CATALOG = [
    { id: "pell-need", name: "Federal / Need-Based Tuition Grant", category: "Grant", amount: 7395, effortHours: 4, winProb: 0.92, minGpa: 2.0, firstGenOnly: false, recurring: true },
    { id: "state-merit", name: "State Academic Excellence Award", category: "Merit", amount: 5000, effortHours: 5, winProb: 0.78, minGpa: 3.5, firstGenOnly: false, recurring: true },
    { id: "stem-fellow", name: "National STEM Innovators Scholarship", category: "STEM", amount: 6500, effortHours: 12, winProb: 0.48, minGpa: 3.4, firstGenOnly: false, recurring: true },
    { id: "firstgen-bridge", name: "First-Gen Future Leaders Fund", category: "Access", amount: 5500, effortHours: 8, winProb: 0.68, minGpa: 3.0, firstGenOnly: true, recurring: true },
    { id: "campus-ra", name: "Campus Lab / Peer Tutor Work-Study", category: "Work-Study", amount: 4800, effortHours: 14, winProb: 0.88, minGpa: 2.8, firstGenOnly: false, recurring: true },
    { id: "local-civic", name: "Community Civic Foundation Award", category: "Local", amount: 2500, effortHours: 4, winProb: 0.74, minGpa: 2.5, firstGenOnly: false, recurring: false },
    { id: "dept-honors", name: "Departmental Honors Tuition Waiver", category: "Merit", amount: 4200, effortHours: 7, winProb: 0.65, minGpa: 3.6, firstGenOnly: false, recurring: true },
    { id: "summer-coop", name: "Paid Summer Industry Internship", category: "Co-op", amount: 8500, effortHours: 20, winProb: 0.60, minGpa: 3.0, firstGenOnly: false, recurring: true },
    { id: "micro-essay", name: "Open Education Micro-Scholarship", category: "Micro-Grant", amount: 1500, effortHours: 3, winProb: 0.80, minGpa: 2.0, firstGenOnly: false, recurring: false },
    { id: "hackathon-bounty", name: "Student Builder & Research Stipend", category: "STEM", amount: 3000, effortHours: 9, winProb: 0.62, minGpa: 2.5, firstGenOnly: false, recurring: false }
  ];

  function solveFundingKnapsack(profile, customItems) {
    const capacity = Math.max(1, Math.min(120, Math.round(profile.effortBudget || 40)));
    const pool = (customItems && customItems.length ? customItems : FUNDING_CATALOG).map(function (item) {
      const gpaOk = profile.gpa >= item.minGpa;
      const fgOk = !item.firstGenOnly || profile.firstGen;
      const eligible = gpaOk && fgOk;
      const multiplier = item.recurring ? profile.years : 1;
      const totalPotential = item.amount * multiplier;
      const expectedValue = Math.round(totalPotential * item.winProb);
      const roiPerHour = Math.round(expectedValue / Math.max(1, item.effortHours));
      return Object.assign({}, item, {
        eligible: eligible,
        totalPotential: totalPotential,
        expectedValue: expectedValue,
        roiPerHour: roiPerHour
      });
    });

    const eligibleItems = pool.filter(function (x) { return x.eligible; });
    const n = eligibleItems.length;
    const dp = Array.from({ length: n + 1 }, function () {
      return new Array(capacity + 1).fill(0);
    });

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

    const selectedIds = {};
    let remW = capacity;
    for (let i = n; i > 0; i--) {
      if (dp[i][remW] !== dp[i - 1][remW]) {
        const chosen = eligibleItems[i - 1];
        selectedIds[chosen.id] = true;
        remW -= Math.max(1, Math.round(chosen.effortHours));
      }
    }

    const selectedItems = [];
    const skippedItems = [];
    pool.forEach(function (item) {
      if (selectedIds[item.id]) selectedItems.push(item);
      else skippedItems.push(item);
    });

    const grossDegreeCost = profile.annualCost * profile.years;
    const expectedFreeAid = selectedItems.reduce(function (sum, it) { return sum + it.expectedValue; }, 0);
    const totalEffortUsed = selectedItems.reduce(function (sum, it) { return sum + it.effortHours; }, 0);
    const baselineLoan = Math.max(0, grossDegreeCost - profile.savings);
    const optimizedLoan = Math.max(0, grossDegreeCost - profile.savings - expectedFreeAid);

    const subsidizedCap = 5500 * profile.years;
    const subsidizedLoan = Math.min(optimizedLoan, subsidizedCap);
    const unsubsidizedLoan = Math.max(0, optimizedLoan - subsidizedLoan);

    return {
      grossDegreeCost: grossDegreeCost,
      expectedFreeAid: expectedFreeAid,
      baselineLoan: baselineLoan,
      optimizedLoan: optimizedLoan,
      subsidizedLoan: subsidizedLoan,
      unsubsidizedLoan: unsubsidizedLoan,
      totalEffortUsed: totalEffortUsed,
      effortCapacity: capacity,
      selectedItems: selectedItems.sort(function (a, b) { return b.roiPerHour - a.roiPerHour; }),
      skippedItems: skippedItems.sort(function (a, b) { return b.roiPerHour - a.roiPerHour; }),
      statesEvaluated: statesEvaluated
    };
  }

  function simulateAmortization(principal, annualApr, termYears, delayMonths) {
    const months = termYears * 12;
    const r = (annualApr / 100) / 12;
    const accruedPrincipal = principal * Math.pow(1 + r, delayMonths || 0);
    if (accruedPrincipal <= 0) {
      return {
        monthlyPayment: 0,
        totalPaid: 0,
        totalInterest: 0,
        yearlyBalances: Array.from({ length: termYears + 1 }, function (_, idx) { return { year: idx, balance: 0 }; })
      };
    }
    const monthlyPayment = r === 0
      ? accruedPrincipal / months
      : (accruedPrincipal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);

    let balance = accruedPrincipal;
    const yearlyBalances = [{ year: 0, balance: Math.round(balance) }];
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
      yearlyBalances: yearlyBalances
    };
  }

  function runStressComparison(knapsackResult, profile, rateShock, jobDelayMonths) {
    const baseApr = profile.baseApr || 5.5;
    const term = 10;
    const baseline = simulateAmortization(knapsackResult.baselineLoan, baseApr, term, 0);
    const stressed = simulateAmortization(knapsackResult.baselineLoan, baseApr + (rateShock || 0), term, jobDelayMonths || 0);
    const optimized = simulateAmortization(knapsackResult.optimizedLoan, Math.max(3.5, baseApr - 0.5), term, 0);

    const monthlyIncome = (profile.expectedSalary || 70000) / 12;
    const optimizedDti = monthlyIncome > 0 ? Math.round((optimized.monthlyPayment / monthlyIncome) * 1000) / 10 : 0;
    const stressedDti = monthlyIncome > 0 ? Math.round((stressed.monthlyPayment / monthlyIncome) * 1000) / 10 : 0;

    return {
      baseline: baseline,
      stressed: stressed,
      optimized: optimized,
      totalSavingsVsBaseline: Math.max(0, baseline.totalPaid - optimized.totalPaid),
      totalSavingsVsStressed: Math.max(0, stressed.totalPaid - optimized.totalPaid),
      optimizedDti: optimizedDti,
      stressedDti: stressedDti
    };
  }

  global.EduKnapsackEngine = {
    STUDENT_PRESETS: STUDENT_PRESETS,
    FUNDING_CATALOG: FUNDING_CATALOG,
    solveFundingKnapsack: solveFundingKnapsack,
    simulateAmortization: simulateAmortization,
    runStressComparison: runStressComparison
  };
})(window);
