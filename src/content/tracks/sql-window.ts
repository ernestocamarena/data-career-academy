import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const sqliteWindowDocs = { title: 'SQLite docs: Window functions', url: 'https://www.sqlite.org/windowfunctions.html', kind: 'docs' as const, note: 'The official reference. Skim the examples, skip the grammar diagrams.' };

export const sqlWindowLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'sql-14',
    title: 'Window functions and ranking: ROW_NUMBER, RANK, DENSE_RANK',
    minutes: 55,
    objectives: [
      'Explain what a window function is and how it differs from GROUP BY',
      'Write OVER() with PARTITION BY and ORDER BY',
      'Choose between ROW_NUMBER, RANK and DENSE_RANK based on how ties should behave',
      'Know where window functions run in the query order (and why you cannot use them in WHERE)',
    ],
    body: `
## The problem GROUP BY can't solve

GROUP BY **collapses** rows: 3,000 encounters become 8 specialty rows. But often you want to keep every row *and* add information computed across a group of rows:

- "Number each patient's visits 1, 2, 3… in date order"
- "Rank providers by volume **within their specialty**"
- "Show each transaction next to the account's total"

That's what **window functions** do. They compute a value across a set of related rows (the *window*) and attach it to **each row**, without collapsing anything.

## Anatomy of a window function

\`\`\`sql
SELECT encounter_id,
       patient_id,
       encounter_date,
       ROW_NUMBER() OVER (PARTITION BY patient_id
                          ORDER BY encounter_date, encounter_id) AS visit_number
FROM encounters;
\`\`\`

| Part | Meaning |
|---|---|
| \`ROW_NUMBER()\` | the function to compute |
| \`OVER ( … )\` | "this is a window function"; the parentheses define the window |
| \`PARTITION BY patient_id\` | split rows into groups; numbering restarts for each patient |
| \`ORDER BY encounter_date, encounter_id\` | the order *inside* each partition |

\`OVER ()\` with nothing inside means "the whole result set is one window".

### PARTITION BY vs GROUP BY

| | GROUP BY | PARTITION BY (in OVER) |
|---|---|---|
| Rows returned | one per group | **all** rows, unchanged |
| Typical use | totals per group | rank / compare each row within its group |
| Other columns | only grouped columns or aggregates | any column |

## The three ranking functions

Suppose four providers have 90, 85, 85 and 80 encounters:

| encounters | ROW_NUMBER | RANK | DENSE_RANK |
|---|---|---|---|
| 90 | 1 | 1 | 1 |
| 85 | 2 | 2 | 2 |
| 85 | 3 | 2 | 2 |
| 80 | 4 | **4** | **3** |

- **ROW_NUMBER** always gives 1, 2, 3, 4. Ties are broken arbitrarily, so **add a tie-breaker column** to make it repeatable.
- **RANK** gives ties the same number, then **skips** (like Olympic medals: two silvers, no bronze).
- **DENSE_RANK** gives ties the same number and **doesn't skip**.

## Ranking an aggregate

You can put an aggregate *inside* a window's ORDER BY. The GROUP BY happens first, then the window ranks the grouped rows:

\`\`\`sql
SELECT p.specialty,
       e.provider_id,
       COUNT(*) AS encounters,
       RANK() OVER (PARTITION BY p.specialty ORDER BY COUNT(*) DESC) AS rank_in_specialty
FROM encounters AS e
JOIN providers  AS p ON e.provider_id = p.provider_id
GROUP BY p.specialty, e.provider_id;
\`\`\`

## Execution order

Window functions run **after** FROM, WHERE, GROUP BY and HAVING, and **before** ORDER BY and LIMIT:

**FROM → WHERE → GROUP BY → HAVING → *window functions* → SELECT list → ORDER BY → LIMIT**

So you **cannot** write \`WHERE ROW_NUMBER() OVER (…) = 1\`: the row numbers don't exist yet when WHERE runs. Next lesson shows the fix (a CTE).

> **Interview pattern:** "What's the difference between RANK, DENSE_RANK and ROW_NUMBER?" is one of the most common SQL screening questions. Answer with a tiny example with a tie, exactly like the table above.

> **Dialect note:** These three functions work the same in SQLite, PostgreSQL, SQL Server, MySQL 8+, BigQuery and Snowflake. Old MySQL (5.x) has no window functions at all.
`,
    resources: [
      yt('SQL window functions explained ROW_NUMBER RANK DENSE_RANK', 'ROW_NUMBER vs RANK vs DENSE_RANK'),
      yt('SQL window functions PARTITION BY vs GROUP BY beginner', 'PARTITION BY vs GROUP BY'),
      sqliteWindowDocs,
    ],
    practice: [
      {
        id: 'sql-14-p1', type: 'sql', concept: 'row-number',
        prompt: 'Number **patient 314**\'s encounters in date order. Return `encounter_id`, `encounter_date` and `visit_number` (1 = earliest). This patient has two visits on the same day, so break ties by `encounter_id`.',
        starter: 'SELECT encounter_id,\n       encounter_date,\n       ROW_NUMBER() OVER (ORDER BY ...) AS visit_number\nFROM encounters\nWHERE patient_id = 314',
        solution: 'SELECT encounter_id, encounter_date, ROW_NUMBER() OVER (ORDER BY encounter_date, encounter_id) AS visit_number FROM encounters WHERE patient_id = 314',
        hint: 'ORDER BY encounter_date, encounter_id inside OVER(). No PARTITION BY is needed because WHERE already keeps a single patient.',
        explanation: 'WHERE runs first (one patient), then ROW_NUMBER numbers the remaining rows. The tie-breaker makes the numbering repeatable on the same-day visits.',
      },
      {
        id: 'sql-14-p2', type: 'sql', concept: 'rank',
        prompt: 'Rank providers **within each specialty** by number of encounters (most = 1). Return `specialty`, `provider_id`, `encounters` (count) and `rank_in_specialty` using **RANK()**.',
        solution: 'SELECT p.specialty, e.provider_id, COUNT(*) AS encounters, RANK() OVER (PARTITION BY p.specialty ORDER BY COUNT(*) DESC) AS rank_in_specialty FROM encounters e JOIN providers p ON e.provider_id = p.provider_id GROUP BY p.specialty, e.provider_id',
        hint: 'GROUP BY specialty and provider_id, then RANK() OVER (PARTITION BY specialty ORDER BY COUNT(*) DESC).',
        explanation: 'GROUP BY runs first, then the window ranks the grouped rows. Look at Pediatrics and Psychiatry: tied providers share a rank and the next rank is skipped.',
      },
      {
        id: 'sql-14-p3', type: 'sql', concept: 'dense-rank',
        prompt: 'Among **Private**-segment customers with a known credit score, return `customer_id`, `credit_score` and `score_rank` = **DENSE_RANK()** by credit score, highest score = 1.',
        solution: "SELECT customer_id, credit_score, DENSE_RANK() OVER (ORDER BY credit_score DESC) AS score_rank FROM customers WHERE segment = 'Private' AND credit_score IS NOT NULL",
        hint: "WHERE segment = 'Private' AND credit_score IS NOT NULL, then DENSE_RANK() OVER (ORDER BY credit_score DESC).",
        explanation: 'Two pairs of customers share a score, so DENSE_RANK repeats a number and then continues without a gap. Try swapping in RANK() to see the gap appear.',
      },
    ],
    quiz: [
      {
        id: 'sql-14-q1', type: 'mcq', concept: 'partition-vs-group',
        prompt: '`encounters` has 3,000 rows. How many rows does `SELECT encounter_id, COUNT(*) OVER (PARTITION BY encounter_type) FROM encounters` return?',
        choices: ['4 (one per encounter type)', '3,000', '1', 'It is an error because encounter_id is not grouped'],
        answer: 1,
        explanation: 'Window functions never collapse rows. Each of the 3,000 rows gets the count of rows sharing its encounter type.',
      },
      {
        id: 'sql-14-q2', type: 'numeric', concept: 'rank',
        prompt: 'Scores sorted from highest: 95, 88, 88, 80, 75. With `RANK() OVER (ORDER BY score DESC)`, what rank does the score **80** get?',
        answer: 4,
        explanation: 'RANK: 1, 2, 2, **4**, 5. The tie at 88 uses up ranks 2 and 3, so the next rank is 4.',
      },
      {
        id: 'sql-14-q3', type: 'numeric', concept: 'dense-rank',
        prompt: 'Same scores (95, 88, 88, 80, 75). With `DENSE_RANK() OVER (ORDER BY score DESC)`, what does **75** get?',
        answer: 4,
        explanation: 'DENSE_RANK: 1, 2, 2, 3, **4**. No gaps after ties.',
      },
      {
        id: 'sql-14-q4', type: 'sql', concept: 'rank',
        prompt: '**Product:** rank acquisition channels by number of users. Return `acquisition_channel`, `users` (count) and `channel_rank` using RANK(), most users = 1.',
        solution: 'SELECT acquisition_channel, COUNT(*) AS users, RANK() OVER (ORDER BY COUNT(*) DESC) AS channel_rank FROM users GROUP BY acquisition_channel',
        explanation: 'GROUP BY first, then RANK over the 5 grouped rows. `OVER (ORDER BY …)` without PARTITION BY ranks across the whole result.',
      },
      {
        id: 'sql-14-q5', type: 'sql', concept: 'row-number',
        prompt: '**Finance:** for **account 286**, number its transactions from the **biggest spend** to the smallest. Spending is negative, so the biggest spend is the most negative `amount`. Return `txn_id`, `amount` and `spend_rank` using ROW_NUMBER(), breaking ties by `txn_id`.',
        solution: 'SELECT txn_id, amount, ROW_NUMBER() OVER (ORDER BY amount, txn_id) AS spend_rank FROM transactions WHERE account_id = 286',
        explanation: '`ORDER BY amount ASC` puts the most negative (largest spend) first. Deposits (positive) land at the bottom.',
      },
      {
        id: 'sql-14-q6', type: 'sql', concept: 'dense-rank',
        prompt: '**Healthcare:** within each `encounter_type`, rank diagnoses by total charges. Return `encounter_type`, `diagnosis`, `total_charges` (SUM of `total_charge`, rounded to 2 decimals) and `charge_rank` = DENSE_RANK(), highest total = 1.',
        solution: 'SELECT encounter_type, diagnosis, ROUND(SUM(total_charge), 2) AS total_charges, DENSE_RANK() OVER (PARTITION BY encounter_type ORDER BY SUM(total_charge) DESC) AS charge_rank FROM encounters GROUP BY encounter_type, diagnosis',
        explanation: 'GROUP BY encounter_type, diagnosis; then PARTITION BY encounter_type so ranking restarts for each type.',
      },
      {
        id: 'sql-14-q7', type: 'mcq', concept: 'execution-order',
        prompt: 'Why does `SELECT * FROM encounters WHERE ROW_NUMBER() OVER (ORDER BY total_charge DESC) <= 5` fail?',
        choices: [
          'ROW_NUMBER needs PARTITION BY',
          'Window functions are computed after WHERE, so WHERE cannot use them',
          'You cannot ORDER BY a REAL column in a window',
          'SQLite does not support window functions',
        ],
        answer: 1,
        explanation: 'Logical order: FROM → WHERE → GROUP BY → HAVING → windows → ORDER BY → LIMIT. Compute the window in a CTE or subquery, then filter it outside.',
      },
    ],
    takeaways: [
      'A window function adds a value to every row, computed across related rows; nothing collapses.',
      'PARTITION BY = "restart for each group"; ORDER BY inside OVER = "the order within the group".',
      'ROW_NUMBER is always unique (add a tie-breaker); RANK skips after ties; DENSE_RANK does not.',
      'Windows run after WHERE/GROUP BY/HAVING, so you cannot filter on them in WHERE.',
    ],
    tips: [
      'Whenever you write ROW_NUMBER, ask yourself "could two rows tie on my ORDER BY?" If yes, add a unique column (an id) as the last sort key.',
    ],
    reflection: 'Explain ROW_NUMBER, RANK and DENSE_RANK to a teammate using a 4-row example with one tie, and say which you would use to rank providers by volume and why.',
  },
  // ------------------------------------------------------------------
  {
    id: 'sql-15',
    title: 'Top-N per group',
    minutes: 55,
    objectives: [
      'Solve "top N per group" with ROW_NUMBER in a CTE, then filter',
      'Pick the latest (or first) row per entity, such as the most recent encounter per patient',
      'Decide between ROW_NUMBER and RANK when there are ties at the cutoff',
      'Use the same pattern to find and remove duplicate rows',
    ],
    body: `
## The pattern

"Top 3 merchants per category", "most recent visit per patient", "each user's first session". These are all the same query shape:

1. **Number** rows within each group with a window function
2. **Filter** to the numbers you want, in an *outer* query

\`\`\`sql
WITH ranked AS (
  SELECT category,
         merchant,
         -SUM(amount) AS spend,
         ROW_NUMBER() OVER (PARTITION BY category ORDER BY -SUM(amount) DESC) AS rn
  FROM transactions
  WHERE amount < 0                 -- spending only
  GROUP BY category, merchant
)
SELECT category, merchant, spend
FROM ranked
WHERE rn <= 2;                     -- top 2 merchants per category
\`\`\`

Why the CTE? Because window functions run **after** WHERE (lesson 14). The CTE computes \`rn\`; the outer query can then filter on it like any normal column. A subquery in FROM works the same way.

## Latest row per entity

"Most recent encounter per patient" is top-1 per group, sorted **descending**:

\`\`\`sql
WITH ordered AS (
  SELECT patient_id, encounter_id, encounter_date,
         ROW_NUMBER() OVER (PARTITION BY patient_id
                            ORDER BY encounter_date DESC, encounter_id DESC) AS rn
  FROM encounters
)
SELECT patient_id, encounter_id, encounter_date
FROM ordered
WHERE rn = 1;
\`\`\`

Some patients have two visits on the same date. Without \`encounter_id DESC\` as a tie-breaker, the database could pick either one, and your result could change from run to run.

> The same shape gives "latest subscription per user", "most recent balance per account" or "first event per user" (sort ascending).

## Ties at the cutoff: ROW_NUMBER or RANK?

| You want… | Use |
|---|---|
| **Exactly N** rows per group | \`ROW_NUMBER()\` + a tie-breaker |
| Everyone who **qualifies**, including ties (could be more than N) | \`RANK()\` or \`DENSE_RANK()\` |

In our data, the 3rd and 4th Pediatrics providers both have 71 encounters. "Top 3 per specialty" with ROW_NUMBER returns 3 Pediatrics providers; with RANK it returns 4. Neither is wrong. **Say which one you chose and why.**

## Dedup preview

Duplicate rows are everywhere in real data (double-loaded files, retries). The same pattern finds them:

\`\`\`sql
WITH numbered AS (
  SELECT encounter_id,
         ROW_NUMBER() OVER (PARTITION BY patient_id, encounter_date
                            ORDER BY encounter_id) AS rn
  FROM encounters
)
SELECT encounter_id FROM numbered WHERE rn > 1;   -- the "extra" copies
\`\`\`

PARTITION BY the columns that *define* a duplicate; ORDER BY decides which copy to keep (rn = 1).

> **Interview pattern:** "Find the second-highest salary per department", "latest order per customer", "remove duplicates keeping the newest". All are ROW_NUMBER/RANK in a CTE, then \`WHERE rn = …\`. Practise until you can write it without thinking.

> **Dialect note:** Snowflake, BigQuery and Databricks support \`QUALIFY\`, which filters on a window function directly, so no CTE is needed: \`SELECT … FROM encounters QUALIFY ROW_NUMBER() OVER (PARTITION BY patient_id ORDER BY encounter_date DESC) = 1\`. SQLite, PostgreSQL and SQL Server don't have QUALIFY, so know the CTE version.
`,
    resources: [
      yt('SQL top N per group ROW_NUMBER CTE', 'Top N per group with ROW_NUMBER'),
      yt('SQL remove duplicates ROW_NUMBER partition by', 'Finding duplicates with ROW_NUMBER'),
      sqliteWindowDocs,
    ],
    practice: [
      {
        id: 'sql-15-p1', type: 'sql', concept: 'top-n-per-group',
        prompt: '**Finance:** find the **top 2 merchants per category** by total spend. Use spending rows only (`amount < 0`) and express spend as a positive number. Return `category`, `merchant` and `spend` (rounded to 2 decimals).',
        starter: 'WITH ranked AS (\n  SELECT category,\n         merchant,\n         ROUND(-SUM(amount), 2) AS spend,\n         ROW_NUMBER() OVER (PARTITION BY ... ORDER BY ...) AS rn\n  FROM transactions\n  WHERE amount < 0\n  GROUP BY category, merchant\n)\nSELECT category, merchant, spend\nFROM ranked\nWHERE ...',
        solution: 'WITH ranked AS (SELECT category, merchant, ROUND(-SUM(amount), 2) AS spend, ROW_NUMBER() OVER (PARTITION BY category ORDER BY -SUM(amount) DESC) AS rn FROM transactions WHERE amount < 0 GROUP BY category, merchant) SELECT category, merchant, spend FROM ranked WHERE rn <= 2',
        hint: 'PARTITION BY category ORDER BY -SUM(amount) DESC, then WHERE rn <= 2 in the outer query.',
        explanation: 'Aggregate to merchant level, number merchants within each category, keep rn <= 2. Healthcare has only two merchants, so it keeps both.',
      },
      {
        id: 'sql-15-p2', type: 'sql', concept: 'latest-per-group',
        prompt: '**Healthcare:** for every **Self-pay** patient (`patients.insurance_type = \'Self-pay\'`) who has encounters, return their **most recent** encounter: `patient_id`, `encounter_id`, `encounter_date`. If a patient has two encounters on the latest date, keep the one with the **higher** `encounter_id`.',
        solution: "WITH ordered AS (SELECT e.patient_id, e.encounter_id, e.encounter_date, ROW_NUMBER() OVER (PARTITION BY e.patient_id ORDER BY e.encounter_date DESC, e.encounter_id DESC) AS rn FROM encounters e JOIN patients p ON e.patient_id = p.patient_id WHERE p.insurance_type = 'Self-pay') SELECT patient_id, encounter_id, encounter_date FROM ordered WHERE rn = 1",
        hint: 'Join encounters to patients and filter Self-pay inside the CTE; ORDER BY encounter_date DESC, encounter_id DESC; keep rn = 1.',
        explanation: 'Top-1 per group sorted descending = "latest per entity". The tie-breaker makes the answer deterministic.',
      },
      {
        id: 'sql-15-p3', type: 'sql', concept: 'top-n-per-group',
        prompt: 'Return the **top 3 providers per specialty** by number of encounters, **exactly 3 per specialty**: break ties by the lower `provider_id`. Return `specialty`, `provider_id`, `encounters`.',
        solution: 'WITH ranked AS (SELECT p.specialty, e.provider_id, COUNT(*) AS encounters, ROW_NUMBER() OVER (PARTITION BY p.specialty ORDER BY COUNT(*) DESC, e.provider_id) AS rn FROM encounters e JOIN providers p ON e.provider_id = p.provider_id GROUP BY p.specialty, e.provider_id) SELECT specialty, provider_id, encounters FROM ranked WHERE rn <= 3',
        hint: 'ROW_NUMBER() OVER (PARTITION BY specialty ORDER BY COUNT(*) DESC, provider_id). The second sort key settles the Pediatrics tie.',
        explanation: '24 rows: 8 specialties × 3. In Pediatrics, providers 14 and 22 both have 71 encounters; the tie-breaker keeps provider 14.',
      },
      {
        id: 'sql-15-p4', type: 'sql', concept: 'dedup',
        prompt: '**Data quality:** treat encounters for the **same patient on the same date** as duplicates. Keep the copy with the lowest `encounter_id`, and return the `encounter_id` of every **extra** copy (the ones you would delete).',
        solution: 'WITH numbered AS (SELECT encounter_id, ROW_NUMBER() OVER (PARTITION BY patient_id, encounter_date ORDER BY encounter_id) AS rn FROM encounters) SELECT encounter_id FROM numbered WHERE rn > 1',
        hint: 'PARTITION BY patient_id, encounter_date ORDER BY encounter_id; extras have rn > 1.',
        explanation: 'PARTITION BY the columns that define "the same record"; rn = 1 is the keeper, rn > 1 are the extras. (In reality two same-day visits can be legitimate: always confirm with the data owner before deleting.)',
      },
    ],
    quiz: [
      {
        id: 'sql-15-q1', type: 'mcq', concept: 'top-n-per-group',
        prompt: 'Why do top-N-per-group queries put ROW_NUMBER in a CTE (or subquery) and filter outside it?',
        choices: [
          'CTEs make window functions faster',
          'WHERE runs before window functions, so the row number must exist in an earlier step before you can filter on it',
          'ROW_NUMBER only works inside a WITH clause',
          'To avoid integer division',
        ],
        answer: 1,
        explanation: 'The CTE materializes `rn` as a normal column; the outer WHERE can then use it. (QUALIFY does the same thing in one step in Snowflake/BigQuery.)',
      },
      {
        id: 'sql-15-q2', type: 'sql', concept: 'top-n-per-group',
        prompt: '**Finance:** return the **3 largest spending transactions in each category** (spending = `amount < 0`; largest spend = most negative). Return `category`, `txn_id`, `amount`. Use exactly 3 per category, breaking ties by lower `txn_id`.',
        solution: 'WITH ranked AS (SELECT category, txn_id, amount, ROW_NUMBER() OVER (PARTITION BY category ORDER BY amount, txn_id) AS rn FROM transactions WHERE amount < 0) SELECT category, txn_id, amount FROM ranked WHERE rn <= 3',
        explanation: '`ORDER BY amount` ascending puts the most negative first. 7 categories × 3 = 21 rows. Add `is_fraud` to the output: every one of them is confirmed fraud. Unusually large amounts for a category are a classic fraud signal.',
      },
      {
        id: 'sql-15-q3', type: 'sql', concept: 'top-n-per-group',
        prompt: '**Product:** for each `country`, find the user with the most `create_project` events. Return `country`, `user_id`, `projects`. If users tie, keep the lower `user_id`.',
        solution: "WITH counts AS (SELECT u.country, e.user_id, COUNT(*) AS projects FROM events e JOIN users u ON e.user_id = u.user_id WHERE e.event_name = 'create_project' GROUP BY u.country, e.user_id), ranked AS (SELECT country, user_id, projects, ROW_NUMBER() OVER (PARTITION BY country ORDER BY projects DESC, user_id) AS rn FROM counts) SELECT country, user_id, projects FROM ranked WHERE rn = 1",
        explanation: 'Two CTEs read cleanly: first count per user, then rank within country. Power users like these are who product teams interview for feedback.',
      },
      {
        id: 'sql-15-q4', type: 'numeric', concept: 'ties-at-cutoff',
        prompt: 'The "top 3 providers per specialty" query returns **24 rows** with ROW_NUMBER (8 specialties). In the data, the only tie at the cutoff is Pediatrics, where the 3rd and 4th providers both have 71 encounters. How many rows does it return if you use `RANK() … <= 3` instead?',
        answer: 25,
        explanation: 'RANK gives both tied providers rank 3, so Pediatrics returns 4 providers: 24 + 1 = 25.',
      },
      {
        id: 'sql-15-q5', type: 'sql', concept: 'top-n-per-group',
        prompt: '**Finance:** in each customer `city`, find the **top 2 customers by total balance** across all their accounts (credit card balances are negative and should be included in the sum). Return `city`, `customer_id`, `total_balance` (rounded to 2 decimals).',
        solution: 'WITH totals AS (SELECT c.city, c.customer_id, SUM(a.balance) AS total_balance FROM customers c JOIN accounts a ON c.customer_id = a.customer_id GROUP BY c.city, c.customer_id), ranked AS (SELECT city, customer_id, total_balance, ROW_NUMBER() OVER (PARTITION BY city ORDER BY total_balance DESC) AS rn FROM totals) SELECT city, customer_id, ROUND(total_balance, 2) FROM ranked WHERE rn <= 2',
        explanation: 'Aggregate to customer level first, then rank within city. 8 cities × 2 = 16 rows: a quick list of top relationships for each branch.',
      },
      {
        id: 'sql-15-q6', type: 'mcq', concept: 'qualify',
        prompt: 'Your Austin employer uses **Snowflake**. Which clause lets you filter on a window function without a CTE?',
        choices: ['HAVING', 'QUALIFY', 'FILTER', 'WHERE … OVER'],
        answer: 1,
        explanation: '`QUALIFY ROW_NUMBER() OVER (…) = 1`. Supported in Snowflake, BigQuery and Databricks; not in SQLite, PostgreSQL or SQL Server.',
      },
      {
        id: 'sql-15-q7', type: 'multi', concept: 'latest-per-group',
        prompt: 'You need **exactly one** row per patient: their most recent encounter. Which approaches guarantee that? (Select all that apply.)',
        choices: [
          'ROW_NUMBER() OVER (PARTITION BY patient_id ORDER BY encounter_date DESC, encounter_id DESC), then keep rn = 1',
          'RANK() OVER (PARTITION BY patient_id ORDER BY encounter_date DESC), then keep rank = 1',
          'In Snowflake: QUALIFY ROW_NUMBER() OVER (PARTITION BY patient_id ORDER BY encounter_date DESC, encounter_id DESC) = 1',
          'DENSE_RANK() OVER (PARTITION BY patient_id ORDER BY encounter_date DESC), then keep rank = 1',
        ],
        answers: [0, 2],
        explanation: 'RANK and DENSE_RANK both return 2 rows for a patient with two visits on their latest date. ROW_NUMBER (with or without QUALIFY) returns exactly one.',
      },
    ],
    takeaways: [
      'Top-N per group = ROW_NUMBER/RANK in a CTE, then filter in the outer query.',
      'Latest per entity = PARTITION BY the entity, ORDER BY date DESC plus an id tie-breaker, keep rn = 1.',
      'ROW_NUMBER for exactly N; RANK/DENSE_RANK to include ties. State your choice.',
      'Dedup: PARTITION BY the columns that define a duplicate; rn > 1 are the extras.',
    ],
    tips: [
      'Before writing the filter, run the CTE alone and eyeball a group or two. Checking that rn looks right catches most bugs early.',
      'Snowflake and BigQuery are common in Chicago and Austin tech/finance teams. Mention QUALIFY in an interview to show dialect awareness, but write the portable CTE version.',
    ],
    reflection: 'Describe the top-N-per-group pattern step by step, and explain when "top 3" should return more than 3 rows.',
  },
  // ------------------------------------------------------------------
  {
    id: 'sql-16',
    title: 'Running totals and moving averages',
    minutes: 55,
    objectives: [
      'Compute running (cumulative) totals with SUM() OVER (ORDER BY …)',
      'Reset a running total for each group with PARTITION BY (e.g. year-to-date)',
      'Write moving averages with a ROWS BETWEEN … frame',
      'Explain the difference between ROWS and RANGE frames and why tie-breakers matter',
    ],
    body: `
## Aggregates as window functions

Any aggregate (SUM, AVG, COUNT, MIN, MAX) becomes a window function when you add OVER. Add an ORDER BY inside OVER and it becomes **cumulative**:

\`\`\`sql
WITH monthly AS (
  SELECT strftime('%Y-%m', signup_date) AS month,
         COUNT(*)                       AS signups
  FROM users
  GROUP BY month
)
SELECT month,
       signups,
       SUM(signups) OVER (ORDER BY month) AS cumulative_signups
FROM monthly;
\`\`\`

| month | signups | cumulative_signups |
|---|---|---|
| 2025-01 | 108 | 108 |
| 2025-02 | 98 | 206 |
| 2025-03 | 121 | 327 |

Pre-aggregating to one row per month in a CTE (then windowing over it) is the cleanest pattern. It also keeps results small enough to sanity-check.

## Year-to-date: PARTITION BY resets the total

\`\`\`sql
SUM(monthly_paid) OVER (PARTITION BY substr(month, 1, 4) ORDER BY month) AS ytd_paid
\`\`\`

The running total restarts every January.

## Frames: which rows count?

A **frame** says which rows around the current one are included:

\`\`\`sql
AVG(encounters) OVER (ORDER BY month
                      ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS moving_avg_3m
\`\`\`

| Frame | Includes |
|---|---|
| \`ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW\` | everything so far (running total) |
| \`ROWS BETWEEN 2 PRECEDING AND CURRENT ROW\` | this row + 2 before = 3-row moving window |
| \`ROWS BETWEEN 6 PRECEDING AND CURRENT ROW\` | 7 rows: a **7-day moving average** on daily data |
| \`ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING\` | the whole partition |

The first rows have fewer rows behind them, so the first "3-month average" is really a 1-month average. Mention that when presenting.

Moving averages smooth noisy daily data. Product teams watch "7-day average daily signups"; hospitals watch "7-day average ED visits".

> **Gaps in dates:** \`ROWS\` counts *rows*, not days. If a day has no signups there's no row, and a 7-row window spans 8 days. For exact calendar windows you'd first build a row for every date (a "date spine"); for learning, rows are fine.

## ROWS vs RANGE (briefly)

If you write \`ORDER BY\` with **no frame**, the default is \`RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW\`. RANGE treats rows with the **same ORDER BY value** (peers) as one block: two transactions on the same date both get the running total *including both*. \`ROWS\` goes strictly row by row.

Fix: give ORDER BY a tie-breaker (\`ORDER BY txn_date, txn_id\`) so every row is unique, or write \`ROWS\` explicitly.

## Execution order reminder

Windows run after WHERE and GROUP BY. If you filter the *rows* first (\`WHERE month >= '2025-12'\`), the moving average loses its history. To show only December *with* a correct moving average, compute the window in a CTE and filter **outside** it.

> **Interview pattern:** "Calculate a running total of revenue by day" and "7-day rolling average of active users" are classic. Say out loud: pre-aggregate to one row per day, then window with a frame.

> **Dialect note:** SQL Server and PostgreSQL support the same ROWS/RANGE syntax. PostgreSQL, BigQuery and Snowflake also allow \`RANGE BETWEEN INTERVAL '6 days' PRECEDING …\` for true calendar windows (SQLite doesn't).
`,
    resources: [
      yt('SQL running total window function SUM OVER ORDER BY', 'Running totals with SUM() OVER'),
      yt('SQL moving average ROWS BETWEEN PRECEDING window frame', 'Moving averages and window frames'),
      sqliteWindowDocs,
    ],
    practice: [
      {
        id: 'sql-16-p1', type: 'sql', concept: 'running-total',
        prompt: '**Product:** return monthly signups and the cumulative total. Columns: `month` (`strftime(\'%Y-%m\', signup_date)`), `signups`, `cumulative_signups`.',
        starter: "WITH monthly AS (\n  SELECT strftime('%Y-%m', signup_date) AS month,\n         COUNT(*) AS signups\n  FROM users\n  GROUP BY month\n)\nSELECT month, signups, ...\nFROM monthly",
        solution: "WITH monthly AS (SELECT strftime('%Y-%m', signup_date) AS month, COUNT(*) AS signups FROM users GROUP BY month) SELECT month, signups, SUM(signups) OVER (ORDER BY month) AS cumulative_signups FROM monthly",
        hint: 'SUM(signups) OVER (ORDER BY month)',
        explanation: 'The last row equals the total number of users (1,500): a handy check that your running total is right.',
      },
      {
        id: 'sql-16-p2', type: 'sql', concept: 'running-total',
        prompt: '**Finance:** show the running balance change for **checking account 286**. Return `txn_id`, `txn_date`, `amount` and `running_total` (cumulative SUM of `amount` ordered by `txn_date`, then `txn_id`; rounded to 2 decimals).',
        solution: 'SELECT txn_id, txn_date, amount, ROUND(SUM(amount) OVER (ORDER BY txn_date, txn_id), 2) AS running_total FROM transactions WHERE account_id = 286',
        hint: 'ROUND(SUM(amount) OVER (ORDER BY txn_date, txn_id), 2)',
        explanation: 'The running total drops with each purchase and jumps on payroll deposits. The txn_id tie-breaker protects you if two transactions ever share a date.',
      },
      {
        id: 'sql-16-p3', type: 'sql', concept: 'moving-average',
        prompt: '**Healthcare:** compute a **3-month moving average** of encounters. Return `month` (`strftime(\'%Y-%m\', encounter_date)`), `encounters` (count), and `moving_avg_3m` = average of this month and the 2 before, rounded to 2 decimals.',
        solution: "WITH monthly AS (SELECT strftime('%Y-%m', encounter_date) AS month, COUNT(*) AS encounters FROM encounters GROUP BY month) SELECT month, encounters, ROUND(AVG(encounters) OVER (ORDER BY month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS moving_avg_3m FROM monthly",
        hint: 'AVG(encounters) OVER (ORDER BY month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)',
        explanation: 'The first two months average over fewer than 3 months. The smoothed line makes the trend easier to see than raw monthly counts.',
      },
      {
        id: 'sql-16-p4', type: 'sql', concept: 'partitioned-running-total',
        prompt: '**Healthcare:** year-to-date collections. Return `month` (`strftime(\'%Y-%m\', encounter_date)`), `monthly_paid` (SUM of `paid_amount`, rounded to 2 decimals) and `ytd_paid` = running total of paid amounts that **restarts each year** (rounded to 2 decimals).',
        solution: "WITH monthly AS (SELECT strftime('%Y-%m', encounter_date) AS month, SUM(paid_amount) AS monthly_paid FROM encounters GROUP BY month) SELECT month, ROUND(monthly_paid, 2), ROUND(SUM(monthly_paid) OVER (PARTITION BY substr(month, 1, 4) ORDER BY month), 2) AS ytd_paid FROM monthly",
        hint: "PARTITION BY substr(month, 1, 4) (the year) ORDER BY month.",
        explanation: 'PARTITION BY the year resets the running total each January. Finance teams report YTD numbers constantly.',
      },
    ],
    quiz: [
      {
        id: 'sql-16-q1', type: 'mcq', concept: 'window-frame',
        prompt: 'On a table with one row per day, how many rows does `ROWS BETWEEN 6 PRECEDING AND CURRENT ROW` include (once there is enough history)?',
        choices: ['6', '7', '8', 'All prior rows'],
        answer: 1,
        explanation: '6 preceding rows + the current row = 7: a 7-day window when every day has a row.',
      },
      {
        id: 'sql-16-q2', type: 'numeric', concept: 'moving-average',
        prompt: 'Daily values in order: 4, 8, 6, 10. What is `AVG(value) OVER (ORDER BY day ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)` on the **4th** row?',
        answer: 8,
        explanation: 'The 4th row averages rows 2–4: (8 + 6 + 10) / 3 = 8.',
      },
      {
        id: 'sql-16-q3', type: 'sql', concept: 'running-total',
        prompt: '**Product:** new paid subscriptions per month and the cumulative total. Return `month` (`strftime(\'%Y-%m\', start_date)`), `new_subs` (count) and `cumulative_subs`.',
        solution: "WITH monthly AS (SELECT strftime('%Y-%m', start_date) AS month, COUNT(*) AS new_subs FROM subscriptions GROUP BY month) SELECT month, new_subs, SUM(new_subs) OVER (ORDER BY month) AS cumulative_subs FROM monthly",
        explanation: 'Group to months, then SUM() OVER (ORDER BY month). The last value equals the total number of subscriptions.',
      },
      {
        id: 'sql-16-q4', type: 'sql', concept: 'moving-average',
        prompt: '**Product:** compute daily signups and a 7-row moving average (`ROWS BETWEEN 6 PRECEDING AND CURRENT ROW`, ordered by date, rounded to 2 decimals) over **all** of 2025, but **return only December 2025** rows. Columns: `signup_date`, `signups`, `ma_7d`. The first December rows must still use late-November history.',
        solution: "WITH daily AS (SELECT signup_date, COUNT(*) AS signups FROM users GROUP BY signup_date), smoothed AS (SELECT signup_date, signups, ROUND(AVG(signups) OVER (ORDER BY signup_date ROWS BETWEEN 6 PRECEDING AND CURRENT ROW), 2) AS ma_7d FROM daily) SELECT signup_date, signups, ma_7d FROM smoothed WHERE signup_date >= '2025-12-01'",
        hint: 'Compute the moving average in a CTE over every day, then filter to December in the outer query.',
        explanation: 'If you filter to December first, the window only sees December rows and the first six averages are wrong. Window first, filter after.',
      },
      {
        id: 'sql-16-q5', type: 'mcq', concept: 'rows-vs-range',
        prompt: 'Two transactions in an account share the date 2025-03-01. You write `SUM(amount) OVER (ORDER BY txn_date)` with no frame. What happens on those two rows?',
        choices: [
          'Each row gets a different running total, in random order',
          'Both rows get the same running total, which includes both amounts (default RANGE frame treats them as peers)',
          'The query errors because of the duplicate date',
          'The second row is skipped',
        ],
        answer: 1,
        explanation: 'The default frame is RANGE … CURRENT ROW, which includes all peers. Add a tie-breaker (`ORDER BY txn_date, txn_id`) or use ROWS to go row by row.',
      },
      {
        id: 'sql-16-q6', type: 'sql', concept: 'running-total',
        prompt: '**Healthcare:** for **patient 314**, return `encounter_id`, `encounter_date`, `total_charge` and `cumulative_charges` (running SUM of `total_charge` ordered by `encounter_date`, then `encounter_id`; rounded to 2 decimals). This patient has two visits on one date, so the tie-breaker matters.',
        solution: 'SELECT encounter_id, encounter_date, total_charge, ROUND(SUM(total_charge) OVER (ORDER BY encounter_date, encounter_id), 2) AS cumulative_charges FROM encounters WHERE patient_id = 314',
        explanation: 'With the tie-breaker each row is unique, so the cumulative total grows one visit at a time, even on the same-day pair.',
      },
      {
        id: 'sql-16-q7', type: 'multi', concept: 'window-frame',
        prompt: 'Which statements are true? (Select all that apply.)',
        choices: [
          '`SUM(x) OVER (ORDER BY d)` produces a running total',
          '`SUM(x) OVER ()` gives every row the grand total',
          'A ROWS frame counts calendar days, even when some dates have no rows',
          'Adding PARTITION BY makes the running total restart for each group',
        ],
        answers: [0, 1, 3],
        explanation: 'ROWS counts rows, not days: missing dates make a "7-row" window cover more than 7 days.',
      },
    ],
    takeaways: [
      'SUM() OVER (ORDER BY …) = running total; add PARTITION BY to restart per group (YTD, per account).',
      'ROWS BETWEEN n PRECEDING AND CURRENT ROW = moving window of n + 1 rows.',
      'Default frame with ORDER BY is RANGE, which lumps ties together; use a unique tie-breaker or ROWS.',
      'Pre-aggregate to one row per period first, compute the window, then filter in an outer query.',
    ],
    tips: [
      'Sanity check: the last row of a running total should equal the plain SUM over the same rows.',
    ],
    reflection: 'Explain how you would build a "7-day average daily active users" metric, including what goes wrong if some days have no data or if you filter before computing the window.',
  },
  // ------------------------------------------------------------------
  {
    id: 'sql-17',
    title: 'LAG and LEAD for period-over-period',
    minutes: 55,
    objectives: [
      'Look at the previous or next row with LAG and LEAD',
      'Compute month-over-month change and growth rates',
      'Measure time between events (e.g. days between visits) with LAG and julianday()',
      'Use FIRST_VALUE and know the LAST_VALUE frame gotcha',
    ],
    body: `
## Comparing a row to its neighbor

"How did this month compare to last month?" needs two rows side by side. **LAG** reaches back; **LEAD** reaches forward:

\`\`\`sql
LAG(column)        OVER (ORDER BY …)   -- value from the previous row
LAG(column, 3)     OVER (ORDER BY …)   -- 3 rows back
LAG(column, 1, 0)  OVER (ORDER BY …)   -- default 0 instead of NULL when there is no previous row
LEAD(column)       OVER (ORDER BY …)   -- value from the next row
\`\`\`

The first row has no previous row, so LAG returns **NULL** there (and LEAD returns NULL on the last row).

## Month-over-month growth

\`\`\`sql
WITH monthly AS (
  SELECT strftime('%Y-%m', encounter_date) AS month,
         COUNT(*) AS encounters
  FROM encounters
  GROUP BY month
)
SELECT month,
       encounters,
       LAG(encounters) OVER (ORDER BY month)                       AS prev_month,
       ROUND(100.0 * (encounters - LAG(encounters) OVER (ORDER BY month))
             / LAG(encounters) OVER (ORDER BY month), 1)           AS pct_change
FROM monthly;
\`\`\`

| month | encounters | prev_month | pct_change |
|---|---|---|---|
| 2024-01 | … | NULL | NULL |
| 2024-02 | … | (Jan's count) | … |

Growth % = (current − previous) / previous × 100. Use \`100.0\`, not \`100\`, to avoid integer division.

> **Year-over-year:** with one row per month, \`LAG(x, 12)\` compares to the same month last year, which removes seasonality.

## Time between events

Partition by the entity, order by time, and subtract dates with \`julianday()\`:

\`\`\`sql
SELECT patient_id,
       encounter_date,
       julianday(encounter_date)
         - julianday(LAG(encounter_date) OVER (PARTITION BY patient_id
                                               ORDER BY encounter_date, encounter_id)) AS days_since_prev
FROM encounters;
\`\`\`

This is the core of a **30-day readmission** analysis in healthcare, "days between purchases" in finance and "time to next session" in product analytics.

## FIRST_VALUE and LAST_VALUE

\`\`\`sql
FIRST_VALUE(diagnosis) OVER (PARTITION BY patient_id ORDER BY encounter_date, encounter_id) AS first_diagnosis
\`\`\`

**Gotcha:** \`LAST_VALUE\` with the default frame (… AND CURRENT ROW) returns the *current* row, not the last one in the partition. Either add \`ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING\`, or simply use \`FIRST_VALUE\` with the order reversed (\`DESC\`).

## Execution order

Like every window function, LAG runs after WHERE. To keep only rows "within 30 days of the previous visit", compute LAG in a CTE, then filter outside.

> **Interview pattern:** "Calculate month-over-month revenue growth" and "find users whose consecutive logins are more than 7 days apart" are both LAG problems. Pre-aggregate to one row per period, LAG, then compute the difference.

> **Dialect note:** In SQL Server and PostgreSQL use \`DATEDIFF(day, a, b)\` or \`b - a\` (dates) instead of julianday; LAG/LEAD syntax is identical everywhere.
`,
    resources: [
      yt('SQL LAG LEAD window function month over month growth', 'LAG and LEAD: month-over-month'),
      yt('SQL FIRST_VALUE LAST_VALUE window function frame', 'FIRST_VALUE and LAST_VALUE'),
      sqliteWindowDocs,
    ],
    practice: [
      {
        id: 'sql-17-p1', type: 'sql', concept: 'lag',
        prompt: '**Healthcare:** month-over-month encounter growth. Return `month` (`strftime(\'%Y-%m\', encounter_date)`), `encounters`, `prev_encounters` (previous month\'s count) and `pct_change` = 100 × (encounters − prev) / prev, **rounded to 1 decimal**. The first month has NULLs.',
        starter: "WITH monthly AS (\n  SELECT strftime('%Y-%m', encounter_date) AS month,\n         COUNT(*) AS encounters\n  FROM encounters\n  GROUP BY month\n)\nSELECT month, encounters, ...\nFROM monthly",
        solution: "WITH monthly AS (SELECT strftime('%Y-%m', encounter_date) AS month, COUNT(*) AS encounters FROM encounters GROUP BY month), lagged AS (SELECT month, encounters, LAG(encounters) OVER (ORDER BY month) AS prev_encounters FROM monthly) SELECT month, encounters, prev_encounters, ROUND(100.0 * (encounters - prev_encounters) / prev_encounters, 1) AS pct_change FROM lagged",
        hint: 'Compute LAG(encounters) OVER (ORDER BY month) in a second CTE, then do the arithmetic on it. Use 100.0.',
        explanation: 'A second CTE avoids repeating the LAG expression three times. Same result either way.',
      },
      {
        id: 'sql-17-p2', type: 'sql', concept: 'days-between',
        prompt: '**Healthcare:** for **patient 314**, return `encounter_id`, `encounter_date` and `days_since_prev` (days since the previous encounter, via `julianday()`; order by `encounter_date`, then `encounter_id`). The first visit has NULL.',
        solution: 'SELECT encounter_id, encounter_date, julianday(encounter_date) - julianday(LAG(encounter_date) OVER (ORDER BY encounter_date, encounter_id)) AS days_since_prev FROM encounters WHERE patient_id = 314',
        hint: 'julianday(encounter_date) - julianday(LAG(encounter_date) OVER (ORDER BY encounter_date, encounter_id))',
        explanation: 'The same-day pair shows 0 days between visits, a classic data-quality flag (or a same-day ED → admit transfer).',
      },
      {
        id: 'sql-17-p3', type: 'sql', concept: 'lag',
        prompt: '**Finance:** for **checking account 390**, show each transaction next to the previous one. Return `txn_id`, `txn_date`, `amount` and `prev_amount` (order by `txn_date`, then `txn_id`).',
        solution: 'SELECT txn_id, txn_date, amount, LAG(amount) OVER (ORDER BY txn_date, txn_id) AS prev_amount FROM transactions WHERE account_id = 390',
        hint: 'LAG(amount) OVER (ORDER BY txn_date, txn_id)',
        explanation: 'Fraud models use features like this: "how does this amount compare to the previous transaction?"',
      },
    ],
    quiz: [
      {
        id: 'sql-17-q1', type: 'mcq', concept: 'lag',
        prompt: 'What does `LAG(amount) OVER (ORDER BY txn_date, txn_id)` return on the **first** row?',
        choices: ['0', 'NULL', 'The same row\'s amount', 'The last row\'s amount'],
        answer: 1,
        explanation: 'There is no previous row, so LAG returns NULL, unless you pass a default: `LAG(amount, 1, 0)`.',
      },
      {
        id: 'sql-17-q2', type: 'sql', concept: 'period-over-period',
        prompt: '**Finance:** monthly card spending and its change vs the previous month. Use spending rows only (`amount < 0`) with spend as a positive number. Return `month` (`strftime(\'%Y-%m\', txn_date)`), `spend` (rounded to 2 decimals) and `change` = spend − previous month\'s spend (rounded to 2 decimals).',
        solution: "WITH monthly AS (SELECT strftime('%Y-%m', txn_date) AS month, -SUM(amount) AS spend FROM transactions WHERE amount < 0 GROUP BY month) SELECT month, ROUND(spend, 2), ROUND(spend - LAG(spend) OVER (ORDER BY month), 2) AS change FROM monthly",
        explanation: 'Pre-aggregate to months, then subtract LAG. The first month\'s change is NULL.',
      },
      {
        id: 'sql-17-q3', type: 'sql', concept: 'days-between',
        prompt: '**Healthcare:** how many encounters happened **within 30 days** (0 to 30 days inclusive) of the **same patient\'s previous encounter**? Order each patient\'s encounters by `encounter_date`, then `encounter_id`. Return one number.',
        solution: 'WITH gaps AS (SELECT julianday(encounter_date) - julianday(LAG(encounter_date) OVER (PARTITION BY patient_id ORDER BY encounter_date, encounter_id)) AS days_since_prev FROM encounters) SELECT COUNT(*) FROM gaps WHERE days_since_prev <= 30',
        hint: 'Compute days_since_prev with LAG … PARTITION BY patient_id in a CTE, then count rows where it is <= 30. NULLs (first visits) drop out automatically.',
        explanation: 'This is the skeleton of a readmission or "frequent utilizer" analysis. The CTE is required because you can\'t filter on LAG in WHERE.',
      },
      {
        id: 'sql-17-q4', type: 'sql', concept: 'lead',
        prompt: '**Product:** for **user 1450**, list each `session_start` event with the time of the **next** session. Return `event_id`, `event_time` and `next_session_time` (order by `event_time`, then `event_id`). The last session has NULL.',
        solution: "SELECT event_id, event_time, LEAD(event_time) OVER (ORDER BY event_time, event_id) AS next_session_time FROM events WHERE user_id = 1450 AND event_name = 'session_start'",
        explanation: 'LEAD looks forward. Wrap both times in julianday() and subtract to get "days until next session", a common engagement metric.',
      },
      {
        id: 'sql-17-q5', type: 'mcq', concept: 'period-over-period',
        prompt: 'You have one row per month for two years. Which expression gives **the same month last year**?',
        choices: ['LAG(revenue) OVER (ORDER BY month)', 'LAG(revenue, 12) OVER (ORDER BY month)', 'LEAD(revenue, 12) OVER (ORDER BY month)', 'FIRST_VALUE(revenue) OVER (ORDER BY month)'],
        answer: 1,
        explanation: 'LAG with offset 12 reaches 12 rows (months) back. This only works if no month is missing.',
      },
      {
        id: 'sql-17-q6', type: 'mcq', concept: 'last-value',
        prompt: '`LAST_VALUE(diagnosis) OVER (PARTITION BY patient_id ORDER BY encounter_date, encounter_id)` returns what on each row?',
        choices: [
          "The patient's most recent diagnosis",
          "The current row's own diagnosis, because the default frame ends at the current row",
          'NULL',
          "The patient's first diagnosis",
        ],
        answer: 1,
        explanation: 'Default frame = start … CURRENT ROW, so the "last" row in the frame is the current one. Add `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING` or use FIRST_VALUE with DESC order.',
      },
      {
        id: 'sql-17-q7', type: 'sql', concept: 'first-value',
        prompt: '**Healthcare:** for **patient 314**, return `encounter_id`, `encounter_date` and `days_since_first` = days since that patient\'s **first** encounter, using FIRST_VALUE (order by `encounter_date`, then `encounter_id`).',
        solution: 'SELECT encounter_id, encounter_date, julianday(encounter_date) - julianday(FIRST_VALUE(encounter_date) OVER (ORDER BY encounter_date, encounter_id)) AS days_since_first FROM encounters WHERE patient_id = 314',
        explanation: 'FIRST_VALUE is safe with the default frame because the first row is always in it. The first row shows 0.',
      },
    ],
    takeaways: [
      'LAG = previous row, LEAD = next row; both NULL at the edges unless you give a default.',
      'Growth % = 100.0 × (current − LAG) / LAG. Pre-aggregate to one row per period first.',
      'PARTITION BY the entity + julianday() differences = time between events.',
      'FIRST_VALUE is safe; LAST_VALUE needs an explicit full frame.',
    ],
    tips: [
      'When presenting month-over-month growth, also show the raw counts. A +50% jump from 2 to 3 is not news.',
    ],
    reflection: 'Walk through how you would find patients readmitted within 30 days using LAG, and why the calculation needs a CTE.',
  },
  // ------------------------------------------------------------------
  {
    id: 'sql-18',
    title: 'Percent of total and NTILE',
    minutes: 50,
    objectives: [
      'Compute share of total with SUM() OVER ()',
      'Compute share within a group with SUM() OVER (PARTITION BY …)',
      'Bucket rows into quartiles/deciles with NTILE',
      'Know what PERCENT_RANK returns',
    ],
    body: `
## Share of total in one query

Without windows, "what % of spend is each category?" needs a subquery for the grand total. With a window it's one line:

\`\`\`sql
SELECT category,
       -SUM(amount) AS spend,
       ROUND(100.0 * SUM(amount) / SUM(SUM(amount)) OVER (), 2) AS pct_of_total
FROM transactions
WHERE amount < 0
GROUP BY category;
\`\`\`

\`SUM(SUM(amount)) OVER ()\` looks odd but reads naturally: the inner SUM is the GROUP BY aggregate (one per category); the outer SUM … OVER () adds those up across **all** grouped rows. \`OVER ()\` = the whole result is one window.

If that nesting feels confusing, a CTE is just as good:

\`\`\`sql
WITH by_cat AS (
  SELECT category, -SUM(amount) AS spend
  FROM transactions WHERE amount < 0
  GROUP BY category
)
SELECT category, spend,
       ROUND(100.0 * spend / SUM(spend) OVER (), 2) AS pct_of_total
FROM by_cat;
\`\`\`

## Share within a group

Add PARTITION BY to get the share **inside each group**, so the percentages add to 100 per group:

\`\`\`sql
-- encounter type mix within each year
WITH counts AS (
  SELECT substr(encounter_date, 1, 4) AS year, encounter_type, COUNT(*) AS encounters
  FROM encounters
  GROUP BY year, encounter_type
)
SELECT year, encounter_type, encounters,
       ROUND(100.0 * encounters / SUM(encounters) OVER (PARTITION BY year), 2) AS pct_of_year
FROM counts;
\`\`\`

> **Integer division again:** \`100 * encounters / SUM(encounters) OVER ()\` with integers truncates to whole numbers in SQLite, PostgreSQL and SQL Server. Always use \`100.0\`.

## NTILE: buckets of (nearly) equal size

\`NTILE(4) OVER (ORDER BY x)\` splits the ordered rows into 4 buckets numbered 1–4: **quartiles**. \`NTILE(10)\` gives deciles.

- If rows don't divide evenly, the **first** buckets get one extra row: 10 rows into 4 buckets → 3, 3, 2, 2.
- Ties can land in different buckets, so add a tie-breaker to make it repeatable.

\`\`\`sql
WITH totals AS (
  SELECT customer_id, SUM(balance) AS total_balance
  FROM accounts GROUP BY customer_id
),
bucketed AS (
  SELECT customer_id, total_balance,
         NTILE(4) OVER (ORDER BY total_balance DESC, customer_id) AS quartile   -- 1 = highest balances
  FROM totals
)
SELECT quartile, COUNT(*) AS customers, ROUND(AVG(total_balance), 2) AS avg_balance
FROM bucketed
GROUP BY quartile;
\`\`\`

Segmenting customers, patients or users into quartiles by value is a staple of finance (wealth tiers), healthcare (high-cost patients) and product (power users).

## PERCENT_RANK (briefly)

\`PERCENT_RANK() OVER (ORDER BY x)\` = (rank − 1) / (rows − 1), from 0 (lowest) to 1 (highest). "This customer is at the 0.92 percentile rank." \`CUME_DIST()\` is similar: the fraction of rows ≤ the current value.

> **Interview pattern:** "What percent of total revenue does each product contribute?" and "Split customers into quartiles by spend and compare them". Reach for \`SUM() OVER ()\` and \`NTILE\`.

> **Dialect note:** NTILE, PERCENT_RANK and CUME_DIST work in all major warehouses. For exact percentiles (median etc.) PostgreSQL/Snowflake have \`PERCENTILE_CONT\`; SQLite doesn't.
`,
    resources: [
      yt('SQL percent of total window function SUM OVER', 'Percent of total with SUM() OVER ()'),
      yt('SQL NTILE quartiles PERCENT_RANK window function', 'NTILE and PERCENT_RANK'),
      sqliteWindowDocs,
    ],
    practice: [
      {
        id: 'sql-18-p1', type: 'sql', concept: 'percent-of-total',
        prompt: '**Finance:** share of total card spend by category. Use `amount < 0` rows with spend as a positive number. Return `category`, `spend` (rounded to 2 decimals) and `pct_of_total` (percentage, rounded to 2 decimals).',
        starter: 'WITH by_cat AS (\n  SELECT category, -SUM(amount) AS spend\n  FROM transactions\n  WHERE amount < 0\n  GROUP BY category\n)\nSELECT category, ...\nFROM by_cat',
        solution: 'WITH by_cat AS (SELECT category, -SUM(amount) AS spend FROM transactions WHERE amount < 0 GROUP BY category) SELECT category, ROUND(spend, 2), ROUND(100.0 * spend / SUM(spend) OVER (), 2) AS pct_of_total FROM by_cat',
        hint: '100.0 * spend / SUM(spend) OVER ()',
        explanation: 'The percentages add up to 100. Travel dominates, which makes sense given its much larger ticket sizes.',
      },
      {
        id: 'sql-18-p2', type: 'sql', concept: 'percent-within-group',
        prompt: '**Healthcare:** encounter-type mix **within each year**. Return `year` (`substr(encounter_date, 1, 4)`), `encounter_type`, `encounters` (count) and `pct_of_year` (rounded to 2 decimals) so the percentages add to 100 within each year.',
        solution: 'WITH counts AS (SELECT substr(encounter_date, 1, 4) AS year, encounter_type, COUNT(*) AS encounters FROM encounters GROUP BY year, encounter_type) SELECT year, encounter_type, encounters, ROUND(100.0 * encounters / SUM(encounters) OVER (PARTITION BY year), 2) AS pct_of_year FROM counts',
        hint: 'SUM(encounters) OVER (PARTITION BY year) is the yearly total on every row.',
        explanation: 'PARTITION BY year makes each year its own 100%. Comparing the mix across years is how you spot shifts like "more telehealth".',
      },
      {
        id: 'sql-18-p3', type: 'sql', concept: 'ntile',
        prompt: '**Finance:** split customers into **quartiles by total balance** across their accounts (quartile 1 = highest; break ties by `customer_id`). Return `quartile`, `customers` (count) and `avg_balance` (rounded to 2 decimals).',
        solution: 'WITH totals AS (SELECT customer_id, SUM(balance) AS total_balance FROM accounts GROUP BY customer_id), bucketed AS (SELECT customer_id, total_balance, NTILE(4) OVER (ORDER BY total_balance DESC, customer_id) AS quartile FROM totals) SELECT quartile, COUNT(*) AS customers, ROUND(AVG(total_balance), 2) AS avg_balance FROM bucketed GROUP BY quartile',
        hint: 'Aggregate per customer, NTILE(4) OVER (ORDER BY total_balance DESC, customer_id), then GROUP BY quartile.',
        explanation: '400 customers → 100 per quartile. The top quartile\'s average dwarfs the rest: wealth is concentrated, which is why banks have Private segments.',
      },
    ],
    quiz: [
      {
        id: 'sql-18-q1', type: 'sql', concept: 'percent-of-total',
        prompt: '**Product:** what share of users came from each acquisition channel? Return `acquisition_channel`, `users` (count) and `pct_of_users` (rounded to **1** decimal).',
        solution: 'SELECT acquisition_channel, COUNT(*) AS users, ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 1) AS pct_of_users FROM users GROUP BY acquisition_channel',
        explanation: '`SUM(COUNT(*)) OVER ()` = total users, computed after grouping. A CTE version is equally correct.',
      },
      {
        id: 'sql-18-q2', type: 'numeric', concept: 'ntile',
        prompt: '`NTILE(4)` is applied to **10** rows. How many rows land in bucket **1**?',
        answer: 3,
        explanation: '10 / 4 = 2 remainder 2, so the first two buckets get an extra row: 3, 3, 2, 2.',
      },
      {
        id: 'sql-18-q3', type: 'sql', concept: 'percent-within-group',
        prompt: '**Product:** for each `device`, what share of its users are on each `current_plan`? Return `device`, `current_plan`, `users` (count) and `pct_of_device` (rounded to 2 decimals; adds to 100 within each device).',
        solution: 'SELECT device, current_plan, COUNT(*) AS users, ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (PARTITION BY device), 2) AS pct_of_device FROM users GROUP BY device, current_plan',
        explanation: 'PARTITION BY device gives each device its own denominator. Do Web users convert to paid plans at a higher rate?',
      },
      {
        id: 'sql-18-q4', type: 'sql', concept: 'ntile',
        prompt: '**Healthcare:** split patients who have encounters into **quartiles by total charges** (quartile 1 = highest; break ties by `patient_id`). Return `quartile`, `patients` (count) and `avg_charges` (average of the patients\' total charges, rounded to 2 decimals).',
        solution: 'WITH totals AS (SELECT patient_id, SUM(total_charge) AS total_charges FROM encounters GROUP BY patient_id), bucketed AS (SELECT patient_id, total_charges, NTILE(4) OVER (ORDER BY total_charges DESC, patient_id) AS quartile FROM totals) SELECT quartile, COUNT(*) AS patients, ROUND(AVG(total_charges), 2) AS avg_charges FROM bucketed GROUP BY quartile',
        explanation: 'Health systems call the top group "high utilizers" and target them with care-management programs.',
      },
      {
        id: 'sql-18-q5', type: 'mcq', concept: 'percent-of-total',
        prompt: 'What does the empty `OVER ()` in `SUM(spend) OVER ()` mean?',
        choices: ['Sum over the previous row only', 'Sum over all rows of the result, with no partitioning or ordering', 'It is a syntax error', 'Sum over the current group from GROUP BY'],
        answer: 1,
        explanation: 'An empty window is the whole result set, so every row gets the grand total, which is perfect as a denominator.',
      },
      {
        id: 'sql-18-q6', type: 'numeric', concept: 'percent-rank',
        prompt: 'Five distinct values sorted ascending: 10, 20, 30, 40, 50. What is `PERCENT_RANK() OVER (ORDER BY value)` for **30**?',
        answer: 0.5,
        tolerance: 0.001,
        explanation: '(rank − 1) / (rows − 1) = (3 − 1) / (5 − 1) = 0.5.',
      },
      {
        id: 'sql-18-q7', type: 'mcq', concept: 'integer-division',
        prompt: 'A teammate writes `100 * cnt / SUM(cnt) OVER ()` where `cnt` is an integer count, and every share comes out as a whole number (e.g. 33 instead of 33.33). Why?',
        choices: ['SUM() OVER () rounds automatically', 'Integer ÷ integer truncates; use 100.0', 'The window needs ORDER BY', 'NTILE was applied by mistake'],
        answer: 1,
        explanation: 'Integer division strikes again. `100.0 * cnt / …` forces decimal math.',
      },
    ],
    takeaways: [
      'Share of total = value / SUM(value) OVER (); share within group = value / SUM(value) OVER (PARTITION BY group).',
      '`SUM(SUM(x)) OVER ()` = window over grouped results; a CTE is an equally valid, more readable alternative.',
      'NTILE(n) makes n nearly equal buckets (first buckets get the extras); add a tie-breaker.',
      'PERCENT_RANK = (rank − 1) / (n − 1), from 0 to 1.',
    ],
    tips: [
      'Always check that your percentages add up to 100 (per group). It catches wrong partitions and integer-division bugs instantly.',
      'This module is prime interview material. Re-do one practice query from each lesson from memory before moving on.',
    ],
    reflection: 'Explain how you would tell a hiring manager "the top 25% of patients account for X% of charges" — which window functions you would use and how.',
  },
];
