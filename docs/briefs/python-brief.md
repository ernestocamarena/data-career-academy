## Shared brief: Python track lesson content
You are writing lesson content for a self-study data-career learning web app in /home/user/data-career-academy (React + TypeScript). READ `docs/HANDOFF.md` first (learner profile, conventions, data quirks), then `src/types.ts` (especially `PythonQuestion` and its doc comment), then `src/content/tracks/sql.ts` (tone, structure, `yt` helper) and one stats file such as `src/content/tracks/stats-descriptive.ts`. Other agents write other Python modules in parallel in OTHER files. Edit ONLY your assigned file. Do not commit; do not run `npm run build` or `tsc -b`. Use your OWN scratch folder /tmp/claude-0/s/737535987599/scratchpad/<module-id>/.

Learner: career changer targeting Data Analyst → Data Scientist (healthcare, finance, product; Chicago/Austin/LA). Has foundational Python but wants it taught as if a beginner, briskly. Already studied SQL (24 lessons incl. window functions), Excel, Power BI and statistics in this app: connect pandas to what they know ("this is GROUP BY", "this is a VLOOKUP/LEFT JOIN", "this is a PivotTable") and reuse the stats track's ideas. Mainly hands-on. Career-relevant only. Interview relevance matters (pandas/Python screens for analyst and product DS roles).

### How Python runs in the app
- Pyodide (CPython 3.14) in the browser with **pandas 3.0**, NumPy 2.4, matplotlib 3.10, seaborn 0.13, SciPy 1.18, statsmodels 0.14, scikit-learn 1.8. No network access from Python (no `requests` to the internet, no `pip install` in lessons).
- Working folder files: `patients.csv`, `providers.csv`, `encounters.csv`, `customers.csv`, `accounts.csv`, `transactions.csv`, `users.csv`, `events.csv`, `subscriptions.csv` (same data as the SQL tables; dates are text, NULL = empty cell → NaN), and `academy.db` (SQLite with the nine tables, for `sqlite3` + `pd.read_sql_query`). Read `src/data/datasets.ts` for columns and quirks.
- pandas 3.0 differences matter and must be taught correctly: Copy-on-Write is always on (chained assignment like `df[df.a > 0]['b'] = 1` silently does nothing / warns; use `df.loc[mask, 'b'] = 1`), the default string dtype is `str` (not `object`), `inplace=` is discouraged. Many employers still run pandas 2.x: mention the difference briefly where relevant, but write code that works on 3.0 (it is what runs here). VERIFY behavior by running code, never from memory.

