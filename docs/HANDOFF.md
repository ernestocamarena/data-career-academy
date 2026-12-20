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
- Python (in-browser): `src/lib/python/` — `worker.ts` (Pyodide in a Web Worker), `client.ts` (main-thread API, 20 s runaway limit → worker restart), `academy.py` (run_cell: notebook-style display + plot capture; grade: compares `result` to the model solution, then optional `check` asserts).
  - Runtime files live in `public/pyodide/` (git-ignored), fetched by `node scripts/fetch-pyodide.mjs` (Pyodide 314.0.8 + pandas 3.0, NumPy, matplotlib, SciPy, statsmodels, scikit-learn; seaborn wheel from PyPI). The Pages workflow runs it (cached). Run it once in a fresh container before `npm run check`.
  - Practice CSVs + `academy.db` are written into Python's working folder. ```pyrun fences in lesson bodies become runnable cells (`PyCell`). `/python` is the sandbox (persistent namespace).
  - Brief for Python content agents: `docs/briefs/python-brief.md`.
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
- DONE (pushed):
  - Orientation (3), SQL (24), Excel m1–m2 (10), Power BI / PL-300 (27 lessons, pbi-1..27, two timed practice exams)
  - Platform features, research-based curriculum update, native SQLite math, 8 interactive stats widgets (`/widgets`)
  - MCQ choices render in a stable per-question shuffled order (`displayOrder` in QuestionCard.tsx); authors need not randomize answer positions.
  - Power BI Spend measure (shared across lessons): `CALCULATE(-SUM(transactions[amount]), KEEPFILTERS(transactions[category] <> "Deposit"))`.
  - Power BI facts not verifiable here (licensing, refresh limits, exam logistics, bin behavior) are hedged in text and point to Microsoft Learn / the PL-300 study guide.
  - Statistics & Probability (36 lessons, stats-1..36). Some answers are fixed numbers derived from the seeded data (e.g. Excel p-values, t* values): changing `datasets.ts` generation would break them; rerun `npm run check` and the agents' scratch verifications if you ever do.
  - Python runtime + `python` question type + `/python` sandbox (see Architecture).
  - Python track (23 lessons, py-1..23): fundamentals, pandas (incl. timed interview set), plotting, scipy/statsmodels, EDA, APIs/JSON, take-home project, AI-assisted coding. Files: `python-fundamentals.ts`, `python-pandas-core.ts`, `python-pandas-more.ts`, `python-analysis.ts` (py-17..19), `python-project.ts` (py-20..22), `python-ai.ts`.
  - Full QA pass (Dec 2026): `scripts/qa/` (see its README). It ran all 123 lessons through the UI: every practice and quiz question answered correctly and one wrong per lesson, all 147 Python cells, widgets, downloads, timers and wrap-ups. It also ran the app pages (gating, mistakes, review with time travel, sandboxes, backup/restore/reset, mobile). 0 problems after these fixes:
    - the mistake journal hid the card on a correct re-solve;
    - same-day correct answers inflated SRS intervals;
    - Python grading: clearer type messages, leftover unnamed integer row labels ignored, plot styles reset between runs, implicit SciPy loaded (pandas Spearman);
    - review button plural.
    - Re-run the QA scripts after any big change.
- ALL TRACKS WRITTEN (no planned modules left): 203 lessons, 2,432 questions, 364 Python questions, 288 runnable cells. Wave 1 (AI literacy, SQL on the job, tools, advanced Excel, viz + Tableau, business) and wave 2 (Math for ML, ML m1-m4, Career) were written by sub-agents from `docs/briefs/general-brief.md`.
- FULL QA PASS (2026-12-20): `lessons.cjs` all 203 lessons 0 problems; `pages.cjs` 22 checks 0 problems; `python-sandbox.cjs` OK. `lessons.cjs` now also fails on any `...Warning:` text in Python cell, question output or feedback. Fixes in this pass: filtered two Pyodide-only warnings in `academy.py` (threadpoolctl `JsProxy.as_object_map` on first scikit-learn use; matplotlib "x/y parameter as float" on every `savefig`).
- Known data facts the lessons teach on purpose: the readmission flag has no predictive signal and disagrees with date-derived readmissions (62 vs 8); churn has no signal (AUC ~0.49); the even/odd A/A split gives p ~0.016; fraud is unrealistically easy to separate. Changing `src/data/datasets.ts` would break many fixed answers: re-run `npm run check` and QA after any change.
- Unverified external links (sandbox blocked them): Google ML Crash Course, HHS, NIST, Tableau Help, dbt/Snowflake/BigQuery docs, Exceljet, fairmlbook, otexts fpp3, interpretable-ml-book. All are top-level or long-stable URLs.
- Main JS bundle is ~4 MB (all content in one chunk). Fine locally; code-split by track if load time matters.
- DEPLOY BLOCKER: the repo is **private** on a free plan, so GitHub Pages can't publish. The build job succeeds, but `actions/deploy-pages` fails on every run. The user wants it free and is choosing between:
  - (a) make the repo public and set Settings → Pages → Source to "GitHub Actions";
  - (b) keep it private and run it locally with `npm start`.
  - Steps for (b) are in README.md. `scripts/fetch-pyodide.mjs` uses curl and tar and is untested on Windows.
  - If (a), offer to trim the learner profile in this file first.
  - This session's environment `data-career-academy` allows `ernestocamarena.github.io`, for checking the live site; `gh api` works for this repo's Actions runs.
- AFTER: Viz + Tableau, AI Literacy, Excel m3, Tools, Business, Math for ML, ML, Career.
- Known limits:
  - learn.microsoft.com, developers.google.com, exceljet, sqlbolt and sqlite.org are blocked from the build sandbox (links can't be verified).
  - The live site (github.io) is only reachable if the environment allows that host. In other sessions `gh api` may be blocked.
