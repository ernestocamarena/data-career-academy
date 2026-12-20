import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });

// Simulated warehouse tables used in sql-25 (CTEs, so every query runs on the normal practice DB)
const CLAIMS_MART = `WITH claims_mart AS (
  -- pretend this is the reporting table the nightly job loaded into the warehouse
  SELECT * FROM encounters WHERE paid_amount IS NOT NULL
)`;
const DIM_PROVIDERS = `WITH dim_providers AS (
  -- pretend this is the provider dimension in the warehouse (last refreshed a while ago)
  SELECT * FROM providers WHERE provider_id <= 38
)`;
const CAL_2025 = `WITH RECURSIVE calendar(day) AS (
  SELECT '2025-01-01'
  UNION ALL
  SELECT date(day, '+1 day') FROM calendar WHERE day < '2025-12-31'
)`;
const SESSIONIZE = (gapMinutes: number) => `WITH ordered AS (
  SELECT user_id, event_time,
         LAG(event_time) OVER (PARTITION BY user_id ORDER BY event_time, event_id) AS prev_time
  FROM events
),
flagged AS (
  SELECT user_id, event_time,
         CASE WHEN prev_time IS NULL
                OR (julianday(event_time) - julianday(prev_time)) * 1440 > ${gapMinutes}
              THEN 1 ELSE 0 END AS is_new_session
  FROM ordered
)`;