### Content format
- Ids: lessons `py-N`, questions `py-N-p1` / `py-N-q1`; `concept` = short kebab tag. Each lesson: `minutes`, 3–5 objectives, markdown body, 2–3 resources, 3–4 takeaways, 1–2 tips, reflection prompt.
- **Runnable examples in the body**: a fenced block opened with ```pyrun becomes an editable, runnable cell (normal ```python blocks are static). Use 3–6 per lesson so reading is hands-on. Each cell runs in a FRESH namespace: it must be self-contained (its own imports and `pd.read_csv(...)`). The last line's value is displayed (DataFrames as a table, first 50 rows); `print` output and matplotlib figures (call `plt.show()` or just create the plot) are shown. Keep each cell's output small (use `.head()`).
- Body pattern: concept → runnable example on the practice data → SQL/Excel equivalent where useful → common mistakes → "> **Interview tip:**" and "> **On the job:**" callouts (healthcare/finance/product). Include a short "> **AI in practice:**" note where natural (e.g. how to check AI-written pandas code).
- Resources: YouTube SEARCH links via a `yt` helper (as in sql.ts), official docs at stable URLs (e.g. https://pandas.pydata.org/docs/user_guide/index.html, https://docs.python.org/3/tutorial/index.html, https://matplotlib.org/stable/tutorials/index.html, https://seaborn.pydata.org/tutorial.html, https://www.statsmodels.org/stable/index.html), Kaggle Learn free courses (https://www.kaggle.com/learn/python, https://www.kaggle.com/learn/pandas, https://www.kaggle.com/learn/data-visualization). Never invent deep links.

### Questions (practice 4–5, quiz 6–8 per lesson; mostly `python`)
- `python` questions: the learner edits code; grading runs the learner's code and `solution` in fresh namespaces and compares the variable `result` (or `resultVar`). Numbers: within `tolerance` (default 1e-6: so ask for UNROUNDED values, or round explicitly in both prompt and solution and set `tolerance: 0.006`). DataFrame/Series: compared by values; column names are ignored but the number of columns matters, and a non-default (named) index counts as columns (so a Series indexed by `encounter_type` matches a 2-column DataFrame); rows are order-insensitive unless `orderMatters: true`. Lists/dicts/strings exact. Tell the learner precisely what `result` must hold (columns, order, rounding).
- `check` (optional): Python run after the learner's code in the same namespace, with `assert cond, "helpful message"`. Use with `resultVar: ''` to test a function the learner writes (e.g. call it on several inputs including edge cases). The assert message is shown to the learner.
- `starter`: include imports and the `read_csv` line so the learner focuses on the skill, and end with e.g. `result = None  # your code here`. The starter must NOT pass (the checker enforces this). Give a `hint` on practice questions.
- Also some `mcq`/`multi` ("what does this code output?", "which line causes SettingWithCopy/CoW issue?", choosing the right method), with explanations of why distractors are wrong. Choices are shuffled at display; do not refer to option letters.
- Prefer realistic analyst tasks on the practice data over toy puzzles, except in interview-practice lessons.

### Validate
`npm run check -- --verbose` runs every Python solution and every ```pyrun cell in Pyodide (prints the expected `result` per id) and fails if a solution errors, a starter already passes, or a cell errors. For fast iteration, write your own scratch runner: load Pyodide from `/home/user/data-career-academy/public/pyodide/pyodide.mjs` (see how `scripts/check-content.mts` does it, including writing the CSVs from `buildDatasets()` with `tableToCsv`). Also run `npx tsc -p tsconfig.app.json --noEmit`. Ignore failures in other agents' ids, but yours must be clean. Reply with: lesson titles, question counts per lesson, check output for your ids, any pandas 3.0 behaviors you verified, and anything uncertain.

### Remaining lesson specs (not yet written as of the pause)
- **py-16 pandas interview practice** (`python-pandas-more.ts`, `timedMinutes: 35`): pandas versions of classic SQL interview questions: top-N per group, second highest, running totals, MoM growth, retention/cohort, first purchase per customer, duplicate detection, consecutive-day streaks, ratio of conditional counts, pivoting a result. Each needs a full explanation and the SQL equivalent.
- **py-19 Statistics in Python: scipy.stats and statsmodels** (`python-analysis.ts`):
  - t-tests: `ttest_ind` with `equal_var=False`, `ttest_rel`, `ttest_1samp`
  - `chi2_contingency`; statsmodels `proportions_ztest`; confidence intervals
  - bootstrap with `np.random.default_rng(seed)`
  - `smf.ols` formulas with `C()` dummies and interactions, and reading the summary
  - Reproduce the stats track's results: Welch test Commercial vs Medicaid charges, p ≈ 0.192; chi-square readmission × insurance, p ≈ 0.675.
  - End with a logistic regression preview.
- **py-20 EDA workflow**: a repeatable checklist (question → shape/types → missingness → univariate → bivariate → segments → outliers → data quality → findings with caveats), then a structured EDA of one domain in runnable cells.
- **py-21 APIs and JSON**:
  - `json` module; `pd.json_normalize` with `record_path` and `meta`
  - REST basics: GET, status codes, params, auth, rate limits, pagination
  - `requests` shown only in static ```python blocks, because Python here has no network
  - Runnable cells parse inline JSON strings: a FHIR-like bundle, a payments API page, an analytics export.
  - Secrets hygiene.
- **py-22 Take-home project**:
  - How take-homes are graded.
  - A guided end-to-end mini-project on the practice data: framing, cleaning, analysis, one statistical test, 2–3 charts, recommendations with caveats.
  - A rubric, and publishing it as a Jupyter notebook in a GitHub portfolio.
  - Questions check the key intermediate results.
- **py-23 Coding with an AI assistant** (`python-ai.ts`):
  - What assistants get wrong: hallucinated methods, pandas 2 vs 3 Copy-on-Write behavior, merge row multiplication, wrong denominators, NaN treated as 0, silent row drops.
  - A verification checklist: row counts, asserts, cross-checks against SQL, small known cases.
  - Privacy: never paste PHI/PII into unapproved tools.
  - Main exercise: debug a provided AI-written cleaning and aggregation script with planted bugs until a `check` passes.
- Plot exercises: grade the data behind the plot via `result`, or use `check` asserts on `plt.gcf()`. Figures are captured only after `check` runs.
