# EduKnapsack — Dynamic Programming College Funding Optimizer & Loan Stress-Tester

**Built for Cosmo Hacks 2026 (Main Division + GradBuddy Track: Helping Students Make Informed Decisions About Paying for Education).**

## The Problem
Millions of students make life-altering college financing decisions using guesswork—either applying randomly to low-ROI scholarships or underestimating how interest-rate spikes and post-graduation job delays compound student loan debt over 10 years.

## The Solution
**EduKnapsack** treats paying for college as a rigorous **0/1 Knapsack Optimization Problem** paired with a **10-Year Compound Amortization Stress-Tester**:

1. **0/1 Knapsack Dynamic Programming Solver (`engine.js`):** Given a student's finite application/work effort budget (hours), GPA, degree duration, and eligibility, EduKnapsack evaluates `dp[i][w] = max(dp[i-1][w], dp[i-1][w - effort_i] + expectedValue_i)` in real time to select the exact combination of grants, scholarships, and work-study that maximizes risk-adjusted debt-free funding per hour of effort.
2. **10-Year Loan Stress-Tester & SVG Trajectory Visualizer:** Simulates monthly compound amortization under real-world shocks (APR rate hikes up to +4% and 0–12 month post-graduation job search delays) and compares Debt-to-Income (DTI) ratios side-by-side.
3. **Interactive Application Tracker & Essay Coach:** Persists application progress in `localStorage` and generates personalized scholarship essay outlines tailored to the student's major, GPA, and funding gap.
4. **1-Click Demo Profiles & Export:** Instant testing with 3 realistic student profiles plus JSON audit export and print-ready PDF views.

## Project Structure
- `engine.js` — Pure JavaScript 0/1 Knapsack DP solver, amortization math engine, and curated funding catalog.
- `index.html` — Responsive React 18 + Tailwind CSS dashboard with live SVG trajectory charts and local state persistence.
- `README.md` — Architecture, problem formulation, and judging overview.
