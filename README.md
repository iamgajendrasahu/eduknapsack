# EduKnapsack — Dynamic Programming College Funding Optimizer & Loan Stress-Tester

**Live Demo:** https://iamgajendrasahu.github.io/eduknapsack/  
**Built for Cosmo Hacks 2026** (Main Division + GradBuddy Track: *Helping Students Make Informed Decisions About Paying for Education*).

## The Problem
Millions of students make life-altering college financing decisions using guesswork—either applying randomly to low-ROI scholarships or underestimating how interest-rate spikes and post-graduation job delays compound student loan debt over 10 years.

## The Solution
**EduKnapsack** models paying for college as a **0/1 Knapsack Dynamic Programming Optimization Problem** paired with a **10-Year Compound Amortization Stress-Tester**:

1. **0/1 Knapsack Dynamic Programming Solver (`src/engine.ts`):** Given a student's finite application/work effort budget (hours), GPA, degree duration, and eligibility, EduKnapsack evaluates `dp[i][w] = max(dp[i-1][w], dp[i-1][w - effort_i] + expectedValue_i)` in real time to select the exact combination of grants, scholarships, and work-study that maximizes risk-adjusted debt-free funding per hour of effort.
2. **10-Year Loan Stress-Tester & SVG Trajectory Visualizer (`src/App.tsx`):** Simulates monthly compound amortization under real-world shocks (APR rate hikes up to +4% and 0–12 month post-graduation job search delays) and compares Debt-to-Income (DTI) ratios side-by-side.
3. **Interactive Application Tracker & Essay Coach:** Persists application progress in `localStorage` and generates tailored scholarship essay outlines based on major, GPA, and funding gap.
4. **1-Click Demo Profiles & Export:** Instant testing with 3 realistic student profiles, custom scholarship input, JSON audit export, and print-ready PDF views.

## Tech Stack
- **Framework:** React 18 + Strict TypeScript (`tsc --noEmit`)
- **Build Tool:** Vite 6
- **Styling & Icons:** Tailwind CSS v4 + Lucide React
- **CI/CD & Hosting:** GitHub Actions (`.github/workflows/deploy.yml`) → GitHub Pages

## Project Structure
- `src/engine.ts` — Strictly typed 0/1 Knapsack DP solver, amortization math engine, and curated funding catalog.
- `src/App.tsx` — Modular 4-tab React dashboard with live SVG trajectory charts and `localStorage` state persistence.
- `src/main.tsx` & `src/index.css` — React entry point and Tailwind v4 print/screen styles.
- `.github/workflows/deploy.yml` — Automated TypeScript verification, Vite production build, and GitHub Pages deployment.
