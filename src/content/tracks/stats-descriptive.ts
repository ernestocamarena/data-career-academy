import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const khan = (q: string, title: string) => ({ title: `Khan Academy: ${title}`, url: `https://www.khanacademy.org/search?page_search_query=${encodeURIComponent(q)}`, kind: 'practice' as const, note: 'Search results: pick the matching unit' });
const openIntro = (chapter: string) => ({ title: `OpenIntro Statistics (free textbook): ${chapter}`, url: 'https://www.openintro.org/book/os/', kind: 'reading' as const, note: 'Free PDF; the chapter named here' });
const seeingTheory = { title: 'Seeing Theory (interactive visual statistics)', url: 'https://seeing-theory.brown.edu/', kind: 'practice' as const, note: 'Interactive; see the "Probability Distributions" chapter' };

// Reusable SQL snippets (kept in one place so every question uses the same, Excel-matching definition).
// Median: average of the middle one or two rows. Works for odd and even n.
// Sample variance: (AVG(x²) − AVG(x)²) · n / (n − 1)  →  matches Excel VAR.S / STDEV.S.
// PERCENTILE.INC: position h = (n − 1)·p + 1, then interpolate between rows floor(h) and floor(h)+1.

export const statsDescriptiveLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'stats-1',
    title: 'Types of data and levels of measurement',
    minutes: 35,
    objectives: [
      'Classify any column as categorical (nominal / ordinal) or numerical (discrete / continuous)',
      'Tell interval data from ratio data, and explain why it matters',
      'Pick summaries and charts that are valid for each type',
      'Spot "numbers that are not numbers" (IDs, ZIP codes, codes) before they break an analysis',
    ],
    body: `
## Why start here?

Before you compute anything, ask: **what kind of variable is this?** The answer decides which summary you may use (mean or only counts?), which chart makes sense (histogram or bar chart?), and later which statistical test applies (t-test or chi-square?). Most "statistics mistakes" in analyst work are really *type* mistakes: averaging a code, sorting a category alphabetically when it has a natural order, or charting an ID.

## The two big families

| Family | Sub-type | What it means | Examples in our data |
|---|---|---|---|
| **Categorical** (qualitative) | **Nominal** | Labels with **no order** | \`insurance_type\`, \`encounter_type\`, \`diagnosis\`, \`category\`, \`merchant\`, \`device\`, \`acquisition_channel\`, \`country\` |
| | **Ordinal** | Labels with a **meaningful order**, but the gaps between them are not equal or not defined | \`segment\` (Mass < Affluent < Private), \`plan\` / \`current_plan\` (Free < Pro < Team), a 1–5 satisfaction rating |
| **Numerical** (quantitative) | **Discrete** | Countable whole numbers | \`length_of_stay\` (days), number of events per user, number of encounters per patient |
| | **Continuous** | Any value in a range (measured, not counted) | \`total_charge\`, \`paid_amount\`, \`amount\`, \`balance\`, time between signup and first project |

Binary flags like \`readmitted_30d\`, \`is_fraud\` and \`status\` (active / canceled) are **categorical with two levels**. Coded as 0/1 they have a superpower: **the mean of a 0/1 column is the proportion of 1s.** \`AVG(readmitted_30d)\` among inpatient stays *is* the readmission rate.

> Money is technically discrete (cents), but we treat it as continuous because the steps are tiny compared with the values. "Discrete vs continuous" is about how you model it, not philosophy.

## Levels of measurement (Stevens' scale)

The classic four levels, from least to most information:

| Level | Order? | Equal intervals? | True zero (ratios make sense)? | Valid summaries |
|---|---|---|---|---|
| **Nominal** | no | no | no | counts, proportions, **mode** |
| **Ordinal** | yes | no | no | + **median**, percentiles, ranks |
| **Interval** | yes | yes | no | + **mean**, standard deviation, differences |
| **Ratio** | yes | yes | yes | + **ratios** ("twice as much"), coefficient of variation |

- **Interval:** differences are meaningful but zero is arbitrary. Temperature in °F: 80° is not "twice as hot" as 40°. Calendar dates and years are interval too: you can subtract dates (that gives a ratio-scale *duration*), but "2024 ÷ 2012" is meaningless. **Credit scores** behave like interval data: a score of 0 does not exist (our scores run from about 540 to 840), so "a 800 score is 1.4× a 570 score" is not a sensible statement, even though the 230-point gap is.
- **Ratio:** a true zero means "none of it". \`total_charge\`, \`length_of_stay\`, \`amount\`, \`monthly_price\`, age. A $10,000 stay really is twice a $5,000 stay.

## Numbers that are not numbers

Some columns are stored as integers but are really **labels**:

- **IDs:** \`patient_id\`, \`txn_id\`, \`user_id\`. The average patient_id is a meaningless number. IDs are for counting and joining, never for arithmetic.
- **ZIP codes, phone numbers, account numbers:** labels. Store them as **text**, or Excel will strip the leading zero (Boston ZIP 02115 becomes 2115) and someone will eventually sum them.
- **Codes:** \`diagnosis_code\` (ICD-10, e.g. E11.9) is a nominal label even when it looks numeric; so are merchant category codes (MCC) in card data and HTTP status codes in product logs.
- **0/1 flags:** numeric in storage, categorical in meaning (but the mean trick above works).

A quick test: **would the average make sense?** If not, it's categorical.

## What each type allows: summaries and charts

| Type | Center | Spread | Good charts |
|---|---|---|---|
| Nominal | mode, proportions | number of categories, concentration (top-N share) | bar chart (sorted by count), not pie charts with 10 slices |
| Ordinal | median, mode | IQR, percentiles | bar chart **in the natural order** (Free → Pro → Team), stacked bars for ratings |
| Discrete numeric | mean, median | SD, IQR | bar chart of counts per value, or histogram if many values |
| Continuous | mean, median | SD, IQR | histogram, box plot, density curve |

Later this matters for tests: **chi-square** compares categorical proportions (fraud rate by category), **t-tests** compare means of numerical data (average charge by insurance type), and **rank-based tests** (Mann-Whitney) are for ordinal or badly skewed data.

## In SQL: a frequency table is the "describe" for categories

\`\`\`sql
SELECT COALESCE(insurance_type, 'Unknown') AS insurance_type,
       COUNT(*) AS n,
       ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 2) AS pct
FROM patients
GROUP BY 1
ORDER BY n DESC;
\`\`\`

Note the \`COALESCE\`: missing values are a category of their own. Dropping them silently changes every percentage.

> **On the job:** In healthcare, \`insurance_type\` (payer mix) is nominal: report shares, not averages. In finance, a risk grade (A, B, C…) is ordinal: you can say "median grade B" but not "average grade 2.4" unless you knowingly treat it as interval. In product, plan tier is ordinal and a NPS 0–10 answer is ordinal (many teams average it anyway; know that it's a convention, not a law).

> **Interview tip:** "What types of data are in this table, and how would you summarize each?" is a common warm-up for take-home cases. Walk the columns: *ID (skip), category (counts and shares), numeric (mean, median, spread, check skew), date (range, trend), flag (rate).*

## Common mistakes
- Averaging an ID or a code.
- Sorting ordinal categories alphabetically (Affluent, Mass, Private) instead of by their order.
- Treating a 0/1 column's mean as an "average flag" instead of reading it as a rate.
- Saying "twice as high" for interval data (temperature, credit score, satisfaction score).
- Forgetting that NULL / blank is its own category.
`,
    resources: [
      yt('types of data nominal ordinal interval ratio statistics', 'Levels of measurement explained'),
      khan('categorical and quantitative variables', 'categorical vs quantitative variables'),
      openIntro('Chapter 1, Introduction to data (types of variables)'),
    ],
    practice: [
      {
        id: 'stats-1-p1', type: 'multi', concept: 'data-types',
        prompt: 'Which `encounters` columns are **categorical** in meaning (even if stored as numbers)? Select all that apply.',
        choices: ['`encounter_type`', '`diagnosis_code`', '`total_charge`', '`readmitted_30d`', '`provider_id`', '`length_of_stay`'],
        answers: [0, 1, 3, 4],
        hint: 'Ask: would the average of this column mean anything?',
        explanation: '`encounter_type` and `diagnosis_code` are nominal labels, `readmitted_30d` is a two-level flag, and `provider_id` is an identifier (a label for joining). `total_charge` (continuous, ratio) and `length_of_stay` (discrete count of days, ratio) are numerical.',
      },
      {
        id: 'stats-1-p2', type: 'mcq', concept: 'levels-of-measurement',
        prompt: 'Customer `segment` takes the values Mass, Affluent and Private. What level of measurement is it, and what is the best "center" summary?',
        choices: ['Nominal; the mean', 'Ordinal; the median or mode (in segment order)', 'Interval; the mean', 'Ratio; the coefficient of variation'],
        answer: 1,
        explanation: 'The segments have a natural order (by wealth) but no defined distance between them, so they are **ordinal**. Median and mode are valid; a mean would require assigning arbitrary numbers. Nominal would ignore the order; interval and ratio need equal spacing.',
      },
      {
        id: 'stats-1-p3', type: 'sql', concept: 'frequency-table',
        prompt: 'Build the payer-mix frequency table for `patients`. Return `insurance_type` (with NULL shown as `\'Unknown\'`), `n` (number of patients) and `pct` (percentage of all patients, rounded to 2 decimals), in that column order.',
        starter: "SELECT COALESCE(insurance_type, 'Unknown') AS insurance_type,\n       COUNT(*) AS n,\n       \nFROM patients\nGROUP BY 1",
        solution: "SELECT COALESCE(insurance_type, 'Unknown') AS insurance_type, COUNT(*) AS n, ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 2) AS pct FROM patients GROUP BY 1",
        hint: 'A window over the grouped result gives the grand total: `SUM(COUNT(*)) OVER ()`. Multiply by 100.0 (not 100) to avoid integer division.',
        explanation: '`ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 2)` divides each group by the grand total. Commercial is the largest payer (41.4%), and 3% of patients have no insurance on file. Leaving those out would quietly inflate every other share.',
      },
      {
        id: 'stats-1-p4', type: 'sql', concept: 'binary-mean',
        prompt: 'For **Inpatient** encounters only, return `n_stays` (number of stays) and `readmit_rate` (the mean of `readmitted_30d`, rounded to 4 decimals), in that order.',
        solution: "SELECT COUNT(*) AS n_stays, ROUND(AVG(readmitted_30d), 4) AS readmit_rate FROM encounters WHERE encounter_type = 'Inpatient'",
        hint: 'The mean of a 0/1 column is the share of 1s.',
        explanation: 'In our data 62 of 364 inpatient stays were readmitted within 30 days: `AVG(readmitted_30d)` = 0.1703, a 17.0% readmission rate. Filtering to Inpatient matters: the flag is always 0 for other visit types, so averaging over all encounters would give a misleading 2.1%.',
      },
      {
        id: 'stats-1-p5', type: 'computed', concept: 'binary-mean',
        prompt: 'Open **customers.csv** in Excel. What **proportion** of all 400 customers are in the **Private** segment (column G)? Enter it as a decimal rounded to 4 places (e.g. 0.1234).',
        query: "SELECT ROUND(AVG(segment = 'Private'), 4) FROM customers",
        tolerance: 0.0001,
        hint: '=COUNTIF(G2:G401,"Private")/COUNTA(G2:G401)',
        explanation: '`=COUNTIF(G2:G401,"Private")/COUNTA(G2:G401)` = 35/400 = 0.0875. For a nominal variable, proportions are the main summary. In SQL, `AVG(segment = \'Private\')` works because a comparison returns 1 or 0.',
      },
    ],
    quiz: [
      {
        id: 'stats-1-q1', type: 'mcq', concept: 'levels-of-measurement',
        prompt: 'Which statement about **credit scores** in our `customers` table (range about 540–840) is valid?',
        choices: [
          'A customer with 800 is twice as creditworthy as one with 400, because 800 ÷ 400 = 2.',
          'The 60-point gap between 620 and 680 is meaningful, but ratios of scores are not.',
          'Credit score is nominal, so only the mode can be reported.',
          'Credit score is ordinal, so a mean is impossible to compute.',
        ],
        answer: 1,
        explanation: 'Credit scores behave like **interval** data: differences are meaningful, but there is no true zero, so ratios are not. They are not nominal (they are ordered numbers), and treating them as interval makes the mean a standard, valid summary.',
      },
      {
        id: 'stats-1-q2', type: 'mcq', concept: 'numbers-not-numbers',
        prompt: 'A colleague reports "the average ZIP code of our members is 60614.3". What is the best response?',
        choices: [
          'Round it to 60614, the typical member location.',
          'ZIP codes are nominal labels; summarize them with counts per ZIP or a map, not a mean.',
          'Use the median ZIP instead, because ZIPs are skewed.',
          'It is fine as long as all members are in Illinois.',
        ],
        answer: 1,
        explanation: 'A ZIP code is a label that happens to be written with digits. Its mean (or median) has no geographic meaning: two ZIPs averaging to a third says nothing. Store them as text, and summarize with counts or a map.',
      },
      {
        id: 'stats-1-q3', type: 'multi', concept: 'levels-of-measurement',
        prompt: 'Which of these are **ratio**-level variables (true zero, so "twice as much" makes sense)? Select all that apply.',
        choices: ['`total_charge`', '`length_of_stay`', 'Temperature in °F', '`monthly_price`', '`credit_score`', '`signup_date`'],
        answers: [0, 1, 3],
        explanation: 'Charges, days of stay and prices all have a real zero ("none"). Temperature in °F and calendar dates are interval: 0°F and year 0 are arbitrary points. Credit score has no meaningful zero either.',
      },
      {
        id: 'stats-1-q4', type: 'sql', concept: 'frequency-table',
        prompt: 'Product team question: how are users split across devices? From `users`, return `device`, `n` (users) and `share` (proportion of all users as a decimal, rounded to 4 places), in that column order.',
        solution: 'SELECT device, COUNT(*) AS n, ROUND(1.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 4) AS share FROM users GROUP BY device',
        hint: '`SUM(COUNT(*)) OVER ()` is the grand total.',
        explanation: '`ROUND(1.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 4)`. Device is nominal: counts and shares are the right summary, and a sorted bar chart is the right picture.',
      },
      {
        id: 'stats-1-q5', type: 'mcq', concept: 'data-types',
        prompt: 'You want to chart how users are spread across `current_plan` (Free, Pro, Team). Which choice is best?',
        choices: ['A histogram of plan', 'A bar chart ordered Free → Pro → Team', 'A line chart with plan on the x-axis', 'A bar chart sorted alphabetically'],
        answer: 1,
        explanation: 'Plan tier is ordinal, so a bar chart in its natural order is clearest. Histograms are for continuous numbers; a line chart implies a continuous x-axis or time; alphabetical order happens to work here but in general hides the ordering (Affluent, Mass, Private would be wrong).',
      },
      {
        id: 'stats-1-q6', type: 'mcq', concept: 'binary-mean',
        prompt: 'In `transactions`, `is_fraud` is 1 for confirmed fraud and 0 otherwise. `SELECT AVG(is_fraud) FROM transactions` returns 0.0103. What does this number mean?',
        choices: ['The average fraud loss is $0.0103', 'About 1.03% of transactions are confirmed fraud', 'The query is invalid because is_fraud is categorical', 'Fraud is 0.0103 standard deviations above normal'],
        answer: 1,
        explanation: 'The mean of a 0/1 flag is the proportion of 1s: 62 of 6,000 transactions, about 1.03%. That is why analysts happily write `AVG(flag)` for conversion, churn, readmission and fraud rates.',
      },
      {
        id: 'stats-1-q7', type: 'mcq', concept: 'data-types',
        prompt: 'Which pairing of variable and type is **wrong**?',
        choices: [
          '`length_of_stay`: numerical, discrete',
          '`amount`: numerical, continuous',
          '`acquisition_channel`: categorical, ordinal',
          '`status` (active / canceled): categorical, binary',
        ],
        answer: 2,
        explanation: 'Acquisition channels (Organic, Paid Search, Social, Email, Referral) have no natural order, so they are **nominal**, not ordinal. The other pairings are correct.',
      },
    ],
    takeaways: [
      'Categorical = nominal (no order) or ordinal (ordered); numerical = discrete (counted) or continuous (measured).',
      'Interval data has meaningful differences; ratio data also has a true zero, so "twice as much" is valid.',
      'IDs, ZIP codes and diagnosis codes are labels: count and join them, never average them.',
      'The mean of a 0/1 column is a rate: readmission, fraud, churn, conversion.',
    ],
    tips: [
      'When you open a new table, write one line per column: type, level, and the summary you will use. It takes two minutes and prevents the most embarrassing errors.',
      'In Excel and Power BI, set ID and ZIP columns to Text on import so they are never summed by default (Power BI will happily show "Sum of patient_id").',
    ],
    reflection: 'Pick one table from each domain (encounters, transactions, users). For each, classify every column by type and level, and name the summary and chart you would use for it.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-2',
    title: 'Center: mean, median, mode, and when each misleads',
    minutes: 45,
    objectives: [
      'Compute mean, median and mode, and explain what each one represents',
      'Choose the right measure of center for skewed data such as medical charges',
      'Use trimmed and weighted means correctly',
      'Compute a median in SQL with window functions, and in Excel with MEDIAN / TRIMMEAN',
    ],
    body: `
## Three answers to "what is typical?"

| Measure | Intuition | Formula | Sensitive to outliers? |
|---|---|---|---|
| **Mean** (average) | the balance point: where the data would balance on a seesaw | \`x̄ = Σx / n\` | **very** |
| **Median** | the middle value: half the data is below, half above | middle value of the sorted data (average of the two middle values when n is even) | barely |
| **Mode** | the most common value | most frequent value | no, but can be unstable or non-unique |

## Worked example: medical charges in our data

\`\`\`text
encounters.total_charge (n = 3,000)
mean   = $5,135.13
median = $1,739.34
\`\`\`

The mean is almost **three times** the median. Only about 29% of encounters cost more than the "average" encounter. Why? A few very expensive inpatient stays (up to $61,708) pull the mean up, while the median only cares about the middle position. This is a **right-skewed** distribution (next lessons), and it is the normal state of affairs for healthcare costs, income, transaction amounts, session lengths and revenue per customer.

**So which one do you report?**
- **"What does a typical patient pay?"** → the **median**. The mean would overstate what most patients see.
- **"What will next year's 3,000 encounters cost in total?"** → the **mean**, because total = mean × n. Budgets, revenue forecasts and capacity planning need the mean, outliers included.

Both are "correct". They answer different questions. Good analysts report both when the data is skewed and say why they differ.

## Mode

The mode is the only center for **nominal** data: the most common diagnosis, the most popular merchant, the device most users have. In our data the most common diagnoses are *Upper respiratory infection* and *Low back pain*, **tied at 312 encounters each**: a mode can be non-unique. For continuous data (charges to the cent) every value is unique, so the mode is useless unless you bin the values first.

## Trimmed mean: a compromise

A **trimmed mean** drops a fixed percentage from each end, then averages the rest. Excel: \`=TRIMMEAN(range, 0.1)\` removes **10% in total** (5% from each end; Excel rounds the number removed down to an even count). For our 3,000 charges that drops the 150 lowest and 150 highest:

\`\`\`text
mean          $5,135
10% trimmed   $3,951
median        $1,739
\`\`\`

Trimmed means are used where a few extreme values are expected but you still want "average-like" behavior: Olympic judging, some inflation measures (the Dallas Fed trimmed-mean PCE), and robust KPI reporting.

## Weighted mean: when rows are not equally important

\`\`\`text
weighted mean = Σ(wᵢ · xᵢ) / Σwᵢ
\`\`\`

Our product sells two paid plans: **Pro at $12** and **Team at $29**. The "average plan price" is (12 + 29) / 2 = **$20.50**. But the average price **a subscriber pays** weights each price by how many subscribers chose it: 212 Pro and 83 Team, so

\`\`\`text
(212 × 12 + 83 × 29) / (212 + 83) = 4,951 / 295 = $16.78
\`\`\`

That $16.78 is what you multiply by subscriber count to get revenue. Using $20.50 would overstate monthly revenue by 22%.

The same trap appears as the **"average of averages"**: averaging per-group rates ignores group sizes. Averaging the four per-visit-type average charges gives about $6,238, not the true $5,135, because small groups (Inpatient: 364 rows) count as much as big ones (Outpatient: 1,656). Always go back to the raw rows, or weight by n.

## Median in SQL

SQLite (and several warehouses) have no MEDIAN function, and it is a favorite interview question. The pattern: number the sorted rows, then keep the middle one or two.

\`\`\`sql
WITH ranked AS (
  SELECT total_charge,
         ROW_NUMBER() OVER (ORDER BY total_charge) AS rn,
         COUNT(*)     OVER ()                      AS n
  FROM encounters
)
SELECT AVG(total_charge) AS median_charge
FROM ranked
WHERE rn IN ((n + 1) / 2, (n + 2) / 2);   -- integer division
\`\`\`

With n = 3,000: (3001)/2 = 1500 and (3002)/2 = 1501, so we average rows 1500 and 1501. With an odd n, both expressions give the same middle row. For a **median per group**, add \`PARTITION BY encounter_type\` to both window functions and \`GROUP BY encounter_type\` at the end.

> **Dialect note:** PostgreSQL has \`PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY x)\`; Snowflake, BigQuery (\`APPROX_QUANTILES\` or \`PERCENTILE_CONT\` as a window function), SQL Server (\`PERCENTILE_CONT … OVER ()\`) and Databricks have their own. The window-function pattern above works everywhere.

## In Excel
- \`=AVERAGE(H2:H3001)\`, \`=MEDIAN(H2:H3001)\`, \`=MODE.SNGL(J2:J3001)\` (or \`MODE.MULT\` for ties), \`=TRIMMEAN(H2:H3001, 0.1)\`
- Weighted mean: \`=SUMPRODUCT(prices, counts) / SUM(counts)\`
- Blanks are ignored by all of these, just like SQL ignores NULL in AVG.

> **On the job:** Hospitals report **median length of stay** and median charges because a few very long stays distort the mean; CMS cost reports, by contrast, need totals, hence means. Banks report median household balances to customers but use mean exposure for loss forecasts. Product teams report **median session length** and **mean revenue per user (ARPU)**: same company, different questions.

> **Interview tip:** "Mean or median for house prices / salaries / order values?" The strong answer is: *"Median for the typical case because the data is right-skewed; mean when I need totals. I'd report both and check how far apart they are: a big gap is itself a signal of skew or outliers."* Then be ready to write the SQL median.

## Common mistakes
- Reporting the mean of a skewed metric as "typical".
- Averaging averages (or rates) across groups of different sizes.
- Computing a median with \`LIMIT 1 OFFSET n/2\` and forgetting the even-n case.
- Forgetting that AVG ignores NULLs: is a missing value "zero" or "unknown"? Decide explicitly.
`,
    resources: [
      yt('statquest mean median mode', 'Mean, median and mode intuition'),
      khan('mean median and mode', 'measures of center'),
      openIntro('Chapter 2, Summarizing data (2.1 numerical data)'),
    ],
    downloads: ['encounters', 'customers', 'subscriptions'],
    practice: [
      {
        id: 'stats-2-p1', type: 'sql', concept: 'median-sql',
        prompt: 'Return the **mean** and **median** `total_charge` across all encounters as `mean_charge` and `median_charge`, both rounded to 2 decimals, in that order (one row).',
        starter: 'WITH ranked AS (\n  SELECT total_charge,\n         ROW_NUMBER() OVER (ORDER BY total_charge) AS rn,\n         COUNT(*) OVER () AS n\n  FROM encounters\n)\nSELECT ',
        solution: 'WITH ranked AS (SELECT total_charge, ROW_NUMBER() OVER (ORDER BY total_charge) AS rn, COUNT(*) OVER () AS n FROM encounters) SELECT ROUND((SELECT AVG(total_charge) FROM encounters), 2) AS mean_charge, ROUND(AVG(total_charge), 2) AS median_charge FROM ranked WHERE rn IN ((n + 1) / 2, (n + 2) / 2)',
        hint: 'The median is AVG over the middle rows: `WHERE rn IN ((n + 1) / 2, (n + 2) / 2)`. The mean can come from a scalar subquery on the whole table.',
        explanation: 'Mean $5,135.13 vs median $1,739.34. The mean is nearly 3× the median: a strong sign of right skew, driven by expensive inpatient stays.',
      },
      {
        id: 'stats-2-p2', type: 'sql', concept: 'median-sql',
        prompt: 'Compute the median charge **per visit type**. Return `encounter_type`, `mean_charge` and `median_charge` (both rounded to 2 decimals), in that order, one row per type.',
        solution: 'WITH ranked AS (SELECT encounter_type, total_charge, ROW_NUMBER() OVER (PARTITION BY encounter_type ORDER BY total_charge) AS rn, COUNT(*) OVER (PARTITION BY encounter_type) AS n, AVG(total_charge) OVER (PARTITION BY encounter_type) AS mean_c FROM encounters) SELECT encounter_type, ROUND(MAX(mean_c), 2) AS mean_charge, ROUND(AVG(total_charge), 2) AS median_charge FROM ranked WHERE rn IN ((n + 1) / 2, (n + 2) / 2) GROUP BY encounter_type',
        hint: 'Add `PARTITION BY encounter_type` to ROW_NUMBER and COUNT. A third window, `AVG(total_charge) OVER (PARTITION BY encounter_type)`, carries the group mean; take MAX() of it after filtering to the middle rows.',
        explanation: 'Every visit type is right-skewed on its own (Inpatient: mean $13,368 vs median $5,146). Splitting by type does not remove the skew, so the median stays the better "typical" figure within each group.',
      },
      {
        id: 'stats-2-p3', type: 'computed', concept: 'trimmed-mean',
        prompt: 'Open **encounters.csv**. Compute the **10% trimmed mean** of `total_charge` (column H) with `TRIMMEAN`. Enter it rounded to 2 decimals.',
        query: 'WITH r AS (SELECT total_charge, ROW_NUMBER() OVER (ORDER BY total_charge) AS rn FROM encounters) SELECT ROUND(AVG(total_charge), 2) FROM r WHERE rn BETWEEN 151 AND 2850',
        tolerance: 0.01,
        hint: '=TRIMMEAN(H2:H3001, 0.1). The 0.1 is the total share removed, split evenly between both ends.',
        explanation: '`=TRIMMEAN(H2:H3001, 0.1)` drops the 150 lowest and 150 highest charges: about $3,951, between the median ($1,739) and the mean ($5,135). The SQL equivalent averages rows 151 to 2,850 of the sorted data.',
      },
      {
        id: 'stats-2-p4', type: 'sql', concept: 'weighted-mean',
        prompt: 'Compare two "average prices" from `subscriptions`. Return `avg_of_plan_prices` (the simple average of the **distinct** plan prices) and `avg_price_per_subscription` (the average `monthly_price` over all subscriptions, which weights each price by its number of subscribers), both rounded to 2 decimals, in that order.',
        solution: 'SELECT ROUND((SELECT AVG(DISTINCT monthly_price) FROM subscriptions), 2) AS avg_of_plan_prices, ROUND(AVG(monthly_price), 2) AS avg_price_per_subscription FROM subscriptions',
        hint: '`AVG(DISTINCT monthly_price)` averages each price once. Plain `AVG(monthly_price)` averages over rows, i.e. weights by subscribers.',
        explanation: '$20.50 vs $16.78. Most subscribers chose the cheaper Pro plan, so the subscriber-weighted average is much lower. Revenue = weighted average × subscribers, never the simple average of the price list.',
      },
      {
        id: 'stats-2-p5', type: 'mcq', concept: 'choose-center',
        prompt: 'A hospital CFO asks: "What will our 3,000 encounters next year bring in, in total charges, if volume and prices stay flat?" Which statistic from this year do you multiply by 3,000?',
        choices: ['The median charge', 'The mean charge', 'The mode of the charges', 'The 10% trimmed mean'],
        answer: 1,
        explanation: 'Total = mean × n, by definition. The median ($1,739) would forecast $5.2M instead of the actual-scale $15.4M, because it ignores how large the expensive stays are. The mode is meaningless for continuous charges, and a trimmed mean deliberately throws away the costly tail that a budget must include.',
      },
    ],
    quiz: [
      {
        id: 'stats-2-q1', type: 'mcq', concept: 'choose-center',
        prompt: 'In our data, inpatient stays have a mean charge of $13,368 and a median of $5,146. What does that tell you most directly?',
        choices: [
          'The distribution is left-skewed',
          'A minority of very expensive stays pull the mean far above the typical stay',
          'Most stays cost more than $13,368',
          'The data has errors, because mean and median should be equal',
        ],
        answer: 1,
        explanation: 'Mean far above median = a long right tail. By the definition of the median, half of stays cost less than $5,146, so most stays cost *less* than the mean. Mean and median are only equal for symmetric distributions; a gap is not an error.',
      },
      {
        id: 'stats-2-q2', type: 'computed', concept: 'median-excel',
        prompt: 'Open **customers.csv**. What is the **median** `credit_score` (column F)? Blanks mean "not on file" and must be ignored (Excel does that automatically). Enter the value (round to 1 decimal if needed).',
        query: 'WITH r AS (SELECT credit_score, ROW_NUMBER() OVER (ORDER BY credit_score) AS rn, COUNT(*) OVER () AS n FROM customers WHERE credit_score IS NOT NULL) SELECT AVG(credit_score) FROM r WHERE rn IN ((n + 1) / 2, (n + 2) / 2)',
        tolerance: 0.05,
        hint: '=MEDIAN(F2:F401)',
        explanation: '`=MEDIAN(F2:F401)`. Excel skips the 15 blank cells, so the median is over 385 scores. In SQL you must filter `WHERE credit_score IS NOT NULL` *before* numbering rows, or the NULLs (sorted first) shift the middle position.',
      },
      {
        id: 'stats-2-q3', type: 'sql', concept: 'mode',
        prompt: 'What is the **mode** of `length_of_stay` for **Inpatient** encounters? Return one row with `length_of_stay` and `n` (the number of stays with that length), in that order.',
        solution: "SELECT length_of_stay, COUNT(*) AS n FROM encounters WHERE encounter_type = 'Inpatient' GROUP BY length_of_stay ORDER BY n DESC, length_of_stay LIMIT 1",
        hint: 'GROUP BY the value, order by the count descending, keep the top row (add a tie-breaker).',
        explanation: 'A 4-day stay is the most common (56 stays). Mode = GROUP BY + ORDER BY count DESC + LIMIT 1. Always add a tie-breaker, because modes can tie (as the top two diagnoses do in our data).',
      },
      {
        id: 'stats-2-q4', type: 'numeric', concept: 'weighted-mean',
        prompt: 'A health system has two hospitals. Hospital A discharged **800** patients with a **10%** readmission rate; Hospital B discharged **200** patients with a **25%** rate. What is the **system-wide** readmission rate? Enter a decimal rounded to 3 places (e.g. 0.123).',
        answer: 0.13,
        tolerance: 0.0005,
        hint: 'Weight each rate by its number of discharges: total readmissions / total discharges.',
        explanation: '(800 × 0.10 + 200 × 0.25) / 1,000 = (80 + 50) / 1,000 = **0.130**. The unweighted "average of the two rates" (0.175) is wrong because Hospital A has four times as many patients.',
      },
      {
        id: 'stats-2-q5', type: 'mcq', concept: 'outlier-sensitivity',
        prompt: 'A data-entry error adds one encounter with a $5,000,000 charge to our 3,000 encounters. Roughly what happens?',
        choices: [
          'The mean rises by about $1,700; the median barely moves',
          'The median rises by about $1,700; the mean barely moves',
          'Both rise by about $5,000,000 / 2',
          'Neither changes, because one row out of 3,001 is negligible',
        ],
        answer: 0,
        explanation: 'The mean absorbs the extra $5M spread over 3,001 rows: about +$1,665. The median only shifts by half a position in the sorted list, a change of a few dollars. One bad value can move a mean a lot; that is why you check medians and maxima when validating data.',
      },
      {
        id: 'stats-2-q6', type: 'sql', concept: 'median-sql',
        prompt: 'Finance question: for **Travel** transactions, return `mean_spend` and `median_spend`, computed on the **absolute value** of `amount` (spending is stored as negative), both rounded to 2 decimals, in that order.',
        solution: "WITH r AS (SELECT ABS(amount) AS spend, ROW_NUMBER() OVER (ORDER BY ABS(amount)) AS rn, COUNT(*) OVER () AS n FROM transactions WHERE category = 'Travel') SELECT ROUND((SELECT AVG(ABS(amount)) FROM transactions WHERE category = 'Travel'), 2) AS mean_spend, ROUND(AVG(spend), 2) AS median_spend FROM r WHERE rn IN ((n + 1) / 2, (n + 2) / 2)",
        hint: 'Same pattern as the charges median, but on ABS(amount) and filtered to Travel. Order the window by ABS(amount) too.',
        explanation: 'Taking ABS first matters: sorting the raw negative amounts would put the biggest purchases *first*, but the median of |amount| is the same either way here. The mean is above the median because a handful of very large (fraudulent) travel charges stretch the right tail.',
      },
      {
        id: 'stats-2-q7', type: 'mcq', concept: 'average-of-averages',
        prompt: 'Your manager averages the four per-visit-type mean charges (Emergency, Inpatient, Outpatient, Telehealth) and calls it "the average encounter charge". What is wrong?',
        choices: [
          'Nothing: averaging group means always gives the overall mean',
          'It ignores group sizes; the overall mean must weight each group mean by its number of encounters',
          'Means cannot be averaged; only medians can',
          'It should use the mode of the four means',
        ],
        answer: 1,
        explanation: 'An average of averages equals the overall mean only when all groups are the same size. Here Inpatient (364 rows, mean $13,368) counts as much as Outpatient (1,656 rows), giving about $6,238 instead of the true $5,135. Weight by n, or compute from the raw rows. (Averaging medians is no better.)',
      },
    ],
    takeaways: [
      'Mean = balance point (needed for totals); median = middle value (the "typical" case); mode = most common (the only center for nominal data).',
      'In right-skewed data (charges, income, spend) the mean sits well above the median. Report both and explain the gap.',
      'Weighted mean = Σ(w·x) / Σw. Averages of averages are wrong unless the groups are the same size.',
      'SQL median: ROW_NUMBER + COUNT window, keep rows (n+1)/2 and (n+2)/2, AVG them.',
    ],
    tips: [
      'Make "mean vs median" your first sanity check on any numeric column. A big gap means skew or outliers worth investigating before you build a chart or a model.',
      'Practice writing the SQL median from memory until it takes under two minutes. It is one of the most frequently asked SQL interview questions.',
    ],
    reflection: 'Explain to a non-technical hospital manager why the "average charge" ($5,135) is so different from what a typical patient is billed ($1,739), and when each number is the right one to use.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-3',
    title: 'Spread: range, IQR, variance and standard deviation',
    minutes: 50,
    objectives: [
      'Explain range, IQR, variance and standard deviation in plain language',
      'Compute population vs sample variance and explain why the sample version divides by n − 1',
      'Compare variability across groups with the coefficient of variation',
      'Compute standard deviation in SQL without a STDEV function, and choose STDEV.S vs STDEV.P in Excel',
    ],
    body: `
## Why spread matters as much as center

Two bank branches both average $2,000 in daily cash withdrawals. One sees $1,900–$2,100 every day; the other swings from $200 to $9,000. Same mean, completely different staffing and cash-reserve decisions. **Center tells you where the data is; spread tells you how much you can trust "typical".**

## Range

\`range = max − min\`. Easy, but it depends on only two values, so one outlier dominates it. Our charges range from $54 to $61,709: that says more about one extreme stay than about the data.

## Interquartile range (IQR)

Sort the data and split it into quarters. **Q1** is the 25th percentile, **Q3** the 75th. \`IQR = Q3 − Q1\` is the width of the **middle 50%**. Like the median, it ignores the tails, so it's the robust choice for skewed data. (You'll compute quartiles precisely in the percentiles lesson; Excel: \`=QUARTILE.INC(range, 3) − QUARTILE.INC(range, 1)\`.)

## Variance and standard deviation

Intuition: **the typical distance of a value from the mean.**

1. Take each value's deviation from the mean: \`x − x̄\`
2. Square it (so negatives don't cancel positives, and big misses count more)
3. Average the squares → **variance**
4. Take the square root to get back to the original units → **standard deviation (SD)**

\`\`\`text
Population (you have every member):   σ² = Σ(x − μ)² / N        σ = √σ²
Sample (a subset used to estimate):   s² = Σ(x − x̄)² / (n − 1)   s = √s²
\`\`\`

### Worked example by hand

Five inpatient stays last 2, 4, 4, 5 and 10 days. Mean = 25 / 5 = 5.

| x | x − x̄ | (x − x̄)² |
|---|---|---|
| 2 | −3 | 9 |
| 4 | −1 | 1 |
| 4 | −1 | 1 |
| 5 | 0 | 0 |
| 10 | 5 | 25 |
| | **sum** | **36** |

- Population: σ² = 36 / 5 = 7.2, σ ≈ **2.68 days**
- Sample: s² = 36 / 4 = 9, s = **3 days**

### Why n − 1? (Bessel's correction)

A sample's values are, on average, closer to **their own** mean x̄ than to the true population mean μ, because x̄ was computed from those very values. So Σ(x − x̄)² systematically **underestimates** the spread around μ. Dividing by n − 1 instead of n inflates the estimate just enough to remove that bias on average. Another way to say it: once you know x̄, only n − 1 deviations are free to vary (the last one is forced, since deviations sum to zero). That count of free values is the **degrees of freedom**, an idea you'll see again in t-tests.

In practice: with n = 3,000 the difference is 0.02%; with n = 5 it's 12%. Use the sample version (n − 1) whenever your data is a sample used to say something about a bigger population, which is almost always the case in analytics (this year's patients stand in for "patients in general").

### Units

- Variance is in **squared** units (dollars²), which is hard to interpret. That's why we report the SD.
- SD is in the original units: "charges typically differ from the mean by about $7,900."
- Adding a constant to every value does **not** change the SD. Multiplying every value by c multiplies the SD by |c|.

## Standard deviation in SQL (no STDEV function)

Expand the square: Σ(x − x̄)² / N = **mean of the squares − square of the mean**. So:

\`\`\`sql
SELECT
  AVG(total_charge * total_charge) - AVG(total_charge) * AVG(total_charge)            AS var_pop,
  SQRT(AVG(total_charge * total_charge) - AVG(total_charge) * AVG(total_charge))      AS sd_pop,
  SQRT((AVG(total_charge * total_charge) - AVG(total_charge) * AVG(total_charge))
       * COUNT(total_charge) / (COUNT(total_charge) - 1.0))                            AS sd_sample
FROM encounters;
\`\`\`

Multiplying the population variance by n / (n − 1) converts it to the sample variance. Note the \`1.0\` to force decimal division, and \`COUNT(col)\` (not \`COUNT(*)\`) so NULLs are excluded consistently with AVG. For very large or very similar numbers this one-pass formula can lose precision; a two-pass version with a CTE (compute the mean first, then \`AVG((x − mean) * (x − mean))\`) is numerically safer. Most warehouses also have \`STDDEV_SAMP\` / \`STDDEV_POP\` (PostgreSQL, Snowflake, BigQuery) or \`STDEV\` / \`STDEVP\` (SQL Server).

In our data, sample SD of total_charge ≈ **$7,875**, larger than the mean ($5,135). For skewed, non-negative data that's a sign the SD is being driven by the long tail.

## Excel: STDEV.S vs STDEV.P

| Function | Divides by | Use when |
|---|---|---|
| \`STDEV.S\` / \`VAR.S\` | n − 1 | your data is a **sample** (default choice for analysis) |
| \`STDEV.P\` / \`VAR.P\` | N | your data **is** the entire population and you only want to describe it |

The old \`STDEV\` and \`STDEVP\` are the same as \`.S\` and \`.P\` (kept for compatibility). Power BI's DAX has \`STDEV.S\` and \`STDEV.P\` too.

## Coefficient of variation (CV)

\`CV = SD / mean\` (often shown as a %). It's unitless, so it compares variability across groups with very different scales: a $1,625 SD is large for Telehealth visits (mean $1,406) but small for inpatient stays (mean $13,368)… or is it? CV says: Telehealth 116%, Inpatient 116%. **Relative** to their size, both are equally variable. Use the CV only for ratio data with positive means (not temperatures, not net amounts that can be negative).

> **On the job:** In **finance**, SD of returns *is* "volatility", the core risk measure (and the denominator of the Sharpe ratio). In **healthcare**, variation in length of stay or cost for the same diagnosis is a quality signal: hospitals track it to find unwarranted variation between providers. In **product**, high variance in a metric means A/B tests need more users to detect a change (you'll see this in the experiments module: sample size grows with σ²).

> **Interview tip:** Expect "Why do we divide by n − 1?" Answer in two sentences: *"The sample mean is fitted to the sample, so deviations from it are too small on average. Dividing by n − 1 corrects that bias; it's called Bessel's correction and reflects the n − 1 degrees of freedom."* Also be ready to compute SD in SQL without a built-in function.

## Common mistakes
- Reporting variance instead of SD to stakeholders (squared dollars mean nothing to a CFO).
- Using STDEV.P on a sample (slightly too small; matters for small n).
- Comparing SDs across groups of different scale without the CV.
- Describing skewed data with mean ± SD ("$5,135 ± $7,875" implies negative charges!). Use median and IQR instead.
`,
    resources: [
      yt('statquest standard deviation variance', 'Variance and standard deviation'),
      yt('why divide by n-1 sample variance bessel correction', 'Why n − 1? Bessel\'s correction'),
      khan('sample variance and standard deviation', 'variance and standard deviation'),
    ],
    downloads: ['encounters', 'customers', 'transactions'],
    practice: [
      {
        id: 'stats-3-p1', type: 'sql', concept: 'sd-sql',
        prompt: 'Compute the spread of `total_charge` across all encounters. Return `sd_pop` (population SD) and `sd_sample` (sample SD, n − 1), both rounded to 2 decimals, in that order.',
        starter: 'SELECT\n  SQRT(AVG(total_charge * total_charge) - AVG(total_charge) * AVG(total_charge)) AS sd_pop,\n  \nFROM encounters',
        solution: 'SELECT ROUND(SQRT(AVG(total_charge * total_charge) - AVG(total_charge) * AVG(total_charge)), 2) AS sd_pop, ROUND(SQRT((AVG(total_charge * total_charge) - AVG(total_charge) * AVG(total_charge)) * COUNT(total_charge) / (COUNT(total_charge) - 1.0)), 2) AS sd_sample FROM encounters',
        hint: 'Sample variance = population variance × n / (n − 1). Use `COUNT(total_charge) - 1.0` so the division is decimal.',
        explanation: 'sd_pop ≈ $7,874.06 and sd_sample ≈ $7,875.37. With n = 3,000 the n − 1 correction changes the answer by only $1.31; with a handful of rows it would matter a lot.',
      },
      {
        id: 'stats-3-p2', type: 'computed', concept: 'stdev-excel',
        prompt: 'Open **customers.csv**. Compute the **sample standard deviation** of `credit_score` (column F) with `STDEV.S`. Enter it rounded to 2 decimals.',
        query: 'SELECT ROUND(SQRT((AVG(credit_score * credit_score) - AVG(credit_score) * AVG(credit_score)) * COUNT(credit_score) / (COUNT(credit_score) - 1.0)), 2) FROM customers',
        tolerance: 0.01,
        hint: '=STDEV.S(F2:F401). Blank cells are ignored.',
        explanation: '`=STDEV.S(F2:F401)` ≈ 86.50 points on 385 non-blank scores. The SQL check reproduces it with `COUNT(credit_score)` (non-NULL rows) in the n / (n − 1) factor.',
      },
      {
        id: 'stats-3-p3', type: 'sql', concept: 'coefficient-of-variation',
        prompt: 'Compare variability across visit types. For each `encounter_type` return `n`, `mean_charge`, `sd_charge` (sample SD) and `cv_pct` (100 × sd / mean), with the last three rounded to 2 decimals, in that column order.',
        solution: 'SELECT encounter_type, COUNT(*) AS n, ROUND(AVG(total_charge), 2) AS mean_charge, ROUND(SQRT((AVG(total_charge * total_charge) - AVG(total_charge) * AVG(total_charge)) * COUNT(*) / (COUNT(*) - 1.0)), 2) AS sd_charge, ROUND(100 * SQRT((AVG(total_charge * total_charge) - AVG(total_charge) * AVG(total_charge)) * COUNT(*) / (COUNT(*) - 1.0)) / AVG(total_charge), 2) AS cv_pct FROM encounters GROUP BY encounter_type',
        hint: 'Write the sample SD expression once, check it, then copy it into the CV column and divide by AVG(total_charge).',
        explanation: 'SDs range from about $1,625 (Telehealth) to $15,475 (Inpatient), a 10× difference, but every CV is between about 115% and 119%. Relative to their size, all visit types are about equally variable in our data. Without the CV you would conclude inpatient charges are "much more variable".',
      },
      {
        id: 'stats-3-p4', type: 'numeric', concept: 'variance-by-hand',
        prompt: 'Five inpatient stays last **2, 4, 4, 5 and 10** days. Compute the **sample** standard deviation (divide by n − 1). Enter it rounded to 2 decimals.',
        answer: 3,
        tolerance: 0.005,
        hint: 'Mean = 5. Squared deviations: 9, 1, 1, 0, 25.',
        explanation: 'Sum of squared deviations = 36. Sample variance = 36 / 4 = 9, so s = **3.00** days. (Population SD would be √(36/5) ≈ 2.68.)',
      },
      {
        id: 'stats-3-p5', type: 'mcq', concept: 'bessel-correction',
        prompt: 'Why does the sample variance divide by n − 1 instead of n?',
        choices: [
          'To make the formula easier to compute by hand',
          'Because deviations from the sample\'s own mean are too small on average; n − 1 removes that bias',
          'Because one value is always an outlier and must be dropped',
          'Because Excel requires it for samples larger than 30',
        ],
        answer: 1,
        explanation: 'The sample mean is computed from the same data, so it sits closer to those values than the true population mean does. Squared deviations from x̄ therefore underestimate the population variance, and dividing by n − 1 (the degrees of freedom) corrects it. Nothing is dropped, and it applies at every sample size.',
      },
    ],
    quiz: [
      {
        id: 'stats-3-q1', type: 'numeric', concept: 'variance-by-hand',
        prompt: 'Daily support tickets over five days: **10, 12, 14, 16, 18**. What is the **sample** standard deviation? Round to 2 decimals.',
        answer: 3.16,
        tolerance: 0.006,
        hint: 'Mean = 14; squared deviations are 16, 4, 0, 4, 16.',
        explanation: 'Sum of squared deviations = 40; sample variance = 40 / 4 = 10; s = √10 ≈ **3.16** tickets.',
      },
      {
        id: 'stats-3-q2', type: 'computed', concept: 'stdev-excel',
        prompt: 'Open **transactions.csv**. Compute the **sample** standard deviation of `amount` (column D) for **Travel** transactions only (column E = "Travel"). Enter it rounded to 2 decimals.',
        query: "SELECT ROUND(SQRT((AVG(amount * amount) - AVG(amount) * AVG(amount)) * COUNT(amount) / (COUNT(amount) - 1.0)), 2) FROM transactions WHERE category = 'Travel'",
        tolerance: 0.01,
        hint: 'Filter to Travel and use =STDEV.S on the visible amounts, or in Excel 365: =STDEV.S(FILTER(D2:D6001, E2:E6001="Travel")).',
        explanation: '`=STDEV.S(FILTER(D2:D6001, E2:E6001="Travel"))`. The negative sign of spending does not matter: SD measures distance from the mean, so it is the same for amount and −amount.',
      },
      {
        id: 'stats-3-q3', type: 'sql', concept: 'sd-sql',
        prompt: 'For each spending category (exclude `\'Deposit\'`), return `category`, `mean_spend` (mean of ABS(amount)) and `sd_spend` (sample SD of amount), both rounded to 2 decimals, in that column order.',
        solution: "SELECT category, ROUND(AVG(ABS(amount)), 2) AS mean_spend, ROUND(SQRT((AVG(amount * amount) - AVG(amount) * AVG(amount)) * COUNT(*) / (COUNT(*) - 1.0)), 2) AS sd_spend FROM transactions WHERE category <> 'Deposit' GROUP BY category",
        hint: 'Spending amounts are all negative here, so the SD of amount equals the SD of ABS(amount).',
        explanation: 'Travel has both the largest mean spend and the largest SD. To compare "how unpredictable" categories are regardless of size, divide SD by mean (the CV).',
      },
      {
        id: 'stats-3-q4', type: 'mcq', concept: 'stdev-excel',
        prompt: 'You analyze this year\'s 3,000 encounters to estimate next year\'s charge variability. Which Excel function fits best, and how much does the choice matter here?',
        choices: [
          'STDEV.P; it matters a lot because n is large',
          'STDEV.S; with n = 3,000 the result differs from STDEV.P by only about 0.02%',
          'VAR.P; variance is easier to explain than SD',
          'Either STDEV.S or AVERAGE, since both measure spread',
        ],
        answer: 1,
        explanation: 'This year\'s data is a sample of the process you want to describe, so STDEV.S is the principled choice. The ratio between the two is √(n/(n−1)), which is 1.0002 for n = 3,000. For n = 5 it would be 1.12. Variance (squared dollars) is harder to explain, and AVERAGE is a center, not a spread.',
      },
      {
        id: 'stats-3-q5', type: 'numeric', concept: 'sd-properties',
        prompt: 'Charges have a sample SD of **$4,000**. The hospital raises **every** price by **3%**. What is the new SD in dollars?',
        answer: 4120,
        tolerance: 0.5,
        hint: 'Multiplying every value by c multiplies the SD by |c|.',
        explanation: 'SD × 1.03 = **$4,120**. A flat +$100 on every charge, in contrast, would leave the SD unchanged: shifting all values moves the mean, not the distances from it.',
      },
      {
        id: 'stats-3-q6', type: 'multi', concept: 'spread-measures',
        prompt: 'Which statements are true? Select all that apply.',
        choices: [
          'Variance is expressed in squared units of the data',
          'The range depends on only two values, so it is very sensitive to outliers',
          'The IQR is the width of the middle 50% of the data',
          'A larger SD always means a larger CV',
          'For heavily right-skewed charges, median and IQR describe the typical case better than mean ± SD',
        ],
        answers: [0, 1, 2, 4],
        explanation: 'CV = SD / mean, so a larger SD can come with a *smaller* CV if the mean is larger still (e.g. Inpatient SD is 10× Telehealth\'s, but the CVs are about equal). All other statements are true.',
      },
      {
        id: 'stats-3-q7', type: 'mcq', concept: 'coefficient-of-variation',
        prompt: 'Fund A has mean monthly return 2% with SD 4%. Fund B has mean 0.5% with SD 2%. Which statement is correct?',
        choices: [
          'B is riskier in absolute terms because its mean is lower',
          'A has more absolute volatility (SD 4% vs 2%), but less volatility per unit of return (CV 2 vs 4)',
          'They are equally risky because both CVs are 2',
          'You cannot compare them without the median',
        ],
        answer: 1,
        explanation: 'Absolute volatility is the SD: A (4%) > B (2%). Relative to return, CV_A = 4/2 = 2 and CV_B = 2/0.5 = 4, so B gives less return per unit of risk. Finance usually frames this as a return-to-risk ratio (the Sharpe ratio is essentially the inverse of a CV on excess returns).',
      },
    ],
    takeaways: [
      'Range is fragile; IQR (Q3 − Q1) is robust; SD is the typical distance from the mean, in the data\'s own units.',
      'Sample variance divides by n − 1 (Bessel\'s correction) because deviations from the sample mean are too small on average.',
      'SQL without STDEV: variance = AVG(x²) − AVG(x)²; multiply by n/(n − 1) for the sample version; then SQRT.',
      'CV = SD / mean compares variability across groups of different scale (ratio data with positive means only).',
    ],
    tips: [
      'Default to STDEV.S in Excel and DAX. Reach for STDEV.P only when you truly have the whole population and only want to describe it.',
      'If mean ± 2 SD would include impossible values (negative charges or days), the data is skewed: switch to median and IQR for the summary.',
    ],
    reflection: 'Explain to a teammate, without formulas first, what a standard deviation of $7,875 in encounter charges means, why the sample version divides by n − 1, and why the CV shows inpatient and telehealth charges are about equally variable.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-4',
    title: 'Shape: distributions, skew and histograms',
    minutes: 45,
    objectives: [
      'Read a histogram and describe a distribution by its center, spread, shape and unusual features',
      'Recognize right skew, left skew, bimodal and uniform shapes, and name business examples of each',
      'Show how bin width changes the story a histogram tells',
      'Use a log transform for right-skewed data and interpret the result (geometric mean)',
    ],
    body: `
## Describing a distribution: the four things to say

A **distribution** tells you which values occur and how often. When you describe one, always cover:

1. **Shape**: symmetric, skewed, how many peaks
2. **Center**: mean and/or median
3. **Spread**: SD and/or IQR
4. **Unusual features**: outliers, gaps, spikes at round numbers, impossible values

## Histograms

A **histogram** groups a numeric variable into bins and draws a bar for the count in each. (A *bar chart* is for categories; a histogram is for numbers, so its bars touch.) In SQL you build one with integer division:

\`\`\`sql
SELECT CAST(total_charge / 5000 AS INTEGER) * 5000 AS bin_start,
       COUNT(*) AS n
FROM encounters
GROUP BY bin_start
ORDER BY bin_start;
\`\`\`

In Excel: Insert → Charts → **Histogram** (set bin width under Format Axis), or the Data Analysis ToolPak's Histogram tool, or \`=FREQUENCY(data, bins)\`.

## The common shapes

| Shape | What it looks like | Mean vs median | Examples |
|---|---|---|---|
| **Symmetric / bell-shaped** | mirror image around the center | mean ≈ median | measurement error, heights, averages of many values (the CLT, later) |
| **Right-skewed** (positive skew) | long tail to the **right** | mean **>** median | **medical charges**, income, transaction amounts, session length, revenue per customer, claims |
| **Left-skewed** (negative skew) | long tail to the **left** | mean **<** median | age at death in rich countries, exam scores on an easy test, days-to-deadline |
| **Bimodal** | two peaks | depends | a mix of two groups (e.g. weekday vs weekend traffic) |
| **Uniform** | flat, all values about equally common | mean ≈ median | **credit scores in our data**, random IDs, rounding remainders |

> Skew is named after the **tail**, not the peak. A right-skewed distribution has its peak on the left and its tail to the right.

## Our data, shape by shape

**Right-skewed: \`total_charge\`.** In $2,500 bins, the first bin (under $2,500) holds 1,678 of 3,000 encounters, and the bins then thin out all the way to $61,708. Mean $5,135 > median $1,739. Excel's \`SKEW\` is about 3.1 (0 = symmetric; above 1 is "highly skewed").

**Uniform: \`credit_score\`.** In 25-point bins from 550 to 800, every bin holds roughly 22–38 customers: flat, no bell. That's a deliberate feature of our synthetic data and a great lesson: **don't assume normality**. For a normal distribution about 68% of values fall within 1 SD of the mean; for a uniform one only about 58% do (1/√3), and there are no tails at all.

**Bimodal (hidden): \`total_charge\` on a log scale.** Plot \`ln(total_charge)\` and two humps appear: one around e^6.5 ≈ $650 (telehealth and outpatient visits) and one around e^9 ≈ $8,100 (emergency and inpatient). Bimodality almost always means **two populations mixed together**. The fix is to split by the variable that separates them (here \`encounter_type\`) and describe each group separately.

**Plateau: transaction spend.** Spending amounts pile up under $300 (groceries, dining, entertainment) with a long flat shelf from $600 to $1,500 (travel), plus a few extreme fraudulent charges far out in the tail.

## Binning changes the story

The same data can look different with different bins:

- **Too few bins** (e.g. $20,000 wide): you see "almost everything is cheap" and lose all structure.
- **Too many bins** (e.g. $50 wide): noisy, spiky, every bar has 0–5 rows.
- **Bin edges matter**: shifting edges by half a bin can create or remove a "peak".

Rules of thumb (Sturges: about 1 + log₂(n) bins; Freedman–Diaconis: bin width = 2·IQR / ∛n) are starting points. Always try two or three widths before you conclude anything, and say what bin width you used.

## Log transforms

For right-skewed, strictly positive data, take \`ln(x)\` (or log₁₀):

- multiplicative differences become additive: $100 → $1,000 → $10,000 are equally spaced
- the long tail is pulled in, often giving a roughly symmetric shape (if the result looks normal, the data is **log-normal**: common for costs, incomes, file sizes)
- hidden structure (like our two humps) becomes visible

The back-transformed mean of the logs, \`exp(AVG(ln x))\`, is the **geometric mean**. For our charges it's about $1,936: close to the median ($1,739), far from the arithmetic mean. It's the right "average" for growth rates and ratios (average annual return, average fold-change).

Caveats: ln(0) is undefined, so for data with zeros (length_of_stay for outpatients, counts) use \`ln(x + 1)\`; negative amounts need ABS or a separate treatment; and always explain results to stakeholders back in original units.

## Skewness, numerically

\`\`\`text
Excel SKEW = n / ((n − 1)(n − 2)) · Σ((x − x̄) / s)³
\`\`\`

Cubing keeps the sign: big positive deviations (right tail) dominate → positive skew. Rough guide: |skew| < 0.5 fairly symmetric, 0.5–1 moderate, > 1 high. Excel also has \`KURT\` (tail heaviness relative to a normal).

## Try it: Distribution explorer

Below the lesson, open the **Distribution explorer**. Switch between **Normal** and **Uniform**, then set the shaded range to mean ± 1 SD for each (for Uniform on 0–1, the SD is 1/√12 ≈ 0.289, so shade 0.211 to 0.789). Compare the probabilities: about 68% vs about 58%. Then try **Poisson** with a small λ (like 1 or 2) to see a discrete right-skewed shape, and raise λ to watch it become more symmetric.

> **On the job:** **Healthcare** cost data is famously right-skewed: a small share of patients drives a large share of spend (next lesson), so analysts report medians, use log scales in charts, and model costs with log or gamma models. In **finance**, transaction amounts and losses are right-skewed with heavy tails; risk teams care about the tail, not the mean. In **product**, engagement metrics (sessions, time in app, revenue per user) are right-skewed with many zeros, which is why A/B tests on revenue need care (or are run on log or capped values).

> **Interview tip:** "Describe this distribution" or "What would you expect the distribution of X to look like?" is common. Answer with shape, center, spread, outliers, and a reason: *"Order values: right-skewed, most orders small with a long tail of big ones, so I'd look at the median and maybe a log scale."*

## Common mistakes
- Assuming every numeric column is normal and using "mean ± 2 SD" rules on it.
- Drawing a single histogram of a mixed population and missing the two groups.
- Drawing conclusions from one bin width.
- Calling a distribution "skewed left" because the peak is on the left (it's skewed **right**: name the tail).
`,
    widgets: ['distribution-explorer'],
    resources: [
      yt('statquest histograms distributions', 'Histograms and distributions'),
      yt('skewness right skewed left skewed explained', 'Skewness explained'),
      seeingTheory,
    ],
    downloads: ['encounters', 'customers'],
    practice: [
      {
        id: 'stats-4-p1', type: 'sql', concept: 'histogram-sql',
        prompt: 'Build a histogram of `total_charge` with **$5,000** bins. Return `bin_start` (0, 5000, 10000, …) and `n` (encounters in the bin), ordered by `bin_start` ascending.',
        starter: 'SELECT CAST(total_charge / 5000 AS INTEGER) * 5000 AS bin_start,\n       COUNT(*) AS n\nFROM encounters\n',
        solution: 'SELECT CAST(total_charge / 5000 AS INTEGER) * 5000 AS bin_start, COUNT(*) AS n FROM encounters GROUP BY bin_start ORDER BY bin_start',
        orderMatters: true,
        hint: 'GROUP BY the computed bin, then ORDER BY it.',
        explanation: 'The first bin (under $5,000) holds about 70% of encounters, and the counts fall off into a long right tail up to the $60,000 bin. That is right skew. Note that empty bins simply don\'t appear in a GROUP BY: a real chart should show them as zero.',
      },
      {
        id: 'stats-4-p2', type: 'sql', concept: 'uniform-distribution',
        prompt: 'Build a histogram of `credit_score` (exclude NULLs) with **50-point** bins. Return `bin_start` (500, 550, …) and `n`, ordered by `bin_start` ascending.',
        solution: 'SELECT CAST(credit_score / 50 AS INTEGER) * 50 AS bin_start, COUNT(*) AS n FROM customers WHERE credit_score IS NOT NULL GROUP BY bin_start ORDER BY bin_start',
        orderMatters: true,
        hint: '`credit_score` is an INTEGER, so `credit_score / 50` is already integer division.',
        explanation: 'The middle bins all hold roughly 60–70 customers; only the edge bins (500 and 800) are smaller because the scores start at 541 and stop at 839, so those bins are only partly filled. That flat shape is uniform, not bell-shaped. (Real-world credit scores are usually left-skewed; ours are synthetic.)',
      },
      {
        id: 'stats-4-p3', type: 'computed', concept: 'skewness',
        prompt: 'Open **encounters.csv**. Compute the skewness of `total_charge` (column H) with Excel\'s `SKEW` function. Enter it rounded to 2 decimals.',
        query: 'WITH m AS (SELECT AVG(total_charge) AS mu, SQRT((AVG(total_charge * total_charge) - AVG(total_charge) * AVG(total_charge)) * COUNT(*) / (COUNT(*) - 1.0)) AS s, COUNT(*) AS n FROM encounters) SELECT ROUND(MAX(n) * 1.0 / ((MAX(n) - 1) * (MAX(n) - 2)) * SUM(POWER((total_charge - mu) / s, 3)), 2) FROM encounters, m',
        tolerance: 0.01,
        hint: '=SKEW(H2:H3001)',
        explanation: '`=SKEW(H2:H3001)` is about 3.1: strongly right-skewed (anything above 1 counts as highly skewed). The SQL check uses the same adjusted formula: n / ((n − 1)(n − 2)) · Σ((x − x̄)/s)³.',
      },
      {
        id: 'stats-4-p4', type: 'sql', concept: 'log-transform',
        prompt: 'Apply a log transform to `total_charge`. Return `mean_ln_charge` (mean of `ln(total_charge)`, rounded to 4 decimals) and `geometric_mean` (`exp` of that mean, rounded to 2 decimals), in that order.',
        solution: 'SELECT ROUND(AVG(LN(total_charge)), 4) AS mean_ln_charge, ROUND(EXP(AVG(LN(total_charge))), 2) AS geometric_mean FROM encounters',
        hint: 'SQLite has LN() and EXP(). Round the exp of the unrounded mean.',
        explanation: 'Geometric mean ≈ $1,935.92: much closer to the median ($1,739) than to the arithmetic mean ($5,135). On the log scale, the expensive tail no longer dominates. Round only at the end: exp(7.5683) differs from exp(7.568337) by about $0.65.',
      },
      {
        id: 'stats-4-p5', type: 'mcq', concept: 'bimodal',
        prompt: 'A histogram of `ln(total_charge)` shows **two humps**, around e^6.5 (≈ $650) and e^9 (≈ $8,100). What is the most useful next step?',
        choices: [
          'Remove the smaller hump as outliers',
          'Split the data by a variable that might separate two populations (such as `encounter_type`) and plot each group',
          'Use more bins until the humps disappear',
          'Report the mean of the log values and stop',
        ],
        answer: 1,
        explanation: 'Two peaks usually mean two populations mixed together. Splitting by `encounter_type` shows cheap telehealth/outpatient visits forming one hump and emergency/inpatient the other. Deleting data, tuning bins to hide structure, or summarizing a bimodal distribution with one number would all hide the real story.',
      },
    ],
    quiz: [
      {
        id: 'stats-4-q1', type: 'mcq', concept: 'skewness',
        prompt: 'For a set of order values, the mean is $84 and the median is $52. The histogram most likely has:',
        choices: ['A long tail to the left (left-skewed)', 'A long tail to the right (right-skewed)', 'A symmetric bell shape', 'A uniform shape'],
        answer: 1,
        explanation: 'Mean well above median means large values in a right tail pull the mean up. Left skew would put the mean below the median; symmetric and uniform shapes have mean ≈ median.',
      },
      {
        id: 'stats-4-q2', type: 'computed', concept: 'skewness',
        prompt: 'Open **customers.csv**. Compute the skewness of `credit_score` (column F) with `=SKEW(F2:F401)`. Enter it rounded to 2 decimals (it may be negative).',
        query: 'WITH m AS (SELECT AVG(credit_score) AS mu, SQRT((AVG(credit_score * credit_score) - AVG(credit_score) * AVG(credit_score)) * COUNT(credit_score) / (COUNT(credit_score) - 1.0)) AS s, COUNT(credit_score) AS n FROM customers) SELECT ROUND(MAX(n) * 1.0 / ((MAX(n) - 1) * (MAX(n) - 2)) * SUM(POWER((credit_score - mu) / s, 3)), 2) FROM customers, m WHERE credit_score IS NOT NULL',
        tolerance: 0.01,
        hint: 'SKEW ignores blank cells.',
        explanation: 'Close to 0: the uniform credit-score distribution is symmetric. Skewness near 0 does **not** mean "normal", though: a flat distribution is symmetric but has no bell and no tails. Always look at the histogram.',
      },
      {
        id: 'stats-4-q3', type: 'sql', concept: 'uniform-distribution',
        prompt: 'Test the "68% within 1 SD" rule on credit scores. Among customers with a score, what **proportion** have a `credit_score` within **one population SD** of the mean (mean − SD ≤ score ≤ mean + SD)? Return one column `share_within_1sd`, rounded to 2 decimals.',
        solution: 'WITH m AS (SELECT AVG(credit_score) AS mu, SQRT(AVG(credit_score * credit_score) - AVG(credit_score) * AVG(credit_score)) AS sd FROM customers) SELECT ROUND(AVG(CASE WHEN credit_score BETWEEN mu - sd AND mu + sd THEN 1.0 ELSE 0 END), 2) AS share_within_1sd FROM customers, m WHERE credit_score IS NOT NULL',
        hint: 'Compute mu and sd in a CTE, cross join, then average a 1/0 flag over non-NULL scores.',
        explanation: 'About 0.58, close to the uniform-distribution value 1/√3 ≈ 0.577 and well below the 0.68 you would expect for a normal distribution. Rules of thumb built on normality (68–95–99.7) do not transfer to other shapes.',
      },
      {
        id: 'stats-4-q4', type: 'numeric', concept: 'uniform-distribution',
        prompt: 'For a **continuous uniform** distribution on [0, 1], the SD is 1/√12. What proportion of values fall within **one SD of the mean**? Enter a decimal rounded to 3 places. (Check it in the Distribution explorer with Uniform.)',
        answer: 0.577,
        tolerance: 0.0015,
        hint: 'The interval 0.5 ± 0.2887 has width 2/√12, and for Uniform(0,1) probability = width.',
        explanation: 'Width = 2/√12 = 1/√3 ≈ **0.577**. For a normal distribution the answer is 0.683. Same "1 SD" rule, different shape, different coverage.',
      },
      {
        id: 'stats-4-q5', type: 'mcq', concept: 'binning',
        prompt: 'A teammate shows a histogram of transaction amounts with three bins: $0–2,000, $2,000–4,000 and $4,000–6,000, and says "almost all spending is in one range, nothing interesting here". What is the best critique?',
        choices: [
          'Histograms should always have exactly 10 bins',
          'The bins are so wide they hide the structure (small everyday purchases, a plateau of travel spend, a few extreme charges); try narrower bins',
          'A pie chart would be more accurate',
          'The bins should be sorted by count, not by amount',
        ],
        answer: 1,
        explanation: 'Too-wide bins flatten everything into one bar. Narrower bins (e.g. $100) reveal the pile-up under $300, the shelf of travel spend from $600 to $1,500 and the isolated extreme (fraud) charges. There is no fixed correct bin count; try several. Histogram bins must stay in numeric order.',
      },
      {
        id: 'stats-4-q6', type: 'multi', concept: 'skewness',
        prompt: 'Which metrics would you expect to be **right-skewed** in real business data? Select all that apply.',
        choices: [
          'Annual healthcare cost per patient',
          'Revenue per user in a freemium app',
          'Customer age in years at a bank (adults only)',
          'Transaction amounts on a credit card',
          'Time spent per session in an app',
        ],
        answers: [0, 1, 3, 4],
        explanation: 'Costs, revenue per user (many zeros and a few big payers), card transaction amounts and session times are classic right-skewed metrics: bounded at zero with a long upper tail. Adult customer age is bounded on both sides and usually much closer to symmetric.',
      },
      {
        id: 'stats-4-q7', type: 'mcq', concept: 'log-transform',
        prompt: 'You want to log-transform `length_of_stay` for **all** encounters to reduce skew. What problem will you hit, and what is the usual fix?',
        choices: [
          'Logs only work on integers; cast to REAL first',
          'Outpatient, telehealth and emergency visits have length_of_stay = 0 and ln(0) is undefined; use ln(x + 1) or analyze inpatient stays separately',
          'Logs make the data more skewed; use squares instead',
          'There is no problem; ln works on any number',
        ],
        answer: 1,
        explanation: 'ln(0) is undefined (−∞). Common fixes: ln(x + 1) (`log1p`), or recognize that the zeros are a different population (non-inpatient visits) and model them separately. Logs reduce right skew; they work on any positive real, integer or not.',
      },
    ],
    takeaways: [
      'Describe a distribution by shape, center, spread and unusual features.',
      'Skew is named after the tail: right-skewed (charges, spend, revenue) has mean > median.',
      'Bimodal usually means two mixed populations: split the data. Uniform (our credit scores) is a reminder not to assume normality.',
      'Bin width changes the story; log transforms tame right skew, and exp(mean of logs) is the geometric mean.',
    ],
    tips: [
      'Before any modeling or test, plot a histogram of every key numeric column. Two minutes of looking beats an hour of wrong assumptions.',
      'When a chart of costs or revenue is dominated by a few giant bars, try a log-scale axis (Excel: Format Axis → Logarithmic scale) and say so in the caption.',
    ],
    reflection: 'Describe the distribution of total_charge to a stakeholder using shape, center, spread and unusual features. Then explain why the log-scale histogram shows two humps and what you would do about it.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-5',
    title: 'Percentiles, z-scores and outliers',
    minutes: 50,
    objectives: [
      'Compute percentiles and quartiles, and explain the difference between PERCENTILE.INC and PERCENTILE.EXC',
      'Read a box plot and apply the 1.5 × IQR rule',
      'Compute and interpret z-scores, and know when |z| > 3 works and when it fails',
      'Tell real outliers (fraud, high-cost patients) from data errors, and decide what to do with each',
    ],
    body: `
## Percentiles

The **p-th percentile** is the value below which p% of the data falls. The median is the 50th percentile; **quartiles** are the 25th (Q1), 50th (Q2) and 75th (Q3). Percentiles are everywhere in analytics: "p95 latency", "top 10% of customers", growth charts in pediatrics, "your credit score is in the 70th percentile".

### How software computes them (INC vs EXC)

With 3,000 values, "the 90th percentile" usually falls **between** two sorted values, so software interpolates. Excel offers two conventions:

\`\`\`text
PERCENTILE.INC(range, p)   position h = (n − 1)·p + 1      p may be 0…1 (includes min and max)
PERCENTILE.EXC(range, p)   position h = (n + 1)·p          p must be in [1/(n+1), n/(n+1)]

value = x₍⌊h⌋₎ + (h − ⌊h⌋) · (x₍⌊h⌋+1₎ − x₍⌊h⌋₎)        x₍k₎ = k-th smallest value
\`\`\`

Example with our 3,000 charges and p = 0.9: INC position = 2999 × 0.9 + 1 = **2700.1**, EXC position = 3001 × 0.9 = **2700.9**. Both land between the 2,700th and 2,701st values, just at different points. With large n the two agree closely; with small n they can differ noticeably. **INC is the default** (it matches the legacy \`PERCENTILE\`, \`QUARTILE\`, Power BI's \`PERCENTILE.INC\`, NumPy's default and PostgreSQL's \`PERCENTILE_CONT\`). Whichever you use, use it consistently and say so.

### Percentile in SQL (matching PERCENTILE.INC)

\`\`\`sql
WITH s AS (
  SELECT total_charge AS x,
         ROW_NUMBER() OVER (ORDER BY total_charge) AS rn,
         COUNT(*) OVER () AS n
  FROM encounters
),
h AS (SELECT (MAX(n) - 1) * 0.90 + 1 AS h FROM s)        -- position for p = 0.90
SELECT MAX(CASE WHEN rn = CAST(h AS INTEGER)     THEN x END)
     + (h - CAST(h AS INTEGER))
     * ( MAX(CASE WHEN rn = CAST(h AS INTEGER) + 1 THEN x END)
       - MAX(CASE WHEN rn = CAST(h AS INTEGER)     THEN x END)) AS p90
FROM s, h;
\`\`\`

A simpler (non-interpolated) version, "the smallest value with at least 90% of rows at or below it", uses \`NTILE\` or \`PERCENT_RANK()\` / \`CUME_DIST()\`; it's often good enough for reporting, but it won't match Excel to the cent.

## Box plots

A **box plot** (box-and-whisker) draws five numbers plus outliers:

\`\`\`text
   outliers       whisker   ┌─────┬──────┐   whisker        outliers
   •  •   ├─────────────────┤ Q1  │ med  │ Q3 ├──────────────────┤   •   •  •
                            └─────┴──────┘
             lower fence = Q1 − 1.5·IQR          upper fence = Q3 + 1.5·IQR
\`\`\`

- the **box** spans Q1 to Q3 (the IQR); the line inside is the median
- the **whiskers** extend to the most extreme points **inside** the fences
- points beyond the fences are drawn individually as potential outliers
- a long upper whisker and many points above it = right skew

Box plots shine for **comparing groups** side by side (charges by encounter type, spend by category). Excel: Insert → Charts → **Box and Whisker** (it uses an EXC-style quartile by default; you can switch to inclusive in Format Data Series).

## The 1.5 × IQR rule (Tukey's fences)

\`\`\`text
IQR = Q3 − Q1
lower fence = Q1 − 1.5 · IQR
upper fence = Q3 + 1.5 · IQR      (3 · IQR is sometimes used for "extreme" outliers)
\`\`\`

It's robust (quartiles don't care about the outliers themselves) and needs no normality assumption. But on heavily skewed data it flags a lot: hundreds of our 3,000 encounters sit above the upper fence. Those aren't errors; they're the expensive inpatient and emergency stays that make up the tail.

## Z-scores

A **z-score** says how many standard deviations a value is from the mean:

\`\`\`text
z = (x − x̄) / s           back to the original scale:  x = x̄ + z · s
\`\`\`

- z = 0: exactly average; z = 2: two SDs above; z = −1.5: one and a half SDs below
- z-scores are **unitless**, so you can compare across variables: a credit score with z = +1.2 and a balance with z = −0.4
- standardizing (converting every value to z) is also a standard step before many ML models (k-means, k-NN, regularized regression), so features on large scales don't dominate

Excel: \`=STANDARDIZE(x, mean, sd)\` is just (x − mean) / sd.

**The |z| > 3 rule** flags values more than 3 SDs from the mean. For a normal distribution only about 0.3% of values are that far out. Two weaknesses:
1. On skewed data the "0.3%" no longer holds, and the rule flags one tail only.
2. **Masking:** extreme outliers inflate the mean and SD they're measured against, so they can hide themselves (and each other).

Robust alternatives use the median and the **MAD** (median absolute deviation), or the IQR fences.

## Worked example: fraud as outliers

Within each spending category, compute z-scores of \`amount\` (using that category's own mean and SD). In our data **42 transactions have |z| > 3, and all 42 are confirmed fraud**. But there are **62** fraud cases in total, so the rule misses 20 (68% caught). Fraudsters who spend "normal" amounts don't stand out on amount alone. That's why real fraud systems combine many features (merchant, location, time, velocity) in a model rather than using one threshold, and it's a preview of **precision vs recall**: this rule has perfect precision here but incomplete recall.

## Outliers vs errors: decide, don't delete

| | **Data error** | **Real but unusual** |
|---|---|---|
| Examples | negative length of stay, age 212, a charge of $0.01 on an inpatient stay, a duplicate row, $ entered as cents | a $61,708 ICU stay, a fraudulent $5,641 travel charge, a power user with 400 sessions/month, a whale customer |
| What to do | fix at the source if you can; otherwise exclude **and document it** | **keep** it, and often study it: it may be the most important row in the table |
| How to tell | violates a business rule or physical limit; check the source system and ask the data owner | plausible; corroborated by other fields (inpatient + long stay + high charge) |

**High-cost patients are a real phenomenon, not noise:** in US healthcare, roughly 5% of people account for about half of all spending (a well-known MEPS / AHRQ finding). Care-management programs exist precisely to find these patients. Deleting them would delete the business case.

Options for real outliers when they distort an analysis: report medians, **cap / winsorize** (e.g. set everything above p99 to the p99 value) for modeling, use log scales, analyze the tail separately, or use robust methods. Never silently drop rows to make a chart prettier.

> **On the job:** **Healthcare:** high-cost claimant reports (top 1% / 5% of members by spend) drive care-management and stop-loss insurance decisions. **Finance:** outlier detection on amounts, velocity and location is the first layer of fraud and AML monitoring; regulators expect thresholds to be documented. **Product:** p95/p99 latency, "whales" in revenue, and bot traffic (absurd event counts) are all outlier problems, and bots are errors you *should* remove from metrics.

> **Interview tip:** "How do you handle outliers?" is asked constantly. A strong answer: *"First I check whether it's an error or a real value. Errors I fix or exclude and document. Real outliers I keep. If they distort the analysis I report medians, use robust methods or winsorize, and I often analyze them separately because in fraud or high-cost care, the outliers are the business."*

## Common mistakes
- Deleting outliers by default.
- Applying |z| > 3 to skewed data and treating every flag as an error.
- Mixing INC and EXC percentiles between tools and getting "different" numbers for the same data.
- Computing z-scores across groups that should be separate (a $1,000 travel booking is normal; a $1,000 grocery run is not).
`,
    resources: [
      yt('statquest quantiles percentiles', 'Quantiles and percentiles'),
      yt('box plot interquartile range outliers 1.5 IQR rule', 'Box plots and the 1.5×IQR rule'),
      khan('z-scores', 'z-scores'),
    ],
    downloads: ['encounters', 'transactions'],
    practice: [
      {
        id: 'stats-5-p1', type: 'computed', concept: 'percentile-inc',
        prompt: 'Open **encounters.csv**. What is the **90th percentile** of `total_charge` (column H) using `PERCENTILE.INC`? Enter it rounded to 2 decimals.',
        query: 'WITH s AS (SELECT total_charge AS x, ROW_NUMBER() OVER (ORDER BY total_charge) AS rn, COUNT(*) OVER () AS n FROM encounters), h AS (SELECT (MAX(n) - 1) * 0.9 + 1 AS h FROM s) SELECT ROUND(MAX(CASE WHEN rn = CAST(h AS INTEGER) THEN x END) + (h - CAST(h AS INTEGER)) * (MAX(CASE WHEN rn = CAST(h AS INTEGER) + 1 THEN x END) - MAX(CASE WHEN rn = CAST(h AS INTEGER) THEN x END)), 2) FROM s, h',
        tolerance: 0.01,
        hint: '=PERCENTILE.INC(H2:H3001, 0.9)',
        explanation: '`=PERCENTILE.INC(H2:H3001, 0.9)`. One in ten encounters costs more than this. Its position is 2,999 × 0.9 + 1 = 2,700.1, i.e. 10% of the way from the 2,700th to the 2,701st smallest charge.',
      },
      {
        id: 'stats-5-p2', type: 'computed', concept: 'percentile-exc',
        prompt: 'Same column, now with `PERCENTILE.EXC`: what is the **90th percentile** of `total_charge`? Enter it rounded to 2 decimals.',
        query: 'WITH s AS (SELECT total_charge AS x, ROW_NUMBER() OVER (ORDER BY total_charge) AS rn, COUNT(*) OVER () AS n FROM encounters), h AS (SELECT (MAX(n) + 1) * 0.9 AS h FROM s) SELECT ROUND(MAX(CASE WHEN rn = CAST(h AS INTEGER) THEN x END) + (h - CAST(h AS INTEGER)) * (MAX(CASE WHEN rn = CAST(h AS INTEGER) + 1 THEN x END) - MAX(CASE WHEN rn = CAST(h AS INTEGER) THEN x END)), 2) FROM s, h',
        tolerance: 0.01,
        hint: '=PERCENTILE.EXC(H2:H3001, 0.9)',
        explanation: '`=PERCENTILE.EXC(H2:H3001, 0.9)` uses position 3,001 × 0.9 = 2,700.9, so it sits 90% of the way from the 2,700th to the 2,701st value: slightly higher than the INC result. With n = 3,000 the difference is small; with 20 rows it would not be.',
      },
      {
        id: 'stats-5-p3', type: 'sql', concept: 'iqr-outliers',
        prompt: 'Apply the 1.5 × IQR rule to `total_charge`, with quartiles defined like Excel\'s `QUARTILE.INC`. Return `q1`, `q3`, `upper_fence` (Q3 + 1.5 × IQR), all rounded to 2 decimals, and `n_above` (number of encounters with a charge above the upper fence), in that order.',
        starter: "WITH s AS (\n  SELECT total_charge AS x,\n         ROW_NUMBER() OVER (ORDER BY total_charge) AS rn,\n         COUNT(*) OVER () AS n\n  FROM encounters\n),\nh AS (SELECT (MAX(n) - 1) * 0.25 + 1 AS h1, (MAX(n) - 1) * 0.75 + 1 AS h3 FROM s),\nq AS (\n  SELECT\n    -- interpolate Q1 at position h1 and Q3 at position h3\n  FROM s, h\n)\nSELECT ...",
        solution: 'WITH s AS (SELECT total_charge AS x, ROW_NUMBER() OVER (ORDER BY total_charge) AS rn, COUNT(*) OVER () AS n FROM encounters), h AS (SELECT (MAX(n) - 1) * 0.25 + 1 AS h1, (MAX(n) - 1) * 0.75 + 1 AS h3 FROM s), q AS (SELECT MAX(CASE WHEN rn = CAST(h1 AS INTEGER) THEN x END) + (h1 - CAST(h1 AS INTEGER)) * (MAX(CASE WHEN rn = CAST(h1 AS INTEGER) + 1 THEN x END) - MAX(CASE WHEN rn = CAST(h1 AS INTEGER) THEN x END)) AS q1, MAX(CASE WHEN rn = CAST(h3 AS INTEGER) THEN x END) + (h3 - CAST(h3 AS INTEGER)) * (MAX(CASE WHEN rn = CAST(h3 AS INTEGER) + 1 THEN x END) - MAX(CASE WHEN rn = CAST(h3 AS INTEGER) THEN x END)) AS q3 FROM s, h) SELECT ROUND(q1, 2) AS q1, ROUND(q3, 2) AS q3, ROUND(q3 + 1.5 * (q3 - q1), 2) AS upper_fence, (SELECT COUNT(*) FROM encounters WHERE total_charge > q3 + 1.5 * (q3 - q1)) AS n_above FROM q',
        hint: 'Positions: h1 = (n − 1)·0.25 + 1 and h3 = (n − 1)·0.75 + 1. For each, take the value at row floor(h), plus the fraction times the gap to the next row. Then count rows above Q3 + 1.5·(Q3 − Q1) with a scalar subquery.',
        explanation: 'Hundreds of encounters fall above the upper fence. With right-skewed data, Tukey\'s rule flags the entire expensive tail: these are real inpatient and emergency stays, not errors. Use the fences to *find* rows worth a look, not to delete them.',
      },
      {
        id: 'stats-5-p4', type: 'sql', concept: 'z-score',
        prompt: 'Flag unusual spending **within each category** (exclude `\'Deposit\'`). Using each category\'s own mean and **population** SD of `amount`, count transactions with |z| > 3. Return `n_flagged` and `n_flagged_fraud` (how many of those have `is_fraud = 1`), in that order.',
        solution: "WITH st AS (SELECT category, AVG(amount) AS mu, SQRT(AVG(amount * amount) - AVG(amount) * AVG(amount)) AS sd FROM transactions WHERE category <> 'Deposit' GROUP BY category) SELECT COUNT(*) AS n_flagged, SUM(t.is_fraud) AS n_flagged_fraud FROM transactions t JOIN st ON st.category = t.category WHERE ABS(t.amount - st.mu) / st.sd > 3",
        hint: 'Compute mu and sd per category in a CTE, JOIN it back to transactions on category, and filter on ABS(amount − mu) / sd > 3.',
        explanation: 'In our data all 42 flagged transactions are fraud (100% precision), but there are 62 fraud cases in total, so 20 go unflagged (recall ≈ 68%). Computing z within each category matters: a $1,000 charge is ordinary for Travel and extreme for Groceries.',
      },
      {
        id: 'stats-5-p5', type: 'numeric', concept: 'z-score',
        prompt: 'In our data, credit scores have mean ≈ **686.3** and sample SD ≈ **86.5**. What is the z-score of a customer with a score of **800**? Round to 2 decimals.',
        answer: 1.31,
        tolerance: 0.006,
        hint: 'z = (x − mean) / SD',
        explanation: '(800 − 686.3) / 86.5 = 113.7 / 86.5 ≈ **1.31**: about 1.3 SDs above average. Because our scores are uniform, you can\'t convert this to a percentile with the normal table; use the actual percentile (PERCENTRANK.INC) instead.',
      },
    ],
    quiz: [
      {
        id: 'stats-5-q1', type: 'mcq', concept: 'percentile-inc',
        prompt: 'What is the key difference between `PERCENTILE.INC` and `PERCENTILE.EXC` in Excel?',
        choices: [
          'INC works on text; EXC works on numbers',
          'They use different position formulas: INC uses (n − 1)·p + 1 and accepts p = 0 and 1; EXC uses (n + 1)·p and rejects p too close to 0 or 1',
          'EXC excludes outliers before computing the percentile',
          'INC includes blank cells as zeros',
        ],
        answer: 1,
        explanation: 'Both interpolate between sorted values; they just put the position in a slightly different place. EXC returns #NUM! for p outside [1/(n+1), n/(n+1)], e.g. for p = 0 or 1. Neither function removes outliers, and both ignore blanks.',
      },
      {
        id: 'stats-5-q2', type: 'computed', concept: 'z-score',
        prompt: 'Open **encounters.csv**. What is the z-score of the **most expensive** encounter? Use `=STANDARDIZE(MAX(H2:H3001), AVERAGE(H2:H3001), STDEV.S(H2:H3001))`. Enter it rounded to 2 decimals.',
        query: 'SELECT ROUND((MAX(total_charge) - AVG(total_charge)) / SQRT((AVG(total_charge * total_charge) - AVG(total_charge) * AVG(total_charge)) * COUNT(*) / (COUNT(*) - 1.0)), 2) FROM encounters',
        tolerance: 0.01,
        explanation: 'About 7.2 SDs above the mean. Under a normal distribution a 7-SD event would essentially never happen; in right-skewed cost data, values like this are expected. The z-score is correct; the normal-based intuition is what fails.',
      },
      {
        id: 'stats-5-q3', type: 'numeric', concept: 'z-score',
        prompt: 'Average monthly spend per customer is **$2,400** with an SD of **$600**. A risk rule flags customers with z > **2.5**. Above what monthly spend (in dollars) is a customer flagged?',
        answer: 3900,
        tolerance: 0.5,
        hint: 'x = mean + z · SD',
        explanation: '2,400 + 2.5 × 600 = **$3,900**.',
      },
      {
        id: 'stats-5-q4', type: 'multi', concept: 'outliers-vs-errors',
        prompt: 'Which of these are most likely **data errors** (fix or exclude, and document) rather than real outliers to keep? Select all that apply.',
        choices: [
          'An inpatient stay with `length_of_stay` = −3',
          'An inpatient stay billed $61,708 with a 9-day stay',
          'A patient whose `birth_date` is in 2031',
          'A $5,641 Travel transaction marked `is_fraud = 1`',
          'A user with 40,000 `session_start` events in one day',
        ],
        answers: [0, 2, 4],
        explanation: 'A negative stay and a future birth date break physical rules. 40,000 sessions a day is not humanly possible: almost certainly a bot or logging bug (remove it from product metrics). The $61,708 9-day stay is plausible and consistent, and the fraudulent travel charge is exactly the kind of real outlier a fraud team needs to keep.',
      },
      {
        id: 'stats-5-q5', type: 'sql', concept: 'high-cost-patients',
        prompt: 'High-cost patients: sum `total_charge` per patient, then find what **percentage of all charges** comes from the **top 5% of patients** (the 25 patients with the highest totals out of 500; break ties by `patient_id`). Return one column `top5_pct_of_charges`, rounded to 2 decimals (e.g. 23.45 for 23.45%).',
        solution: 'WITH p AS (SELECT patient_id, SUM(total_charge) AS total FROM encounters GROUP BY patient_id), top AS (SELECT total FROM p ORDER BY total DESC, patient_id LIMIT (SELECT COUNT(*) FROM p) / 20) SELECT ROUND(100.0 * (SELECT SUM(total) FROM top) / (SELECT SUM(total) FROM p), 2) AS top5_pct_of_charges',
        hint: 'Aggregate per patient in a CTE, take the top 25 with ORDER BY … DESC LIMIT, then divide their sum by the grand total.',
        explanation: 'In our data the top 5% of patients account for about 15.7% of all charges, roughly three times their share of patients. (Our synthetic data is less concentrated than real US healthcare, where about 5% of people account for roughly half of spending.) Concentration like this is why health plans run high-cost claimant reports and care-management programs: these outliers are the business, not noise.',
      },
      {
        id: 'stats-5-q6', type: 'mcq', concept: 'iqr-outliers',
        prompt: 'For a box plot, Q1 = 20, median = 35 and Q3 = 50. Which value is the **first** one above the upper Tukey fence?',
        choices: ['Any value above 50', 'Any value above 80', 'Any value above 95', 'Any value above 125'],
        answer: 2,
        explanation: 'IQR = 50 − 20 = 30; upper fence = Q3 + 1.5 × 30 = 50 + 45 = **95**. Values above 95 are drawn as individual points. (125 would be Q3 + 2.5·IQR; "extreme" outliers usually use 3·IQR = 140.)',
      },
      {
        id: 'stats-5-q7', type: 'mcq', concept: 'z-score',
        prompt: 'Why can the |z| > 3 rule miss outliers, especially when there are several large ones?',
        choices: [
          'Because z-scores ignore the mean',
          'Because the outliers inflate the mean and SD they are measured against, which shrinks their own z-scores (masking)',
          'Because z-scores only work for categorical data',
          'Because |z| > 3 flags too many points in every dataset',
        ],
        answer: 1,
        explanation: 'Extreme values pull the mean toward them and enlarge the SD, so each one looks less extreme. Robust methods based on the median and MAD, or on IQR fences, avoid this. Z-scores do use the mean, are for numeric data, and on normal data flag only about 0.3%.',
      },
      {
        id: 'stats-5-q8', type: 'mcq', concept: 'outliers-vs-errors',
        prompt: 'Interview question: "Our average order value jumped 40% this week because of three huge orders. How would you handle them?" What is the best answer?',
        choices: [
          'Delete the three orders so the average returns to normal',
          'Check whether they are errors or tests; if real, keep them, report the median alongside the mean, and look at them separately (who ordered, why) before deciding on capping for any model',
          'Replace them with the mean order value',
          'Switch the KPI permanently to the mode',
        ],
        answer: 1,
        explanation: 'First validate (test orders and duplicates are errors). Real large orders are business events: keep them, show a robust metric next to the mean so the trend is readable, and investigate them (a new B2B buyer is great news). Deleting or imputing real data hides the story, and the mode is useless for continuous amounts.',
      },
    ],
    takeaways: [
      'Percentiles locate a value in the distribution; PERCENTILE.INC (default) and .EXC use different interpolation positions.',
      'Box plots show median, IQR and Tukey fences (Q1 − 1.5·IQR, Q3 + 1.5·IQR); great for comparing groups.',
      'z = (x − mean) / SD makes values comparable across scales; |z| > 3 assumes roughly normal data and suffers from masking.',
      'Errors get fixed or excluded (and documented); real outliers (fraud, high-cost patients, whales) get kept and often studied.',
    ],
    tips: [
      'Keep a "data issues" log in every project: each excluded row, why, and who confirmed it. It saves you in reviews and interviews.',
      'Compute outlier rules within meaningful groups (category, visit type, plan), not across the whole table.',
    ],
    reflection: 'Explain how you would find and handle outliers in the encounters table: which method you would use (IQR fences or z-scores) and why, how you would tell errors from real high-cost stays, and what you would tell a stakeholder about the top 5% of patients.',
  },
];
