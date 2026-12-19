# Handoff: Data Career Academy

Read this first when resuming work (new session or after context compaction). Keep it updated after each milestone.

## The learner (owner of this repo)
- Career changer aiming for **Data Analyst first, then Data Scientist**. Target industries: **healthcare, finance, product**. Target cities: **Chicago, Austin, Los Angeles**.
- Background: has taken calculus and intro stats (wants review **and** full coverage); foundational Excel, Python, SQL; treat as a beginner.
- ~10 h/week, no target date. **Windows** (Power BI Desktop works). Single computer → progress in localStorage, with backup/restore.
- Preferences:
  - Wants **cert prep for PL-300**.
  - **No paid AI tutor**: give rule-based tips and summaries instead.
  - Mostly **hands-on**, plus free video links and quizzes.
  - **Clean, minimal UI, no gamification**.
- Research-backed curriculum (see `docs/curriculum-research.md`). **Fundamentals first**, plus an "AI in practice" lesson per track and an AI Literacy module.
- Most corporate internships require student status, so target entry-level, contract and rotational roles.
- The user likes parallel sub-agents for big content work.

## Deploy
- GitHub: `ernestocamarena/data-career-academy`, branch `main`. Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`.
- Site: https://ernestocamarena.github.io/data-career-academy/
- Push with: `git -c push.negotiate=true push origin main`.
- Commit trailer lines are required (see the system prompt). Never put model IDs in commits.

## Architecture
Vite + React + TypeScript, HashRouter, no backend.
- `src/types.ts`: content model (Track → Module → Lesson → Question) and the progress model.
- `src/content/curriculum.ts`: all tracks and modules.
  - Built modules import lesson arrays from `src/content/tracks/*.ts`.
  - Unbuilt modules use `planned(id, title, summary, [lesson titles])`, shown as "Coming soon".
- `src/data/datasets.ts`: deterministic synthetic data (seeded), 9 tables:
  - healthcare: patients, providers, encounters
  - finance: customers, accounts, transactions
  - product: users, events, subscriptions
- `src/lib/sqlEngine.ts`: sql.js (SQLite 3.54) in the browser.
  - `runQuery` uses a fresh DB copy; the sandbox DB persists.
  - `gradeSql` compares values: same column count and order, rows order-insensitive unless `orderMatters`, numbers rounded to 2 dp with ±0.015 tolerance.
- `src/lib/storage.ts`: localStorage progress.
  - `recordAnswer` updates the SM-2 card and the mistake journal.
  - Mastery threshold is 80%.
- `src/lib/srs.ts`: SM-2 scheduling.
- `src/lib/analytics.ts`: mastery, readiness weights, calibration, retention, weak concepts, coaching tips.
- `src/lib/csv.ts` and `components/Downloads.tsx`: CSV downloads of practice tables (for Excel and Power BI lessons).
- `src/components/QuestionCard.tsx`: all question types.
  - Practice mode: hints, solution after 2 tries.
  - Quiz/review mode: confidence rating, one attempt.
- `src/pages/LessonPage.tsx`: Learn → Practice → Mastery quiz (supports `timedMinutes`) → Wrap-up (takeaways, tips, explain-it-back).
- Other pages: Dashboard, Curriculum/Track, Review (interleaved SRS), Mistakes, Sandbox, Datasets, Notes, Settings.

## Content conventions (for writing lessons)
- Reference style: `src/content/tracks/sql.ts`.
- Lesson fields: objectives (3–5), markdown `body`, resources (2–3), practice (3–5), quiz (5–7), takeaways, tips, reflection. Optional: `downloads`, `timedMinutes`.
- Ids: lessons `sql-8`, questions `sql-8-p1` / `sql-8-q1`.
- `concept` is a short kebab-case tag.
- Question types:
  - `mcq`, `multi`, `numeric`, `text`
  - `sql`: graded by result comparison. The prompt must state exact columns, their order and rounding.
  - `computed`: hands-on outside the browser (Excel or Power BI). The learner types a number; `query` is SQLite returning 1 row × 1 number, which gives the correct answer. Set `tolerance` (0.01 for 2 dp, 0 for counts).
- Rules:
  - No SQL solution may return 0 rows.
  - Make window and top-N results deterministic (tie-breakers).
  - Use all three domains.
- Links: YouTube **search** URLs, plus stable docs (sqlite.org, exceljet, Microsoft support **search** URLs). Don't invent deep links.
- Validate with:
  - `npm run check` (`-- --verbose` for values)
  - `npx tsc -p tsconfig.app.json --noEmit`
  - `npm run build`
- Sub-agents must edit only their own file and use their own scratch subfolder.

## Data quirks (useful for exercises)
- Every patient has encounters.
- One subscription per user at most.
- 4 exact duplicate events.
- 64 canceled users still show a paid `current_plan`.
- `readmitted_30d` only on Inpatient encounters.
- `paid_amount` NULL means pending.
- Transaction spend is negative; deposits are positive (category 'Deposit').
- Each category has 2–3 merchants.
- Customer and provider cities are the same 8 cities.

## Status (update me)
- DONE:
  - Orientation (3 lessons)
  - SQL (24 lessons)
  - Excel m1–m2 (10 lessons)
  - Platform features
  - Research-based curriculum update
  - sql.js now uses native SQLite math functions (sqrt, ln, exp, power, pi)
- IN PROGRESS (sub-agents):
  - Power BI: `src/content/tracks/powerbi-{prepare,model,visualize,manage,exam}.ts`, lessons pbi-1..pbi-27. Shared brief: `/tmp/.../scratchpad/pbi-brief.md` (may be gone after a restart).
  - Interactive stats widgets: `src/components/widgets/`, lesson field `widgets?: string[]`, `/widgets` gallery route. Ids: distribution-explorer, clt-simulator, ci-coverage, hypothesis-test, ab-power, bayes-box, regression-playground, correlation-vs-causation.
- NEXT: **Statistics & Probability** (outline in curriculum.ts, stats-m1..m7, ~37 lessons).
  - One sub-agent per module. Files: `src/content/tracks/stats-*.ts`, lesson ids `stats-1`…
  - Hands-on via:
    - `sql` questions computing statistics in the browser (no STDEV in SQLite; use sqrt/avg)
    - `computed` Excel tasks (STDEV.S, NORM.DIST, T.TEST, CONFIDENCE.T, CORREL, LINEST)
    - `numeric` calculations, verified by the agent with a script (e.g. jstat in a scratch folder)
    - the `widgets`
  - Must cover both refresher and full probability.
- AFTER: Python (needs Pyodide), Viz + Tableau, AI Literacy, Excel m3, Tools, Business, Math for ML, ML, Career.
- Known limits:
  - learn.microsoft.com, developers.google.com, exceljet, sqlbolt and sqlite.org are blocked from the build sandbox (links can't be verified).
  - Python lessons will need Pyodide from a CDN in the user's browser.