export const sqlJobLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'sql-25',
    title: 'Data-quality controls: reconciliation, row-count and total checks',
    minutes: 65,
    objectives: [
      'Reconcile a source table to a target table with row counts and control totals, then drill down to the missing keys',
      'Find orphan keys, duplicates, nulls in required fields and out-of-range values',
      'Detect date coverage gaps with a calendar table',
      'Build a one-query data-quality report with UNION ALL',
      'Use the "controls" vocabulary that finance and healthcare teams use',
    ],
    body: `
## Why this matters

In the Deduplication and data quality lesson you profiled **one table**: duplicates, nulls, ranges. On the job, the harder question is usually about **two tables**: *"Did everything that left the source system arrive in the report, unchanged?"*

Finance teams call these checks **controls**. Job postings say things like "build and maintain data controls", "reconcile reporting to the general ledger", "tie out monthly numbers". In healthcare, the same work is called **claims data validation** or **data integrity checks**. It is not glamorous, but an analyst who reconciles before presenting is an analyst whose numbers get trusted.

## The vocabulary

| Term | Meaning |
|---|---|
| **Source** / **target** | Where data comes from (claims system, core banking, app event stream) / where it lands (warehouse table, mart, report) |
| **Reconciliation** | Showing that source and target agree, and explaining every difference |
| **Control total** | A total computed on both sides and compared: a **record count**, an **amount total** (sum of dollars), sometimes a **hash total** (sum of a meaningless field such as IDs, just to detect changes) |
| **Tie out** | Make a report's number match the system of record, to the cent |
| **Break** / **exception** | A difference that the reconciliation found. It gets investigated, explained and logged |
| **Tolerance** | The difference you accept (e.g. $0.01 per line for rounding). Anything above it is a break |
| **Orphan key** | A foreign key with no matching row in the parent table (a claim for a member who doesn't exist) |

## Level 1: row counts and control totals

Compare counts and totals on both sides. In our practice data we simulate a warehouse table \`claims_mart\` with a CTE:

\`\`\`sql
${CLAIMS_MART}
SELECT 'source' AS side, COUNT(*) AS n_rows, ROUND(SUM(total_charge), 2) AS charges FROM encounters
UNION ALL
SELECT 'target', COUNT(*), ROUND(SUM(total_charge), 2) FROM claims_mart;
\`\`\`

In our data, the source has 3,000 rows and the target has fewer. The control totals tell you **that** something is missing and **how much money** is involved. They do not tell you **what**.

## Level 2: break it down until the difference has a name

Reconcile **by a dimension** (month, encounter type, category). The rows where the difference is non-zero tell you where to look:

\`\`\`sql
${CLAIMS_MART},
src AS (SELECT strftime('%Y-%m', encounter_date) AS month, COUNT(*) AS n FROM encounters GROUP BY 1),
tgt AS (SELECT strftime('%Y-%m', encounter_date) AS month, COUNT(*) AS n FROM claims_mart GROUP BY 1)
SELECT s.month, s.n AS source_rows, COALESCE(t.n, 0) AS target_rows, s.n - COALESCE(t.n, 0) AS diff
FROM src s
LEFT JOIN tgt t ON t.month = s.month
ORDER BY s.month;
\`\`\`

Notice the **LEFT JOIN from the source side** and the \`COALESCE(…, 0)\`: a month that is completely missing from the target must show up as a break, not disappear.

## Level 3: key-level reconciliation (the anti-join)

Finally, list the actual records that are missing:

\`\`\`sql
${CLAIMS_MART}
SELECT e.encounter_id, e.encounter_type, e.total_charge, e.paid_amount
FROM encounters e
LEFT JOIN claims_mart c ON c.encounter_id = e.encounter_id
WHERE c.encounter_id IS NULL;
\`\`\`

Look at the missing rows and a pattern jumps out: every one of them has \`paid_amount IS NULL\`. The load is **dropping pending claims**. That is the explanation you write in the reconciliation log, and the fix you ask the data engineer for.

> **On the job:** The message to your manager is not "the numbers don't match". It is "the mart is missing 159 encounters ($782,010.65 in charges). All are pending claims; the load filters out rows with no paid amount. Ticket filed; until fixed, the mart understates volume by about 5%."

## Orphan keys

An orphan is a child row whose parent is missing. After an INNER JOIN, orphans **silently vanish** from your report. Find them with an anti-join against the dimension:

\`\`\`sql
${DIM_PROVIDERS}
SELECT e.provider_id, COUNT(*) AS orphan_encounters
FROM encounters e
LEFT JOIN dim_providers d ON d.provider_id = e.provider_id
WHERE d.provider_id IS NULL
GROUP BY e.provider_id;
\`\`\`

Typical causes: a dimension refreshed less often than the fact table, a new provider/merchant/product not yet loaded, test records deleted on one side.

## Date coverage gaps

A day with **zero rows** is invisible to GROUP BY: it simply doesn't appear. To see gaps you need a **calendar** (date spine) to compare against. In SQLite, a recursive CTE generates it:

\`\`\`sql
${CAL_2025}
SELECT c.day
FROM calendar c
LEFT JOIN (SELECT DISTINCT encounter_date FROM encounters) e ON e.encounter_date = c.day
WHERE e.encounter_date IS NULL
ORDER BY c.day;
\`\`\`

In a real hospital, a day with zero encounters almost always means a **failed load**, not a quiet day. In our synthetic data a few days are genuinely empty, which is exactly why you check before you call it an outage. Warehouses usually have a ready-made **date dimension** table, or a generator (\`GENERATE_DATE_ARRAY\` in BigQuery, for example).

## The data-quality report: one query, many checks

Combine checks into a single result with \`UNION ALL\`. Each branch returns the **same columns**: a check name and the number of failing rows. Zero means pass.

\`\`\`sql
SELECT 'events: extra duplicate rows' AS check_name,
       COUNT(*) - (SELECT COUNT(*) FROM (SELECT DISTINCT user_id, event_name, event_time FROM events)) AS failing_rows
FROM events
UNION ALL
SELECT 'patients: insurance_type is NULL', COUNT(*) FROM patients WHERE insurance_type IS NULL
UNION ALL
SELECT 'encounters: paid_amount > total_charge', COUNT(*) FROM encounters WHERE paid_amount > total_charge
UNION ALL
SELECT 'encounters: LOS > 0 but not Inpatient', COUNT(*) FROM encounters
WHERE length_of_stay > 0 AND encounter_type <> 'Inpatient';
\`\`\`

Save this as a view or a scheduled query, run it after each load, and alert when a number changes. That is a data-quality monitor in its simplest form (the dbt tests lesson in the Tools track does the same thing with a framework).

### What to check (a starter list)

- **Completeness:** row counts vs source; required fields not NULL; no missing days or months.
- **Uniqueness:** primary key unique; no duplicate business records (same member, provider, service date and amount).
- **Validity:** values in the allowed set (\`encounter_type\` in the four known values), ranges (no negative charges, paid ≤ billed, LOS ≥ 0), dates not in the future and not before birth.
- **Consistency:** related fields agree (LOS > 0 only for inpatient; canceled subscriptions don't have a paid current plan); orphan keys.
- **Accuracy (reconciliation):** totals match the system of record.

## Healthcare: claims lag

Claims arrive weeks or months after the date of service (**claims lag**, or **run-out**). The most recent months always look low and get filled in later. Actuaries estimate the missing amount as **IBNR** (incurred but not reported). For an analyst, the rule is simple: when trending **incurred** (service-date) claims, flag or exclude the most recent months, or report "paid through" dates. A drop in the last month is usually lag, not a real decline.

## Finance: what a control looks like

In a bank, a reconciliation is often a documented **control** (for public companies, part of SOX internal controls over financial reporting): a defined check, a tolerance, an owner, a frequency, and **evidence** (the query, its output, the sign-off). Two habits make you look experienced:

1. Keep the reconciliation query in version control and save its output with the report.
2. Never "plug" a difference (force the totals to match with an adjustment). Explain it or escalate it.

> **Interview tip:** "How do you make sure your numbers are right?" is a standard behavioral question. A strong answer names concrete checks: row counts against the source, control totals by month, an anti-join for missing keys, a duplicate check on the business key, and a sanity comparison to last period. Then give one example of a break you found.

> **AI in practice:** An assistant writes reconciliation SQL quickly, and it is good at generating the list of checks for a new table. Two things to verify: it must LEFT JOIN **from the source side** (an INNER JOIN hides missing rows, which defeats the purpose), and it must compare at the right **grain** (row counts of a joined result are not row counts of a table).

## Common mistakes

- Comparing only totals: offsetting errors (one row missing, one duplicated) can leave totals equal. Count **and** sum, and reconcile on keys.
- INNER JOIN in a reconciliation: missing rows drop out instead of showing as breaks.
- Forgetting a calendar: missing days don't appear in a GROUP BY.
- Treating a recent-month drop as real when it is claims lag.
- Reconciling once. Controls are run **every load**.
`,
    resources: [
      yt('data reconciliation SQL source to target row count checks', 'Source-to-target reconciliation in SQL'),
      yt('data quality checks SQL completeness uniqueness validity', 'Data-quality checks in SQL'),
      { title: 'SQLite docs: WITH clause (recursive CTEs for calendars)', url: 'https://www.sqlite.org/lang_with.html', kind: 'docs' },
    ],
    practice: [
      {
        id: 'sql-25-p1', type: 'sql', concept: 'control-totals',
        prompt: `Level 1 reconciliation. The starter simulates the warehouse table \`claims_mart\` with a CTE (keep it). Return **one row, 5 columns**: \`source_rows\` (rows in \`encounters\`), \`target_rows\` (rows in \`claims_mart\`), \`missing_rows\` (source − target), \`source_charges\` and \`target_charges\` (sums of \`total_charge\`, each rounded to 2 decimals).`,
        starter: `${CLAIMS_MART}\nSELECT \n`,
        solution: `${CLAIMS_MART}
SELECT (SELECT COUNT(*) FROM encounters) AS source_rows,
       (SELECT COUNT(*) FROM claims_mart) AS target_rows,
       (SELECT COUNT(*) FROM encounters) - (SELECT COUNT(*) FROM claims_mart) AS missing_rows,
       ROUND((SELECT SUM(total_charge) FROM encounters), 2) AS source_charges,
       ROUND((SELECT SUM(total_charge) FROM claims_mart), 2) AS target_charges`,
        hint: 'Scalar subqueries let you put several independent aggregates in one row: `SELECT (SELECT COUNT(*) FROM encounters) AS source_rows, …`.',
        explanation: 'Source 3,000 rows vs target 2,841: 159 rows and $782,010.65 of charges are missing. Control totals tell you **that** and **how much**; the next steps find **what**.',
      },
      {
        id: 'sql-25-p2', type: 'sql', concept: 'reconciliation',
        prompt: `Level 2: reconcile by month for **2025**. Return \`month\` (\`YYYY-MM\`), \`source_rows\`, \`target_rows\` and \`diff\` (source − target), one row per 2025 month, **sorted by month**. Keep the \`claims_mart\` CTE.`,
        starter: `${CLAIMS_MART},\nsrc AS (\n  SELECT strftime('%Y-%m', encounter_date) AS month, COUNT(*) AS n\n  FROM encounters\n  WHERE encounter_date >= '2025-01-01' AND encounter_date < '2026-01-01'\n  GROUP BY 1\n)\n-- add tgt, then join\n`,
        solution: `${CLAIMS_MART},
src AS (
  SELECT strftime('%Y-%m', encounter_date) AS month, COUNT(*) AS n
  FROM encounters
  WHERE encounter_date >= '2025-01-01' AND encounter_date < '2026-01-01'
  GROUP BY 1
),
tgt AS (
  SELECT strftime('%Y-%m', encounter_date) AS month, COUNT(*) AS n
  FROM claims_mart
  WHERE encounter_date >= '2025-01-01' AND encounter_date < '2026-01-01'
  GROUP BY 1
)
SELECT s.month, s.n AS source_rows, COALESCE(t.n, 0) AS target_rows, s.n - COALESCE(t.n, 0) AS diff
FROM src s
LEFT JOIN tgt t ON t.month = s.month
ORDER BY s.month`,
        orderMatters: true,
        hint: 'Aggregate each side by month in its own CTE, then LEFT JOIN target onto source and use COALESCE(t.n, 0).',
        explanation: 'Every month has a few missing rows, so the problem is a **systematic** filter, not one bad load day. A one-off failed load would show one month (or day) with a big diff and the rest at zero. The **pattern** of breaks is a clue to the cause.',
      },
      {
        id: 'sql-25-p3', type: 'sql', concept: 'anti-join',
        prompt: `Level 3: name the breaks. Find the encounters that are in \`encounters\` but **not** in \`claims_mart\` (anti-join on \`encounter_id\`). Return \`encounter_type\`, the number of missing encounters (\`missing_rows\`), and their total charges (\`missing_charges\`, rounded to 2 decimals), one row per encounter type.`,
        starter: `${CLAIMS_MART}\nSELECT e.encounter_type\nFROM encounters e\nLEFT JOIN claims_mart c ON c.encounter_id = e.encounter_id\n`,
        solution: `${CLAIMS_MART}
SELECT e.encounter_type,
       COUNT(*) AS missing_rows,
       ROUND(SUM(e.total_charge), 2) AS missing_charges
FROM encounters e
LEFT JOIN claims_mart c ON c.encounter_id = e.encounter_id
WHERE c.encounter_id IS NULL
GROUP BY e.encounter_type`,
        hint: 'Keep the rows where the target key is NULL: `WHERE c.encounter_id IS NULL`, then GROUP BY encounter_type.',
        explanation: 'The anti-join (`LEFT JOIN … WHERE right.key IS NULL`) is the workhorse of reconciliation. If you add `paid_amount` to the output you will see that every missing row is a pending claim, which names the cause.',
      },
      {
        id: 'sql-25-p4', type: 'sql', concept: 'orphan-keys',
        prompt: `The warehouse provider dimension is simulated by the \`dim_providers\` CTE in the starter (keep it). Find **orphan keys**: encounters whose \`provider_id\` has no match in \`dim_providers\`. Return \`provider_id\` and the number of orphaned encounters (\`orphan_encounters\`), one row per provider.`,
        starter: `${DIM_PROVIDERS}\nSELECT \n`,
        solution: `${DIM_PROVIDERS}
SELECT e.provider_id, COUNT(*) AS orphan_encounters
FROM encounters e
LEFT JOIN dim_providers d ON d.provider_id = e.provider_id
WHERE d.provider_id IS NULL
GROUP BY e.provider_id`,
        hint: 'Anti-join encounters to dim_providers and group by e.provider_id.',
        explanation: 'Providers 39 and 40 exist in the fact table but not in the dimension: 156 encounters. A report that INNER JOINs encounters to the dimension (to show specialty, for example) would silently lose them. Typical cause: the dimension is refreshed less often than the facts.',
      },
      {
        id: 'sql-25-p5', type: 'sql', concept: 'coverage-gaps',
        prompt: `Date coverage: using the calendar CTE in the starter, return every **2025** date (\`day\`) that has **no** encounters, **sorted by date**.`,
        starter: `${CAL_2025}\nSELECT c.day\nFROM calendar c\n`,
        solution: `${CAL_2025}
SELECT c.day
FROM calendar c
LEFT JOIN (SELECT DISTINCT encounter_date FROM encounters) e ON e.encounter_date = c.day
WHERE e.encounter_date IS NULL
ORDER BY c.day`,
        orderMatters: true,
        hint: 'LEFT JOIN the calendar to the distinct encounter dates and keep rows where the encounter side is NULL.',
        explanation: 'GROUP BY on encounters can never show these days, because they have no rows. Note the last one, 2025-12-31: our extract simply ends on 2025-12-30, so that "gap" is the edge of the data, not a missing day. Always know where your data ends. A calendar (date spine) makes missing days visible. In production you would then check each gap against the load logs before calling it an outage or a genuinely quiet day.',
      },
    ],
    quiz: [
      {
        id: 'sql-25-q1', type: 'mcq', concept: 'control-totals',
        prompt: 'A finance manager asks you to "add control totals" to the monthly card-spend extract you send to the accounting team. What should you add?',
        choices: [
          'The record count and the total amount of the extract, so the receiver can recompute them and confirm nothing was lost or changed',
          'A column with each customer\'s running balance',
          'A chart of spend by month',
          'The SQL query text only',
        ],
        answer: 0,
        explanation: 'Control totals (record count, amount total, sometimes a hash total) let the receiving side verify the file is complete and unchanged. A running balance and a chart are analysis, not controls. The query text is useful evidence but doesn\'t let the receiver verify the data.',
      },
      {
        id: 'sql-25-q2', type: 'sql', concept: 'reconciliation',
        prompt: `Finance reconciliation. The general-ledger summary is simulated by this CTE (keep it):

\`\`\`sql
WITH gl_summary AS (
  SELECT category, SUM(amount) AS gl_total
  FROM transactions
  WHERE is_fraud = 0
  GROUP BY category
)
\`\`\`

Compare it to \`transactions\` by category. Return \`category\`, \`txn_total\` (sum of \`amount\` in \`transactions\`), \`gl_total\`, and \`difference\` (txn_total − gl_total), each amount **rounded to 2 decimals**, for categories where the absolute difference is greater than 0.005 only.`,
        solution: `WITH gl_summary AS (
  SELECT category, SUM(amount) AS gl_total
  FROM transactions
  WHERE is_fraud = 0
  GROUP BY category
),
txn AS (
  SELECT category, SUM(amount) AS txn_total FROM transactions GROUP BY category
)
SELECT t.category,
       ROUND(t.txn_total, 2) AS txn_total,
       ROUND(COALESCE(g.gl_total, 0), 2) AS gl_total,
       ROUND(t.txn_total - COALESCE(g.gl_total, 0), 2) AS difference
FROM txn t
LEFT JOIN gl_summary g ON g.category = t.category
WHERE ABS(t.txn_total - COALESCE(g.gl_total, 0)) > 0.005`,
        explanation: 'Seven spend categories break; Deposit ties out. Every difference is negative and equals that category\'s fraud amount, so the explanation for the reconciliation log is "fraud transactions are excluded from the ledger (reversed)". A difference you can explain line by line is a reconciled difference.',
      },
      {
        id: 'sql-25-q3', type: 'sql', concept: 'dq-report',
        prompt: `Build a data-quality report with \`UNION ALL\`. Return \`check_name\` and \`failing_rows\` for these five checks, using exactly these names:

- \`'duplicate_events'\`: extra copies of events (total rows − number of distinct \`user_id\`, \`event_name\`, \`event_time\` combinations)
- \`'null_insurance'\`: patients with NULL \`insurance_type\`
- \`'paid_exceeds_charge'\`: encounters with \`paid_amount > total_charge\`
- \`'canceled_with_paid_plan'\`: users whose \`current_plan\` is not \`'Free'\` and who have a subscription with \`status = 'canceled'\`
- \`'encounter_before_birth'\`: encounters dated before the patient's \`birth_date\``,
        solution: `SELECT 'duplicate_events' AS check_name,
       (SELECT COUNT(*) FROM events) - (SELECT COUNT(*) FROM (SELECT DISTINCT user_id, event_name, event_time FROM events)) AS failing_rows
UNION ALL
SELECT 'null_insurance', COUNT(*) FROM patients WHERE insurance_type IS NULL
UNION ALL
SELECT 'paid_exceeds_charge', COUNT(*) FROM encounters WHERE paid_amount > total_charge
UNION ALL
SELECT 'canceled_with_paid_plan', COUNT(*)
FROM users u JOIN subscriptions s ON s.user_id = u.user_id
WHERE u.current_plan <> 'Free' AND s.status = 'canceled'
UNION ALL
SELECT 'encounter_before_birth', COUNT(*)
FROM encounters e JOIN patients p ON p.patient_id = e.patient_id
WHERE e.encounter_date < p.birth_date`,
        explanation: 'Results in our data: 4 duplicate events, 15 NULL insurance types, 0 overpayments, 64 canceled users still on a paid plan, 0 encounters before birth. Each branch returns the same two columns, so UNION ALL stacks them into one report. Checks that return 0 are still worth running every load: they are your alarms.',
      },
      {
        id: 'sql-25-q4', type: 'multi', concept: 'dq-checks',
        prompt: 'You inherit a monthly **healthcare claims** feed. Which checks belong in its data-quality controls? (Select all that apply.)',
        choices: [
          'Claims whose member ID is not in the eligibility (enrollment) table',
          'Duplicate claims: same member, provider, service date and billed amount',
          'Paid amount greater than billed amount, or negative amounts',
          'Service dates in the future',
          'Delete rows with NULL diagnosis codes so the totals balance',
        ],
        answers: [0, 1, 2, 3],
        explanation: 'Orphan members, duplicate claims, amount validity and impossible dates are classic claims checks. Deleting rows to make totals balance is the opposite of a control: it hides the problem and breaks the reconciliation to the source. Count and report NULL diagnosis codes instead.',
      },
      {
        id: 'sql-25-q5', type: 'sql', concept: 'orphan-keys',
        prompt: `The warehouse users dimension is stale. Simulate it with this CTE (keep it):

\`\`\`sql
WITH dim_users AS (
  SELECT * FROM users WHERE signup_date < '2025-12-01'
)
\`\`\`

Return **one row, 2 columns**: the number of **events** whose \`user_id\` has no match in \`dim_users\` (\`orphan_events\`), and the number of **distinct users** behind them (\`orphan_users\`).`,
        solution: `WITH dim_users AS (
  SELECT * FROM users WHERE signup_date < '2025-12-01'
)
SELECT COUNT(*) AS orphan_events, COUNT(DISTINCT e.user_id) AS orphan_users
FROM events e
LEFT JOIN dim_users d ON d.user_id = e.user_id
WHERE d.user_id IS NULL`,
        explanation: 'Anti-join events to the dimension and count. Every December signup becomes an orphan, so a dashboard that INNER JOINs events to the dimension undercounts the newest users, exactly the cohort a growth team watches most closely.',
      },
      {
        id: 'sql-25-q6', type: 'mcq', concept: 'claims-lag',
        prompt: 'Your trend of **incurred** claims (by date of service) shows paid amounts for the latest month 35% below the prior month. Nothing changed operationally. What is the most likely explanation and the right response?',
        choices: [
          'Claims lag: many claims for recent service dates haven\'t been submitted or paid yet. Flag the recent months as incomplete (or show a "paid through" date) rather than reporting a decline',
          'Utilization really fell 35%; report it to leadership as a cost saving',
          'The query is wrong; recent months should always be complete',
          'Delete the latest month from the database',
        ],
        answer: 0,
        explanation: 'Claims run-out means recent incurred months fill in over the following weeks and months; actuaries estimate the gap as IBNR. Reporting the drop as real is the classic mistake. Deleting data is never the answer; exclude or flag it in the report.',
      },
      {
        id: 'sql-25-q7', type: 'mcq', concept: 'reconciliation',
        prompt: 'Source and target have **the same row count**, but the target\'s amount total is $4,812.50 lower. What does that tell you?',
        choices: [
          'Rows were not lost; values changed between source and target (e.g. a sign flip, a rounding or currency rule, a field mapped from the wrong column), or a missing row is offset by a duplicate. Reconcile on keys and compare amounts row by row',
          'The reconciliation passes because row counts match',
          'The source system is wrong and should be corrected to match the target',
          'This is within normal tolerance for any dataset',
        ],
        answer: 0,
        explanation: 'That is why you check counts **and** totals: they catch different failures. Equal counts with different totals point to changed values or offsetting errors. A key-level join comparing source and target amounts (WHERE s.amount <> t.amount) finds them. Tolerances are set in advance (often cents for rounding), not chosen after the fact.',
      },
      {
        id: 'sql-25-q8', type: 'sql', concept: 'coverage-gaps',
        prompt: `Coverage by year: generate a calendar from **2024-01-01 to 2025-12-31** and return \`year\` (\`YYYY\`) and \`days_without_encounters\` (calendar days with no encounters), one row per year.`,
        solution: `WITH RECURSIVE calendar(day) AS (
  SELECT '2024-01-01'
  UNION ALL
  SELECT date(day, '+1 day') FROM calendar WHERE day < '2025-12-31'
)
SELECT strftime('%Y', c.day) AS year, COUNT(*) AS days_without_encounters
FROM calendar c
LEFT JOIN (SELECT DISTINCT encounter_date FROM encounters) e ON e.encounter_date = c.day
WHERE e.encounter_date IS NULL
GROUP BY 1`,
        explanation: '16 empty days in total across the two years. The pattern is the same as the 2025 exercise: calendar LEFT JOIN data, keep the NULLs, then aggregate.',
      },
    ],
    takeaways: [
      'Reconcile in three levels: control totals (count and amount), breakdown by a dimension, then an anti-join to name the missing keys.',
      'Always LEFT JOIN from the source side in reconciliation; INNER JOINs hide exactly the rows you are looking for.',
      'Missing days are invisible to GROUP BY: compare against a calendar.',
      'A UNION ALL data-quality report (check name, failing rows) run after every load is a simple, effective monitor.',
    ],
    tips: [
      'Keep a "reconciliation log": date, check, difference, explanation, owner. It turns a vague "the numbers looked off" into evidence an auditor or manager can follow.',
      'Before presenting any new number, tie one total back to a source you trust (a finance report, a dashboard of record). It takes five minutes and saves credibility.',
    ],
    reflection: 'Explain to a non-technical manager how you would prove that a new claims dashboard contains every claim from the source system, and what you would do if it did not.',
  },
  // ------------------------------------------------------------------
  {
    id: 'sql-26',
    title: 'Event-level data: sessions and product analytics schemas',
    minutes: 70,
    objectives: [
      'Describe the grain and typical columns of an event table (Amplitude, GA4 and Segment style)',
      'Sessionize events with LAG and a 30-minute inactivity gap',
      'Compute DAU, WAU, MAU and stickiness (DAU/MAU)',
      'Build an ordered funnel and a cohort retention metric from raw events',
    ],
    body: `
## The grain: one row per thing that happened

Product data almost always starts as an **event table**: one row per user action, with a timestamp. Our \`events\` table is the minimal version:

| column | meaning |
|---|---|
| \`event_id\` | unique id of the event |
| \`user_id\` | who did it |
| \`event_name\` | what happened (\`session_start\`, \`create_project\`, …) |
| \`event_time\` | when (\`YYYY-MM-DD HH:MM:SS\`) |

Every product metric (active users, sessions, funnels, retention) is an **aggregation of events up to a different grain**: user-day, user-week, session, user, cohort. Name the target grain before you write SQL.

## What real event schemas look like

Commercial tools store the same idea with more columns:

- **Segment** (a customer-data platform): \`track\` calls have an \`event\` name plus a \`properties\` object (e.g. \`plan\`, \`project_id\`); \`identify\` calls attach traits to a user. Each event carries an \`anonymous_id\` (device/browser before login) and a \`user_id\` (after login). Stitching the two together is **identity resolution**.
- **Amplitude**: events with \`event_type\`, \`event_properties\` and \`user_properties\`, plus device, platform and location. Amplitude also assigns its own session id.
- **Google Analytics 4 (GA4)**: the BigQuery export has one row per event with \`event_name\`, \`event_timestamp\` (microseconds) and a **nested, repeated** \`event_params\` field of key-value pairs. To read a parameter you \`UNNEST(event_params)\` and filter on the key. The session id lives in a parameter (\`ga_session_id\`).

Typical extra columns: platform/device, app version, country, \`received_at\` vs \`sent_at\` (events arrive late), and an \`is_test\`/internal-user flag. Check the vendor's docs for exact names; they change between versions.

> **On the job:** The first week on a product analytics team is mostly learning the **tracking plan**: which events exist, what fires them, which properties are reliable. Ask for it. If nobody has one, writing it is a great first project.

## Active users: DAU, WAU, MAU

"Active" needs a definition. Common choices: any event, any **meaningful** event (excluding passive ones like \`app_open\` or automated emails), or a key action. Write it down. Here we will mostly use **any event**.

\`\`\`sql
-- Daily active users (DAU) for the first week of November 2025
SELECT date(event_time) AS day, COUNT(DISTINCT user_id) AS dau
FROM events
WHERE event_time >= '2025-11-01' AND event_time < '2025-11-08'
GROUP BY 1
ORDER BY 1;
\`\`\`

- **WAU / MAU**: the same, with \`COUNT(DISTINCT user_id)\` per week or month. You **cannot add** DAUs to get MAU: the same user is active on many days.
- **Stickiness = average DAU ÷ MAU.** It reads as "on a typical day, what share of this month's users show up?". 50% is a daily habit (messaging); low single digits is a tool people use occasionally. Our app is a project tool used occasionally, so expect a low number.

Weeks need a convention. A Monday-start week in SQLite: \`date(event_time, '-6 days', 'weekday 1')\` returns the Monday on or before the event's date.

## Sessionization: LAG plus a 30-minute gap

Many tables have no session id, or you don't trust the one the tool assigns. The standard definition: **a new session starts when a user has been inactive for more than 30 minutes** (the same timeout GA uses by default).

Step 1: for each event, find the same user's previous event time with \`LAG\` (the LAG and LEAD lesson).
Step 2: flag the event as a new session if there is no previous event or the gap is more than 30 minutes.
Step 3: a running \`SUM\` of the flag gives a session number per user.

\`\`\`sql
${SESSIONIZE(30)},
numbered AS (
  SELECT user_id, event_time,
         SUM(is_new_session) OVER (PARTITION BY user_id ORDER BY event_time
                                   ROWS UNBOUNDED PRECEDING) AS session_number
  FROM flagged
)
SELECT user_id, session_number, MIN(event_time) AS session_start, MAX(event_time) AS session_end,
       COUNT(*) AS events
FROM numbered
GROUP BY user_id, session_number
LIMIT 10;
\`\`\`

\`julianday(b) - julianday(a)\` is a difference in days; × 1440 converts to minutes. In BigQuery you would use \`TIMESTAMP_DIFF(b, a, MINUTE)\`, in Snowflake \`DATEDIFF('minute', a, b)\`.

Interviewers love this problem. Say the definition out loud, mention ties (two events with the same timestamp: add a tie-breaker like \`event_id\` to the ORDER BY) and that the 30-minute threshold is a **choice** you can test (count sessions at 30 and 60 minutes and compare).

In our synthetic data, users rarely do more than one thing per sitting, so most sessions contain a single event (about 1.06 events per session). Real apps log dozens of events per session; the SQL is the same.

## Funnels with ordered steps

The Funnels lesson counted users who **ever** did each step. A stricter funnel requires the steps **in order**: share a project **after** creating one. Use each user's first time at each step:

\`\`\`sql
WITH firsts AS (
  SELECT user_id,
         MIN(CASE WHEN event_name = 'create_project' THEN event_time END) AS first_create,
         MIN(CASE WHEN event_name = 'share_project'  THEN event_time END) AS first_share
  FROM events
  GROUP BY user_id
)
SELECT COUNT(first_create) AS created,
       SUM(CASE WHEN first_share > first_create THEN 1 ELSE 0 END) AS shared_after_create
FROM firsts;
\`\`\`

Tools like Amplitude add a **conversion window** (e.g. "within 7 days of the previous step"); in SQL that is one more condition: \`julianday(first_share) - julianday(first_create) <= 7\`.

## Retention by cohort, briefly

The Retention and cohorts lesson built the cohort table. Two definitions you will hear:

- **Bounded (classic) retention:** active **in** period N (e.g. in days 28–34, or in calendar month 1).
- **Unbounded (rolling) retention:** active **in period N or any later period**. Always ≥ bounded. Amplitude offers both; know which one a dashboard uses before comparing numbers.

> **Interview tip:** For any product metric question, state (1) the activity definition, (2) the time window and time zone, (3) how you handle duplicates, internal/test users and late events. Then write SQL. That framing is half the score in product analyst interviews.

> **AI in practice:** Assistants write sessionization and funnel SQL well, but they often forget to partition LAG by user (comparing one user's event to another user's), use \`COUNT(*)\` instead of \`COUNT(DISTINCT user_id)\` for active users, or ignore step order. Check the grain of each CTE and test on one user you can read by hand.

## Common mistakes

- Adding up DAUs (or WAUs) to get MAU.
- Counting events where the metric is users.
- Window functions without \`PARTITION BY user_id\`.
- Mixing time zones: events in UTC, the business day in local time. A "day" can shift by hours.
- Keeping internal/test users and bots in the numbers.
`,
    resources: [
      yt('SQL sessionization LAG 30 minute inactivity', 'Sessionization in SQL'),
      yt('DAU MAU stickiness product analytics SQL', 'DAU, MAU and stickiness'),
      { title: 'SQLite docs: Window functions', url: 'https://www.sqlite.org/windowfunctions.html', kind: 'docs' },
    ],
    practice: [
      {
        id: 'sql-26-p1', type: 'sql', concept: 'dau',
        prompt: 'Daily active users (active = any event) for **2025-11-01 through 2025-11-07**: return `day` (`YYYY-MM-DD`) and `dau`, **sorted by day**.',
        starter: 'SELECT date(event_time) AS day\nFROM events\n',
        solution: `SELECT date(event_time) AS day, COUNT(DISTINCT user_id) AS dau
FROM events
WHERE event_time >= '2025-11-01' AND event_time < '2025-11-08'
GROUP BY 1
ORDER BY 1`,
        orderMatters: true,
        hint: "Filter with `event_time >= '2025-11-01' AND event_time < '2025-11-08'` (the end bound is exclusive), then COUNT(DISTINCT user_id) per date.",
        explanation: 'COUNT(DISTINCT user_id) per day. The exclusive upper bound `< \'2025-11-08\'` includes every timestamp on Nov 7, which `<= \'2025-11-07\'` would not (a timestamp like `2025-11-07 10:00:00` sorts after the text `2025-11-07`).',
      },
      {
        id: 'sql-26-p2', type: 'sql', concept: 'mau',
        prompt: 'Monthly active users (any event) for **October, November and December 2025**: return `month` (`YYYY-MM`) and `mau`, **sorted by month**.',
        solution: `SELECT strftime('%Y-%m', event_time) AS month, COUNT(DISTINCT user_id) AS mau
FROM events
WHERE event_time >= '2025-10-01' AND event_time < '2026-01-01'
GROUP BY 1
ORDER BY 1`,
        orderMatters: true,
        hint: "Group by strftime('%Y-%m', event_time) and count distinct users.",
        explanation: 'MAU is a distinct count per month. It is not the sum of the daily counts: a user active on 5 days in November counts once in November\'s MAU.',
      },
      {
        id: 'sql-26-p3', type: 'sql', concept: 'stickiness',
        prompt: 'Stickiness for **November 2025** (active = any event). Return **one row, 3 columns**: `avg_dau` (average of the 30 daily distinct-user counts, rounded to 2 decimals), `mau` (distinct users in November), and `stickiness_pct` (100 × avg_dau ÷ mau, rounded to 2 decimals). Every November day has activity in our data.',
        solution: `WITH daily AS (
  SELECT date(event_time) AS day, COUNT(DISTINCT user_id) AS dau
  FROM events
  WHERE event_time >= '2025-11-01' AND event_time < '2025-12-01'
  GROUP BY 1
),
monthly AS (
  SELECT COUNT(DISTINCT user_id) AS mau
  FROM events
  WHERE event_time >= '2025-11-01' AND event_time < '2025-12-01'
)
SELECT ROUND(AVG(d.dau), 2) AS avg_dau,
       m.mau,
       ROUND(100.0 * AVG(d.dau) / m.mau, 2) AS stickiness_pct
FROM daily d CROSS JOIN monthly m`,
        hint: 'Compute daily DAU in one CTE and MAU in another, then AVG the daily counts and divide by MAU (use 100.0 to avoid integer division).',
        explanation: 'Stickiness is low here: on a typical November day only a small share of that month\'s active users show up, which is normal for a project tool used a few times a month. If some days had **no** activity, AVG over the grouped rows would skip them and overstate DAU; you would average over a calendar instead.',
      },
      {
        id: 'sql-26-p4', type: 'sql', concept: 'sessionization',
        prompt: 'Sessionize **all** events with a **30-minute** inactivity rule: a new session starts at a user\'s first event, or when more than 30 minutes have passed since that user\'s previous event (order by `event_time`, then `event_id`). Return **one row, 2 columns**: `total_events` and `total_sessions`.',
        starter: `WITH ordered AS (
  SELECT user_id, event_time,
         LAG(event_time) OVER (PARTITION BY user_id ORDER BY event_time, event_id) AS prev_time
  FROM events
)
SELECT \n`,
        solution: `${SESSIONIZE(30)}
SELECT COUNT(*) AS total_events, SUM(is_new_session) AS total_sessions
FROM flagged`,
        hint: 'Flag new sessions with `CASE WHEN prev_time IS NULL OR (julianday(event_time) - julianday(prev_time)) * 1440 > 30 THEN 1 ELSE 0 END`; the number of sessions is the sum of the flags.',
        explanation: 'Each session begins with exactly one flagged event, so SUM(flag) = number of sessions. You don\'t need session numbers for a count; you need them (running SUM of the flag) when you want per-session metrics.',
      },
      {
        id: 'sql-26-p5', type: 'sql', concept: 'sessionization',
        prompt: 'Per-session metrics by device. Using the 30-minute rule, number each user\'s sessions (running SUM of the new-session flag), then return `device` (from `users`), `sessions` (number of sessions) and `avg_events_per_session` (rounded to 2 decimals), one row per device.',
        solution: `${SESSIONIZE(30)},
numbered AS (
  SELECT user_id,
         SUM(is_new_session) OVER (PARTITION BY user_id ORDER BY event_time
                                   ROWS UNBOUNDED PRECEDING) AS session_number
  FROM flagged
),
sessions AS (
  SELECT user_id, session_number, COUNT(*) AS n_events
  FROM numbered
  GROUP BY user_id, session_number
)
SELECT u.device, COUNT(*) AS sessions, ROUND(AVG(s.n_events), 2) AS avg_events_per_session
FROM sessions s
JOIN users u ON u.user_id = s.user_id
GROUP BY u.device`,
        hint: 'Build the session table (one row per user_id, session_number with its event count), then join to users and aggregate by device.',
        explanation: 'Grain changes three times: event → event with session number → session → device. Writing each grain as its own CTE is what keeps this correct. Note `ROWS UNBOUNDED PRECEDING` makes the running sum count row by row even when two events share a timestamp.',
      },
    ],
    quiz: [
      {
        id: 'sql-26-q1', type: 'mcq', concept: 'event-grain',
        prompt: 'A PM asks: "How many people created a project last month?" You run `SELECT COUNT(*) FROM events WHERE event_name = \'create_project\' AND …` and get 512. What is wrong?',
        choices: [
          'The events table has one row per event, so this counts project creations, not people. Use COUNT(DISTINCT user_id)',
          'Nothing; each user can only create one project',
          'COUNT(*) skips NULLs, so it undercounts',
          'You must join to subscriptions first',
        ],
        answer: 0,
        explanation: 'Event tables are at event grain: a user who creates five projects has five rows. "How many people" needs COUNT(DISTINCT user_id). COUNT(*) counts rows including NULLs; the subscriptions table is irrelevant here.',
      },
      {
        id: 'sql-26-q2', type: 'sql', concept: 'wau',
        prompt: "Weekly active users with **Monday-start weeks**. Compute each event's week start with `date(event_time, '-6 days', 'weekday 1')` and return `week_start` and `wau` (distinct users with any event) for the four weeks starting **2025-11-03, 2025-11-10, 2025-11-17 and 2025-11-24**, **sorted by week_start**.",
        solution: `SELECT date(event_time, '-6 days', 'weekday 1') AS week_start, COUNT(DISTINCT user_id) AS wau
FROM events
WHERE event_time >= '2025-11-03' AND event_time < '2025-12-01'
GROUP BY 1
ORDER BY 1`,
        orderMatters: true,
        explanation: "`'-6 days'` then `'weekday 1'` moves forward to the next Monday, which lands on the Monday on or before the date. Filtering on the full date range (Nov 3 through Nov 30) gives exactly four complete weeks. Week conventions (Sunday vs Monday start, ISO weeks) differ between companies and tools: state yours.",
      },
      {
        id: 'sql-26-q3', type: 'sql', concept: 'ordered-funnel',
        prompt: 'Ordered funnel. For each user, take the first `create_project` time and the first `share_project` time. Return **one row, 3 columns**: `created` (users with a create_project), `shared_any` (users with a share_project), and `shared_after_create` (users whose first share_project is **strictly after** their first create_project).',
        solution: `WITH firsts AS (
  SELECT user_id,
         MIN(CASE WHEN event_name = 'create_project' THEN event_time END) AS first_create,
         MIN(CASE WHEN event_name = 'share_project'  THEN event_time END) AS first_share
  FROM events
  GROUP BY user_id
)
SELECT COUNT(first_create) AS created,
       COUNT(first_share) AS shared_any,
       SUM(CASE WHEN first_share > first_create THEN 1 ELSE 0 END) AS shared_after_create
FROM firsts`,
        explanation: 'COUNT(column) counts non-NULL values, so it counts users who reached each step. The ordered condition compares first timestamps; a NULL on either side makes the comparison NULL, which the CASE sends to 0. If `shared_any` is larger than `shared_after_create`, some users shared before ever creating a project (e.g. sharing a project someone else created): that is a finding worth asking the PM about, not a bug.',
      },
      {
        id: 'sql-26-q4', type: 'sql', concept: 'sessionization',
        prompt: 'Sensitivity of the session definition. Return **one row, 2 columns**: the number of sessions with a **30-minute** inactivity rule (`sessions_30`) and with a **60-minute** rule (`sessions_60`). Order events by `event_time`, then `event_id`, within each user.',
        solution: `WITH ordered AS (
  SELECT user_id, event_time,
         LAG(event_time) OVER (PARTITION BY user_id ORDER BY event_time, event_id) AS prev_time
  FROM events
),
gaps AS (
  SELECT prev_time, (julianday(event_time) - julianday(prev_time)) * 1440 AS gap_min
  FROM ordered
)
SELECT SUM(CASE WHEN prev_time IS NULL OR gap_min > 30 THEN 1 ELSE 0 END) AS sessions_30,
       SUM(CASE WHEN prev_time IS NULL OR gap_min > 60 THEN 1 ELSE 0 END) AS sessions_60
FROM gaps`,
        explanation: 'A longer timeout merges some sessions, so sessions_60 ≤ sessions_30. If the two numbers are close, your metric is robust to the definition; if they differ a lot, report the definition prominently. Showing this kind of sensitivity check is a strong signal in interviews.',
      },
      {
        id: 'sql-26-q5', type: 'mcq', concept: 'stickiness',
        prompt: 'Product A has DAU/MAU of 0.45; product B has 0.08. Which reading is right?',
        choices: [
          'On a typical day, 45% of A\'s monthly users are active versus 8% for B: A is used habitually (near daily), B occasionally. Whether 0.08 is bad depends on the product\'s natural usage frequency',
          'A has 45% more users than B',
          'B is failing and should be shut down',
          'A retains 45% of users to month 2',
        ],
        answer: 0,
        explanation: 'Stickiness measures frequency of use among the month\'s users, not size or retention. A tax app or a travel-booking app can be healthy at a low ratio; a messaging app would not be.',
      },
      {
        id: 'sql-26-q6', type: 'mcq', concept: 'event-schemas',
        prompt: 'In a Segment-style event stream, a visitor browses on the web while logged out, then signs up and logs in. Their early events have an `anonymous_id` but no `user_id`. What do you need to count them as one person in a signup funnel?',
        choices: [
          'Identity resolution: map the anonymous_id to the user_id once they identify (log in), and use the stitched id for counting',
          'Count anonymous_id and user_id separately and add them',
          'Drop every event without a user_id',
          'Use event_id as the person identifier',
        ],
        answer: 0,
        explanation: 'Pre-login events carry only the anonymous id; the identify call links it to the user id. Adding both double counts the person; dropping anonymous events removes the top of the funnel; event_id identifies an event, not a person.',
      },
      {
        id: 'sql-26-q7', type: 'sql', concept: 'cohort-retention',
        prompt: "Unbounded 30-day retention by signup cohort. For users who signed up in **January through June 2025**, a user is retained if they have **any `session_start` event at least 30 days after their `signup_date`** (`julianday(event_time) - julianday(signup_date) >= 30`). Return `cohort` (`YYYY-MM` of signup), `users`, and `retained_pct` (rounded to 2 decimals), **sorted by cohort**.",
        solution: `WITH retained AS (
  SELECT DISTINCT e.user_id
  FROM events e
  JOIN users u ON u.user_id = e.user_id
  WHERE e.event_name = 'session_start'
    AND julianday(e.event_time) - julianday(u.signup_date) >= 30
)
SELECT strftime('%Y-%m', u.signup_date) AS cohort,
       COUNT(*) AS users,
       ROUND(100.0 * COUNT(r.user_id) / COUNT(*), 2) AS retained_pct
FROM users u
LEFT JOIN retained r ON r.user_id = u.user_id
WHERE u.signup_date >= '2025-01-01' AND u.signup_date < '2025-07-01'
GROUP BY 1
ORDER BY 1`,
        orderMatters: true,
        explanation: 'Unbounded ("on or after day 30") retention is always at least as high as bounded retention for a single window. Restricting to cohorts that all have months of follow-up data keeps them comparable; including December signups would penalize them for data that hasn\'t happened yet.',
      },
      {
        id: 'sql-26-q8', type: 'multi', concept: 'event-pitfalls',
        prompt: 'Which issues commonly distort metrics built from raw event tables? (Select all that apply.)',
        choices: [
          'Duplicate events sent twice by the client (retries)',
          'Events arriving late, after the day\'s numbers were computed',
          'Internal, test and bot users',
          'Time zone: events stored in UTC while the business reports by local day',
          'Using COUNT(DISTINCT user_id) for active users',
        ],
        answers: [0, 1, 2, 3],
        explanation: 'Duplicates, late arrivals, non-customer traffic and time-zone boundaries are all classic event-data problems (our data even has 4 exact duplicate events). COUNT(DISTINCT user_id) is the correct way to count active users, not a pitfall.',
      },
    ],
    takeaways: [
      'Event tables are one row per action: every product metric is an aggregation to a new grain (user-day, session, user, cohort). Name the grain first.',
      'DAU, WAU and MAU are distinct counts per period; they don\'t add up. Stickiness = average DAU ÷ MAU.',
      'Sessionize with LAG partitioned by user, a >30-minute gap flag, and a running SUM of the flag.',
      'Ordered funnels compare first-step timestamps; state the activity definition, window and time zone for every metric.',
    ],
    tips: [
      'Test any event query on one user you can read by hand: `SELECT * FROM events WHERE user_id = 1 ORDER BY event_time`.',
      'When you join a product team, ask for the tracking plan before writing any metric.',
    ],
    reflection: 'Explain sessionization to a PM: what a session is, how you built it in SQL, and why the 30-minute threshold is a choice that could change the numbers.',
  },
  // ------------------------------------------------------------------
  {
    id: 'sql-27',
    title: 'AI in practice: AI-drafted SQL, trust but verify',
    minutes: 60,
    objectives: [
      'Recognize the six most common silent bugs in AI-written SQL',
      'Fix join fan-out, WHERE-on-LEFT-JOIN, integer division, NOT IN with NULLs, date-boundary and COUNT(DISTINCT) errors',
      'Apply a verification checklist before using any AI-drafted query',
      'Share schema, not sensitive data, with AI tools',
    ],
    body: `
## The situation

You will use AI assistants to draft SQL: most analytics teams already do. They are fast and usually produce **queries that run**. The danger is that a query that runs and returns plausible numbers can still be **wrong**, and nobody notices until a decision has been made.

The bugs below are not exotic. They are the same mistakes humans make, and AI assistants make them often because they don't know your table grain, your NULLs or your business definitions. Each one runs without an error.

## Bug 1: join fan-out (wrong grain, double counting)

*Prompt:* "Total balance and number of transactions by customer segment."

\`\`\`sql
-- AI draft
SELECT c.segment, SUM(a.balance) AS total_balance, COUNT(t.txn_id) AS txns
FROM customers c
JOIN accounts a ON a.customer_id = c.customer_id
JOIN transactions t ON t.account_id = a.account_id
GROUP BY c.segment;
\`\`\`

\`balance\` lives at the **account** grain. After joining transactions, each account appears **once per transaction**, so its balance is summed many times. The fix: aggregate each fact to the right grain **before** joining.

\`\`\`sql
WITH acct AS (
  SELECT a.account_id, a.customer_id, a.balance, COUNT(t.txn_id) AS txns
  FROM accounts a
  LEFT JOIN transactions t ON t.account_id = a.account_id
  GROUP BY a.account_id, a.customer_id, a.balance
)
SELECT c.segment, ROUND(SUM(acct.balance), 2) AS total_balance, SUM(acct.txns) AS txns
FROM customers c
JOIN acct ON acct.customer_id = c.customer_id
GROUP BY c.segment;
\`\`\`

**Check that catches it:** compare \`SUM(balance)\` in the result to \`SELECT SUM(balance) FROM accounts\`. They must match.

## Bug 2: WHERE on the right table of a LEFT JOIN

*Prompt:* "Average number of 2025 ER visits per patient, including patients with none."

\`\`\`sql
-- AI draft
SELECT COUNT(DISTINCT p.patient_id) AS patients,
       ROUND(1.0 * COUNT(e.encounter_id) / COUNT(DISTINCT p.patient_id), 2) AS avg_er_visits
FROM patients p
LEFT JOIN encounters e ON e.patient_id = p.patient_id
WHERE e.encounter_type = 'Emergency' AND e.encounter_date >= '2025-01-01';
\`\`\`

For patients with no matching encounter, \`e.encounter_type\` is NULL, and the WHERE removes them: the LEFT JOIN has silently become an INNER JOIN. The average is now "among patients with at least one ER visit". Fix: move right-table conditions into the **ON** clause.

\`\`\`sql
LEFT JOIN encounters e
  ON e.patient_id = p.patient_id
 AND e.encounter_type = 'Emergency'
 AND e.encounter_date >= '2025-01-01'
\`\`\`

**Check:** the patient count must be 500 (every patient), not fewer.

## Bug 3: integer division

\`\`\`sql
SELECT SUM(readmitted_30d) / COUNT(*) AS readmit_rate   -- returns 0
FROM encounters WHERE encounter_type = 'Inpatient';
\`\`\`

In SQLite, SQL Server and PostgreSQL, integer ÷ integer is an **integer** (62 / 364 = 0). Multiply by \`100.0\` or \`1.0\` first, or CAST. (MySQL, BigQuery's \`/\` and Snowflake return decimals, which is exactly why AI code written for one dialect breaks in another.)

**Check:** a rate of exactly 0 or 100 for every group is a red flag.

## Bug 4: NOT IN with NULLs

*Prompt:* "Customers who are not on the marketing opt-out list." The list was uploaded from a spreadsheet with one blank row:

\`\`\`sql
-- AI draft
WITH opt_out(customer_id) AS (VALUES (3), (17), (NULL))
SELECT COUNT(*) FROM customers
WHERE customer_id NOT IN (SELECT customer_id FROM opt_out);   -- returns 0
\`\`\`

\`x NOT IN (3, 17, NULL)\` means \`x <> 3 AND x <> 17 AND x <> NULL\`. The last comparison is UNKNOWN, so the whole condition is never true: **zero rows**. Use \`NOT EXISTS\` (NULL-safe), or filter NULLs out of the subquery.

\`\`\`sql
WHERE NOT EXISTS (SELECT 1 FROM opt_out o WHERE o.customer_id = c.customer_id)
\`\`\`

The mirror-image bug is a NULL on the **left**: \`insurance_type NOT IN ('Medicare', 'Medicaid')\` silently drops patients whose insurance is NULL. If "unknown" should count, add \`OR insurance_type IS NULL\`.

## Bug 5: wrong date boundaries

\`\`\`sql
-- AI draft: "events in December 2025"
WHERE event_time BETWEEN '2025-12-01' AND '2025-12-31'
\`\`\`

\`event_time\` has a time part. \`'2025-12-31 09:15:00'\` is **greater** than the text \`'2025-12-31'\`, so every event on December 31 after midnight is excluded. Use a half-open range: \`event_time >= '2025-12-01' AND event_time < '2026-01-01'\`. (Also watch for time zones, and for fiscal years that don't start in January.)

## Bug 6: COUNT(*) where you need COUNT(DISTINCT)

"Users who created a project" with \`COUNT(*)\` on the events table counts **events**. The question is about **people**: \`COUNT(DISTINCT user_id)\`.

## The verification checklist

Before you use an AI-drafted (or any) query:

1. **Restate the question and the grain.** One row per what? Does the output grain match?
2. **Read every JOIN.** Is each join one-to-one or one-to-many? Could it fan out? Does a WHERE undo a LEFT JOIN?
3. **Check the counts.** Row count before and after each join; total of a measure vs the base table.
4. **Check NULLs.** NOT IN, \`<>\` comparisons and AVG/COUNT all treat NULLs in specific ways.
5. **Check the arithmetic.** Integer division, the denominator, percentages vs fractions.
6. **Check the dates.** Half-open ranges, time parts, time zones, complete periods only.
7. **Spot-check by hand.** Pick one patient/customer/user and verify the result manually.
8. **Compare with a known number.** A dashboard of record, a finance total, last month's report.

## Prompting that produces better SQL

- Paste the **schema** (table and column names, types, grain, key relationships) and the **business definition** ("active = any event", "spend = negative amounts excluding Deposit").
- Name the **dialect** (SQLite, BigQuery, Snowflake, T-SQL).
- Ask it to **state assumptions** and to list checks you should run.
- Never paste **PHI, PII or confidential financial data** into a tool your employer hasn't approved. Schema and fake sample rows are enough.

> **Interview tip:** Interviewers increasingly ask "how do you use AI in your work?". A strong answer: "I use it to draft and to generate test cases, and I verify everything: grain, join fan-out, NULLs, date ranges, and a tie-out to a known total. Here is a bug I caught that way…"

> **On the job:** In healthcare and banking, which AI tools you may use with real data is a policy question. Know your company's policy; when in doubt, use schema only.
`,
    resources: [
      yt('common SQL mistakes LEFT JOIN WHERE clause NOT IN NULL', 'Common SQL mistakes'),
      yt('SQL join fan out double counting', 'Join fan-out and double counting'),
      { title: 'SQLite docs: Expressions (IN and NULL behavior)', url: 'https://www.sqlite.org/lang_expr.html', kind: 'docs' },
    ],
    practice: [
      {
        id: 'sql-27-p1', type: 'sql', concept: 'integer-division',
        prompt: `An assistant wrote this query for "Inpatient 30-day readmission rate by insurance type". Every rate comes back as 0. Fix it. Return \`insurance_type\` (NULL shown as \`'Unknown'\`), \`stays\` (inpatient encounters) and \`readmit_pct\` (100 × readmissions ÷ stays, rounded to 2 decimals).`,
        starter: `-- AI draft (buggy)
SELECT COALESCE(p.insurance_type, 'Unknown') AS insurance_type,
       COUNT(*) AS stays,
       ROUND(SUM(e.readmitted_30d) / COUNT(*) * 100, 2) AS readmit_pct
FROM encounters e
JOIN patients p ON p.patient_id = e.patient_id
WHERE e.encounter_type = 'Inpatient'
GROUP BY 1`,
        solution: `SELECT COALESCE(p.insurance_type, 'Unknown') AS insurance_type,
       COUNT(*) AS stays,
       ROUND(100.0 * SUM(e.readmitted_30d) / COUNT(*), 2) AS readmit_pct
FROM encounters e
JOIN patients p ON p.patient_id = e.patient_id
WHERE e.encounter_type = 'Inpatient'
GROUP BY 1`,
        hint: 'Integer ÷ integer is an integer in SQLite. Multiply by 100.0 **before** dividing.',
        explanation: '`SUM(...) / COUNT(*)` is integer division, which truncates to 0; multiplying by 100 afterwards doesn\'t help. `100.0 * SUM(...) / COUNT(*)` makes the arithmetic decimal from the start.',
      },
      {
        id: 'sql-27-p2', type: 'sql', concept: 'left-join-where',
        prompt: `"Average number of **2025** Emergency visits per patient, **including patients with none**." The AI draft below returns too few patients. Fix it and return **one row, 2 columns**: \`patients\` (all patients) and \`avg_er_visits\` (2025 ER encounters ÷ patients, rounded to 2 decimals).`,
        starter: `-- AI draft (buggy)
SELECT COUNT(DISTINCT p.patient_id) AS patients,
       ROUND(1.0 * COUNT(e.encounter_id) / COUNT(DISTINCT p.patient_id), 2) AS avg_er_visits
FROM patients p
LEFT JOIN encounters e ON e.patient_id = p.patient_id
WHERE e.encounter_type = 'Emergency' AND e.encounter_date >= '2025-01-01'`,
        solution: `SELECT COUNT(DISTINCT p.patient_id) AS patients,
       ROUND(1.0 * COUNT(e.encounter_id) / COUNT(DISTINCT p.patient_id), 2) AS avg_er_visits
FROM patients p
LEFT JOIN encounters e
  ON e.patient_id = p.patient_id
 AND e.encounter_type = 'Emergency'
 AND e.encounter_date >= '2025-01-01'`,
        hint: 'Move the two conditions on `e` from WHERE into the ON clause.',
        explanation: 'With the filters in WHERE, patients without a 2025 ER visit (NULL on the right side) are removed, so the "average per patient" is really "average among ER users". In ON, the filters only decide which encounters match; all 500 patients stay and COUNT(e.encounter_id) counts 0 for those without a match.',
      },
      {
        id: 'sql-27-p3', type: 'sql', concept: 'join-fanout',
        prompt: `"Total balance and number of transactions by customer segment." The AI draft double counts balances. Fix it. Return \`segment\`, \`total_balance\` (sum of account balances, rounded to 2 decimals; must tie out to the accounts table) and \`txns\` (number of transactions).`,
        starter: `-- AI draft (buggy)
SELECT c.segment, ROUND(SUM(a.balance), 2) AS total_balance, COUNT(t.txn_id) AS txns
FROM customers c
JOIN accounts a ON a.customer_id = c.customer_id
JOIN transactions t ON t.account_id = a.account_id
GROUP BY c.segment`,
        solution: `WITH acct AS (
  SELECT a.account_id, a.customer_id, a.balance, COUNT(t.txn_id) AS txns
  FROM accounts a
  LEFT JOIN transactions t ON t.account_id = a.account_id
  GROUP BY a.account_id, a.customer_id, a.balance
)
SELECT c.segment, ROUND(SUM(acct.balance), 2) AS total_balance, SUM(acct.txns) AS txns
FROM customers c
JOIN acct ON acct.customer_id = c.customer_id
GROUP BY c.segment`,
        hint: 'Count transactions per account first (one row per account), then join to customers and sum.',
        explanation: 'After the join to transactions, each account row repeats once per transaction, so its balance is added many times. Pre-aggregating to the account grain fixes it. Tie-out: the three segment totals now add up to `SELECT SUM(balance) FROM accounts` (about $7.27M); the draft reported about nine times that. Using LEFT JOIN in the CTE also keeps accounts with no transactions, which the draft\'s inner join would drop (every account has transactions in our data, but you can\'t count on that).',
      },
      {
        id: 'sql-27-p4', type: 'sql', concept: 'not-in-null',
        prompt: `"How many customers per segment are **not** on the opt-out list?" The list (uploaded from a spreadsheet) contains a blank row, so the AI draft returns no rows at all. Fix it (keep the \`opt_out\` CTE as is). Return \`segment\` and \`customers\`.`,
        starter: `-- AI draft (buggy)
WITH opt_out(customer_id) AS (VALUES (3), (17), (42), (108), (NULL))
SELECT segment, COUNT(*) AS customers
FROM customers
WHERE customer_id NOT IN (SELECT customer_id FROM opt_out)
GROUP BY segment`,
        solution: `WITH opt_out(customer_id) AS (VALUES (3), (17), (42), (108), (NULL))
SELECT c.segment, COUNT(*) AS customers
FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM opt_out o WHERE o.customer_id = c.customer_id)
GROUP BY c.segment`,
        hint: 'Replace NOT IN with NOT EXISTS, or add `WHERE customer_id IS NOT NULL` inside the subquery.',
        explanation: '`x NOT IN (…, NULL)` can never be true, because `x <> NULL` is UNKNOWN. NOT EXISTS compares row by row and is unaffected by the NULL. 4 of the 400 customers are excluded.',
      },
      {
        id: 'sql-27-p5', type: 'sql', concept: 'date-boundaries',
        prompt: `"Events and active users in **December 2025**." The AI draft misses events. Fix it and return **one row, 2 columns**: \`events\` and \`active_users\` (distinct users).`,
        starter: `-- AI draft (buggy)
SELECT COUNT(*) AS events, COUNT(DISTINCT user_id) AS active_users
FROM events
WHERE event_time BETWEEN '2025-12-01' AND '2025-12-31'`,
        solution: `SELECT COUNT(*) AS events, COUNT(DISTINCT user_id) AS active_users
FROM events
WHERE event_time >= '2025-12-01' AND event_time < '2026-01-01'`,
        hint: "`event_time` has a time part, so '2025-12-31 10:00:00' > '2025-12-31'. Use a half-open range.",
        explanation: 'The BETWEEN version drops the 58 events on December 31 (1,676 instead of 1,734). Half-open ranges (`>= start AND < next period start`) are correct whether or not the column has a time part.',
      },
    ],
    quiz: [
      {
        id: 'sql-27-q1', type: 'mcq', concept: 'count-distinct',
        prompt: `An assistant answers "How many users on each device created a project?" with:

\`\`\`sql
SELECT u.device, COUNT(*) AS creators
FROM users u
JOIN events e ON e.user_id = u.user_id
WHERE e.event_name = 'create_project'
GROUP BY u.device;
\`\`\`

What is wrong?`,
        choices: [
          'COUNT(*) counts create_project events; users with several projects are counted several times. Use COUNT(DISTINCT e.user_id)',
          'The JOIN should be a LEFT JOIN',
          'GROUP BY must list e.event_name too',
          'Nothing; the query is correct',
        ],
        answer: 0,
        explanation: 'The join produces one row per event, so the count is of events. A LEFT JOIN with this WHERE would behave the same; grouping by event_name is unnecessary because it is filtered to one value.',
      },
      {
        id: 'sql-27-q2', type: 'sql', concept: 'count-distinct',
        prompt: 'Write the corrected version: return `device` and `creators` (the number of **distinct users** on that device with at least one `create_project` event).',
        solution: `SELECT u.device, COUNT(DISTINCT e.user_id) AS creators
FROM users u
JOIN events e ON e.user_id = u.user_id
WHERE e.event_name = 'create_project'
GROUP BY u.device`,
        explanation: 'COUNT(DISTINCT e.user_id) counts people. Sanity check: the three device numbers add up to the number of users who ever created a project, because each user has exactly one device.',
      },
      {
        id: 'sql-27-q3', type: 'sql', concept: 'not-in-null',
        prompt: `Intent: "Count patients who are **not** Medicare or Medicaid, **including** patients whose insurance is unknown (NULL)." The AI wrote \`WHERE insurance_type NOT IN ('Medicare', 'Medicaid')\`. Write a correct query returning **one number** (\`patients\`).`,
        solution: `SELECT COUNT(*) AS patients
FROM patients
WHERE insurance_type NOT IN ('Medicare', 'Medicaid') OR insurance_type IS NULL`,
        explanation: 'For a NULL insurance type, `NULL NOT IN (…)` is UNKNOWN, so the AI version silently drops the 15 unknown patients. Whether unknowns belong in the answer is a business decision: make it explicitly, with `OR insurance_type IS NULL` (or exclude them on purpose and say so).',
      },
      {
        id: 'sql-27-q4', type: 'sql', concept: 'integer-division',
        prompt: `"Fraud rate by spend category for **2025**." The AI draft is below. It has two problems: integer division, and it includes the \`'Deposit'\` category, which is not spend. Fix both. Return \`category\`, \`txns\` and \`fraud_pct\` (100 × fraud transactions ÷ transactions, rounded to 2 decimals).

\`\`\`sql
SELECT category, COUNT(*) AS txns, SUM(is_fraud) / COUNT(*) * 100 AS fraud_pct
FROM transactions
WHERE txn_date >= '2025-01-01' AND txn_date < '2026-01-01'
GROUP BY category
\`\`\``,
        solution: `SELECT category, COUNT(*) AS txns, ROUND(100.0 * SUM(is_fraud) / COUNT(*), 2) AS fraud_pct
FROM transactions
WHERE txn_date >= '2025-01-01' AND txn_date < '2026-01-01'
  AND category <> 'Deposit'
GROUP BY category`,
        explanation: 'Two bugs, two fixes: `100.0 *` first for decimal arithmetic, and a business-definition filter (spend excludes deposits). The second kind of bug is the one an assistant cannot catch without your definition, which is why you put definitions in the prompt.',
      },
      {
        id: 'sql-27-q5', type: 'mcq', concept: 'join-fanout',
        prompt: 'An AI-written query reports total account balances by city at about ten times what the finance dashboard shows. Which check finds the cause fastest?',
        choices: [
          'Compare row counts before and after each join, and compare SUM(balance) to SELECT SUM(balance) FROM accounts: a join to a many-row table (e.g. transactions) is repeating each account',
          'Rerun the query; results can vary between runs',
          'Ask the assistant whether the query is correct',
          'Round the balances to whole dollars',
        ],
        answer: 0,
        explanation: 'A roughly k-times-too-large total is the signature of join fan-out. Row counts per step and a tie-out to the base table locate it. SQL results are deterministic, and an assistant\'s confidence is not evidence.',
      },
      {
        id: 'sql-27-q6', type: 'multi', concept: 'verification',
        prompt: 'Which belong in your checklist before you send numbers from an AI-drafted query to a stakeholder? (Select all that apply.)',
        choices: [
          'Confirm the output grain matches the question (one row per what?)',
          'Tie a total back to a known number (base table, dashboard of record)',
          'Spot-check one entity (a patient, customer or user) by hand',
          'Check date ranges are half-open and periods complete',
          'Trust the query because it ran without errors',
        ],
        answers: [0, 1, 2, 3],
        explanation: 'Every bug in this lesson runs without errors. Grain, tie-outs, hand spot-checks and date checks are what catch them.',
      },
      {
        id: 'sql-27-q7', type: 'mcq', concept: 'left-join-where',
        prompt: '`FROM providers p LEFT JOIN encounters e ON e.provider_id = p.provider_id WHERE e.encounter_type = \'Telehealth\'`. What does the WHERE do to providers with no Telehealth encounters?',
        choices: [
          'Removes them: their e.encounter_type is NULL (or another type), so the LEFT JOIN behaves like an INNER JOIN. Put the condition in ON to keep them with a count of 0',
          'Keeps them with a count of 0',
          'Keeps them with NULL counts',
          'Raises an error',
        ],
        answer: 0,
        explanation: 'WHERE runs after the join and filters out rows where the condition isn\'t true, including the NULL rows the LEFT JOIN created. Conditions on the right table belong in ON when you want to keep unmatched left rows.',
      },
      {
        id: 'sql-27-q8', type: 'mcq', concept: 'ai-privacy',
        prompt: 'You work at a hospital and want an AI assistant\'s help with a readmissions query. Your company has not approved any AI tool for patient data. What do you paste?',
        choices: [
          'The table and column names, types, grain and the metric definition, plus a few made-up sample rows if needed. No real patient data',
          'A 100-row extract of real encounters so it can see the data',
          'Real data with patient names removed but dates of birth and ZIP codes kept',
          'Nothing; analysts should never use AI',
        ],
        answer: 0,
        explanation: 'Schema and definitions are enough for good SQL. Real rows are PHI; removing names alone does not de-identify data (dates of birth and ZIP codes are identifiers under HIPAA). Avoiding AI entirely is unnecessary when approved tools or schema-only prompts exist.',
      },
    ],
    takeaways: [
      'AI-drafted SQL usually runs; the bugs are silent: join fan-out, WHERE on a LEFT JOIN, integer division, NOT IN with NULLs, date boundaries, COUNT(*) vs COUNT(DISTINCT).',
      'Verify grain, joins, NULLs, arithmetic and dates, then tie out to a known total and spot-check one entity by hand.',
      'Give the assistant schema, grain, dialect and business definitions; never real PHI or PII in an unapproved tool.',
    ],
    tips: [
      'Keep a personal "bugs I caught" list with one example each. It doubles as interview material.',
      'Ask the assistant to list its assumptions and the checks you should run. It is often better at that than at getting the query right the first time.',
    ],
    reflection: 'Pick one of the six bugs and explain, as if to a new analyst, why the query runs without errors, how the result is wrong, and which check would have caught it.',
  },
];
