import type { Lesson } from '../../types';

const sqlbolt = (path: string, title: string) => ({ title: `SQLBolt: ${title}`, url: `https://sqlbolt.com/lesson/${path}`, kind: 'practice' as const, note: 'Interactive extra practice' });
const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });

export const sqlLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'sql-1',
    title: 'Databases, tables and SELECT',
    minutes: 40,
    objectives: ['Explain what a relational database, table, row and column are', 'Write SELECT … FROM queries', 'Choose specific columns instead of SELECT *', 'Use LIMIT to preview data'],
    body: `
## What is a relational database?

A **relational database** stores data in **tables**. Each table is like a spreadsheet with strict rules:

- every **row** is one record (one patient, one transaction, one event)
- every **column** has a name and a data type (INTEGER, REAL, TEXT…)
- a **primary key** column (like \`patient_id\`) uniquely identifies each row
- a **foreign key** column (like \`encounters.patient_id\`) points to a row in another table. That's the "relational" part.

**SQL** (Structured Query Language) is how you ask a database questions. Analysts mostly *read* data with SQL; we rarely change it.

## Your practice database

This platform runs a real SQL database (SQLite) **inside your browser**. It has three domains that match your target jobs:

- **Healthcare:** \`patients\`, \`providers\`, \`encounters\`
- **Finance:** \`customers\`, \`accounts\`, \`transactions\`
- **Product:** \`users\`, \`events\`, \`subscriptions\`

Open **Datasets** in the left menu to see every column. Keep it open in another tab while you practice.

## SELECT … FROM

\`\`\`sql
SELECT first_name, last_name, city
FROM patients;
\`\`\`

- \`SELECT\` lists the **columns** you want, separated by commas
- \`FROM\` names the **table**
- the semicolon ends the statement (optional for a single query)

\`SELECT *\` means "all columns". It's handy for exploring, but in real work list the columns you need. It's clearer, faster on big tables, and doesn't break when someone adds columns.

## LIMIT: look before you leap

Real tables can have billions of rows. Always preview first:

\`\`\`sql
SELECT *
FROM encounters
LIMIT 10;
\`\`\`

> **Dialect note:** \`LIMIT\` works in SQLite, PostgreSQL, MySQL, BigQuery and Snowflake. SQL Server uses \`SELECT TOP 10 …\` instead. About 90% of SQL is the same everywhere; we'll flag the differences as they come up.

## Style that interviewers like

- Keywords in UPPERCASE, names in lowercase
- One clause per line
- Meaningful names (later you'll write aliases)
`,
    resources: [
      sqlbolt('select_queries_introduction', 'SELECT queries 101'),
      yt('SQL SELECT statement tutorial for beginners', 'SQL SELECT for beginners'),
      { title: 'SQLite docs: SELECT', url: 'https://www.sqlite.org/lang_select.html', kind: 'docs' },
    ],
    practice: [
      {
        id: 'sql-1-p1', type: 'sql', concept: 'select',
        prompt: 'Preview the `providers` table: return **all columns** for the first **5** rows.',
        starter: 'SELECT \nFROM providers\n',
        solution: 'SELECT * FROM providers LIMIT 5', orderMatters: true,
        hint: 'Use SELECT * and LIMIT 5.',
        explanation: '`SELECT * FROM providers LIMIT 5;`. Previewing a table is the first thing you do with new data.',
      },
      {
        id: 'sql-1-p2', type: 'sql', concept: 'select',
        prompt: 'Return the `full_name`, `city` and `segment` of **every** bank customer (in that column order).',
        solution: 'SELECT full_name, city, segment FROM customers',
        hint: 'The table is `customers`. List the three columns after SELECT, separated by commas.',
        explanation: '`SELECT full_name, city, segment FROM customers;`. Column order in the output follows the order you list them.',
      },
      {
        id: 'sql-1-p3', type: 'sql', concept: 'select',
        prompt: 'Return `event_name` and `event_time` for the first 20 rows of the product `events` table.',
        solution: 'SELECT event_name, event_time FROM events LIMIT 20', orderMatters: true,
        explanation: '`SELECT event_name, event_time FROM events LIMIT 20;`',
      },
    ],
    quiz: [
      {
        id: 'sql-1-q1', type: 'mcq', concept: 'databases',
        prompt: 'In the `encounters` table, `patient_id` refers to a row in `patients`. In `encounters`, `patient_id` is a:',
        choices: ['Primary key', 'Foreign key', 'Index', 'View'],
        answer: 1,
        explanation: 'A foreign key points to the primary key of another table. In `patients`, `patient_id` is the primary key.',
      },
      {
        id: 'sql-1-q2', type: 'mcq', concept: 'select',
        prompt: 'Why should production queries usually avoid `SELECT *`?',
        choices: ['It is a syntax error', 'It returns only one row', 'It reads unnecessary columns and can break when the table changes', 'It sorts the data randomly'],
        answer: 2,
        explanation: 'Listing columns is clearer, cheaper on wide tables, and stable if columns are added.',
      },
      {
        id: 'sql-1-q3', type: 'sql', concept: 'select',
        prompt: 'Return `account_id`, `account_type` and `balance` for **all** accounts.',
        solution: 'SELECT account_id, account_type, balance FROM accounts',
        explanation: '`SELECT account_id, account_type, balance FROM accounts;`',
      },
      {
        id: 'sql-1-q4', type: 'mcq', concept: 'dialects',
        prompt: 'Your company uses SQL Server. How do you preview 10 rows?',
        choices: ['SELECT * FROM t LIMIT 10', 'SELECT TOP 10 * FROM t', 'SELECT FIRST(10) FROM t', 'PREVIEW t 10'],
        answer: 1,
        explanation: 'SQL Server (T-SQL) uses TOP. Many healthcare and finance companies run SQL Server, so this is worth knowing.',
      },
      {
        id: 'sql-1-q5', type: 'sql', concept: 'select',
        prompt: 'Return `diagnosis` and `total_charge` for the first 10 encounters (default table order).',
        solution: 'SELECT diagnosis, total_charge FROM encounters LIMIT 10', orderMatters: true,
        explanation: '`SELECT diagnosis, total_charge FROM encounters LIMIT 10;`',
      },
    ],
    takeaways: ['Tables = rows (records) × columns (typed fields).', 'Primary keys identify rows; foreign keys link tables.', 'SELECT columns FROM table LIMIT n is how you start every exploration.'],
    tips: ['Keep the Datasets page open in a second tab. Knowing the schema is half of every SQL problem.'],
    reflection: 'Explain primary keys and foreign keys using the patients and encounters tables as your example.',
  },
  // ------------------------------------------------------------------
  {
    id: 'sql-2',
    title: 'Filtering rows with WHERE',
    minutes: 50,
    objectives: ['Filter rows with comparison operators', 'Combine conditions with AND, OR and parentheses', 'Use IN, BETWEEN and LIKE', 'Filter dates stored as text'],
    body: `
## WHERE keeps the rows you want

\`\`\`sql
SELECT encounter_id, diagnosis, total_charge
FROM encounters
WHERE encounter_type = 'Inpatient';
\`\`\`

The database checks the condition for every row and keeps only the rows where it is **true**.

### Comparison operators

| Operator | Meaning | Example |
|---|---|---|
| \`=\` | equals | \`state = 'IL'\` |
| \`<>\` or \`!=\` | not equal | \`segment <> 'Mass'\` |
| \`>\` \`>=\` \`<\` \`<=\` | greater / less | \`total_charge >= 10000\` |

Text values go in **single quotes**. Numbers don't.

> SQLite compares text case-sensitively by default with \`=\`: \`'inpatient'\` does **not** match \`'Inpatient'\`.

### AND, OR and parentheses

\`\`\`sql
SELECT *
FROM encounters
WHERE encounter_type = 'Emergency'
  AND (diagnosis = 'Chest pain' OR diagnosis = 'Heart failure');
\`\`\`

\`AND\` is evaluated before \`OR\`. **Always use parentheses** when you mix them. It's the #1 source of silently wrong results.

### IN, BETWEEN, LIKE

\`\`\`sql
WHERE state IN ('IL', 'TX', 'CA')                -- any value in the list
WHERE total_charge BETWEEN 1000 AND 5000          -- inclusive on both ends
WHERE merchant LIKE 'Deep%'                       -- % = any characters
WHERE diagnosis LIKE '%cancer%'                   -- contains "cancer"
WHERE first_name LIKE '_a%'                       -- _ = exactly one character
\`\`\`

\`NOT\` flips any of these: \`NOT IN (…)\`, \`NOT LIKE …\`.

### Dates

Our dates are stored as text in ISO format \`'YYYY-MM-DD'\`. ISO dates sort correctly as text, so comparisons work:

\`\`\`sql
WHERE encounter_date >= '2025-01-01' AND encounter_date < '2025-02-01'   -- January 2025
\`\`\`

Use **\`>= start AND < next period\`** rather than BETWEEN for date ranges. It works the same whether or not the column has a time part.
`,
    resources: [
      sqlbolt('select_queries_with_constraints', 'Queries with constraints'),
      sqlbolt('select_queries_with_constraints_pt_2', 'Constraints pt. 2 (text)'),
      yt('SQL WHERE clause AND OR IN BETWEEN LIKE tutorial', 'SQL WHERE, AND/OR, IN, LIKE'),
    ],
    practice: [
      {
        id: 'sql-2-p1', type: 'sql', concept: 'where',
        prompt: 'Return `encounter_id`, `diagnosis` and `total_charge` for all **Emergency** encounters with a total charge **over 5000**.',
        solution: "SELECT encounter_id, diagnosis, total_charge FROM encounters WHERE encounter_type = 'Emergency' AND total_charge > 5000",
        hint: "Two conditions joined by AND: encounter_type = 'Emergency' and total_charge > 5000.",
        explanation: "`WHERE encounter_type = 'Emergency' AND total_charge > 5000`",
      },
      {
        id: 'sql-2-p2', type: 'sql', concept: 'in',
        prompt: 'Return `full_name` and `city` of customers who live in **Chicago, Austin or Los Angeles**.',
        solution: "SELECT full_name, city FROM customers WHERE city IN ('Chicago', 'Austin', 'Los Angeles')",
        hint: 'Use IN with a list of three quoted city names.',
        explanation: "`WHERE city IN ('Chicago', 'Austin', 'Los Angeles')` is cleaner than three ORs.",
      },
      {
        id: 'sql-2-p3', type: 'sql', concept: 'like',
        prompt: 'Return all columns for transactions at merchants whose name **contains "Air"**.',
        solution: "SELECT * FROM transactions WHERE merchant LIKE '%Air%'",
        hint: "Wrap the text in % wildcards on both sides.",
        explanation: "`WHERE merchant LIKE '%Air%'`. Note that SQLite's LIKE is case-insensitive for ASCII letters.",
      },
      {
        id: 'sql-2-p4', type: 'sql', concept: 'dates',
        prompt: 'Return `user_id` and `signup_date` for users who signed up in **March 2025**.',
        solution: "SELECT user_id, signup_date FROM users WHERE signup_date >= '2025-03-01' AND signup_date < '2025-04-01'",
        hint: "signup_date >= '2025-03-01' AND signup_date < '2025-04-01'",
        explanation: 'Use a half-open range: start inclusive, next month exclusive.',
      },
    ],
    quiz: [
      {
        id: 'sql-2-q1', type: 'sql', concept: 'where',
        prompt: 'Return `encounter_id` and `length_of_stay` for **Inpatient** encounters where the patient was **readmitted** within 30 days (`readmitted_30d = 1`).',
        solution: "SELECT encounter_id, length_of_stay FROM encounters WHERE encounter_type = 'Inpatient' AND readmitted_30d = 1",
        explanation: "`WHERE encounter_type = 'Inpatient' AND readmitted_30d = 1`. Readmission rate is a key hospital quality metric.",
      },
      {
        id: 'sql-2-q2', type: 'mcq', concept: 'and-or',
        prompt: "What does `WHERE a = 1 OR b = 1 AND c = 1` mean in SQL?",
        choices: ['(a = 1 OR b = 1) AND c = 1', 'a = 1 OR (b = 1 AND c = 1)', 'It is a syntax error', 'All three must be true'],
        answer: 1,
        explanation: 'AND binds tighter than OR, which is why you should always add parentheses.',
      },
      {
        id: 'sql-2-q3', type: 'sql', concept: 'between',
        prompt: 'Return `txn_id` and `amount` for **Travel** transactions dated in **2025** (any day of the year).',
        solution: "SELECT txn_id, amount FROM transactions WHERE category = 'Travel' AND txn_date >= '2025-01-01' AND txn_date < '2026-01-01'",
        explanation: "`WHERE category = 'Travel' AND txn_date >= '2025-01-01' AND txn_date < '2026-01-01'`",
      },
      {
        id: 'sql-2-q4', type: 'mcq', concept: 'like',
        prompt: "Which pattern matches diagnoses that **start** with \"Fracture\"?",
        choices: ["LIKE '%Fracture'", "LIKE 'Fracture%'", "LIKE '_Fracture_'", "= 'Fracture*'"],
        answer: 1,
        explanation: "% after the text means \"anything can follow\".",
      },
      {
        id: 'sql-2-q5', type: 'sql', concept: 'in',
        prompt: 'Return `user_id`, `device` and `acquisition_channel` for users who came from **Referral or Email** and use the **Web** device.',
        solution: "SELECT user_id, device, acquisition_channel FROM users WHERE acquisition_channel IN ('Referral', 'Email') AND device = 'Web'",
        explanation: "`WHERE acquisition_channel IN ('Referral','Email') AND device = 'Web'`",
      },
      {
        id: 'sql-2-q6', type: 'mcq', concept: 'between',
        prompt: '`total_charge BETWEEN 1000 AND 2000` includes a charge of exactly 2000?',
        choices: ['Yes, BETWEEN is inclusive', 'No, the upper bound is exclusive', 'Only in SQL Server', 'Only for integers'],
        answer: 0,
        explanation: 'BETWEEN includes both ends in every major SQL dialect.',
      },
    ],
    takeaways: ['WHERE filters rows before anything else happens.', 'Use parentheses whenever you mix AND and OR.', "IN for lists, BETWEEN for inclusive ranges, LIKE with % and _ for patterns.", 'Date ranges: >= start AND < next period.'],
    tips: ['When a filter "doesn\'t work", check text case and stray spaces. Data is messier than you expect.'],
    reflection: 'Explain why `WHERE a OR b AND c` is dangerous and how you would write it safely.',
  },
  // ------------------------------------------------------------------
  {
    id: 'sql-3',
    title: 'Sorting, DISTINCT, aliases and calculations',
    minutes: 45,
    objectives: ['Sort with ORDER BY (ASC/DESC, multiple columns)', 'Find unique values with DISTINCT', 'Create calculated columns and name them with AS', 'Answer "top N" questions'],
    body: `
## ORDER BY

\`\`\`sql
SELECT encounter_id, total_charge
FROM encounters
ORDER BY total_charge DESC;     -- largest first; ASC (the default) is smallest first
\`\`\`

Sort by several columns: \`ORDER BY state, city\` sorts by state, then by city within each state.

**Without ORDER BY, row order is not guaranteed.** Never rely on it.

## Top-N questions

"What are the 5 most expensive encounters?" is ORDER BY plus LIMIT:

\`\`\`sql
SELECT encounter_id, diagnosis, total_charge
FROM encounters
ORDER BY total_charge DESC
LIMIT 5;
\`\`\`

## DISTINCT

\`\`\`sql
SELECT DISTINCT specialty FROM providers;            -- unique specialties
SELECT DISTINCT city, state FROM customers;          -- unique combinations
\`\`\`

## Calculated columns and aliases

You can do arithmetic in SELECT, and name the result with \`AS\`:

\`\`\`sql
SELECT encounter_id,
       total_charge,
       paid_amount,
       total_charge - paid_amount           AS unpaid,
       ROUND(paid_amount / total_charge, 2) AS collection_rate
FROM encounters;
\`\`\`

> **Integer division trap:** in SQLite, SQL Server and PostgreSQL, \`7 / 2 = 3\` when both sides are integers. Multiply by \`1.0\` first: \`7 * 1.0 / 2 = 3.5\`. This exact bug shows up in interview questions about rates.

Useful functions: \`ROUND(x, 2)\`, \`ABS(x)\`, \`UPPER(text)\`, \`LOWER(text)\`, \`LENGTH(text)\`, and \`||\` to join text (\`first_name || ' ' || last_name\`).

## The order SQL runs in

You **write** \`SELECT … FROM … WHERE … ORDER BY … LIMIT\`, but the database **runs** it as:

**FROM → WHERE → SELECT → ORDER BY → LIMIT**

That's why you can use a SELECT alias in ORDER BY but **not** in WHERE.
`,
    resources: [
      sqlbolt('filtering_sorting_query_results', 'Filtering and sorting'),
      sqlbolt('select_queries_with_expressions', 'Queries with expressions'),
      yt('SQL ORDER BY DISTINCT alias tutorial', 'ORDER BY, DISTINCT and aliases'),
    ],
    practice: [
      {
        id: 'sql-3-p1', type: 'sql', concept: 'order-by',
        prompt: 'Return the **10 largest** credit-card balances owed. Show `account_id` and `balance`. (Credit card balances are negative, so the "largest owed" is the most negative.)',
        solution: "SELECT account_id, balance FROM accounts WHERE account_type = 'Credit Card' ORDER BY balance ASC LIMIT 10", orderMatters: true,
        hint: "Filter to 'Credit Card', then sort ascending (most negative first).",
        explanation: 'Thinking carefully about sign conventions is a real analyst skill.',
      },
      {
        id: 'sql-3-p2', type: 'sql', concept: 'distinct',
        prompt: 'List every **distinct** `category` in `transactions`.',
        solution: 'SELECT DISTINCT category FROM transactions',
        explanation: '`SELECT DISTINCT category FROM transactions;`',
      },
      {
        id: 'sql-3-p3', type: 'sql', concept: 'calculated',
        prompt: 'For encounters where `paid_amount` is known, return `encounter_id`, and `unpaid` = `total_charge - paid_amount`. Show the **5 largest** unpaid amounts, largest first.',
        solution: 'SELECT encounter_id, total_charge - paid_amount AS unpaid FROM encounters WHERE paid_amount IS NOT NULL ORDER BY unpaid DESC LIMIT 5', orderMatters: true,
        hint: 'WHERE paid_amount IS NOT NULL (you\'ll learn about NULL in lesson 6), then ORDER BY your alias.',
        explanation: 'You can ORDER BY an alias because ORDER BY runs after SELECT.',
      },
    ],
    quiz: [
      {
        id: 'sql-3-q1', type: 'sql', concept: 'order-by',
        prompt: 'Return `full_name` and `credit_score` of the **5 customers with the highest credit scores**, highest first. (Ignore customers with no score: add `WHERE credit_score IS NOT NULL`.)',
        solution: 'SELECT full_name, credit_score FROM customers WHERE credit_score IS NOT NULL ORDER BY credit_score DESC LIMIT 5', orderMatters: true,
        explanation: 'Top-N = ORDER BY … DESC LIMIT N.',
      },
      {
        id: 'sql-3-q2', type: 'mcq', concept: 'execution-order',
        prompt: 'Which query is **invalid** in most SQL dialects?',
        choices: [
          'SELECT total_charge * 2 AS dbl FROM encounters ORDER BY dbl',
          'SELECT total_charge * 2 AS dbl FROM encounters WHERE dbl > 100',
          'SELECT total_charge FROM encounters WHERE total_charge * 2 > 100',
          'SELECT DISTINCT encounter_type FROM encounters',
        ],
        answer: 1,
        explanation: 'WHERE runs before SELECT, so the alias `dbl` does not exist yet. (SQLite happens to be lenient, but don\'t rely on it.)',
      },
      {
        id: 'sql-3-q3', type: 'numeric', concept: 'integer-division',
        prompt: 'In SQLite, what does `SELECT 7 / 2;` return?',
        answer: 3,
        explanation: 'Integer ÷ integer = integer (truncated). Use `7 * 1.0 / 2` to get 3.5.',
      },
      {
        id: 'sql-3-q4', type: 'sql', concept: 'distinct',
        prompt: 'Return every distinct combination of `encounter_type` and `diagnosis` that appears in `encounters`.',
        solution: 'SELECT DISTINCT encounter_type, diagnosis FROM encounters',
        explanation: 'DISTINCT applies to the whole row of selected columns.',
      },
      {
        id: 'sql-3-q5', type: 'sql', concept: 'calculated',
        prompt: 'Return `subscription_id`, `plan` and an `annual_price` column equal to `monthly_price * 12`, for all subscriptions.',
        solution: 'SELECT subscription_id, plan, monthly_price * 12 AS annual_price FROM subscriptions',
        explanation: '`monthly_price * 12 AS annual_price`',
      },
    ],
    takeaways: ['ORDER BY … DESC LIMIT n answers top-N questions.', 'Without ORDER BY, row order is undefined.', 'Execution order: FROM → WHERE → SELECT → ORDER BY → LIMIT.', 'Watch for integer division when computing rates.'],
    reflection: 'Explain the logical execution order of a SQL query and one practical consequence of it.',
  },
  // ------------------------------------------------------------------
  {
    id: 'sql-4',
    title: 'Aggregate functions',
    minutes: 40,
    objectives: ['Summarize data with COUNT, SUM, AVG, MIN and MAX', 'Know the difference between COUNT(*) and COUNT(column)', 'Count unique values with COUNT(DISTINCT …)', 'Compute rates correctly'],
    body: `
## From rows to a single answer

Aggregate functions collapse many rows into one value:

\`\`\`sql
SELECT COUNT(*)               AS encounters,
       SUM(total_charge)      AS total_billed,
       AVG(total_charge)      AS avg_charge,
       MIN(encounter_date)    AS first_visit,
       MAX(encounter_date)    AS last_visit
FROM encounters;
\`\`\`

Combine with WHERE to aggregate a subset: WHERE filters **first**, then the aggregate runs.

## COUNT has three flavors

| Expression | Counts |
|---|---|
| \`COUNT(*)\` | all rows |
| \`COUNT(paid_amount)\` | rows where \`paid_amount\` is **not NULL** |
| \`COUNT(DISTINCT patient_id)\` | unique non-NULL values |

"How many encounters?" and "How many **patients** had encounters?" are different questions:
\`COUNT(*)\` vs \`COUNT(DISTINCT patient_id)\`. Interviewers love this distinction.

## Aggregates ignore NULL

\`AVG(paid_amount)\` averages only the non-NULL values. That's usually what you want, but be aware of it: pending claims are silently excluded.

## Rates: the mean of a 0/1 column

\`readmitted_30d\` is 1 or 0, so its average **is** the readmission rate:

\`\`\`sql
SELECT AVG(readmitted_30d) AS readmission_rate
FROM encounters
WHERE encounter_type = 'Inpatient';
\`\`\`

This trick (averaging a 0/1 flag) is used constantly for conversion rates, churn rates and fraud rates.

> For a ratio of two sums, guard against integer division: \`SUM(x) * 1.0 / SUM(y)\`.
`,
    resources: [
      sqlbolt('select_queries_with_aggregates', 'Queries with aggregates'),
      yt('SQL aggregate functions COUNT SUM AVG tutorial', 'SQL aggregate functions'),
    ],
    practice: [
      {
        id: 'sql-4-p1', type: 'sql', concept: 'count',
        prompt: 'How many **transactions** are flagged as fraud? Return one number.',
        solution: 'SELECT COUNT(*) FROM transactions WHERE is_fraud = 1',
        explanation: '`SELECT COUNT(*) FROM transactions WHERE is_fraud = 1;` (`SUM(is_fraud)` also works.)',
      },
      {
        id: 'sql-4-p2', type: 'sql', concept: 'count-distinct',
        prompt: 'How many **distinct patients** had at least one Emergency encounter?',
        solution: "SELECT COUNT(DISTINCT patient_id) FROM encounters WHERE encounter_type = 'Emergency'",
        hint: 'COUNT(DISTINCT patient_id) with a WHERE filter.',
        explanation: 'Counting people, not visits, means COUNT(DISTINCT …).',
      },
      {
        id: 'sql-4-p3', type: 'sql', concept: 'rates',
        prompt: 'What share of all transactions are fraud? Return one column `fraud_rate` (a decimal like 0.012).',
        solution: 'SELECT AVG(is_fraud * 1.0) AS fraud_rate FROM transactions',
        hint: 'The average of a 0/1 column is a rate.',
        explanation: '`AVG(is_fraud)` works too. Multiplying by 1.0 makes it safe in dialects that average integers as integers.',
      },
    ],
    quiz: [
      {
        id: 'sql-4-q1', type: 'mcq', concept: 'count',
        prompt: '`encounters` has 3000 rows, and 150 have NULL `paid_amount`. What does `COUNT(paid_amount)` return?',
        choices: ['3000', '2850', '150', 'NULL'],
        answer: 1,
        explanation: 'COUNT(column) skips NULLs: 3000 − 150 = 2850.',
      },
      {
        id: 'sql-4-q2', type: 'sql', concept: 'aggregates',
        prompt: 'Return the **total** and **average** `amount` of Dining transactions as two columns (total first). Spending is negative; leave it negative.',
        solution: "SELECT SUM(amount), AVG(amount) FROM transactions WHERE category = 'Dining'",
        explanation: "`SELECT SUM(amount), AVG(amount) FROM transactions WHERE category = 'Dining';`",
      },
      {
        id: 'sql-4-q3', type: 'sql', concept: 'rates',
        prompt: 'What is the 30-day **readmission rate** for Inpatient encounters? Return one value.',
        solution: "SELECT AVG(readmitted_30d * 1.0) FROM encounters WHERE encounter_type = 'Inpatient'",
        explanation: "Filter to Inpatient, then average the 0/1 flag.",
      },
      {
        id: 'sql-4-q4', type: 'sql', concept: 'count-distinct',
        prompt: 'How many distinct users have **at least one `upgrade` event**?',
        solution: "SELECT COUNT(DISTINCT user_id) FROM events WHERE event_name = 'upgrade'",
        explanation: 'Count distinct users, not events.',
      },
      {
        id: 'sql-4-q5', type: 'mcq', concept: 'nulls',
        prompt: 'How does `AVG(paid_amount)` treat rows where `paid_amount` is NULL?',
        choices: ['Counts them as 0', 'Ignores them entirely', 'Returns NULL for the whole result', 'Raises an error'],
        answer: 1,
        explanation: 'Aggregates skip NULLs. Use `AVG(COALESCE(paid_amount, 0))` if you want them treated as 0.',
      },
    ],
    takeaways: ['COUNT(*) counts rows; COUNT(col) skips NULLs; COUNT(DISTINCT col) counts unique values.', 'The average of a 0/1 flag is a rate.', 'Aggregates ignore NULLs.'],
    reflection: 'Explain the difference between "number of encounters" and "number of patients with encounters" and the SQL for each.',
  },
  // ------------------------------------------------------------------
  {
    id: 'sql-5',
    title: 'GROUP BY and HAVING',
    minutes: 55,
    objectives: ['Aggregate per group with GROUP BY', 'Filter groups with HAVING', 'Know when to use WHERE vs HAVING', 'Avoid the "non-aggregated column" mistake'],
    body: `
## One answer per group

GROUP BY splits the rows into groups and runs the aggregates **once per group**:

\`\`\`sql
SELECT encounter_type,
       COUNT(*)          AS visits,
       AVG(total_charge) AS avg_charge
FROM encounters
GROUP BY encounter_type
ORDER BY visits DESC;
\`\`\`

**The golden rule:** every column in SELECT must either be in GROUP BY or be inside an aggregate. \`SELECT encounter_type, diagnosis, COUNT(*) … GROUP BY encounter_type\` is an error in most databases. Which diagnosis should it show? (SQLite lets it slide and picks one arbitrarily, which is worse.)

### Several grouping columns

\`\`\`sql
SELECT state, segment, COUNT(*) AS customers
FROM customers
GROUP BY state, segment;
\`\`\`

## WHERE vs HAVING

- **WHERE** filters **rows** *before* grouping
- **HAVING** filters **groups** *after* aggregating

\`\`\`sql
SELECT diagnosis, COUNT(*) AS inpatient_stays
FROM encounters
WHERE encounter_type = 'Inpatient'   -- row filter
GROUP BY diagnosis
HAVING COUNT(*) >= 30                -- group filter
ORDER BY inpatient_stays DESC;
\`\`\`

## Full execution order

**FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT**

Memorize this. It explains almost every "why doesn't this work?" SQL question.

> **Interview pattern:** "Find customers with more than N of something" = GROUP BY customer + HAVING COUNT(*) > N.
`,
    resources: [
      sqlbolt('select_queries_with_aggregates_pt_2', 'Aggregates pt. 2 (HAVING)'),
      sqlbolt('select_queries_order_of_execution', 'Order of execution'),
      yt('SQL GROUP BY HAVING explained', 'GROUP BY and HAVING explained'),
    ],
    practice: [
      {
        id: 'sql-5-p1', type: 'sql', concept: 'group-by',
        prompt: 'Count customers per `segment`. Return `segment` and the count.',
        solution: 'SELECT segment, COUNT(*) FROM customers GROUP BY segment',
        explanation: '`SELECT segment, COUNT(*) FROM customers GROUP BY segment;`',
      },
      {
        id: 'sql-5-p2', type: 'sql', concept: 'group-by',
        prompt: 'For each `insurance_type` in `patients` (including NULL), return the insurance type and the number of patients, **largest group first**.',
        solution: 'SELECT insurance_type, COUNT(*) AS n FROM patients GROUP BY insurance_type ORDER BY n DESC', orderMatters: true,
        explanation: 'NULL forms its own group in GROUP BY.',
      },
      {
        id: 'sql-5-p3', type: 'sql', concept: 'having',
        prompt: 'Find `account_id`s with **more than 12 transactions**. Return `account_id` and the transaction count.',
        solution: 'SELECT account_id, COUNT(*) FROM transactions GROUP BY account_id HAVING COUNT(*) > 12',
        hint: 'GROUP BY account_id, then HAVING COUNT(*) > 12.',
        explanation: 'HAVING filters the groups after they are counted.',
      },
      {
        id: 'sql-5-p4', type: 'sql', concept: 'group-by',
        prompt: '**Product:** for each `acquisition_channel`, how many users signed up? Return the channel and the count, sorted by count descending.',
        solution: 'SELECT acquisition_channel, COUNT(*) AS n FROM users GROUP BY acquisition_channel ORDER BY n DESC', orderMatters: true,
        explanation: 'Channel mix is one of the first things a growth analyst looks at.',
      },
    ],
    quiz: [
      {
        id: 'sql-5-q1', type: 'sql', concept: 'group-by',
        prompt: 'For each `category` of transaction, return the category, the number of transactions, and the total `amount`, in that column order.',
        solution: 'SELECT category, COUNT(*), SUM(amount) FROM transactions GROUP BY category',
        explanation: 'One row per category, with two aggregates.',
      },
      {
        id: 'sql-5-q2', type: 'sql', concept: 'rates',
        prompt: 'Compute the 30-day **readmission rate by diagnosis** for Inpatient encounters. Return `diagnosis` and the rate.',
        solution: "SELECT diagnosis, AVG(readmitted_30d * 1.0) FROM encounters WHERE encounter_type = 'Inpatient' GROUP BY diagnosis",
        explanation: "WHERE filters to Inpatient rows first, then the average of the flag is computed per diagnosis. (By insurance type needs a JOIN, which is coming in lesson 7.)",
      },
      {
        id: 'sql-5-q3', type: 'mcq', concept: 'where-vs-having',
        prompt: 'You want specialties whose providers number **at least 5**. Where does `COUNT(*) >= 5` go?',
        choices: ['WHERE', 'HAVING', 'ORDER BY', 'SELECT'],
        answer: 1,
        explanation: 'Conditions on aggregates go in HAVING, because WHERE runs before grouping.',
      },
      {
        id: 'sql-5-q4', type: 'sql', concept: 'having',
        prompt: 'Find **diagnoses** with an **average total_charge above 5000** (across all encounters). Return `diagnosis` and the average charge.',
        solution: 'SELECT diagnosis, AVG(total_charge) FROM encounters GROUP BY diagnosis HAVING AVG(total_charge) > 5000',
        explanation: '`GROUP BY diagnosis HAVING AVG(total_charge) > 5000`',
      },
      {
        id: 'sql-5-q5', type: 'mcq', concept: 'execution-order',
        prompt: 'Which is the correct logical execution order?',
        choices: [
          'SELECT → FROM → WHERE → GROUP BY → HAVING',
          'FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY',
          'FROM → GROUP BY → WHERE → SELECT → HAVING',
          'WHERE → FROM → SELECT → GROUP BY → ORDER BY',
        ],
        answer: 1,
        explanation: 'FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.',
      },
      {
        id: 'sql-5-q6', type: 'sql', concept: 'group-by',
        prompt: '**Product:** count users by `device` and `current_plan`. Return device, current_plan and the count.',
        solution: 'SELECT device, current_plan, COUNT(*) FROM users GROUP BY device, current_plan',
        explanation: 'Group by two columns to get one row per combination.',
      },
    ],
    takeaways: ['GROUP BY = one output row per group; every selected column must be grouped or aggregated.', 'WHERE filters rows before grouping; HAVING filters groups after.', 'FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.'],
    tips: ['Before writing a GROUP BY query, say out loud: "one row per ___". That blank is your GROUP BY.'],
    reflection: 'Explain WHERE vs HAVING with a healthcare example of each.',
  },
  // ------------------------------------------------------------------
  {
    id: 'sql-6',
    title: 'NULLs and CASE WHEN',
    minutes: 45,
    objectives: ['Understand what NULL means and how it behaves', 'Use IS NULL, IS NOT NULL and COALESCE', 'Bucket and relabel data with CASE WHEN', 'Count conditionally with SUM(CASE …)'],
    body: `
## NULL = unknown

NULL isn't zero and isn't an empty string. It means **"no value / unknown"**. In our data, \`paid_amount\` is NULL for pending claims and \`credit_score\` is NULL when it isn't on file.

**Any comparison with NULL is unknown**, so it never passes a WHERE:

\`\`\`sql
WHERE paid_amount = NULL      -- always matches nothing!
WHERE paid_amount IS NULL     -- correct
WHERE paid_amount IS NOT NULL -- correct
\`\`\`

A sneaky consequence: \`WHERE insurance_type <> 'Medicare'\` **excludes** the NULL rows too.

### COALESCE: first non-NULL value

\`\`\`sql
SELECT COALESCE(insurance_type, 'Unknown') AS insurance
FROM patients;
\`\`\`

## CASE WHEN: if/else for SQL

\`\`\`sql
SELECT encounter_id,
       total_charge,
       CASE
         WHEN total_charge >= 10000 THEN 'High'
         WHEN total_charge >= 2000  THEN 'Medium'
         ELSE 'Low'
       END AS cost_band
FROM encounters;
\`\`\`

Conditions are checked **top to bottom**, and the first true one wins. Without an ELSE, unmatched rows get NULL.

## Conditional aggregation (interview favorite)

Put CASE inside SUM or COUNT to make several counts in one pass:

\`\`\`sql
SELECT diagnosis,
       COUNT(*)                                                    AS all_visits,
       SUM(CASE WHEN encounter_type = 'Emergency' THEN 1 ELSE 0 END) AS er_visits,
       AVG(CASE WHEN encounter_type = 'Emergency' THEN 1.0 ELSE 0 END) AS er_share
FROM encounters
GROUP BY diagnosis;
\`\`\`

This "pivot with CASE" pattern turns rows into columns. It's how you build most report tables.
`,
    resources: [
      sqlbolt('select_queries_with_nulls', 'Queries with NULLs'),
      yt('SQL CASE WHEN tutorial conditional aggregation', 'CASE WHEN and conditional aggregation'),
      yt('SQL NULL values IS NULL COALESCE explained', 'NULL and COALESCE'),
    ],
    practice: [
      {
        id: 'sql-6-p1', type: 'sql', concept: 'nulls',
        prompt: 'How many encounters have a **pending claim** (`paid_amount` is NULL)? Return one number.',
        solution: 'SELECT COUNT(*) FROM encounters WHERE paid_amount IS NULL',
        hint: 'IS NULL, not = NULL.',
        explanation: '`WHERE paid_amount IS NULL`',
      },
      {
        id: 'sql-6-p2', type: 'sql', concept: 'coalesce',
        prompt: "Count patients by insurance type, showing NULL as **'Unknown'**. Return the label and the count.",
        solution: "SELECT COALESCE(insurance_type, 'Unknown'), COUNT(*) FROM patients GROUP BY COALESCE(insurance_type, 'Unknown')",
        explanation: 'Group by the same COALESCE expression you select.',
      },
      {
        id: 'sql-6-p3', type: 'sql', concept: 'case',
        prompt: "Bucket customers by credit score: `'Excellent'` (≥ 750), `'Good'` (≥ 670), `'Fair'` (≥ 580), `'Poor'` (below 580) and `'No score'` when NULL. Return the band and the number of customers in it.",
        solution: "SELECT CASE WHEN credit_score IS NULL THEN 'No score' WHEN credit_score >= 750 THEN 'Excellent' WHEN credit_score >= 670 THEN 'Good' WHEN credit_score >= 580 THEN 'Fair' ELSE 'Poor' END AS band, COUNT(*) FROM customers GROUP BY band",
        hint: 'Check for NULL first. Otherwise NULL falls through to ELSE.',
        explanation: 'Order matters: test NULL first, then from highest to lowest.',
      },
    ],
    quiz: [
      {
        id: 'sql-6-q1', type: 'mcq', concept: 'nulls',
        prompt: '`patients` has some rows with NULL `insurance_type`. Does `WHERE insurance_type <> \'Medicare\'` return them?',
        choices: ['Yes', 'No', 'Only in SQLite', 'It raises an error'],
        answer: 1,
        explanation: "NULL <> 'Medicare' is unknown, not true, so those rows are dropped. Add `OR insurance_type IS NULL` if you want them.",
      },
      {
        id: 'sql-6-q2', type: 'sql', concept: 'conditional-agg',
        prompt: 'For each `encounter_type`, return the type, the total number of encounters, and the number with a **pending claim** (NULL `paid_amount`), in that column order.',
        solution: 'SELECT encounter_type, COUNT(*), SUM(CASE WHEN paid_amount IS NULL THEN 1 ELSE 0 END) FROM encounters GROUP BY encounter_type',
        explanation: 'SUM(CASE WHEN … THEN 1 ELSE 0 END) counts the rows that meet a condition.',
      },
      {
        id: 'sql-6-q3', type: 'sql', concept: 'case',
        prompt: "Label each subscription as `'Churned'` if `status = 'canceled'`, else `'Retained'`. Return the label and the count of subscriptions per label.",
        solution: "SELECT CASE WHEN status = 'canceled' THEN 'Churned' ELSE 'Retained' END AS label, COUNT(*) FROM subscriptions GROUP BY label",
        explanation: 'Relabeling with CASE, then grouping by the new label.',
      },
      {
        id: 'sql-6-q4', type: 'mcq', concept: 'case',
        prompt: "`CASE WHEN x > 10 THEN 'A' WHEN x > 5 THEN 'B' END`. What is the result when x = 20? And when x = 2?",
        choices: ["'A' and 'B'", "'A' and NULL", "'B' and NULL", "'A' and 'A'"],
        answer: 1,
        explanation: 'The first true branch wins (A). With no ELSE, unmatched rows return NULL.',
      },
      {
        id: 'sql-6-q5', type: 'sql', concept: 'conditional-agg',
        prompt: '**Finance:** for each `segment` of customers, return the segment and the **share of customers with no credit score** (a decimal).',
        solution: 'SELECT segment, AVG(CASE WHEN credit_score IS NULL THEN 1.0 ELSE 0 END) FROM customers GROUP BY segment',
        explanation: 'The average of a CASE that returns 1/0 is a rate.',
      },
    ],
    takeaways: ['NULL means unknown: use IS NULL / IS NOT NULL, never = NULL.', 'Comparisons with NULL silently drop rows.', 'CASE WHEN checks conditions top-down; add an ELSE.', 'SUM/AVG(CASE …) is the conditional aggregation pattern.'],
    reflection: 'Explain why `= NULL` doesn\'t work and show the conditional-aggregation pattern with an example.',
  },
  // ------------------------------------------------------------------
  {
    id: 'sql-7',
    title: 'JOINs: combining tables',
    minutes: 60,
    objectives: ['Write INNER and LEFT JOINs', 'Use table aliases', 'Join three tables', 'Find rows without a match (anti-join)', 'Avoid row duplication from joins'],
    body: `
## Why join?

\`encounters\` knows the \`patient_id\` but not the patient's insurance. \`patients\` knows the insurance. A JOIN combines them **on a matching key**:

\`\`\`sql
SELECT e.encounter_id, e.total_charge, p.insurance_type
FROM encounters AS e
JOIN patients   AS p ON e.patient_id = p.patient_id;
\`\`\`

- \`e\` and \`p\` are **table aliases**. Use them, and prefix every column (\`e.\`, \`p.\`).
- \`ON\` gives the matching condition, usually foreign key = primary key.

## INNER vs LEFT

| Join | Keeps |
|---|---|
| \`INNER JOIN\` (or just \`JOIN\`) | only rows that match in **both** tables |
| \`LEFT JOIN\` | **all** rows from the left table; NULLs where the right side has no match |

"All users and their subscriptions, *including users who never subscribed*" calls for a **LEFT JOIN** from \`users\`.

### Anti-join: rows with no match

\`\`\`sql
-- users who never subscribed
SELECT u.user_id
FROM users AS u
LEFT JOIN subscriptions AS s ON u.user_id = s.user_id
WHERE s.subscription_id IS NULL;
\`\`\`

### The LEFT JOIN + WHERE trap

Filtering the **right** table in WHERE turns a LEFT JOIN back into an INNER JOIN, because the NULL rows fail the condition. Put such filters in the **ON** clause instead:

\`\`\`sql
LEFT JOIN subscriptions s ON u.user_id = s.user_id AND s.status = 'active'
\`\`\`

## Three tables

\`\`\`sql
SELECT c.segment, SUM(t.amount) AS net_flow
FROM transactions AS t
JOIN accounts  AS a ON t.account_id = a.account_id
JOIN customers AS c ON a.customer_id = c.customer_id
GROUP BY c.segment;
\`\`\`

## Fan-out: the silent bug

If one customer has 3 accounts, joining customers → accounts gives **3 rows for that customer**. Then \`COUNT(*)\` counts accounts, not customers, and summing a customer-level column triple-counts it. **Always ask: "what does one row represent after this join?"** Use \`COUNT(DISTINCT …)\` when needed.

> RIGHT JOIN and FULL OUTER JOIN exist too. RIGHT is just a LEFT JOIN with the tables swapped, so most analysts only ever write LEFT.
`,
    resources: [
      sqlbolt('select_queries_with_joins', 'Multi-table queries with JOINs'),
      sqlbolt('select_queries_with_outer_joins', 'OUTER JOINs'),
      yt('SQL joins explained inner left join visual', 'SQL JOINs explained visually'),
    ],
    practice: [
      {
        id: 'sql-7-p1', type: 'sql', concept: 'inner-join',
        prompt: 'Return `encounter_id`, `provider_name` and `specialty` for every encounter.',
        solution: 'SELECT e.encounter_id, p.provider_name, p.specialty FROM encounters e JOIN providers p ON e.provider_id = p.provider_id',
        hint: 'JOIN providers ON encounters.provider_id = providers.provider_id',
        explanation: 'A standard foreign-key → primary-key join.',
      },
      {
        id: 'sql-7-p2', type: 'sql', concept: 'join-group',
        prompt: 'Compute the **Inpatient readmission rate by insurance type** (finally!). Return `insurance_type` and the rate. Include the NULL insurance group.',
        solution: "SELECT p.insurance_type, AVG(e.readmitted_30d * 1.0) FROM encounters e JOIN patients p ON e.patient_id = p.patient_id WHERE e.encounter_type = 'Inpatient' GROUP BY p.insurance_type",
        hint: 'Join encounters to patients, filter to Inpatient, group by p.insurance_type.',
        explanation: 'Join, filter, group, aggregate: the most common analyst query shape there is.',
      },
      {
        id: 'sql-7-p3', type: 'sql', concept: 'anti-join',
        prompt: 'How many users **never** subscribed? Return one number.',
        solution: 'SELECT COUNT(*) FROM users u LEFT JOIN subscriptions s ON u.user_id = s.user_id WHERE s.subscription_id IS NULL',
        hint: 'LEFT JOIN users → subscriptions, keep rows where the subscription side IS NULL.',
        explanation: 'The anti-join pattern. `NOT EXISTS` (later lesson) is an alternative.',
      },
    ],
    quiz: [
      {
        id: 'sql-7-q1', type: 'mcq', concept: 'join-types',
        prompt: 'You want **every provider**, with their encounter count, including providers with zero encounters. Which join from `providers` to `encounters`?',
        choices: ['INNER JOIN', 'LEFT JOIN', 'CROSS JOIN', 'No join needed'],
        answer: 1,
        explanation: 'LEFT JOIN keeps unmatched providers. Then use COUNT(e.encounter_id), not COUNT(*), so they show 0.',
      },
      {
        id: 'sql-7-q2', type: 'sql', concept: 'join-group',
        prompt: 'For each provider `specialty`, return the specialty and the **total charges** billed across its encounters.',
        solution: 'SELECT p.specialty, SUM(e.total_charge) FROM encounters e JOIN providers p ON e.provider_id = p.provider_id GROUP BY p.specialty',
        explanation: 'Join to get the specialty, then group by it.',
      },
      {
        id: 'sql-7-q3', type: 'sql', concept: 'multi-join',
        prompt: '**Finance:** total fraud transaction **amount** by customer `segment`. Return segment and the sum of `amount` where `is_fraud = 1`.',
        solution: 'SELECT c.segment, SUM(t.amount) FROM transactions t JOIN accounts a ON t.account_id = a.account_id JOIN customers c ON a.customer_id = c.customer_id WHERE t.is_fraud = 1 GROUP BY c.segment',
        explanation: 'transactions → accounts → customers, then filter and group.',
      },
      {
        id: 'sql-7-q4', type: 'mcq', concept: 'fan-out',
        prompt: 'You join `customers` to `accounts` and then `SUM(c.credit_score)`. What goes wrong?',
        choices: ['Nothing', 'Customers with several accounts are counted several times', 'NULLs become zero', 'The join fails'],
        answer: 1,
        explanation: 'Fan-out: each customer row repeats once per account, inflating customer-level sums.',
      },
      {
        id: 'sql-7-q5', type: 'mcq', concept: 'left-join-trap',
        prompt: "`users u LEFT JOIN subscriptions s ON u.user_id = s.user_id WHERE s.status = 'active'`. What does the WHERE do?",
        choices: ['Keeps all users, marking active ones', 'Effectively makes it an INNER JOIN, dropping users without an active subscription', 'Raises an error', 'Nothing'],
        answer: 1,
        explanation: "NULL status fails the WHERE condition. Move it to ON to keep all users.",
      },
      {
        id: 'sql-7-q6', type: 'sql', concept: 'anti-join',
        prompt: 'Return the `provider_id`s of providers who have **never had an Inpatient encounter for Breast cancer**. (Hint: put the encounter conditions in the ON clause.)',
        solution: "SELECT p.provider_id FROM providers p LEFT JOIN encounters e ON p.provider_id = e.provider_id AND e.encounter_type = 'Inpatient' AND e.diagnosis = 'Breast cancer' WHERE e.encounter_id IS NULL",
        explanation: 'Put the conditions in ON, then anti-join with `WHERE e.encounter_id IS NULL`. If you put them in WHERE instead, you get zero rows: a classic bug.',
      },
    ],
    takeaways: ['INNER keeps matches only; LEFT keeps every left row.', 'Anti-join: LEFT JOIN … WHERE right.key IS NULL.', 'Filters on the right table of a LEFT JOIN go in ON.', 'Always know what one row represents after a join (fan-out).'],
    tips: ['Interviewers ask for joins in almost every SQL screen. Practice explaining *why* you chose INNER or LEFT out loud.'],
    reflection: 'Explain INNER vs LEFT JOIN, the anti-join pattern, and fan-out, with examples from the product tables.',
  },
];
