# Handoff: Data Career Academy

Read this first when resuming work (new session or after context compaction). Keep it updated after each milestone.
Last updated: 2026-12-20.

## Current state in one paragraph
The platform is **content-complete**: 13 tracks, 203 lessons, 2,432 questions (364 Python questions, 288 runnable Python cells), with no "coming soon" modules left. A full end-to-end browser QA pass over every lesson and page finished with **0 problems**. The repo is **public** (since 2026-12-20). GitHub Pages is **not switched on yet**, so the site is not live. The one remaining step is in "Deploy" below.

## The learner (owner of this repo)
- Career changer aiming for **Data Analyst first, then Data Scientist**.
  - Target industries: healthcare, finance, product.
  - Target cities: Chicago, Austin, Los Angeles.
- Background: has taken calculus and intro stats; has foundational Excel, Python and SQL. Teach as a beginner, briskly.
- About 10 h/week, on **Windows**, one computer. Progress lives in localStorage, with backup/restore.
- Wants:
  - **PL-300 prep**
  - mostly **hands-on** lessons, free video links and quizzes
  - a **clean, minimal UI with no gamification**
  - **no paid AI tutor**: give rule-based tips and summaries instead
- Curriculum philosophy: **fundamentals first**, research-backed (`docs/curriculum-research.md`), with an "AI in practice" thread and an AI Literacy module.
- Likes parallel sub-agents for big content work.
- The repo is public now: don't add more personal details than the above. The learner's email must never appear in commits or files. Commits use author `Claude <noreply@anthropic.com>`.

## What's been built (all on `main`, pushed)
| Track | Lessons | Files (`src/content/tracks/`) |
|---|---|---|
| Orientation | 3 | `orientation.ts` |
| SQL | 27 (sql-1..27) | `sql.ts`, `sql-intermediate.ts`, `sql-window.ts`, `sql-interview.ts`, `sql-on-the-job.ts` |
| Excel | 17 (excel-1..17) | `excel-essentials.ts`, `excel-analysis.ts`, `excel-advanced.ts` |
| Statistics & Probability | 36 (stats-1..36) | `stats-*.ts` |
| Python | 23 (py-1..23) | `python-*.ts` |
| Visualization + Tableau | 8 (viz-1..8) | `viz.ts` |
| Power BI / PL-300 | 27 (pbi-1..27, two timed practice exams) | `powerbi-*.ts` |
| Tools (Git, warehouses, dbt, Jupyter) | 5 (tools-1..5) | `tools.ts` |
| AI Literacy | 5 (ai-1..5) | `ai-literacy.ts` |
| Business & product analytics | 12 (biz-1..12; biz-12 timed) | `business-metrics.ts`, `business-domains.ts` |
| Math for ML | 6 (math-1..6) | `math-ml.ts` |
| Machine Learning | 22 (ml-1..22) | `ml-foundations.ts`, `ml-supervised.ts`, `ml-unsupervised.ts`, `ml-modern.ts` |
| Career Launch | 12 (career-1..12; career-12 a timed mock interview) | `career.ts` |

Platform features:
- **Lesson loop:** Learn → Practice → Mastery quiz → Wrap-up.
  - The quiz needs 80% to unlock the next lesson; test-out is allowed.
  - The wrap-up has takeaways, tips and an explain-it-back note.
- **Spaced repetition:** SM-2 with confidence ratings, interleaved review across tracks.
- **Mistake journal** and **readiness scores**, plus coaching tips.
- **SQL sandbox:** SQLite in the browser.
- **Python sandbox** at `/python`: Pyodide in the browser.
- **8 interactive stats widgets** at `/widgets`.
- **CSV downloads** for the Excel, Power BI and Tableau tasks.
- **Notes**, and **backup/restore/reset**.

## Deploy (one step left)
- GitHub: `ernestocamarena/data-career-academy`, branch `main`. The workflow is `.github/workflows/deploy.yml`.
  - It fetches Pyodide (cached), builds, and deploys to Pages.
  - Push with `git -c push.negotiate=true push origin main`.
- Checked 2026-12-20: the repo is public, but `has_pages: false`. Every deploy run has failed at the `actions/deploy-pages` step, because Pages isn't switched on. The build job succeeds.
- **To go live:**
  1. In the repo, open Settings → Pages → Build and deployment and set Source to **GitHub Actions**.
  2. Re-run the latest "Deploy to GitHub Pages" workflow, or push any commit.
  3. The site will be at https://ernestocamarena.github.io/data-career-academy/
