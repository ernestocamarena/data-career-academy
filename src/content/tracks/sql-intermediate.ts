import type { Lesson } from '../../types';

const sqlbolt = (path: string, title: string) => ({ title: `SQLBolt: ${title}`, url: `https://sqlbolt.com/lesson/${path}`, kind: 'practice' as const, note: 'Interactive extra practice' });
const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });

export const sqlIntermediateLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'sql-8',
    title: 'Subqueries and EXISTS',
    minutes: 55,
    objectives: [
      'Use a scalar subquery to compare rows against an overall value',
      'Filter with IN (subquery)',
      'Write correlated subqueries and explain how they run',
      'Use EXISTS / NOT EXISTS for "has a…" and "never had a…" questions',
      'Query a derived table (subquery in FROM)',
    ],
    body: `
## A query inside a query

A **subquery** is a SELECT wrapped in parentheses and used inside another query. The inner query runs first (logically), and the outer query uses its result. There are three common places to put one.

| Where | Returns | Typical use |
|---|---|---|
| In \`WHERE\` / \`HAVING\` as a single value | **one value** (scalar) | "above the average" |
| In \`WHERE … IN (…)\` | **one column** of values | "customers who are in this list" |
| In \`FROM (…)\` | a **whole table** (derived table) | aggregate, then aggregate again |

## Scalar subqueries: compare to an overall number

Which encounters cost more than the average encounter?

\`\`\`sql
SELECT encounter_id, diagnosis, total_charge
FROM encounters
WHERE total_charge > (SELECT AVG(total_charge) FROM encounters);
\`\`\`

You can't write \`WHERE total_charge > AVG(total_charge)\`, because aggregates aren't allowed in WHERE. The subquery computes the average once and hands back a single number.

## IN (subquery): filter by a list another query builds

\`\`\`sql
-- accounts that belong to Private-segment customers
SELECT account_id, account_type, balance
FROM accounts
WHERE customer_id IN (SELECT customer_id FROM customers WHERE segment = 'Private');
\`\`\`

The subquery must return **exactly one column**.

## Correlated subqueries: "compared to its own group"

A **correlated** subquery refers to a column from the outer query, so it is (logically) re-run **for each outer row**:

\`\`\`sql
-- encounters that cost more than the average for THEIR diagnosis
SELECT e.encounter_id, e.diagnosis, e.total_charge
FROM encounters AS e
WHERE e.total_charge > (
  SELECT AVG(e2.total_charge)
  FROM encounters AS e2
  WHERE e2.diagnosis = e.diagnosis     -- ← links to the outer row
);
\`\`\`

Use different aliases (\`e\` and \`e2\`) so it's clear which copy of the table each column comes from.

## EXISTS and NOT EXISTS

\`EXISTS (subquery)\` is true if the subquery returns **at least one row**. It doesn't care what's selected, so people write \`SELECT 1\`.

\`\`\`sql
-- users who have ever paid
SELECT u.user_id, u.acquisition_channel
FROM users AS u
WHERE EXISTS (SELECT 1 FROM subscriptions AS s WHERE s.user_id = u.user_id);

-- customers with NO credit card (an anti-join)
SELECT c.customer_id, c.full_name
FROM customers AS c
WHERE NOT EXISTS (
  SELECT 1 FROM accounts AS a
  WHERE a.customer_id = c.customer_id AND a.account_type = 'Credit Card'
);
\`\`\`

\`NOT EXISTS\` does the same job as the LEFT JOIN … IS NULL anti-join from lesson 7, often more readably. Unlike a join, EXISTS never duplicates rows, so there's no fan-out.

### The NOT IN + NULL trap

\`WHERE x NOT IN (SELECT y …)\` returns **no rows at all** if the subquery returns even one NULL (because \`x <> NULL\` is unknown). \`NOT EXISTS\` doesn't have this problem. **Prefer NOT EXISTS for "never" questions.**

## Subquery in FROM (derived table)

Sometimes you need to aggregate twice, e.g. "the average number of inpatient stays per patient":

\`\`\`sql
SELECT ROUND(AVG(n_stays), 2) AS avg_stays
FROM (
  SELECT patient_id, COUNT(*) AS n_stays
  FROM encounters
  WHERE encounter_type = 'Inpatient'
  GROUP BY patient_id
) AS per_patient;
\`\`\`

The inner query makes one row per patient; the outer query averages those rows. (Next lesson shows a cleaner way to write this: CTEs.)

> **Dialect note:** PostgreSQL and SQL Server require an alias on a derived table (\`AS per_patient\`); SQLite doesn't, but always add one.

> **Tip:** Interview pattern: "Find X that never did Y" → \`NOT EXISTS\`. "Find X above the average of its group" → correlated subquery (or a window function, coming soon).
`,
    resources: [
      sqlbolt('select_queries_with_subqueries', 'Queries with subqueries'),
      yt('SQL subqueries correlated subquery EXISTS tutorial', 'Subqueries, correlated subqueries and EXISTS'),
      { title: 'SQLite docs: EXISTS and subquery expressions', url: 'https://www.sqlite.org/lang_expr.html#subq', kind: 'docs' },
    ],
    practice: [
      {
        id: 'sql-8-p1', type: 'sql', concept: 'scalar-subquery',
        prompt: 'How many encounters have a `total_charge` **above the average** `total_charge` of all encounters? Return one number.',
        starter: 'SELECT COUNT(*)\nFROM encounters\nWHERE total_charge > ( )\n',
        solution: 'SELECT COUNT(*) FROM encounters WHERE total_charge > (SELECT AVG(total_charge) FROM encounters)',
        hint: 'Put `SELECT AVG(total_charge) FROM encounters` inside the parentheses.',
        explanation: 'The scalar subquery returns one number (the overall average), which each row is compared against.',
      },
      {
        id: 'sql-8-p2', type: 'sql', concept: 'in-subquery',
        prompt: '**Product:** among users who have **at least one `share_project` event**, count users by `device`. Return `device` and the count. Use `IN (subquery)`.',
        solution: "SELECT device, COUNT(*) FROM users WHERE user_id IN (SELECT user_id FROM events WHERE event_name = 'share_project') GROUP BY device",
        hint: "`WHERE user_id IN (SELECT user_id FROM events WHERE event_name = 'share_project')`",
        explanation: 'IN (subquery) counts each user once even if they shared many times. A plain JOIN to events would count every share event (fan-out).',
      },
      {
        id: 'sql-8-p3', type: 'sql', concept: 'not-exists',
        prompt: '**Finance:** how many customers have **no Credit Card account**? Return one number. Use `NOT EXISTS`.',
        starter: 'SELECT COUNT(*)\nFROM customers AS c\nWHERE NOT EXISTS (\n  SELECT 1 FROM accounts AS a\n  WHERE ...\n)\n',
        solution: "SELECT COUNT(*) FROM customers c WHERE NOT EXISTS (SELECT 1 FROM accounts a WHERE a.customer_id = c.customer_id AND a.account_type = 'Credit Card')",
        hint: "Inside the subquery: `a.customer_id = c.customer_id AND a.account_type = 'Credit Card'`.",
        explanation: 'NOT EXISTS keeps the customers for whom the inner query finds nothing. These are cross-sell targets for the card team.',
      },
      {
        id: 'sql-8-p4', type: 'sql', concept: 'derived-table',
        prompt: 'Among patients with at least one **Inpatient** encounter, what is the **average number of Inpatient encounters per patient**? Return one number rounded to 2 decimals.',
        solution: "SELECT ROUND(AVG(n), 2) FROM (SELECT patient_id, COUNT(*) AS n FROM encounters WHERE encounter_type = 'Inpatient' GROUP BY patient_id) AS per_patient",
        hint: 'Inner query: one row per patient with COUNT(*). Outer query: AVG of that count.',
        explanation: 'Aggregate to the patient level first, then average. Averaging twice needs a derived table (or a CTE).',
      },
    ],
    quiz: [
      {
        id: 'sql-8-q1', type: 'mcq', concept: 'correlated-subquery',
        prompt: 'What makes a subquery **correlated**?',
        choices: ['It returns more than one column', 'It references a column from the outer query', 'It appears in the FROM clause', 'It uses an aggregate function'],
        answer: 1,
        explanation: 'A correlated subquery depends on the current outer row (e.g. `WHERE e2.diagnosis = e.diagnosis`), so it is evaluated per outer row.',
      },
      {
        id: 'sql-8-q2', type: 'sql', concept: 'scalar-subquery',
        prompt: 'Find providers whose **average `total_charge`** is **above the overall average** `total_charge` of all encounters. Return `provider_id` and their average charge rounded to 2 decimals.',
        solution: 'SELECT provider_id, ROUND(AVG(total_charge), 2) FROM encounters GROUP BY provider_id HAVING AVG(total_charge) > (SELECT AVG(total_charge) FROM encounters)',
        hint: 'GROUP BY provider_id, then HAVING AVG(total_charge) > (scalar subquery).',
        explanation: 'Scalar subqueries work in HAVING too: compare each group\'s average to the overall average.',
      },
      {
        id: 'sql-8-q3', type: 'sql', concept: 'correlated-subquery',
        prompt: 'For each `diagnosis`, count the encounters whose `total_charge` is **above the average charge for that same diagnosis**. Return `diagnosis` and the count.',
        solution: 'SELECT e.diagnosis, COUNT(*) FROM encounters e WHERE e.total_charge > (SELECT AVG(e2.total_charge) FROM encounters e2 WHERE e2.diagnosis = e.diagnosis) GROUP BY e.diagnosis',
        hint: 'Alias the outer table `e` and the inner one `e2`; link them with `e2.diagnosis = e.diagnosis`.',
        explanation: 'The correlated subquery computes a per-diagnosis average for each row. Comparing to the overall average instead would be dominated by expensive diagnoses like cancer.',
      },
      {
        id: 'sql-8-q4', type: 'mcq', concept: 'not-in-null',
        prompt: '`SELECT * FROM patients WHERE insurance_type NOT IN (SELECT insurance_type FROM some_table)`. If the subquery returns a NULL among its values, what happens?',
        choices: ['NULL is ignored', 'The query returns no rows', 'Only NULL rows are returned', 'It raises an error'],
        answer: 1,
        explanation: '`x NOT IN (a, NULL)` means `x <> a AND x <> NULL`, and the second part is unknown, so no row ever passes. Use NOT EXISTS instead.',
      },
      {
        id: 'sql-8-q5', type: 'sql', concept: 'exists',
        prompt: '**Product:** count users who **have a subscription** (any status), by `acquisition_channel`. Return the channel and the count. Use `EXISTS`.',
        solution: 'SELECT acquisition_channel, COUNT(*) FROM users u WHERE EXISTS (SELECT 1 FROM subscriptions s WHERE s.user_id = u.user_id) GROUP BY acquisition_channel',
        explanation: 'EXISTS checks for at least one matching subscription without duplicating user rows.',
      },
      {
        id: 'sql-8-q6', type: 'multi', concept: 'anti-join',
        prompt: 'Which queries correctly return users who **never** had a `session_start` event? (Select all that apply.)',
        choices: [
          "SELECT u.user_id FROM users u WHERE NOT EXISTS (SELECT 1 FROM events e WHERE e.user_id = u.user_id AND e.event_name = 'session_start')",
          "SELECT u.user_id FROM users u LEFT JOIN events e ON e.user_id = u.user_id AND e.event_name = 'session_start' WHERE e.event_id IS NULL",
          "SELECT u.user_id FROM users u JOIN events e ON e.user_id = u.user_id WHERE e.event_name <> 'session_start'",
          "SELECT user_id FROM users WHERE user_id NOT IN (SELECT user_id FROM events WHERE event_name = 'session_start')",
        ],
        answers: [0, 1, 3],
        explanation: 'NOT EXISTS and LEFT JOIN … IS NULL are the classic anti-joins. NOT IN also works here because `events.user_id` is never NULL. The third query returns users with *some other* event, which includes almost everyone.',
      },
      {
        id: 'sql-8-q7', type: 'sql', concept: 'not-exists',
        prompt: 'How many patients have **never had an Emergency encounter**? Return one number.',
        solution: "SELECT COUNT(*) FROM patients p WHERE NOT EXISTS (SELECT 1 FROM encounters e WHERE e.patient_id = p.patient_id AND e.encounter_type = 'Emergency')",
        explanation: 'NOT EXISTS with the condition inside the subquery: the "never did Y" pattern.',
      },
    ],
    takeaways: [
      'Scalar subquery = one value; IN subquery = one column; FROM subquery = a whole table.',
      'Correlated subqueries reference the outer row and answer "compared to its own group" questions.',
      'EXISTS / NOT EXISTS answer "has ever" / "never" questions without fan-out.',
      'NOT IN breaks silently when the list contains a NULL; prefer NOT EXISTS.',
    ],
    tips: ['When a question says "never", "without" or "no …", reach for NOT EXISTS first. It is the safest anti-join.'],
    reflection: 'Explain the difference between a regular and a correlated subquery, and why NOT EXISTS is safer than NOT IN, using the customers and accounts tables.',
  },
  // ------------------------------------------------------------------
  {
    id: 'sql-9',
    title: 'CTEs (WITH) for readable queries',
    minutes: 50,
    objectives: [
      'Write a common table expression with WITH … AS',
      'Chain multiple CTEs, each building on the previous one',
      'Rewrite a nested subquery as a CTE',
      'Explain when to use a CTE vs a subquery',
    ],
    body: `
## WITH: name a step, then use it

A **CTE** (common table expression) is a named, temporary result that exists only for the one query that follows it.

\`\`\`sql
WITH per_patient AS (
  SELECT patient_id, COUNT(*) AS n_encounters
  FROM encounters
  GROUP BY patient_id
)
SELECT n_encounters, COUNT(*) AS n_patients
FROM per_patient
GROUP BY n_encounters
ORDER BY n_encounters;
\`\`\`

Read it top to bottom like a recipe: *first* count encounters per patient, *then* count how many patients have each number. It's the same as a derived table in FROM, but **named and moved to the top**.

## Multiple CTEs: one comma, one WITH

\`\`\`sql
WITH spend AS (                        -- step 1: spending per customer
  SELECT a.customer_id, -SUM(t.amount) AS total_spend
  FROM transactions AS t
  JOIN accounts AS a ON t.account_id = a.account_id
  WHERE t.amount < 0
  GROUP BY a.customer_id
),
with_segment AS (                      -- step 2: add the segment
  SELECT s.customer_id, s.total_spend, c.segment
  FROM spend AS s
  JOIN customers AS c ON s.customer_id = c.customer_id
)
SELECT segment, ROUND(AVG(total_spend), 2) AS avg_spend   -- step 3: summarize
FROM with_segment
GROUP BY segment;
\`\`\`

Rules that trip people up:

- \`WITH\` appears **once**; separate CTEs with **commas** (no comma before the final SELECT)
- a CTE can use any CTE defined **above** it
- a CTE can be referenced **several times** in the main query (a subquery would have to be copied)
- the CTE disappears after the statement ends, so it isn't saved anywhere

## A product funnel with CTEs

\`\`\`sql
WITH shared AS (SELECT DISTINCT user_id FROM events WHERE event_name = 'share_project'),
     paid   AS (SELECT DISTINCT user_id FROM subscriptions)
SELECT CASE WHEN s.user_id IS NULL THEN 'Never shared' ELSE 'Shared' END AS cohort,
       COUNT(*) AS users,
       AVG(CASE WHEN p.user_id IS NOT NULL THEN 1.0 ELSE 0 END) AS paid_rate
FROM users AS u
LEFT JOIN shared AS s ON u.user_id = s.user_id
LEFT JOIN paid   AS p ON u.user_id = p.user_id
GROUP BY cohort;
\`\`\`

Each CTE is **one user per row**, so the LEFT JOINs can't fan out. Building small one-row-per-key CTEs and joining them is the cleanest way to avoid duplication bugs.

## CTE vs subquery

| | Subquery | CTE |
|---|---|---|
| Readability | nested inside-out | top-to-bottom steps |
| Reuse in the same query | copy-paste | reference by name |
| Debugging | hard to run alone | \`SELECT * FROM step1\` to check each step |
| Performance | usually identical: most engines optimize both the same way | |

> **Dialect note:** CTEs work in SQLite, PostgreSQL, SQL Server, MySQL 8+, BigQuery and Snowflake. In SQL Server, the statement *before* a WITH must end with a semicolon, so you'll often see \`;WITH\`.

> **Tip:** Interviewers love CTEs because they show your thinking. Name CTEs for what one row means (\`per_patient\`, \`monthly_revenue\`) and talk through each step as you write it.
`,
    resources: [
      yt('SQL CTE common table expression WITH clause tutorial', 'CTEs (WITH clause) explained'),
      yt('SQL CTE vs subquery when to use', 'CTE vs subquery'),
      { title: 'SQLite docs: WITH clause', url: 'https://www.sqlite.org/lang_with.html', kind: 'docs' },
    ],
    practice: [
      {
        id: 'sql-9-p1', type: 'sql', concept: 'cte',
        prompt: 'Using a CTE that counts encounters per patient, return the **distribution**: each number of encounters and how many patients have that number. Return `n_encounters` and the patient count, **sorted by n_encounters ascending**.',
        starter: 'WITH per_patient AS (\n  SELECT patient_id, COUNT(*) AS n_encounters\n  FROM encounters\n  GROUP BY patient_id\n)\nSELECT \n',
        solution: 'WITH per_patient AS (SELECT patient_id, COUNT(*) AS n_encounters FROM encounters GROUP BY patient_id) SELECT n_encounters, COUNT(*) FROM per_patient GROUP BY n_encounters ORDER BY n_encounters',
        orderMatters: true,
        hint: 'Group the CTE by n_encounters and count rows.',
        explanation: 'A "histogram" query: aggregate, then aggregate the aggregate. Useful for spotting high-utilizer patients.',
      },
      {
        id: 'sql-9-p2', type: 'sql', concept: 'cte-chain',
        prompt: '**Finance:** compute each customer\'s total spending (sum of negative `amount`s, shown as a **positive** number) in a CTE, then return each `segment` and the **average spending per customer** rounded to 2 decimals. Only customers with spending are included.',
        solution: 'WITH spend AS (SELECT a.customer_id, -SUM(t.amount) AS total_spend FROM transactions t JOIN accounts a ON t.account_id = a.account_id WHERE t.amount < 0 GROUP BY a.customer_id) SELECT c.segment, ROUND(AVG(s.total_spend), 2) FROM spend s JOIN customers c ON s.customer_id = c.customer_id GROUP BY c.segment',
        hint: 'CTE: join transactions → accounts, WHERE amount < 0, GROUP BY customer_id, `-SUM(amount)`. Main query: join the CTE to customers and group by segment.',
        explanation: 'Aggregating to one row per customer first means each customer counts once in the segment average, however many transactions they have.',
      },
      {
        id: 'sql-9-p3', type: 'sql', concept: 'cte',
        prompt: '**Product:** in a CTE, count `session_start` events per user. Then return each `acquisition_channel` and the **average sessions per user** (among users with at least one session), rounded to 2 decimals.',
        solution: "WITH sess AS (SELECT user_id, COUNT(*) AS n FROM events WHERE event_name = 'session_start' GROUP BY user_id) SELECT u.acquisition_channel, ROUND(AVG(s.n), 2) FROM sess s JOIN users u ON s.user_id = u.user_id GROUP BY u.acquisition_channel",
        explanation: 'Referral users are the most engaged, a classic finding in growth analytics.',
      },
    ],
    quiz: [
      {
        id: 'sql-9-q1', type: 'mcq', concept: 'cte',
        prompt: 'How long does a CTE exist?',
        choices: ['Until you drop it', 'For the rest of your session', 'Only for the single statement it is attached to', 'Until the database restarts'],
        answer: 2,
        explanation: 'A CTE is part of one statement. To keep a result, you would create a view or table.',
      },
      {
        id: 'sql-9-q2', type: 'sql', concept: 'cte',
        prompt: 'In a CTE, compute each provider\'s **total charges** (sum of `total_charge`). Then return each provider `specialty` and the **average provider total** for that specialty, rounded to 2 decimals.',
        solution: 'WITH pt AS (SELECT provider_id, SUM(total_charge) AS total FROM encounters GROUP BY provider_id) SELECT p.specialty, ROUND(AVG(pt.total), 2) FROM pt JOIN providers p ON pt.provider_id = p.provider_id GROUP BY p.specialty',
        explanation: 'Step 1: one row per provider. Step 2: average those rows per specialty. "Average of totals" is different from the average charge per encounter.',
      },
      {
        id: 'sql-9-q3', type: 'sql', concept: 'cte-join',
        prompt: '**Product conversion by device:** build a CTE of users who have a subscription. Return `device`, the number of users, the number of paying users, and the conversion rate (paying ÷ users, as a decimal), in that order.',
        solution: 'WITH paid AS (SELECT DISTINCT user_id FROM subscriptions) SELECT u.device, COUNT(*), COUNT(p.user_id), COUNT(p.user_id) * 1.0 / COUNT(*) FROM users u LEFT JOIN paid p ON u.user_id = p.user_id GROUP BY u.device',
        hint: 'LEFT JOIN users to the CTE; `COUNT(p.user_id)` counts only matches. Multiply by 1.0 to avoid integer division.',
        explanation: 'LEFT JOIN keeps non-paying users so the denominator is right. Web converts best, which might shape where the product team invests.',
      },
      {
        id: 'sql-9-q4', type: 'mcq', concept: 'cte-syntax',
        prompt: 'Which skeleton for two CTEs is valid?',
        choices: [
          'WITH a AS (…) WITH b AS (…) SELECT …',
          'WITH a AS (…), b AS (…) SELECT …',
          'WITH a AS (…), b AS (…), SELECT …',
          'WITH (a AS …, b AS …) SELECT …',
        ],
        answer: 1,
        explanation: 'One WITH, CTEs separated by commas, and no comma before the main SELECT.',
      },
      {
        id: 'sql-9-q5', type: 'sql', concept: 'cte',
        prompt: '**Finance:** in a CTE, sum each customer\'s account `balance`s. Then count customers whose total balance is **above 25,000**, by `segment`. Return segment and the count.',
        solution: 'WITH bal AS (SELECT customer_id, SUM(balance) AS total_balance FROM accounts GROUP BY customer_id) SELECT c.segment, COUNT(*) FROM bal b JOIN customers c ON b.customer_id = c.customer_id WHERE b.total_balance > 25000 GROUP BY c.segment',
        explanation: 'Sum to the customer level first, then filter and count. Only Affluent and Private customers clear the bar.',
      },
      {
        id: 'sql-9-q6', type: 'multi', concept: 'cte-vs-subquery',
        prompt: 'Which statements about CTEs vs subqueries are true? (Select all that apply.)',
        choices: [
          'A CTE can be referenced more than once in the main query',
          'CTEs are always much faster than subqueries',
          'A later CTE can use an earlier CTE',
          'You can debug a CTE step by selecting from it directly',
        ],
        answers: [0, 2, 3],
        explanation: 'Performance is usually the same because the optimizer treats them similarly. The real wins are readability, reuse and debuggability.',
      },
      {
        id: 'sql-9-q7', type: 'sql', concept: 'cte-chain',
        prompt: 'Using two CTEs, (1) count encounters per month (`strftime(\'%Y-%m\', encounter_date)`), and (2) compute the average monthly count. Return the `month` and its count for months **above the average**, sorted by month.',
        solution: "WITH monthly AS (SELECT strftime('%Y-%m', encounter_date) AS month, COUNT(*) AS n FROM encounters GROUP BY month), avg_m AS (SELECT AVG(n) AS avg_n FROM monthly) SELECT month, n FROM monthly, avg_m WHERE n > avg_n ORDER BY month",
        orderMatters: true,
        hint: 'The second CTE selects `AVG(n)` FROM the first. Then put both CTEs in FROM (a one-row CTE can be listed with a comma) or use a scalar subquery.',
        explanation: 'Chaining: the second CTE reads from the first. You can also write `WHERE n > (SELECT AVG(n) FROM monthly)`.',
      },
    ],
    takeaways: [
      'WITH name AS (…) creates a named step that lasts for one statement.',
      'One WITH, commas between CTEs; later CTEs can use earlier ones.',
      'Build one-row-per-key CTEs and LEFT JOIN them to avoid fan-out.',
      'CTEs mainly win on readability and debugging, not speed.',
    ],
    tips: ['In interviews, write the CTE names first as comments ("-- step 1: per patient counts") before filling in SQL. It shows structure and buys thinking time.'],
    reflection: 'Rewrite the "average inpatient stays per patient" subquery from lesson 8 as a CTE and explain, out loud, why the CTE version is easier to read.',
  },
  // ------------------------------------------------------------------
  {
    id: 'sql-10',
    title: 'Working with dates',
    minutes: 55,
    objectives: [
      'Extract parts of a date with strftime',
      'Truncate dates to month and week for trend reports',
      'Add and subtract time with date modifiers',
      'Compute the difference between two dates with julianday',
      'Translate date logic to PostgreSQL, SQL Server, BigQuery and Snowflake',
    ],
    body: `
## Dates are the backbone of reporting

"Monthly encounters", "days to convert", "revenue by quarter": almost every analyst report groups or filters by time. SQLite stores our dates as ISO text (\`'2025-03-14'\`, \`'2025-03-14 10:22:00'\`) and gives you a few functions to work with them.

## strftime: format or extract

\`strftime(format, date)\` returns text:

| Format | Returns | Example for 2025-03-14 |
|---|---|---|
| \`%Y\` | year | \`'2025'\` |
| \`%m\` | month (01-12) | \`'03'\` |
| \`%d\` | day of month | \`'14'\` |
| \`%Y-%m\` | year-month | \`'2025-03'\` |
| \`%w\` | weekday, 0 = Sunday | \`'5'\` |
| \`%H\` | hour (00-23) | |

\`\`\`sql
-- encounters per month (a trend line)
SELECT strftime('%Y-%m', encounter_date) AS month, COUNT(*) AS encounters
FROM encounters
GROUP BY month
ORDER BY month;
\`\`\`

The results are **text**. To do math, cast them: \`CAST(strftime('%m', txn_date) AS INTEGER)\`. Quarter is then \`(month + 2) / 3\` with integer division.

## date(): truncate and shift

\`date(value, modifier, …)\` returns a \`'YYYY-MM-DD'\` string after applying modifiers in order:

\`\`\`sql
date('2025-05-14', 'start of month')      -- '2025-05-01'
date('2025-05-14', 'start of year')       -- '2025-01-01'
date('2025-05-14', '+7 days')             -- '2025-05-21'
date('2025-05-14', '-1 month')            -- '2025-04-14'
date('2025-05-14', '-6 days', 'weekday 1')-- '2025-05-12' (Monday that starts the week)
date('now')                               -- today
\`\`\`

Modifiers can be built from columns: \`date(encounter_date, '+' || length_of_stay || ' days')\` gives a discharge date.

> **Watch out:** \`date('2025-01-31', '+1 month')\` is \`'2025-03-03'\` (Feb 31 rolls over). Month math on day 29-31 is risky in every database.

## julianday: differences in days

\`julianday()\` turns a date into a (fractional) day number, so subtracting gives days between:

\`\`\`sql
-- how long canceled subscriptions lasted
SELECT plan, AVG(julianday(end_date) - julianday(start_date)) AS avg_days
FROM subscriptions
WHERE status = 'canceled'
GROUP BY plan;
\`\`\`

With timestamps the result has decimals (0.5 = 12 hours). Wrap in \`CAST(… AS INTEGER)\` or \`ROUND\` as needed.

## Same ideas, other dialects

Every database does dates differently. This table is worth bookmarking:

| Task | SQLite | PostgreSQL | SQL Server | BigQuery | Snowflake |
|---|---|---|---|---|---|
| Truncate to month | \`date(d,'start of month')\` | \`DATE_TRUNC('month', d)\` | \`DATETRUNC(month, d)\` (2022+) or \`DATEFROMPARTS(YEAR(d),MONTH(d),1)\` | \`DATE_TRUNC(d, MONTH)\` | \`DATE_TRUNC('month', d)\` |
| Extract year | \`strftime('%Y', d)\` | \`EXTRACT(YEAR FROM d)\` | \`YEAR(d)\` / \`DATEPART(year, d)\` | \`EXTRACT(YEAR FROM d)\` | \`YEAR(d)\` / \`EXTRACT\` |
| Add 7 days | \`date(d,'+7 days')\` | \`d + INTERVAL '7 days'\` | \`DATEADD(day, 7, d)\` | \`DATE_ADD(d, INTERVAL 7 DAY)\` | \`DATEADD(day, 7, d)\` |
| Days between | \`julianday(b) - julianday(a)\` | \`b - a\` (dates) | \`DATEDIFF(day, a, b)\` | \`DATE_DIFF(b, a, DAY)\` | \`DATEDIFF(day, a, b)\` |
| Today | \`date('now')\` | \`CURRENT_DATE\` | \`CAST(GETDATE() AS date)\` | \`CURRENT_DATE()\` | \`CURRENT_DATE\` |

Notice the argument order flips: SQL Server/Snowflake \`DATEDIFF(day, start, end)\` vs BigQuery \`DATE_DIFF(end, start, DAY)\`. Look it up every time; nobody memorizes all of them.

## Filtering date ranges

Remember from lesson 2: use \`>= start AND < next_start\`. Wrapping the column in a function (\`WHERE strftime('%Y', encounter_date) = '2025'\`) works, but on big tables it can stop the database from using an index. A range on the raw column is faster:

\`\`\`sql
WHERE encounter_date >= '2025-01-01' AND encounter_date < '2026-01-01'
\`\`\`

> **Tip:** Interview pattern: "monthly X" → group by a truncated date, and **sort by it**. "Time to Y" → difference between two dates, usually with a self-join or a join to the event that starts the clock.
`,
    resources: [
      { title: 'SQLite docs: Date and time functions', url: 'https://www.sqlite.org/lang_datefunc.html', kind: 'docs' },
      yt('SQL date functions DATE_TRUNC DATEDIFF EXTRACT tutorial', 'SQL date functions (DATE_TRUNC, DATEDIFF, EXTRACT)'),
      yt('SQLite strftime julianday date functions', 'SQLite strftime and julianday'),
    ],
    practice: [
      {
        id: 'sql-10-p1', type: 'sql', concept: 'date-trunc',
        prompt: 'Count encounters **per month in 2025**. Return the month as `\'YYYY-MM\'` and the count, **sorted by month**.',
        starter: "SELECT strftime('%Y-%m', encounter_date) AS month, COUNT(*)\nFROM encounters\nWHERE \nGROUP BY month\nORDER BY month\n",
        solution: "SELECT strftime('%Y-%m', encounter_date) AS month, COUNT(*) FROM encounters WHERE encounter_date >= '2025-01-01' AND encounter_date < '2026-01-01' GROUP BY month ORDER BY month",
        orderMatters: true,
        hint: "Filter with `encounter_date >= '2025-01-01' AND encounter_date < '2026-01-01'`.",
        explanation: 'Truncate to month, group, and sort. This is the shape of nearly every trend chart.',
      },
      {
        id: 'sql-10-p2', type: 'sql', concept: 'date-diff',
        prompt: '**Product:** for **canceled** subscriptions, what is the average subscription length in days, by `plan`? Return plan and the average rounded to 2 decimals.',
        solution: "SELECT plan, ROUND(AVG(julianday(end_date) - julianday(start_date)), 2) FROM subscriptions WHERE status = 'canceled' GROUP BY plan",
        hint: '`julianday(end_date) - julianday(start_date)` gives days.',
        explanation: 'Subscription lifetime is an input to customer lifetime value (LTV).',
      },
      {
        id: 'sql-10-p3', type: 'sql', concept: 'date-parts',
        prompt: '**Product:** count users by **signup weekday** number (`strftime(\'%w\', signup_date)`, 0 = Sunday). Return the weekday number and the count, **sorted by weekday number**.',
        solution: "SELECT strftime('%w', signup_date) AS dow, COUNT(*) FROM users GROUP BY dow ORDER BY dow",
        orderMatters: true,
        explanation: "Signups are spread evenly across the week. In real data you'd often see weekday/weekend patterns.",
      },
      {
        id: 'sql-10-p4', type: 'sql', concept: 'date-add',
        prompt: '**Product activation:** how many users had at least one `session_start` event within their **first 7 days**, i.e. on a date between `signup_date` and `signup_date + 6 days` inclusive? Return one number.',
        solution: "SELECT COUNT(DISTINCT u.user_id) FROM users u JOIN events e ON e.user_id = u.user_id WHERE e.event_name = 'session_start' AND date(e.event_time) <= date(u.signup_date, '+6 days')",
        hint: "Compare `date(e.event_time)` (drops the time part) to `date(u.signup_date, '+6 days')`, and use COUNT(DISTINCT …).",
        explanation: 'Events can\'t happen before signup here, so only the upper bound is needed. "Active in first week" is a common activation metric.',
      },
    ],
    quiz: [
      {
        id: 'sql-10-q1', type: 'sql', concept: 'date-parts',
        prompt: '**Finance:** total **spending** (negative `amount`s) per **quarter of 2025**. Return the quarter number (1-4) and the summed amount rounded to 2 decimals (it will be negative), **sorted by quarter**.',
        solution: "SELECT (CAST(strftime('%m', txn_date) AS INTEGER) + 2) / 3 AS quarter, ROUND(SUM(amount), 2) FROM transactions WHERE amount < 0 AND txn_date >= '2025-01-01' AND txn_date < '2026-01-01' GROUP BY quarter ORDER BY quarter",
        orderMatters: true,
        hint: "Quarter = `(CAST(strftime('%m', txn_date) AS INTEGER) + 2) / 3`.",
        explanation: 'Integer division turns months 1-3 into 1, 4-6 into 2, and so on.',
      },
      {
        id: 'sql-10-q2', type: 'mcq', concept: 'date-dialects',
        prompt: 'Your Chicago hospital uses **PostgreSQL**. What replaces SQLite\'s `date(encounter_date, \'start of month\')`?',
        choices: ["DATE_TRUNC('month', encounter_date)", "strftime('%m', encounter_date)", 'MONTH(encounter_date)', "DATEADD(month, 1, encounter_date)"],
        answer: 0,
        explanation: "PostgreSQL (and Snowflake) use DATE_TRUNC('month', d). MONTH() only returns the month number and loses the year.",
      },
      {
        id: 'sql-10-q3', type: 'sql', concept: 'date-add',
        prompt: 'For **Inpatient** encounters in **December 2025** with `length_of_stay` of **8 or more**, return `encounter_id`, `encounter_date` and the **discharge date** (encounter_date plus length_of_stay days), in that order.',
        solution: "SELECT encounter_id, encounter_date, date(encounter_date, '+' || length_of_stay || ' days') FROM encounters WHERE encounter_type = 'Inpatient' AND length_of_stay >= 8 AND encounter_date >= '2025-12-01' AND encounter_date < '2026-01-01'",
        hint: "Build the modifier from the column: `'+' || length_of_stay || ' days'`.",
        explanation: 'Some of these discharges fall in January 2026. Date math handles month and year rollovers for you.',
      },
      {
        id: 'sql-10-q4', type: 'numeric', concept: 'date-diff',
        prompt: "What does `julianday('2025-03-01') - julianday('2025-02-01')` return?",
        answer: 28,
        explanation: 'February 2025 has 28 days.',
      },
      {
        id: 'sql-10-q5', type: 'sql', concept: 'date-trunc',
        prompt: '**Product MRR build:** for subscriptions that **started in 2025**, return the start month (`\'YYYY-MM\'`), the number of new subscriptions, and the sum of their `monthly_price`, **sorted by month**.',
        solution: "SELECT strftime('%Y-%m', start_date) AS month, COUNT(*), SUM(monthly_price) FROM subscriptions WHERE start_date >= '2025-01-01' AND start_date < '2026-01-01' GROUP BY month ORDER BY month",
        orderMatters: true,
        explanation: 'New MRR by month is one of the core metrics for any subscription product.',
      },
      {
        id: 'sql-10-q6', type: 'mcq', concept: 'date-dialects',
        prompt: 'In **SQL Server**, which expression gives the number of days from `start_date` to `end_date`?',
        choices: ['DATEDIFF(day, start_date, end_date)', 'DATEDIFF(end_date, start_date)', 'DATE_DIFF(end_date, start_date, DAY)', 'end_date - start_date'],
        answer: 0,
        explanation: 'SQL Server (and Snowflake): DATEDIFF(unit, start, end). BigQuery flips it: DATE_DIFF(end, start, DAY). MySQL: DATEDIFF(end, start).',
      },
      {
        id: 'sql-10-q7', type: 'sql', concept: 'date-diff',
        prompt: '**Time to convert:** join `subscriptions` to `users` and return each `acquisition_channel` with the **average days from signup_date to subscription start_date**, rounded to 2 decimals.',
        solution: 'SELECT u.acquisition_channel, ROUND(AVG(julianday(s.start_date) - julianday(u.signup_date)), 2) FROM subscriptions s JOIN users u ON s.user_id = u.user_id GROUP BY u.acquisition_channel',
        explanation: 'Time-to-convert by channel helps marketing decide how long to nurture each kind of signup.',
      },
    ],
    takeaways: [
      "strftime('%Y-%m', d) truncates to month in SQLite; DATE_TRUNC does it elsewhere.",
      "date(d, '+N days' / 'start of month' / …) shifts and truncates dates.",
      'julianday(b) - julianday(a) = days between; other dialects use DATEDIFF / DATE_DIFF.',
      'Filter date ranges with >= start AND < next start on the raw column.',
    ],
    tips: [
      'Keep the dialect table handy. In an interview it is fine to say "in Postgres I\'d use DATE_TRUNC here", which shows you know the concept travels.',
      'Always sort time series by the date column. Unsorted monthly output is a red flag in a take-home.',
    ],
    reflection: 'Explain how you would compute "average days from signup to first paid subscription" in SQLite and in SQL Server.',
  },
  // ------------------------------------------------------------------
  {
    id: 'sql-11',
    title: 'String functions and cleaning text',
    minutes: 50,
    objectives: [
      'Standardize text with UPPER, LOWER and TRIM',
      'Slice and search text with SUBSTR, INSTR, LENGTH and REPLACE',
      'Combine text with || and convert types with CAST',
      'Handle missing values with COALESCE and NULLIF',
    ],
    body: `
## Real data is messy

Typed by humans, exported from five systems: \`'Chicago'\`, \`'  chicago'\`, \`'CHICAGO '\` are three different values to SQL. Cleaning text is a daily analyst task, especially in healthcare and finance data.

## The core functions

| Function | Does | Example → result |
|---|---|---|
| \`UPPER(s)\` / \`LOWER(s)\` | change case | \`UPPER('austin')\` → \`'AUSTIN'\` |
| \`TRIM(s)\` (\`LTRIM\`, \`RTRIM\`) | remove leading/trailing spaces | \`TRIM('  LA ')\` → \`'LA'\` |
| \`LENGTH(s)\` | number of characters | \`LENGTH('I10')\` → \`3\` |
| \`SUBSTR(s, start, len)\` | slice (1-based) | \`SUBSTR('E11.9', 1, 3)\` → \`'E11'\` |
| \`INSTR(s, find)\` | position of \`find\` (0 if absent) | \`INSTR('Maria Lopez', ' ')\` → \`6\` |
| \`REPLACE(s, a, b)\` | replace all \`a\` with \`b\` | \`REPLACE('Taco Lab', ' ', '_')\` → \`'Taco_Lab'\` |
| \`a \\|\\| b\` | concatenate | \`last_name \\|\\| ', ' \\|\\| first_name\` |
| \`CAST(x AS type)\` | convert type | \`CAST('09' AS INTEGER)\` → \`9\` |

## Cleaning before grouping

\`\`\`sql
WITH raw(city) AS (
  VALUES ('Chicago'), ('  chicago'), ('CHICAGO '), ('Austin'), ('austin ')
)
SELECT UPPER(TRIM(city)) AS city_clean, COUNT(*)
FROM raw
GROUP BY city_clean;
\`\`\`

\`VALUES\` inside a CTE makes a tiny inline table, which is handy for testing a cleaning rule before you run it on real data.

## Splitting text

Split a full name at the first space:

\`\`\`sql
SELECT full_name,
       SUBSTR(full_name, 1, INSTR(full_name, ' ') - 1) AS first_name,
       SUBSTR(full_name, INSTR(full_name, ' ') + 1)    AS last_name
FROM customers;
\`\`\`

Leaving out the length in \`SUBSTR\` means "to the end".

ICD-10 diagnosis codes have structure, too: the first 3 characters are the **category** (\`E11.9\` → \`E11\`, diabetes) and the first letter is the **chapter**.

## Pattern matching with LIKE (recap)

\`%\` = any characters, \`_\` = exactly one. In SQLite, LIKE is **case-insensitive** for ASCII letters, while \`=\` is case-sensitive. In PostgreSQL, LIKE is case-sensitive; use \`ILIKE\` there.

## CAST, COALESCE, NULLIF

\`\`\`sql
-- hour of day from a timestamp string, as a number
CAST(SUBSTR(event_time, 12, 2) AS INTEGER)

-- replace NULL with a label
COALESCE(insurance_type, 'Unknown')

-- NULLIF(a, b) returns NULL when a = b: the classic "avoid divide by zero"
SUM(paid_amount) / NULLIF(SUM(total_charge), 0)
\`\`\`

## Dialect differences

| Task | SQLite | PostgreSQL | SQL Server | BigQuery / Snowflake |
|---|---|---|---|---|
| Concatenate | \`a \\|\\| b\` | \`a \\|\\| b\` or \`CONCAT(a, b)\` | \`a + b\` or \`CONCAT(a, b)\` | \`CONCAT(a, b)\` (Snowflake also \`\\|\\|\`) |
| Substring | \`SUBSTR\` | \`SUBSTRING\` / \`SUBSTR\` | \`SUBSTRING(s, start, len)\` | \`SUBSTR\` |
| Left n chars | \`SUBSTR(s, 1, n)\` | \`LEFT(s, n)\` | \`LEFT(s, n)\` | \`LEFT(s, n)\` |
| Find position | \`INSTR(s, x)\` | \`POSITION(x IN s)\` / \`STRPOS\` | \`CHARINDEX(x, s)\` | \`STRPOS\` / \`POSITION\` |
| Length | \`LENGTH\` | \`LENGTH\` | \`LEN\` (ignores trailing spaces) | \`LENGTH\` |

Watch the **argument order**: \`INSTR(s, x)\` but \`CHARINDEX(x, s)\`. And \`CONCAT\` treats NULL as empty in most engines, while \`||\` returns NULL if either side is NULL.

> **Tip:** Interview pattern: "Clean this column, then aggregate" → put the cleaning expression in a CTE (or repeat it in GROUP BY) so the grouping uses the cleaned value.
`,
    resources: [
      { title: 'SQLite docs: Core functions (string functions)', url: 'https://www.sqlite.org/lang_corefunc.html', kind: 'docs' },
      yt('SQL string functions SUBSTRING TRIM REPLACE CONCAT tutorial', 'SQL string functions'),
      yt('SQL data cleaning text TRIM UPPER COALESCE', 'Cleaning data with SQL'),
    ],
    practice: [
      {
        id: 'sql-11-p1', type: 'sql', concept: 'clean-text',
        prompt: 'Clean this messy list of cities, then count them. Return the **trimmed, uppercased** city and its count.\n\n```sql\nWITH raw(city) AS (VALUES (\'Chicago\'), (\'  chicago\'), (\'CHICAGO \'), (\'Austin\'), (\'austin \'), (\'Los Angeles\'), (\'los angeles\'), (\'LA\'))\n```',
        starter: "WITH raw(city) AS (VALUES ('Chicago'), ('  chicago'), ('CHICAGO '), ('Austin'), ('austin '), ('Los Angeles'), ('los angeles'), ('LA'))\nSELECT \nFROM raw\n",
        solution: "WITH raw(city) AS (VALUES ('Chicago'), ('  chicago'), ('CHICAGO '), ('Austin'), ('austin '), ('Los Angeles'), ('los angeles'), ('LA')) SELECT UPPER(TRIM(city)), COUNT(*) FROM raw GROUP BY UPPER(TRIM(city))",
        hint: 'GROUP BY the same `UPPER(TRIM(city))` expression you select.',
        explanation: "TRIM and UPPER merge the variants. Notice 'LA' still isn't merged with 'LOS ANGELES': abbreviations need a mapping (CASE WHEN or a lookup table).",
      },
      {
        id: 'sql-11-p2', type: 'sql', concept: 'concat',
        prompt: "Return `patient_id` and a display label in the form `'Last, First'` (e.g. `'Chen, Hannah'`) for patients in **Evanston**.",
        solution: "SELECT patient_id, last_name || ', ' || first_name FROM patients WHERE city = 'Evanston'",
        hint: "`last_name || ', ' || first_name`",
        explanation: '`||` glues strings together. In SQL Server you would write `last_name + \', \' + first_name` or CONCAT.',
      },
      {
        id: 'sql-11-p3', type: 'sql', concept: 'split-text',
        prompt: "**Finance:** split `full_name` for **Private**-segment customers. Return `customer_id`, first name and last name (split at the first space), in that order.",
        solution: "SELECT customer_id, SUBSTR(full_name, 1, INSTR(full_name, ' ') - 1), SUBSTR(full_name, INSTR(full_name, ' ') + 1) FROM customers WHERE segment = 'Private'",
        hint: "First name: `SUBSTR(full_name, 1, INSTR(full_name, ' ') - 1)`. Last name: start right after the space.",
        explanation: 'INSTR finds the space; SUBSTR takes the pieces before and after it.',
      },
      {
        id: 'sql-11-p4', type: 'sql', concept: 'substr',
        prompt: 'ICD-10 codes start with a **chapter letter** (I = circulatory, J = respiratory, …). Count encounters by the **first character** of `diagnosis_code`. Return the letter and the count.',
        solution: 'SELECT SUBSTR(diagnosis_code, 1, 1), COUNT(*) FROM encounters GROUP BY SUBSTR(diagnosis_code, 1, 1)',
        explanation: 'Rolling detailed codes up to a higher level is common in healthcare analytics.',
      },
    ],
    quiz: [
      {
        id: 'sql-11-q1', type: 'sql', concept: 'replace',
        prompt: "Build a system code for each distinct **Dining** merchant: the merchant name in **uppercase** with spaces replaced by underscores (e.g. `'TACO_LAB'`). Return just that one column, one row per merchant.",
        solution: "SELECT DISTINCT UPPER(REPLACE(merchant, ' ', '_')) FROM transactions WHERE category = 'Dining'",
        explanation: 'Functions nest: REPLACE first, then UPPER (either order works here). DISTINCT gives one row per merchant.',
      },
      {
        id: 'sql-11-q2', type: 'mcq', concept: 'nullif',
        prompt: 'Why write `SUM(paid_amount) / NULLIF(SUM(total_charge), 0)`?',
        choices: ['To round the result', 'To turn a zero denominator into NULL so the query does not error or return a misleading value', 'To ignore NULL paid amounts', 'To convert text to numbers'],
        answer: 1,
        explanation: 'NULLIF(x, 0) returns NULL when x is 0, and dividing by NULL gives NULL instead of an error (SQL Server and Postgres raise errors on divide by zero).',
      },
      {
        id: 'sql-11-q3', type: 'sql', concept: 'cast',
        prompt: '**Product:** count `session_start` events by **hour of day**. Get the hour with `CAST(SUBSTR(event_time, 12, 2) AS INTEGER)`. Return the hour and the count, **sorted by hour**.',
        solution: "SELECT CAST(SUBSTR(event_time, 12, 2) AS INTEGER) AS hr, COUNT(*) FROM events WHERE event_name = 'session_start' GROUP BY hr ORDER BY hr",
        orderMatters: true,
        hint: "Characters 12-13 of 'YYYY-MM-DD HH:MM:SS' are the hour.",
        explanation: "CAST makes the hour a number, so it sorts 9, 10, 11 rather than as text. `strftime('%H', event_time)` would also work.",
      },
      {
        id: 'sql-11-q4', type: 'mcq', concept: 'string-dialects',
        prompt: "In **SQL Server**, which finds the position of a space in `full_name`?",
        choices: ["INSTR(full_name, ' ')", "CHARINDEX(' ', full_name)", "POSITION(full_name, ' ')", "FIND(' ', full_name)"],
        answer: 1,
        explanation: 'SQL Server uses CHARINDEX(search, string), with the argument order reversed from SQLite\'s INSTR(string, search).',
      },
      {
        id: 'sql-11-q5', type: 'sql', concept: 'split-text',
        prompt: '**Finance:** extract each customer\'s **last name** (everything after the first space in `full_name`) and return the last names shared by **at least 25** customers, with the count.',
        solution: "SELECT SUBSTR(full_name, INSTR(full_name, ' ') + 1) AS last_name, COUNT(*) FROM customers GROUP BY last_name HAVING COUNT(*) >= 25",
        explanation: 'Extract, group by the extracted value, and filter groups with HAVING.',
      },
      {
        id: 'sql-11-q6', type: 'multi', concept: 'clean-text',
        prompt: "Which expressions turn `'  ABC '` into `'abc'`? (Select all that apply.)",
        choices: ["LOWER(TRIM('  ABC '))", "TRIM(LOWER('  ABC '))", "LOWER('  ABC ')", "REPLACE(LOWER('  ABC '), ' ', '')"],
        answers: [0, 1, 3],
        explanation: "Order doesn't matter between LOWER and TRIM. LOWER alone keeps the spaces. Removing all spaces with REPLACE works here, but would also remove inner spaces (e.g. in 'Los Angeles').",
      },
      {
        id: 'sql-11-q7', type: 'numeric', concept: 'length',
        prompt: "What does `LENGTH(TRIM('  Chicago  '))` return?",
        answer: 7,
        explanation: "TRIM removes the outer spaces, leaving 'Chicago' (7 characters).",
      },
    ],
    takeaways: [
      'UPPER/LOWER + TRIM standardize text before grouping or joining.',
      'SUBSTR + INSTR slice text at a delimiter; || concatenates.',
      'CAST converts text to numbers so math and sorting behave.',
      'COALESCE fills NULLs; NULLIF(x, 0) prevents divide-by-zero.',
    ],
    tips: ['Before joining two tables on a text key (names, emails, codes), check both sides with UPPER(TRIM(…)). Mismatched case and spaces are the most common reason a join "loses" rows.'],
    reflection: 'You receive a patient file where city names are inconsistent. Describe, with SQL functions, how you would clean them before counting patients by city.',
  },
  // ------------------------------------------------------------------
  {
    id: 'sql-12',
    title: 'UNION and set operations',
    minutes: 40,
    objectives: [
      'Stack query results with UNION and UNION ALL',
      'Choose between UNION and UNION ALL',
      'Find overlaps and differences with INTERSECT and EXCEPT',
      'Build a summary report with a total row',
    ],
    body: `
## JOINs go sideways, UNIONs go down

A JOIN adds **columns** from another table. A set operation stacks **rows** from two queries:

\`\`\`sql
SELECT city FROM patients
UNION
SELECT city FROM providers;
\`\`\`

Rules:

- both queries must return the **same number of columns**, with compatible types
- columns are matched **by position**, not by name
- the output column names come from the **first** query
- \`ORDER BY\` goes once, at the very end, and applies to the combined result

## UNION vs UNION ALL

| | Removes duplicates? | Speed |
|---|---|---|
| \`UNION\` | yes | slower (has to de-duplicate) |
| \`UNION ALL\` | no, keeps every row | faster |

Use **UNION ALL** when you are stacking things that are different by design (e.g. rows from different sources) or when duplicates are meaningful. Use **UNION** when you want a distinct list.

## Building a report with UNION ALL

\`\`\`sql
SELECT COALESCE(insurance_type, 'Unknown') AS insurance, COUNT(*) AS patients
FROM patients
GROUP BY insurance
UNION ALL
SELECT 'Total', COUNT(*)
FROM patients;
\`\`\`

The second query adds a **Total** row underneath the breakdown, just like a spreadsheet. Another common use is a "metrics table" that stacks several KPIs:

\`\`\`sql
SELECT 'Encounters' AS metric, COUNT(*) AS value FROM encounters
UNION ALL
SELECT 'Transactions', COUNT(*) FROM transactions
UNION ALL
SELECT 'Active subscriptions', COUNT(*) FROM subscriptions WHERE status = 'active';
\`\`\`

## INTERSECT and EXCEPT

\`\`\`sql
-- users who BOTH shared a project AND upgraded
SELECT user_id FROM events WHERE event_name = 'share_project'
INTERSECT
SELECT user_id FROM events WHERE event_name = 'upgrade';

-- customers with a Checking account but NO Savings account
SELECT customer_id FROM accounts WHERE account_type = 'Checking'
EXCEPT
SELECT customer_id FROM accounts WHERE account_type = 'Savings';
\`\`\`

Both return **distinct** rows. EXCEPT is another way to write an anti-join, but it can only return the compared columns. To get extra columns (name, city…), use NOT EXISTS or join the result back.

> **Dialect note:** Oracle calls EXCEPT \`MINUS\`. BigQuery requires \`UNION DISTINCT\` or \`UNION ALL\` (plain UNION is an error), and likewise \`INTERSECT DISTINCT\` / \`EXCEPT DISTINCT\`. MySQL only added INTERSECT and EXCEPT in version 8.0.31.

> **Tip:** Interview pattern: if a prompt says "combine data from two tables with the same structure" (e.g. \`sales_2024\` and \`sales_2025\`), it wants UNION ALL. Say out loud why you chose ALL: duplicates are real rows.
`,
    resources: [
      yt('SQL UNION ALL total row report tutorial', 'Building reports with UNION ALL'),
      yt('SQL UNION vs UNION ALL INTERSECT EXCEPT tutorial', 'UNION, UNION ALL, INTERSECT, EXCEPT'),
      { title: 'SQLite docs: Compound SELECT statements', url: 'https://www.sqlite.org/lang_select.html#compound', kind: 'docs' },
    ],
    practice: [
      {
        id: 'sql-12-p1', type: 'sql', concept: 'union',
        prompt: 'Return the **distinct list of cities** where we have patients **or** providers. One column: `city`.',
        solution: 'SELECT city FROM patients UNION SELECT city FROM providers',
        hint: 'UNION removes duplicates for you.',
        explanation: 'UNION de-duplicates across both queries, so each city appears once.',
      },
      {
        id: 'sql-12-p2', type: 'sql', concept: 'union-all',
        prompt: "Build a mini data inventory: one row per table with a label and its row count. Return rows labelled `'encounters'`, `'transactions'` and `'events'` with their `COUNT(*)` (columns: label, count).",
        solution: "SELECT 'encounters', COUNT(*) FROM encounters UNION ALL SELECT 'transactions', COUNT(*) FROM transactions UNION ALL SELECT 'events', COUNT(*) FROM events",
        hint: "`SELECT 'encounters', COUNT(*) FROM encounters UNION ALL SELECT …`",
        explanation: 'UNION ALL stacks one-row summaries from three different tables into one result.',
      },
      {
        id: 'sql-12-p3', type: 'sql', concept: 'except',
        prompt: 'Return the `patient_id`s of patients who had an **Emergency** encounter but **never** an **Outpatient** encounter. Use `EXCEPT`.',
        solution: "SELECT patient_id FROM encounters WHERE encounter_type = 'Emergency' EXCEPT SELECT patient_id FROM encounters WHERE encounter_type = 'Outpatient'",
        explanation: 'These patients rely on the ER without regular outpatient care. In a real health system they could be targets for care-management outreach.',
      },
    ],
    quiz: [
      {
        id: 'sql-12-q1', type: 'mcq', concept: 'union-all',
        prompt: 'What is the difference between UNION and UNION ALL?',
        choices: ['UNION ALL removes duplicates; UNION keeps them', 'UNION removes duplicates; UNION ALL keeps every row', 'UNION joins columns; UNION ALL stacks rows', 'There is no difference'],
        answer: 1,
        explanation: 'UNION = distinct rows (extra work); UNION ALL = all rows (faster).',
      },
      {
        id: 'sql-12-q2', type: 'sql', concept: 'intersect',
        prompt: '**Product:** how many users have **both** a `share_project` event **and** an `upgrade` event? Use `INTERSECT` and return one number.',
        solution: "SELECT COUNT(*) FROM (SELECT user_id FROM events WHERE event_name = 'share_project' INTERSECT SELECT user_id FROM events WHERE event_name = 'upgrade')",
        hint: 'Wrap the INTERSECT in a subquery and COUNT(*) the result.',
        explanation: 'INTERSECT returns distinct user_ids present in both lists.',
      },
      {
        id: 'sql-12-q3', type: 'sql', concept: 'union-all',
        prompt: "Count patients by insurance type (NULL shown as `'Unknown'`), and add a final row labelled `'Total'` with the count of all patients. Return the label and the count.",
        solution: "SELECT COALESCE(insurance_type, 'Unknown'), COUNT(*) FROM patients GROUP BY COALESCE(insurance_type, 'Unknown') UNION ALL SELECT 'Total', COUNT(*) FROM patients",
        explanation: 'The breakdown plus a total row, stacked with UNION ALL: a report-ready table.',
      },
      {
        id: 'sql-12-q4', type: 'mcq', concept: 'set-rules',
        prompt: 'In `SELECT a, b FROM t1 UNION ALL SELECT x, y FROM t2`, how are columns matched?',
        choices: ['By name, so it fails because the names differ', 'By position: a with x, b with y', 'Alphabetically', 'By data type'],
        answer: 1,
        explanation: 'Set operations match columns by position. The result uses the first query\'s names (a, b).',
      },
      {
        id: 'sql-12-q5', type: 'numeric', concept: 'union',
        prompt: 'Query A returns 8 **distinct** user_ids. Query B returns 5 distinct user_ids, 2 of which are also in A. How many rows does `A UNION B` return?',
        answer: 11,
        explanation: 'UNION de-duplicates: 8 + 5 − 2 = 11. `A UNION ALL B` would return 13.',
      },
      {
        id: 'sql-12-q6', type: 'sql', concept: 'except',
        prompt: '**Product:** how many users **completed onboarding** but **never** had a `session_start` event? Use `EXCEPT` and return one number.',
        solution: "SELECT COUNT(*) FROM (SELECT user_id FROM events WHERE event_name = 'onboarding_complete' EXCEPT SELECT user_id FROM events WHERE event_name = 'session_start')",
        explanation: 'Users who finished onboarding but never came back: a key drop-off point in the activation funnel.',
      },
      {
        id: 'sql-12-q7', type: 'sql', concept: 'union-all',
        prompt: "Combine patients and bank customers into one count **by `state`**: stack the `state` column of `patients` and of `customers` with UNION ALL, then count rows per state. Return `state` and the count.",
        solution: 'SELECT state, COUNT(*) FROM (SELECT state FROM patients UNION ALL SELECT state FROM customers) GROUP BY state',
        hint: 'Put the UNION ALL in a subquery (or CTE), then GROUP BY state outside it.',
        explanation: 'UNION ALL keeps every person. Plain UNION would collapse everything to 3 distinct states and the counts would be wrong.',
      },
    ],
    takeaways: [
      'Set operations stack rows; columns must match in number and position.',
      'UNION de-duplicates; UNION ALL keeps every row and is faster.',
      'INTERSECT = in both; EXCEPT = in the first but not the second.',
      'UNION ALL + a total row is a quick way to build report tables.',
    ],
    tips: ['Default to UNION ALL and switch to UNION only when you truly need distinct rows. Accidental de-duplication silently undercounts.'],
    reflection: 'Explain when you would use UNION ALL vs UNION, and show how EXCEPT and NOT EXISTS can answer the same "never" question.',
  },
  // ------------------------------------------------------------------
  {
    id: 'sql-13',
    title: 'Self joins',
    minutes: 50,
    objectives: [
      'Join a table to itself using two aliases',
      'Find pairs of rows without duplicates or self-matches',
      'Compare a row to another row for the same entity (e.g. a later visit)',
      'Model hierarchies such as employee → manager',
    ],
    body: `
## Same table, two roles

A **self join** joins a table to itself. There's no special keyword: you list the table twice with **different aliases** and treat them as two copies.

\`\`\`sql
SELECT a.provider_id, b.provider_id, a.specialty, a.city
FROM providers AS a
JOIN providers AS b
  ON  a.specialty = b.specialty
  AND a.city      = b.city
  AND a.provider_id < b.provider_id;
\`\`\`

This finds **pairs of providers** with the same specialty in the same city (potential backup coverage).

## Why \`a.id < b.id\`?

Without it, every provider matches **itself**, and every pair appears **twice** (A-B and B-A):

| Condition | Self-matches? | Each pair appears |
|---|---|---|
| no id condition | yes | twice (+ self) |
| \`a.id <> b.id\` | no | twice |
| \`a.id < b.id\` | no | **once** |

For n matching rows, \`<>\` gives n × (n − 1) rows and \`<\` gives n × (n − 1) / 2.

## Comparing events for the same entity

The most useful self joins in healthcare compare a patient's encounters with each other. A **30-day readmission** check: Inpatient stays followed by another Inpatient admission within 30 days of discharge.

\`\`\`sql
SELECT a.patient_id, a.encounter_id AS first_stay, b.encounter_id AS readmission
FROM encounters AS a
JOIN encounters AS b
  ON  b.patient_id = a.patient_id
  AND a.encounter_type = 'Inpatient'
  AND b.encounter_type = 'Inpatient'
  AND b.encounter_date >  date(a.encounter_date, '+' || a.length_of_stay || ' days')
  AND b.encounter_date <= date(a.encounter_date, '+' || (a.length_of_stay + 30) || ' days');
\`\`\`

The same idea works in product ("did the user upgrade within 7 days of signup?") and finance ("two transactions on the same card within a minute", a fraud signal).

## Data quality: possible duplicates

\`\`\`sql
-- customers with the same name in the same city: duplicate records?
SELECT a.customer_id, b.customer_id, a.full_name, a.city
FROM customers AS a
JOIN customers AS b
  ON a.full_name = b.full_name AND a.city = b.city AND a.customer_id < b.customer_id;
\`\`\`

## Hierarchies: employee → manager

The textbook self join is an \`employees\` table where \`manager_id\` points to another row's \`employee_id\`:

\`\`\`sql
SELECT e.name AS employee, m.name AS manager
FROM employees AS e
LEFT JOIN employees AS m ON e.manager_id = m.employee_id;
\`\`\`

Use a **LEFT** join so the CEO (no manager, NULL \`manager_id\`) still appears.

> **Self join or window function?** "Compare each row to the *previous* row" (e.g. days since last visit) is easier with \`LAG()\`, which you'll learn in the window functions module. Self joins shine for **pairs** and "any other row within X days".

> **Tip:** Interview pattern: "Find employees who earn more than their manager" is a classic. Self join employees e to employees m on \`e.manager_id = m.employee_id\`, then \`WHERE e.salary > m.salary\`.
`,
    resources: [
      sqlbolt('select_queries_with_joins', 'Multi-table queries with JOINs (review)'),
      yt('SQL self join explained employee manager example', 'Self joins explained'),
      yt('SQL self join interview questions', 'Self join interview questions'),
    ],
    practice: [
      {
        id: 'sql-13-p1', type: 'sql', concept: 'self-join-pairs',
        prompt: 'Find **pairs of providers** with the **same specialty in the same city**. Return the lower `provider_id`, the higher `provider_id`, the `specialty` and the `city`, in that order. Each pair once.',
        starter: 'SELECT a.provider_id, b.provider_id, a.specialty, a.city\nFROM providers AS a\nJOIN providers AS b\n  ON \n',
        solution: 'SELECT a.provider_id, b.provider_id, a.specialty, a.city FROM providers a JOIN providers b ON a.specialty = b.specialty AND a.city = b.city AND a.provider_id < b.provider_id',
        hint: 'Match on specialty and city, and add `a.provider_id < b.provider_id`.',
        explanation: '`<` removes self-matches and mirror-image duplicates.',
      },
      {
        id: 'sql-13-p2', type: 'sql', concept: 'self-join-time',
        prompt: 'How many **Inpatient** encounters are followed by **any other encounter** for the same patient within **30 days after** the admission date (later date, at most `encounter_date + 30 days`)? Return one number.',
        solution: "SELECT COUNT(DISTINCT a.encounter_id) FROM encounters a JOIN encounters b ON a.patient_id = b.patient_id AND b.encounter_date > a.encounter_date AND b.encounter_date <= date(a.encounter_date, '+30 days') WHERE a.encounter_type = 'Inpatient'",
        hint: "Join encounters a to encounters b on patient_id, with `b.encounter_date > a.encounter_date AND b.encounter_date <= date(a.encounter_date, '+30 days')`. Count DISTINCT a.encounter_id.",
        explanation: 'COUNT(DISTINCT …) is needed because one stay can be followed by several visits, which would otherwise count it more than once.',
      },
      {
        id: 'sql-13-p3', type: 'sql', concept: 'self-join-hierarchy',
        prompt: "Using this inline table, return every employee's `name` and their **manager's name** (NULL for the person without a manager), in that order.\n\n```sql\nWITH staff(employee_id, name, title, manager_id) AS (VALUES\n  (1, 'Ana Ruiz', 'VP Analytics', NULL),\n  (2, 'Ben Okafor', 'Analytics Manager', 1),\n  (3, 'Chloe Park', 'Data Analyst', 2),\n  (4, 'Dev Shah', 'Data Analyst', 2),\n  (5, 'Elena Ross', 'BI Developer', 1))\n```",
        starter: "WITH staff(employee_id, name, title, manager_id) AS (VALUES\n  (1, 'Ana Ruiz', 'VP Analytics', NULL),\n  (2, 'Ben Okafor', 'Analytics Manager', 1),\n  (3, 'Chloe Park', 'Data Analyst', 2),\n  (4, 'Dev Shah', 'Data Analyst', 2),\n  (5, 'Elena Ross', 'BI Developer', 1))\nSELECT \nFROM staff AS e\n",
        solution: "WITH staff(employee_id, name, title, manager_id) AS (VALUES (1, 'Ana Ruiz', 'VP Analytics', NULL), (2, 'Ben Okafor', 'Analytics Manager', 1), (3, 'Chloe Park', 'Data Analyst', 2), (4, 'Dev Shah', 'Data Analyst', 2), (5, 'Elena Ross', 'BI Developer', 1)) SELECT e.name, m.name FROM staff e LEFT JOIN staff m ON e.manager_id = m.employee_id",
        hint: '`LEFT JOIN staff AS m ON e.manager_id = m.employee_id` keeps Ana, who has no manager.',
        explanation: 'The classic employee/manager self join. An INNER join would drop the VP.',
      },
    ],
    quiz: [
      {
        id: 'sql-13-q1', type: 'mcq', concept: 'self-join',
        prompt: 'Why are table aliases **required** in a self join?',
        choices: ['They make the query faster', 'Without them the database cannot tell which copy of the table a column belongs to', 'Self joins only work with LEFT JOIN', 'They are optional'],
        answer: 1,
        explanation: '`providers.city = providers.city` is ambiguous. Aliases (a, b) give each copy its own name.',
      },
      {
        id: 'sql-13-q2', type: 'sql', concept: 'self-join-time',
        prompt: '**Readmissions:** find Inpatient stays followed by **another Inpatient** admission for the same patient **after discharge and within 30 days of discharge** (discharge = `encounter_date + length_of_stay` days). Return the patient_id, the first stay\'s encounter_id and the readmission\'s encounter_id, in that order.',
        solution: "SELECT a.patient_id, a.encounter_id, b.encounter_id FROM encounters a JOIN encounters b ON a.patient_id = b.patient_id AND a.encounter_type = 'Inpatient' AND b.encounter_type = 'Inpatient' AND b.encounter_date > date(a.encounter_date, '+' || a.length_of_stay || ' days') AND b.encounter_date <= date(a.encounter_date, '+' || (a.length_of_stay + 30) || ' days')",
        hint: "Discharge date: `date(a.encounter_date, '+' || a.length_of_stay || ' days')`. The readmission must be after it and on or before discharge + 30 days.",
        explanation: 'This is how readmission metrics are built from raw encounter data. (The `readmitted_30d` flag in our table is a simulated label, so it won\'t match this exactly.)',
      },
      {
        id: 'sql-13-q3', type: 'numeric', concept: 'self-join-pairs',
        prompt: 'Four providers share the same specialty and city. A self join on specialty and city with `a.provider_id <> b.provider_id` returns how many rows for this group?',
        answer: 12,
        explanation: '4 × 3 = 12 ordered pairs (each pair twice). With `<` you would get 6.',
      },
      {
        id: 'sql-13-q4', type: 'sql', concept: 'self-join',
        prompt: '**Finance risk:** find customers whose **credit card debt exceeds their checking balance**. Self join `accounts` (one copy for Checking, one for Credit Card) on customer_id. Return `customer_id`, the checking balance and the credit card balance (as stored, negative), in that order. Debt = `-credit card balance`.',
        solution: "SELECT ck.customer_id, ck.balance, cc.balance FROM accounts ck JOIN accounts cc ON ck.customer_id = cc.customer_id WHERE ck.account_type = 'Checking' AND cc.account_type = 'Credit Card' AND -cc.balance > ck.balance",
        hint: "Alias one copy `ck` (Checking) and the other `cc` (Credit Card), then compare `-cc.balance > ck.balance`.",
        explanation: 'Each alias plays a role. This puts two rows of the same customer side by side so you can compare them.',
      },
      {
        id: 'sql-13-q5', type: 'sql', concept: 'data-quality',
        prompt: '**Data quality:** find pairs of customers with the **same `full_name` and the same `city`** (possible duplicate records). Return the lower customer_id, the higher customer_id, the name and the city, in that order. Each pair once.',
        solution: 'SELECT a.customer_id, b.customer_id, a.full_name, a.city FROM customers a JOIN customers b ON a.full_name = b.full_name AND a.city = b.city AND a.customer_id < b.customer_id',
        explanation: 'Self joins are a standard de-duplication check. In real life you would then compare other fields (join date, credit score) before merging records.',
      },
      {
        id: 'sql-13-q6', type: 'mcq', concept: 'self-join-hierarchy',
        prompt: 'In `employees e JOIN employees m ON e.manager_id = m.employee_id`, the CEO (NULL manager_id) is missing from the result. What fixes it?',
        choices: ['Use LEFT JOIN', 'Use e.manager_id < m.employee_id', 'Add DISTINCT', 'Use UNION'],
        answer: 0,
        explanation: 'A LEFT JOIN keeps every employee, with NULL manager columns when there is no match.',
      },
      {
        id: 'sql-13-q7', type: 'sql', concept: 'self-join-time',
        prompt: '**Frequent ER use:** find pairs of **Emergency** encounters for the same patient where the second visit is **1 to 7 days after** the first (use `julianday` difference BETWEEN 1 AND 7). Return patient_id, the first encounter_id and the second encounter_id, in that order.',
        solution: "SELECT a.patient_id, a.encounter_id, b.encounter_id FROM encounters a JOIN encounters b ON a.patient_id = b.patient_id AND a.encounter_type = 'Emergency' AND b.encounter_type = 'Emergency' AND julianday(b.encounter_date) - julianday(a.encounter_date) BETWEEN 1 AND 7",
        explanation: 'A repeat ER visit within a week can signal that a problem was not resolved. Requiring at least 1 day apart also stops a row from matching itself.',
      },
    ],
    takeaways: [
      'A self join lists the same table twice with different aliases.',
      'Use a.id < b.id to get each pair once and avoid self-matches.',
      'Self joins compare rows for the same entity: readmissions, repeat visits, duplicates.',
      'Hierarchies (employee → manager) need a LEFT self join to keep the top of the tree.',
    ],
    tips: ['Name your aliases after their role (ck/cc, first_stay/readmit, e/m) rather than a/b when the roles differ. It makes self joins much easier to read and explain.'],
    reflection: 'Explain how you would find 30-day readmissions from an encounters table using a self join, including how you would avoid matching a stay to itself.',
  },
];