- Alternative: run it locally (steps in `README.md`: Node LTS, `npm install`, `npm start` → http://localhost:5173).
  - `scripts/fetch-pyodide.mjs` uses curl and tar. It is untested on Windows; Windows 10+ ships both.
- Note: progress is stored per address. Progress made on localhost does not carry over to github.io; use Settings → Export/Import.

## Architecture
Vite 8 + React 19 + TypeScript, HashRouter, `base: './'`, no backend.
- **Types and curriculum**
  - `src/types.ts`: content model (Track → Module → Lesson → Question) and the progress model.
  - `src/content/curriculum.ts`: all tracks and modules. Every module imports its lesson array; there are no planned placeholders left. The Track page still supports `plannedLessons`.
- **Data**
  - `src/data/datasets.ts`: deterministic synthetic data (seed 20261219), 9 tables:
    - healthcare: patients, providers, encounters
    - finance: customers, accounts, transactions
    - product: users, events, subscriptions
  - **Changing this file breaks many fixed answers**; re-run all checks after any change.
- **SQL**
  - `src/lib/sqlEngine.ts`: sql.js (SQLite 3.54 with native math).
  - `gradeSql` compares values: same columns in the same order, rows order-insensitive unless `orderMatters`, numbers at 2 dp ±0.015.
- **Progress and learning engine**
  - `src/lib/storage.ts`: localStorage key `dca-progress-v1`.
  - `src/lib/srs.ts`: SM-2. Early correct reviews don't inflate the interval.
  - `src/lib/analytics.ts`: mastery, readiness, calibration, weak concepts, tips.
- **CSV**
  - `src/lib/tableCsv.ts` is the pure (Node-safe) CSV conversion.
  - `src/lib/csv.ts` handles downloads.
- **Questions**
  - `src/components/QuestionCard.tsx` handles every question type: mcq, multi, numeric, text, sql, computed, python.
  - MCQ choices are shown in a stable shuffled order per question.
- **Python**
  - `src/lib/python/worker.ts`: Pyodide in a Web Worker. It auto-loads scipy, sklearn and statsmodels on import.
  - `src/lib/python/client.ts`: a 20 s runaway limit, then the worker is restarted.
  - `src/lib/python/academy.py`:
    - `run_cell` shows notebook-style output and captures plots.
    - `grade` compares `result` against the model solution, then runs optional `check` asserts.
    - It filters two warnings that come from Pyodide itself, not from learner code: a threadpoolctl JsProxy warning and matplotlib's "x/y parameter as float" warning.
  - Runtime files live in `public/pyodide/` (git-ignored) and come from `node scripts/fetch-pyodide.mjs`: Pyodide 314.0.8 with pandas 3.0, NumPy 2.4, matplotlib 3.10, SciPy, statsmodels 0.14, scikit-learn 1.8 and seaborn.
  - Lesson bodies turn a ```pyrun fence into a runnable cell.

## Content conventions
- Briefs: `docs/briefs/general-brief.md` (any track), `python-brief.md`, `powerbi-brief.md`, `stats-brief.md`. Reference style: `src/content/tracks/sql.ts`.
- Ids: lessons `track-N`; questions `track-N-p1` (practice) and `track-N-q1` (quiz). `concept` is a kebab-case tag.
- Each lesson: 3–5 objectives, a markdown body, 2–3 resources, 4–5 practice questions, 6–8 quiz questions, takeaways, tips and a reflection.
  - Optional fields: `downloads`, `timedMinutes`.
- Rules:
  - SQL prompts state exact columns, order and rounding. No 0-row solutions. Tie-breaks must be deterministic.
  - `computed` = a task done outside the browser (Excel, Power BI, Tableau) plus a SQLite 1×1 answer query.
  - Python starters must fail, and solutions must self-grade.
  - Links are YouTube **search** URLs or top-level official docs. Never invent deep links.
  - Hedge facts that change (prices, regulations, product features) and point to the official source.
- sklearn 1.8: avoid `LogisticRegression(penalty=None)` (FutureWarning) and `C=np.inf` (UserWarning). Use a large `C` or statsmodels.

## Validation and QA (run after any change)
```bash
node scripts/fetch-pyodide.mjs              # once per fresh container
npm run check                               # runs every SQL/computed query, Python solution and cell (-- --verbose for values)
npx tsc -p tsconfig.app.json --noEmit
```
Browser QA (`scripts/qa/README.md`): export answers, build, `vite preview`, then:
- `lessons.cjs` (every lesson through the UI)
- `pages.cjs` (gating, mistakes, review, sandboxes, widgets, backup, mobile)
- `python-sandbox.cjs`

`lessons.cjs` also fails if any `…Warning:` text shows in Python output or feedback. A regex 4th argument limits it to some lessons, e.g. `'^ml-'`.

Last full result (2026-12-20):
- `npm run check`: all 203 lessons, "All good"
- `lessons.cjs`: 203/203, 0 problems
- `pages.cjs`: 22 checks, 0 problems
- `python-sandbox.cjs`: OK

Bugs fixed across QA passes:
- Mistake journal hid a re-solved card.
- Same-day SRS interval inflation.
- Python grader index and type messages.
- Plot style leak between runs.
- Implicit SciPy load.
- Pyodide warnings leaking into output.

## Data facts the lessons rely on (intentional, explained in lessons)
- 4 exact duplicate events.
- 64 canceled users still show a paid plan.
- `paid_amount` NULL = pending.
- Spend amounts are negative; deposits are category 'Deposit'.
- `readmitted_30d` exists only on inpatient stays. It shows 62 readmissions of 364 (17.0%) but has no predictive signal, and date-derived readmissions give only 8.
- Churn has no signal (AUC ≈ 0.49).
- Fraud is unrealistically easy to separate.
- The even/odd A/A split gives p ≈ 0.016 (taught as a false positive).
- `users` has 2025 signups only.
- 7-day activation is 301 users by timestamp but 289 by calendar date; both lessons say so.

## Known limits / possible next steps
- Unverified external links: the build sandbox blocked them. All are top-level or long-stable URLs.
  - Google ML Crash Course, Microsoft Learn, HHS, NIST, Tableau Help
  - dbt, Snowflake and BigQuery docs
  - Exceljet, fairmlbook, otexts fpp3, the Interpretable ML book
  - A study figure written from memory and hedged: the BCG "jagged frontier" study (ai-2).
- The main JS bundle is about 4 MB (all content in one chunk). That's fine, but code-splitting by track would speed the first load.
- Possible next steps:
  - switch on Pages and check the live site, including Python loading from github.io
  - test `npm start` on Windows
  - code-split
  - a link-check pass from a machine with open internet
