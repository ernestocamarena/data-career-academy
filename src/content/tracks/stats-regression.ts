import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const khan = (q: string, title: string) => ({ title: `Khan Academy: ${title}`, url: `https://www.khanacademy.org/search?page_search_query=${encodeURIComponent(q)}`, kind: 'practice' as const });
const openIntro = { title: 'OpenIntro Statistics (free textbook), ch. 8–9: linear and multiple regression', url: 'https://www.openintro.org/book/os/', kind: 'reading' as const };
const seeingTheory = { title: 'Seeing Theory: Regression analysis (interactive)', url: 'https://seeing-theory.brown.edu/', kind: 'practice' as const, note: 'Open the "Regression Analysis" chapter.' };

export const statsRegressionLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'stats-24',
    title: 'Correlation and covariance',
    minutes: 50,
    downloads: ['encounters'],
    widgets: ['correlation-vs-causation', 'regression-playground'],
    objectives: [
      'Explain covariance and Pearson r intuitively, then compute them by formula, in Excel (CORREL) and in SQL',
      'Use Spearman rank correlation for skewed data or monotonic but curved relationships',
      'Recognize when r misleads: nonlinear patterns, outliers, restricted range and confounders',
      'Say clearly why correlation is not causation, with a healthcare, finance and product example',
    ],
    body: `
## The question: do two things move together?

Up to now you've summarized **one** variable at a time (mean, SD, distribution). Most business questions are about **two**:

- Do longer hospital stays come with bigger bills?
- Do accounts with more transactions spend more in total?
- Do users who start more sessions create more projects?

**Correlation** puts a single number on "do these move together, and how tightly, in a straight-line sense?"

## Covariance: the raw idea

Take each point, measure how far it is from the mean of x and from the mean of y, and multiply:

\`\`\`text
(x − x̄)·(y − ȳ)
  both above their means   → (+)(+) = positive
  both below their means   → (−)(−) = positive
  one above, one below     → (+)(−) = negative
\`\`\`

Average those products and you get the **covariance**:

\`\`\`text
population:  cov(x, y) = Σ(x − x̄)(y − ȳ) / N
sample:      s_xy      = Σ(x − x̄)(y − ȳ) / (n − 1)
shortcut:    cov(x, y) = mean(x·y) − x̄·ȳ        (population version)
\`\`\`

- Positive covariance: points tend to sit in the bottom-left and top-right quadrants.
- Negative: top-left and bottom-right.
- Near zero: no linear tendency.

**The problem with covariance:** its units are "x-units × y-units" (e.g. dollar-days). Convert charges from dollars to thousands of dollars and the covariance shrinks 1,000×, even though the relationship didn't change. You can't tell from covariance alone whether 120 is "strong".

## Pearson r: covariance, standardized

Divide by both standard deviations and the units cancel:

\`\`\`text
r = cov(x, y) / (σx · σy)        always between −1 and +1
\`\`\`

(Use the population cov with population SDs, or sample with sample SDs: the n vs n − 1 cancels, so r is the same either way.)

Equivalent intuition: **r is the average product of z-scores**. Standardize both variables, multiply pairwise, average.

| r | Reading |
|---|---|
| +1 | perfect increasing straight line |
| about ±0.7 to ±0.9 | strong linear relationship |
| about ±0.3 to ±0.5 | moderate: visible trend, lots of scatter |
| about 0 | no **linear** relationship (there may still be a curve!) |
| −1 | perfect decreasing straight line |

The cutoffs are rules of thumb, not laws. What counts as strong depends on the field: r = 0.3 between a marketing touch and revenue can be valuable; r = 0.9 between two lab instruments measuring the same thing might be poor.

### Worked example on our data

In **encounters**, compare \`total_charge\` (billed) with \`paid_amount\` (collected), excluding pending claims:

\`\`\`sql
WITH s AS (
  SELECT AVG(total_charge * paid_amount) - AVG(total_charge) * AVG(paid_amount)       AS cov_xy,
         AVG(total_charge * total_charge) - AVG(total_charge) * AVG(total_charge)    AS var_x,
         AVG(paid_amount * paid_amount)   - AVG(paid_amount)  * AVG(paid_amount)     AS var_y
  FROM encounters
  WHERE paid_amount IS NOT NULL
)
SELECT ROUND(cov_xy / sqrt(var_x * var_y), 3) AS r FROM s;     -- 0.961
\`\`\`

r ≈ 0.96: bigger bills come with bigger payments, tightly. No surprise: the payment is a share of the charge. Now three more pairs from our data, two of them with r close to **zero**:

| Pair (in our data) | r | Reading |
|---|---|---|
| Inpatient \`length_of_stay\` vs \`total_charge\` | ≈ 0.015 | stay length tells us almost nothing about the bill here |
| Patient age vs \`total_charge\` | ≈ −0.005 | no linear link at all |
| Account transaction count vs total spend | ≈ 0.60 | moderate-to-strong: more swipes, more spend |

The first one would surprise a hospital finance team: in real hospitals, longer stays usually cost more. Our data is synthetic (charges are driven by diagnosis and visit type, not days), which is exactly why you **check** instead of assuming.

In Excel: \`=CORREL(H2:H3001, I2:I3001)\` (same as \`=PEARSON(...)\`). CORREL skips any row where either cell is blank, so pending claims drop out automatically, just like the SQL \`WHERE\`. For covariance: \`=COVARIANCE.S(...)\` (n − 1) and \`=COVARIANCE.P(...)\` (N).

## Spearman: correlation of ranks

Pearson uses the raw values, so it is sensitive to **skew and outliers** (one $60,000 inpatient bill pulls hard) and only measures **straight-line** relationships.

**Spearman's ρ (rho)** replaces each value with its **rank** (1 = smallest) and computes Pearson r on the ranks. It answers: "when x goes up, does y tend to go up, whether or not in a straight line?" (a **monotonic** relationship).

\`\`\`text
x:      2    5    9   40          ranks: 1  2  3  4
y:     10   12   30  900          ranks: 1  2  3  4      → Spearman ρ = 1 (perfectly monotonic)
                                                          → Pearson r < 1 (not a straight line)
\`\`\`

Ties get the **average** of the ranks they occupy (two values tied for 3rd and 4th both get 3.5). In Excel, \`=RANK.AVG(x, range, 1)\` in a helper column, then CORREL on the two rank columns. In SQL:

\`\`\`sql
RANK() OVER (ORDER BY x) + (COUNT(*) OVER (PARTITION BY x) - 1) / 2.0   AS rank_x   -- average rank for ties
\`\`\`

Use Spearman for skewed money data (charges, transaction amounts, revenue per user), ordinal data (satisfaction 1–5, pain scale) and when a few huge values dominate.

## When r misleads

| Trap | What happens | Example |
|---|---|---|
| **Nonlinear** relationship | r ≈ 0 even though y depends strongly on x | a U-shape: risk is high for the very young and very old, low in between |
| **Outliers** | one point can create or destroy a correlation | a single $60k bill; try "Add a high-leverage outlier" in the widget below |
| **Restricted range** | looking at a narrow slice of x weakens r | charge vs paid: r ≈ 0.96 overall, ≈ 0.91 for bills under $2,000 only |
| **Confounder** | a third variable drives both | age drives both medication count and hospital visits |
| **Aggregation** | r between group averages is much stronger than between individuals | city-level averages vs patient-level data |

**Always plot first.** A scatter plot shows curves, clusters and outliers that one number hides (look up "Anscombe's quartet": four datasets, same r, completely different pictures).

## Correlation is not causation

A correlation between X and Y can come from:

1. X causes Y.
2. Y causes X (**reverse causation**): sicker patients take more medications, not the other way around.
3. A **confounder** Z causes both: age drives both medication count and hospital visits.
4. **Selection**: you only see a filtered population (only approved loans have repayment data).
5. **Chance**: test enough pairs and some correlate by luck (spurious correlations).

> **On the job:**
> - **Healthcare:** "Patients on more medications have more hospital visits." Confounded by age and illness severity. Stopping medications would not reduce visits.
> - **Finance:** "Customers with more products have lower default rates." Banks offer more products to safer customers (selection).
> - **Product:** "Users who use the share feature churn less." Engaged users both share and stay. Forcing everyone to share probably won't cut churn. To test causation you run an A/B test (module 6) or use causal methods (module 7).

### Try it

1. In **correlation vs causation**, start with the confounder slider at 0, then raise it: the overall correlation between medications and visits climbs even though, within each age group, there is no positive relationship. Turn on "Color by age group" to see the within-group trends.
2. In the **regression playground**, switch Data to "Real: patient age vs avg charge": r ≈ 0, a flat cloud. Then go back to synthetic data, set noise to 0 and the slope to 3 (r ≈ 1), raise the noise and watch r fall, and toggle the outlier.

## AI in practice

Ask an AI assistant "which variables correlate with readmission?" and it will happily rank correlations. Your job is to ask the follow-ups it skips: Is the relationship linear? Is it driven by a few outliers? Is there a confounder? Is the sample restricted? A table of r values is the **start** of an analysis, never a conclusion.

> **Interview tip:** "Ice-cream sales correlate with drownings: does ice cream cause drowning?" is a classic. Name the confounder (hot weather), then say how you'd test causation: an experiment if possible, otherwise control for the confounder. Bonus: mention that r only measures **linear** association.

## Bridge to machine learning

Correlation matrices are the first step of **feature exploration** in ML: which inputs move with the target, and which inputs are near-duplicates of each other (very high r between two features = **multicollinearity**, lesson 4 of this module).
`,
    resources: [
      yt('statquest pearson correlation clearly explained', 'Pearson correlation (StatQuest)'),
      khan('correlation coefficient', 'Correlation coefficient intuition'),
      seeingTheory,
    ],
    practice: [
      {
        id: 'stats-24-p1', type: 'sql', concept: 'pearson-r',
        prompt: 'Compute Pearson r between `total_charge` and `paid_amount` in **encounters**, excluding pending claims (`paid_amount IS NULL`). Return two columns: `n` (number of rows used) and `r` rounded to **3** decimals.',
        solution: `WITH s AS (
  SELECT COUNT(*) AS n,
         AVG(total_charge * paid_amount) - AVG(total_charge) * AVG(paid_amount) AS cov_xy,
         AVG(total_charge * total_charge) - AVG(total_charge) * AVG(total_charge) AS var_x,
         AVG(paid_amount * paid_amount) - AVG(paid_amount) * AVG(paid_amount) AS var_y
  FROM encounters
  WHERE paid_amount IS NOT NULL
)
SELECT n, ROUND(cov_xy / sqrt(var_x * var_y), 3) AS r FROM s;`,
        starter: `WITH s AS (
  SELECT COUNT(*) AS n,
         -- covariance: AVG(x*y) - AVG(x)*AVG(y)
         -- variance of x and of y
  FROM encounters
  WHERE paid_amount IS NOT NULL
)
SELECT n, ROUND(/* r */, 3) AS r FROM s;`,
        hint: 'Population covariance = AVG(x*y) − AVG(x)·AVG(y); population variance = AVG(x*x) − AVG(x)². r = cov / sqrt(var_x · var_y).',
        explanation: 'r ≈ 0.961 on 2,841 paid encounters. The n vs n − 1 choice cancels in r, so the population shortcut formulas give exactly the same r as Excel\'s CORREL.',
      },
      {
        id: 'stats-24-p2', type: 'computed', concept: 'correl-excel',
        prompt: 'Open **encounters.csv** in Excel. Keep only **Inpatient** encounters (filter column E, then copy the visible rows to a new sheet, or sort by encounter_type so Inpatient rows are together). Use `CORREL` on `length_of_stay` (J) and `total_charge` (H). Enter r rounded to **3** decimals.',
        query: `WITH s AS (
  SELECT AVG(length_of_stay * total_charge) - AVG(length_of_stay) * AVG(total_charge) AS c,
         AVG(length_of_stay * length_of_stay) - AVG(length_of_stay) * AVG(length_of_stay) AS vx,
         AVG(total_charge * total_charge) - AVG(total_charge) * AVG(total_charge) AS vy
  FROM encounters WHERE encounter_type = 'Inpatient'
)
SELECT ROUND(c / sqrt(vx * vy), 3) FROM s`,
        tolerance: 0.001,
        hint: 'Filtering alone is not enough: CORREL still includes hidden rows. Copy the visible Inpatient rows (Alt+; selects visible cells) to a new sheet first, then =CORREL(J2:J365, H2:H365).',
        explanation: 'r ≈ 0.015: essentially no linear relationship between stay length and the bill **in our synthetic data**. In real hospitals you would expect a clear positive relationship. Checking beats assuming. Note the Excel trap: most functions (CORREL, AVERAGE) do not skip rows hidden by a filter; SUBTOTAL/AGGREGATE do.',
      },
      {
        id: 'stats-24-p3', type: 'sql', concept: 'spearman',
        prompt: 'For each account, compute `n_txns` = number of **spending** transactions (`amount < 0`) and `total_spend` = −SUM(amount) over those rows. Then return one row with `pearson_r` and `spearman_r` between `n_txns` and `total_spend`, both rounded to **3** decimals. For Spearman, give **tied values the average rank**.',
        solution: `WITH acct AS (
  SELECT account_id, COUNT(*) AS x, -SUM(amount) AS y
  FROM transactions WHERE amount < 0 GROUP BY account_id
),
rk AS (
  SELECT x, y,
         RANK() OVER (ORDER BY x) + (COUNT(*) OVER (PARTITION BY x) - 1) / 2.0 AS rx,
         RANK() OVER (ORDER BY y) + (COUNT(*) OVER (PARTITION BY y) - 1) / 2.0 AS ry
  FROM acct
),
s AS (
  SELECT AVG(x*y) - AVG(x)*AVG(y) AS cxy, AVG(x*x) - AVG(x)*AVG(x) AS vx, AVG(y*y) - AVG(y)*AVG(y) AS vy,
         AVG(rx*ry) - AVG(rx)*AVG(ry) AS crr, AVG(rx*rx) - AVG(rx)*AVG(rx) AS vrx, AVG(ry*ry) - AVG(ry)*AVG(ry) AS vry
  FROM rk
)
SELECT ROUND(cxy / sqrt(vx * vy), 3) AS pearson_r, ROUND(crr / sqrt(vrx * vry), 3) AS spearman_r FROM s;`,
        hint: 'Average rank for ties: RANK() OVER (ORDER BY x) + (COUNT(*) OVER (PARTITION BY x) − 1) / 2.0. Then Spearman is just Pearson r computed on the two rank columns.',
        explanation: 'Pearson ≈ 0.598, Spearman ≈ 0.629. Spearman is a bit higher because spend per transaction is very uneven (a single travel booking can outweigh twenty coffees), which adds scatter to the raw values but less to the ranks. The ranking "more transactions → more spend" holds a bit more consistently than the straight line does.',
      },
      {
        id: 'stats-24-p4', type: 'sql', concept: 'restricted-range',
        prompt: 'Show how **restricted range** weakens correlation. For paid encounters (`paid_amount IS NOT NULL`), return two rows with columns `subset`, `n`, `r` (rounded to 3 decimals): `subset = \'all\'` for all paid encounters and `subset = \'under_2000\'` for paid encounters with `total_charge < 2000`.',
        solution: `WITH e AS (
  SELECT 'all' AS subset, total_charge AS x, paid_amount AS y FROM encounters WHERE paid_amount IS NOT NULL
  UNION ALL
  SELECT 'under_2000', total_charge, paid_amount FROM encounters WHERE paid_amount IS NOT NULL AND total_charge < 2000
)
SELECT subset, COUNT(*) AS n,
       ROUND((AVG(x*y) - AVG(x)*AVG(y)) / sqrt((AVG(x*x) - AVG(x)*AVG(x)) * (AVG(y*y) - AVG(y)*AVG(y))), 3) AS r
FROM e
GROUP BY subset;`,
        hint: 'Stack the two subsets with UNION ALL and a label column, then GROUP BY the label and compute r per group.',
        explanation: 'all: r ≈ 0.961; under_2000: r ≈ 0.909. The relationship is the same, but within a narrow band of x the noise (insurance mix, payment variation) is large relative to the spread of x. Real-world version: correlating SAT scores with college grades **only among admitted students** understates the relationship, because the low scorers were never admitted.',
      },
      {
        id: 'stats-24-p5', type: 'mcq', concept: 'causation',
        prompt: 'A product analyst finds that users who **turned on notifications** have a 30-day retention rate twice as high as users who didn\'t. The PM proposes forcing notifications on for everyone. What is the best response?',
        choices: [
          'Ship it: a 2× difference is too large to be chance',
          'Users who choose notifications are likely already more engaged (self-selection); run an A/B test that randomly turns notifications on before shipping',
          'Compute Spearman instead of Pearson to check the result',
          'Correlation of 2× means notifications cause half of retention',
        ],
        answer: 1,
        explanation: 'Engagement is a confounder: engaged users both opt in and stay. Only randomizing who gets notifications separates the effect of notifications from who chose them. A big difference doesn\'t rule out confounding (it can be entirely confounding). Spearman vs Pearson changes nothing about causation, and "2×" is not a correlation coefficient.',
      },
    ],
    quiz: [
      {
        id: 'stats-24-q1', type: 'sql', concept: 'pearson-r',
        prompt: 'For **every user** in `users` (including users with no events), count `session_start` events (x) and `create_project` events (y). Return one row with `n_users` and `r` (Pearson correlation between x and y, rounded to **3** decimals).',
        solution: `WITH u AS (
  SELECT u.user_id,
         SUM(CASE WHEN e.event_name = 'session_start' THEN 1 ELSE 0 END) AS x,
         SUM(CASE WHEN e.event_name = 'create_project' THEN 1 ELSE 0 END) AS y
  FROM users u LEFT JOIN events e ON e.user_id = u.user_id
  GROUP BY u.user_id
)
SELECT COUNT(*) AS n_users,
       ROUND((AVG(x*y) - AVG(x)*AVG(y)) / sqrt((AVG(x*x) - AVG(x)*AVG(x)) * (AVG(y*y) - AVG(y)*AVG(y))), 3) AS r
FROM u;`,
        explanation: 'r ≈ 0.953 across 1,500 users: more sessions go with more projects, very tightly. Each user is one row, so you aggregate per user first, then correlate. Correlating at the event level would make no sense.',
      },
      {
        id: 'stats-24-q2', type: 'numeric', concept: 'pearson-r',
        prompt: 'The covariance between monthly ad spend (in $k) and signups is **−180**. The SD of ad spend is **12** and the SD of signups is **30**. What is Pearson r? (2 decimals)',
        answer: -0.5,
        tolerance: 0.005,
        explanation: 'r = cov / (σx·σy) = −180 / (12 × 30) = −180 / 360 = −0.50. A moderate negative relationship (and a hint to check the data: spend and signups moving in opposite directions is unusual).',
      },
      {
        id: 'stats-24-q3', type: 'mcq', concept: 'r-interpretation',
        prompt: 'In our data, the correlation between patient age and `total_charge` is about **−0.005**. Which conclusion is justified?',
        choices: [
          'Age has no effect on healthcare costs',
          'There is essentially no **linear** relationship between age and charge in this data; a curved or subgroup pattern is still possible, so plot it',
          'Older patients are slightly cheaper, so the hospital should target them',
          'The correlation is negative, so the relationship is inverse',
        ],
        answer: 1,
        explanation: 'r ≈ 0 rules out only a linear association in this dataset. It says nothing about causal effects, and a U-shape or a pattern hidden inside groups could exist. −0.005 is noise, not an "inverse relationship".',
      },
      {
        id: 'stats-24-q4', type: 'computed', concept: 'correl-excel',
        prompt: 'In **encounters.csv**, compute `=CORREL(H2:H3001, I2:I3001)` (total_charge vs paid_amount). Excel skips rows where either cell is blank. Enter r rounded to **3** decimals.',
        query: `SELECT ROUND((AVG(total_charge*paid_amount) - AVG(total_charge)*AVG(paid_amount)) / sqrt((AVG(total_charge*total_charge) - AVG(total_charge)*AVG(total_charge)) * (AVG(paid_amount*paid_amount) - AVG(paid_amount)*AVG(paid_amount))), 3) FROM encounters WHERE paid_amount IS NOT NULL`,
        tolerance: 0.001,
        explanation: '≈ 0.961, the same as the SQL with `WHERE paid_amount IS NOT NULL`: CORREL uses only complete pairs.',
      },
      {
        id: 'stats-24-q5', type: 'multi', concept: 'r-pitfalls',
        prompt: 'Which of these can make Pearson r **misleading**? Select all that apply.',
        choices: [
          'A strong U-shaped relationship',
          'One extreme outlier',
          'Only analyzing a narrow range of x values',
          'Converting y from dollars to thousands of dollars',
          'A third variable that drives both x and y',
        ],
        answers: [0, 1, 2, 4],
        explanation: 'Curves (r near 0 despite a strong relationship), outliers, restricted range and confounders all distort what r seems to say. Changing units does **not**: r is unit-free (covariance would change, r would not).',
      },
      {
        id: 'stats-24-q6', type: 'mcq', concept: 'spearman',
        prompt: 'You want to know whether customers with higher **satisfaction ratings (1–5)** tend to have higher **annual spend**, which is heavily right-skewed with a few very large spenders. Which measure fits best?',
        choices: ['Pearson r on the raw values', 'Spearman rank correlation', 'Covariance', 'The difference in means'],
        answer: 1,
        explanation: 'Spearman works on ranks, so it suits ordinal data (1–5 ratings) and is robust to a few huge values. Pearson would be dominated by the big spenders; covariance has no fixed scale; a difference in means compares two groups, not a relationship.',
      },
      {
        id: 'stats-24-q7', type: 'mcq', concept: 'covariance',
        prompt: 'The covariance between `length_of_stay` (days) and `total_charge` (dollars) is computed, then charges are re-expressed in **thousands** of dollars. What happens?',
        choices: [
          'Covariance and r both shrink by 1,000×',
          'Covariance shrinks by 1,000×; r stays exactly the same',
          'Both stay the same',
          'r shrinks by 1,000×; covariance stays the same',
        ],
        answer: 1,
        explanation: 'Covariance carries the units (day-dollars), so rescaling y rescales it. r divides by both SDs, which rescale too, so it is unchanged. That is why we report r, not covariance, for strength.',
      },
      {
        id: 'stats-24-q8', type: 'mcq', concept: 'causation',
        prompt: 'A bank finds that customers holding **more products** (checking + savings + card) have **lower default rates** (r = −0.4). Which explanation is the strongest alternative to "more products cause lower default"?',
        choices: [
          'The correlation is too weak to mean anything',
          'Selection: the bank offers extra products mainly to customers it already judged low-risk',
          'Defaults cause customers to open more products',
          'Spearman would show the opposite',
        ],
        answer: 1,
        explanation: 'Who receives the products is not random: underwriting filters for low risk. The causal arrow could run from "low risk" to "more products". r = −0.4 is moderate and real; reverse causation here would go the other way (defaults lead to fewer products).',
      },
    ],
    takeaways: [
      'Covariance gives the direction of a relationship but depends on units; r = cov / (σx·σy) is unit-free, from −1 to +1.',
      'r measures linear association only: always plot. Outliers, curves, restricted range and confounders all mislead.',
      'Spearman = Pearson on ranks: use it for skewed money data, ordinal scales and monotonic curves.',
      'Correlation alone can come from causation, reverse causation, confounding, selection or chance.',
    ],
    tips: [
      'Excel: CORREL skips incomplete pairs, but it does NOT skip rows hidden by a filter. Copy visible rows to a new sheet before correlating a subset.',
      'When you report a correlation, add n and a scatter plot. "r = 0.6 (n = 663 accounts)" is far more credible than "r = 0.6".',
    ],
    reflection: 'Explain to a non-technical manager why "users who share projects churn less" does not prove that pushing sharing will reduce churn. Name two alternative explanations and how you would test the claim.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-25',
    title: 'Simple linear regression',
    minutes: 55,
    downloads: ['encounters'],
    widgets: ['regression-playground'],
    objectives: [
      'Explain least squares as "the line with the smallest sum of squared errors (SSE)"',
      'Compute slope and intercept by formula, in Excel (SLOPE, INTERCEPT, RSQ, LINEST) and in SQL',
      'Interpret slope, intercept and R² in the units of the business problem',
      'Use residuals to find unusual cases, and tell interpolation from risky extrapolation',
    ],
    body: `
## From "do they move together?" to "by how much?"

Correlation says how tightly two variables move together. **Regression** gives you an equation to **predict** y from x and to say **how much** y changes per unit of x:

\`\`\`text
ŷ = b₀ + b₁·x

ŷ   predicted value of y ("y-hat")
b₀  intercept: predicted y when x = 0
b₁  slope: change in predicted y for a 1-unit increase in x
\`\`\`

## Least squares: the "best" line

For each point, the **residual** is actual minus predicted:

\`\`\`text
residual eᵢ = yᵢ − ŷᵢ          positive: the point sits above the line (model under-predicts)
SSE = Σ eᵢ²                     sum of squared errors
\`\`\`

**Ordinary least squares (OLS)** picks the b₀ and b₁ that make SSE as small as possible. Squaring makes every miss count as positive and punishes big misses more. Calculus (set the derivatives of SSE to zero) gives closed-form answers:

\`\`\`text
b₁ = cov(x, y) / var(x)  =  r · (sy / sx)
b₀ = ȳ − b₁·x̄                     → the line always passes through (x̄, ȳ)
\`\`\`

> **Bridge to ML:** SSE (or its average, MSE) is a **loss function**. Machine learning models are trained the same way: choose parameters that minimize a loss. Linear regression just has a formula for the minimum; most ML models find it step by step with **gradient descent**.

### Try it

In the **regression playground**, drag "Your line: slope" and "height at x̄" and watch **Your SSE**. Try to get it down to the least-squares SSE by hand, then click **Snap to best fit**. Notice the best line always goes through the center of the cloud (x̄, ȳ). Toggle the outlier and see how far one point drags the line.

## Worked example 1: billed vs collected

In **encounters** (paid claims only), regress \`paid_amount\` on \`total_charge\`:

\`\`\`sql
WITH s AS (
  SELECT AVG(total_charge) AS mx, AVG(paid_amount) AS my,
         AVG(total_charge * paid_amount) - AVG(total_charge) * AVG(paid_amount) AS cov_xy,
         AVG(total_charge * total_charge) - AVG(total_charge) * AVG(total_charge) AS var_x
  FROM encounters WHERE paid_amount IS NOT NULL
)
SELECT cov_xy / var_x AS slope, my - (cov_xy / var_x) * mx AS intercept FROM s;
\`\`\`

\`\`\`text
paid̂ = −47.43 + 0.6886 · total_charge        R² = 0.923   (n = 2,841)
\`\`\`

**Interpretation, in units:**

- **Slope 0.6886:** each additional **$1** billed is associated with about **$0.69** more collected, on average. Per $1,000 billed: about $689. A revenue-cycle analyst would call this a ~69% collection rate at the margin.
- **Intercept −47.43:** the predicted payment for a $0 bill. Meaningless here (no encounter is billed $0, and a negative payment is impossible). The intercept often just anchors the line; don't over-interpret it.
- **R² = 0.923:** 92% of the variation in payments is explained by the charge. The remaining 8% comes largely from insurance type (next lesson).

## Worked example 2: a slope that means nothing

Now regress inpatient \`total_charge\` on \`length_of_stay\` (364 inpatient stays):

\`\`\`text
chargê = 12,912 + 91.56 · length_of_stay       R² = 0.0002
\`\`\`

Read literally: "each extra day adds $92". But R² is essentially 0, and the slope is tiny compared with the scatter (bills range from a few thousand to $60k). In the next lesson you'll see its p-value is about 0.78: indistinguishable from zero. **Always look at R² and uncertainty before quoting a slope.** (Again: in real hospital data, days drive cost strongly; our synthetic charges are driven by diagnosis.)

## Worked example 3: product revenue

For subscriptions, define \`months_active\` = days from \`start_date\` to \`end_date\` (or to 2026-01-31 if still active) ÷ 30, and lifetime revenue = months × monthly price (294 subscriptions that started by 2026-01-31). Regressing revenue on months gives:

\`\`\`text
revenuê = −2.95 + 17.51 · months_active        R² = 0.565
\`\`\`

Each extra month is worth about **$17.51** on average, a blend of Pro ($12/month) and Team ($29/month). R² is only 0.56 even though revenue is an exact function of months and plan: one line can't fit two plans with different slopes. Multiple regression fixes this in the next lesson.

## R²: how much variance the line explains

\`\`\`text
SST = Σ(y − ȳ)²           total variation in y
SSE = Σ(y − ŷ)²           variation left over after the line
R²  = 1 − SSE / SST       share of variation explained, 0 to 1
\`\`\`

In simple regression (one x), **R² = r²**. r = 0.961 → R² = 0.923.

R² is not a grade for the model's usefulness: a model with R² = 0.10 can be valuable (marketing response, stock returns), and R² = 0.99 can be useless (predicting today's revenue from yesterday's).

## Excel

| Function | Returns |
|---|---|
| \`=SLOPE(known_ys, known_xs)\` | b₁ (note: **y first**) |
| \`=INTERCEPT(known_ys, known_xs)\` | b₀ |
| \`=RSQ(known_ys, known_xs)\` | R² |
| \`=FORECAST.LINEAR(x, known_ys, known_xs)\` | ŷ for a new x |
| \`=LINEST(known_ys, known_xs, TRUE, TRUE)\` | spills a block: slope, intercept, standard errors, R², F, SSE… |

SLOPE, INTERCEPT, RSQ and CORREL skip rows where either cell is blank. **LINEST and the Data Analysis ToolPak do not**: a blank cell returns #VALUE! or an error message. Remove or filter out incomplete rows into a clean range first.

Also: right-click a scatter plot's points → **Add Trendline** → tick "Display equation" and "Display R-squared" for a quick visual check.

## Residuals: the interesting part

The residuals are where the business insight often hides: they tell you which cases the model got wrong, and by how much.

- In collections, a large **negative** residual (paid far less than the charge predicts) flags a claim worth reviewing: a denial, an underpayment, a self-pay patient.
- In product, users far **above** a revenue model's prediction are your best customers: who are they?

## Prediction vs extrapolation

- **Interpolation:** predicting for an x inside the range you observed. Reasonably safe.
- **Extrapolation:** predicting outside it (a $200,000 charge when the data stops at ~$62,000; a 30-day stay when the data stops at 9). The straight line may not hold there, and nothing in your data can tell you.

> **On the job:**
> - **Healthcare:** expected payment per claim, staffing vs patient volume.
> - **Finance:** a stock's **beta** is a regression slope (stock returns on market returns); revenue vs marketing spend.
> - **Product:** revenue per active month, support tickets vs active users.

> **Interview tip:** When asked to interpret a coefficient, always use units and "on average": "each additional $1 billed is associated with $0.69 more collected, on average." Say "associated with" unless the data came from an experiment.

## AI in practice

AI tools will fit a regression and write the interpretation for you. Check three things they often get wrong: (1) the direction (y on x vs x on y gives a different line), (2) whether the intercept is meaningful, (3) whether they've extrapolated beyond the data.
`,
    resources: [
      yt('statquest linear regression clearly explained', 'Linear regression, clearly explained (StatQuest)'),
      khan('least squares regression line', 'Least-squares regression'),
      seeingTheory,
    ],
    practice: [
      {
        id: 'stats-25-p1', type: 'sql', concept: 'least-squares',
        prompt: 'Fit the least-squares line predicting `paid_amount` from `total_charge` in **encounters** (exclude pending claims). Return `slope` rounded to **4** decimals and `intercept` rounded to **2** decimals.',
        solution: `WITH s AS (
  SELECT AVG(total_charge) AS mx, AVG(paid_amount) AS my,
         AVG(total_charge * paid_amount) - AVG(total_charge) * AVG(paid_amount) AS cov_xy,
         AVG(total_charge * total_charge) - AVG(total_charge) * AVG(total_charge) AS var_x
  FROM encounters WHERE paid_amount IS NOT NULL
)
SELECT ROUND(cov_xy / var_x, 4) AS slope, ROUND(my - (cov_xy / var_x) * mx, 2) AS intercept FROM s;`,
        starter: `WITH s AS (
  SELECT AVG(total_charge) AS mx, AVG(paid_amount) AS my,
         -- covariance and variance of x
  FROM encounters WHERE paid_amount IS NOT NULL
)
SELECT /* slope */, /* intercept */ FROM s;`,
        hint: 'slope = cov(x, y) / var(x); intercept = ȳ − slope · x̄. Use the same n (population or sample) in both cov and var so it cancels.',
        explanation: 'slope ≈ 0.6886, intercept ≈ −47.43. "Each extra $1 billed is associated with about $0.69 more collected, on average."',
      },
      {
        id: 'stats-25-p2', type: 'computed', concept: 'slope-excel',
        prompt: 'In **encounters.csv**, use `=SLOPE(I2:I3001, H2:H3001)` (y = paid_amount, x = total_charge). Enter the slope rounded to **4** decimals.',
        query: `SELECT ROUND((AVG(total_charge*paid_amount) - AVG(total_charge)*AVG(paid_amount)) / (AVG(total_charge*total_charge) - AVG(total_charge)*AVG(total_charge)), 4) FROM encounters WHERE paid_amount IS NOT NULL`,
        tolerance: 0.0001,
        hint: 'SLOPE takes y first, then x. It skips rows where paid_amount is blank.',
        explanation: '≈ 0.6886, matching the SQL. If you got about 1.34, you swapped x and y: regressing charge on paid gives a different line (not just the reciprocal of this slope).',
      },
      {
        id: 'stats-25-p3', type: 'computed', concept: 'slope-excel',
        prompt: 'Using only **Inpatient** encounters (copy them to their own sheet), compute `=SLOPE(total_charge, length_of_stay)`: the extra dollars charged per extra day of stay. Enter it rounded to **2** decimals. Then also compute RSQ for the same pair and think about whether the slope is worth quoting.',
        query: `WITH s AS (
  SELECT AVG(length_of_stay * total_charge) - AVG(length_of_stay) * AVG(total_charge) AS c,
         AVG(length_of_stay * length_of_stay) - AVG(length_of_stay) * AVG(length_of_stay) AS v
  FROM encounters WHERE encounter_type = 'Inpatient'
)
SELECT ROUND(c / v, 2) FROM s`,
        tolerance: 0.01,
        hint: 'y = total_charge (H), x = length_of_stay (J): =SLOPE(H2:H365, J2:J365) on the Inpatient-only sheet.',
        explanation: '≈ $91.56 per day, but RSQ ≈ 0.0002: length of stay explains essentially none of the variation in inpatient charges in our data. A slope without R² and a measure of uncertainty can badly mislead.',
      },
      {
        id: 'stats-25-p4', type: 'numeric', concept: 'prediction',
        prompt: 'Using the fitted line `paid̂ = −47.43 + 0.6886 · total_charge`, what payment do you predict for an encounter billed **$12,000**? (2 decimals)',
        answer: 8215.77,
        tolerance: 0.01,
        explanation: '−47.43 + 0.6886 × 12,000 = −47.43 + 8,263.20 = $8,215.77. $12,000 is well inside the observed range of charges, so this is interpolation.',
      },
      {
        id: 'stats-25-p5', type: 'sql', concept: 'residuals',
        prompt: 'Using the least-squares line of `paid_amount` on `total_charge` (paid claims only; compute slope and intercept inside the query, unrounded), find the **5 encounters with the most negative residuals** (paid much less than predicted). Return `encounter_id`, `total_charge`, `paid_amount`, `predicted` (2 dp), `residual` (2 dp), ordered from most negative residual.',
        solution: `WITH s AS (
  SELECT AVG(total_charge) AS mx, AVG(paid_amount) AS my,
         (AVG(total_charge * paid_amount) - AVG(total_charge) * AVG(paid_amount)) /
         (AVG(total_charge * total_charge) - AVG(total_charge) * AVG(total_charge)) AS b1
  FROM encounters WHERE paid_amount IS NOT NULL
),
f AS (
  SELECT e.encounter_id, e.total_charge, e.paid_amount,
         (s.my - s.b1 * s.mx) + s.b1 * e.total_charge AS pred
  FROM encounters e CROSS JOIN s
  WHERE e.paid_amount IS NOT NULL
)
SELECT encounter_id, total_charge, paid_amount, ROUND(pred, 2) AS predicted, ROUND(paid_amount - pred, 2) AS residual
FROM f
ORDER BY paid_amount - pred
LIMIT 5;`,
        orderMatters: true,
        hint: 'Put the slope and means in a one-row CTE, CROSS JOIN it to the encounters, compute pred = b0 + b1·x, then ORDER BY (paid − pred).',
        explanation: 'The biggest shortfalls are very large bills that were paid at a low rate. Join to patients and you\'ll find self-pay patients or patients with unknown insurance: the model ignores insurance type, which is exactly the missing variable added in the next lesson. Residual lists like this are how analysts turn a model into a work queue (claims to review).',
      },
    ],
    quiz: [
      {
        id: 'stats-25-q1', type: 'mcq', concept: 'slope-interpretation',
        prompt: 'For inpatient stays in our data, `chargê = 12,912 + 91.56 · length_of_stay` with R² = 0.0002. Which statement is best?',
        choices: [
          'Each extra day of stay causes $91.56 of additional charges',
          'A patient with a 0-day stay is charged $12,912',
          'On average, each extra day is associated with $91.56 more in charges, but stay length explains almost none of the variation, so the slope is not a reliable basis for decisions',
          'R² is low, so the slope must be negative',
        ],
        answer: 2,
        explanation: 'Interpret in units with "associated with", then check R² (and, next lesson, the p-value). "Causes" is unjustified from observational data; the intercept is an extrapolation (inpatient stays are at least 1 day); R² says nothing about the sign of the slope.',
      },
      {
        id: 'stats-25-q2', type: 'numeric', concept: 'r-squared',
        prompt: 'In a simple linear regression, r = **0.8**. What is R²? (2 decimals)',
        answer: 0.64,
        tolerance: 0.005,
        explanation: 'With one predictor, R² = r² = 0.64: the line explains 64% of the variance in y. Note r = −0.8 would give the same R².',
      },
      {
        id: 'stats-25-q3', type: 'numeric', concept: 'least-squares',
        prompt: 'Tenure in months (x) and monthly spend in $ (y) have r = **0.6**, SD of tenure = **4** months, SD of spend = **$50**. What is the least-squares slope, in $ per month? (1 decimal)',
        answer: 7.5,
        tolerance: 0.05,
        explanation: 'b₁ = r · (sy / sx) = 0.6 × 50 / 4 = 7.5. Each extra month of tenure is associated with $7.50 more monthly spend, on average.',
      },
      {
        id: 'stats-25-q4', type: 'computed', concept: 'r-squared',
        prompt: 'In **encounters.csv**, compute `=RSQ(I2:I3001, H2:H3001)` (paid_amount on total_charge). Enter R² rounded to **4** decimals.',
        query: `SELECT ROUND(POWER((AVG(total_charge*paid_amount) - AVG(total_charge)*AVG(paid_amount)), 2) / ((AVG(total_charge*total_charge) - AVG(total_charge)*AVG(total_charge)) * (AVG(paid_amount*paid_amount) - AVG(paid_amount)*AVG(paid_amount))), 4) FROM encounters WHERE paid_amount IS NOT NULL`,
        tolerance: 0.0002,
        explanation: 'R² ≈ 0.9229 = 0.961². About 92% of the variation in payments is explained by the charge alone.',
      },
      {
        id: 'stats-25-q5', type: 'sql', concept: 'r-squared',
        prompt: 'For **every user** in `users` (LEFT JOIN events so users without events count as 0), let x = number of `session_start` events and y = number of `create_project` events. Fit y on x and return `slope` (3 dp), `intercept` (3 dp) and `r_squared` computed as **1 − SSE/SST** (3 dp).',
        solution: `WITH u AS (
  SELECT u.user_id,
         SUM(CASE WHEN e.event_name = 'session_start' THEN 1 ELSE 0 END) AS x,
         SUM(CASE WHEN e.event_name = 'create_project' THEN 1 ELSE 0 END) AS y
  FROM users u LEFT JOIN events e ON e.user_id = u.user_id
  GROUP BY u.user_id
),
s AS (
  SELECT AVG(x) AS mx, AVG(y) AS my,
         (AVG(x*y) - AVG(x)*AVG(y)) / (AVG(x*x) - AVG(x)*AVG(x)) AS b1
  FROM u
),
fit AS (
  SELECT u.y, s.my, (s.my - s.b1 * s.mx) + s.b1 * u.x AS pred FROM u CROSS JOIN s
)
SELECT ROUND((SELECT b1 FROM s), 3) AS slope,
       ROUND((SELECT my - b1 * mx FROM s), 3) AS intercept,
       ROUND(1 - SUM((y - pred) * (y - pred)) / SUM((y - my) * (y - my)), 3) AS r_squared
FROM fit;`,
        explanation: 'slope ≈ 0.504 (about one project per two sessions), intercept ≈ −0.030 (≈ 0 projects with 0 sessions, sensible here), R² ≈ 0.908 = r² (0.953²). Computing 1 − SSE/SST directly is the definition that also works for multiple regression and for ML models.',
      },
      {
        id: 'stats-25-q6', type: 'mcq', concept: 'extrapolation',
        prompt: 'Our inpatient data has stays of 1 to 9 days. A manager asks you to use the fitted line to predict the charge for a **45-day** stay. What is the main problem?',
        choices: [
          'None: the equation works for any x',
          'It is extrapolation far outside the observed range; the relationship may be completely different there, and the data can\'t tell you',
          'You must use Spearman instead',
          'The prediction would be negative',
        ],
        answer: 1,
        explanation: 'A fitted line is only supported where you have data. 45 days is 5× beyond the maximum observed: long stays likely involve ICU care, complications or different diagnoses.',
      },
      {
        id: 'stats-25-q7', type: 'mcq', concept: 'residuals',
        prompt: 'A claim\'s actual payment is $3,000 and the model predicted $4,200. What is its residual, and what does it mean?',
        choices: [
          '+1,200: the model under-predicted',
          '−1,200: the claim was paid less than the model expected (the point sits below the line)',
          '+1,200: the claim was overpaid',
          '−1,200: the model is biased',
        ],
        answer: 1,
        explanation: 'Residual = actual − predicted = 3,000 − 4,200 = −1,200. Negative residuals sit below the line. One residual says nothing about bias; least-squares residuals always average to zero.',
      },
      {
        id: 'stats-25-q8', type: 'mcq', concept: 'least-squares',
        prompt: 'What does ordinary least squares minimize, and how does that connect to machine learning?',
        choices: [
          'The sum of absolute residuals; ML never uses it',
          'The sum of squared residuals (SSE); in ML this is a loss function (MSE = SSE / n) that training minimizes',
          'The correlation r; ML maximizes it',
          'The number of points off the line',
        ],
        answer: 1,
        explanation: 'OLS minimizes SSE. ML frames every model the same way: pick parameters that minimize a loss on the training data. Linear regression has a closed-form minimum; other models get there with gradient descent.',
      },
    ],
    takeaways: [
      'Least squares picks the line with minimum SSE: b₁ = cov(x, y)/var(x) = r·sy/sx, b₀ = ȳ − b₁x̄; the line passes through (x̄, ȳ).',
      'Interpret the slope in units with "on average" and "associated with"; the intercept is often meaningless.',
      'R² = 1 − SSE/SST (= r² with one predictor). A slope with R² ≈ 0 is not worth quoting.',
      'Residuals flag the cases worth a closer look; predicting outside the observed x-range is extrapolation.',
    ],
    tips: [
      'Excel argument order trap: SLOPE, INTERCEPT, RSQ and LINEST all take known_ys FIRST.',
      'SSE is the "loss" you\'ll meet again in the ML track: the same idea, just with more parameters.',
    ],
    reflection: 'Explain the collections model paid̂ = −47.43 + 0.6886·charge to a revenue-cycle manager: what the slope, intercept and R² mean, and how residuals could build a list of claims to review.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-26',
    title: 'Multiple regression: dummies, interactions, interpretation',
    minutes: 60,
    downloads: ['encounters'],
    widgets: ['regression-playground'],
    objectives: [
      'Interpret a coefficient in multiple regression as "the effect of x holding the other variables constant"',
      'Code a categorical variable (encounter_type, insurance_type) as dummies with a reference category, and avoid the dummy trap',
      'Use interaction terms when the slope differs between groups',
      'Read Excel Data Analysis ToolPak output: coefficients, standard errors, t, p-values, confidence intervals, R² and adjusted R²',
    ],
    body: `
## Why more than one x?

Real outcomes have several drivers. Payments depend on the charge **and** the insurance type; revenue depends on months **and** the plan. Multiple regression fits them together:

\`\`\`text
ŷ = b₀ + b₁·x₁ + b₂·x₂ + … + bₖ·xₖ
\`\`\`

Least squares still picks the coefficients that minimize SSE. There's no simple one-line formula any more (it's matrix algebra: b = (XᵀX)⁻¹Xᵀy), so you let software do it.

### "Holding the other variables constant"

The key interpretation change: **b₁ is the expected change in y for a one-unit increase in x₁, holding all other x's fixed.**

That's what makes multiple regression powerful: it separates effects that are tangled in the raw data. If self-pay patients also tend to have smaller bills, a simple comparison of average payments mixes "self-pay" with "smaller bills"; the regression coefficient on self-pay compares patients **with the same charge**.

## Dummy variables: putting categories in a regression

Regression needs numbers. A categorical variable with k levels becomes **k − 1 dummy (0/1) columns**. The level without a dummy is the **reference category**.

For \`encounter_type\` (Outpatient as reference):

| encounter_type | is_emergency | is_inpatient | is_telehealth |
|---|---|---|---|
| Outpatient | 0 | 0 | 0 |
| Emergency | 1 | 0 | 0 |
| Inpatient | 0 | 1 | 0 |
| Telehealth | 0 | 0 | 1 |

Regress \`total_charge\` on those three dummies (our data, n = 3,000):

| | Coefficient | Meaning |
|---|---|---|
| Intercept | 3,948.08 | average charge for the **reference** (Outpatient) |
| is_emergency | 2,280.75 | Emergency averages $2,280.75 **more than Outpatient** |
| is_inpatient | 9,420.27 | Inpatient averages $9,420.27 more than Outpatient |
| is_telehealth | −2,542.56 | Telehealth averages $2,542.56 less than Outpatient |

With **only** dummies in the model, the intercept is the reference group's mean and each coefficient is that group's mean **minus** the reference mean. You can verify that with a GROUP BY (practice 1). Every coefficient is a comparison **to the reference**, so choose a reference that makes the comparison meaningful (the most common level, or the "standard" one, like Commercial insurance).

### The dummy variable trap

If you include **all four** dummies plus an intercept, the dummies always add up to 1, which is exactly the intercept column. The model can't separate them (**perfect multicollinearity**): Excel returns errors or zeros, and Python libraries warn you. Always drop one level. (In ML, "one-hot encoding" keeps all levels but then drops the intercept or uses regularization.)

Excel dummies: \`=--(E2="Inpatient")\` or \`=IF(E2="Inpatient",1,0)\`.

## Worked example: payments with insurance

Regress \`paid_amount\` on \`total_charge\` plus insurance dummies (reference = Commercial; paid claims with known insurance, n = 2,758). This is how the Data Analysis ToolPak shows it:

\`\`\`text
Regression Statistics
Multiple R            0.9749
R Square              0.9505
Adjusted R Square     0.9504
Standard Error        1278.20
Observations          2758

              Coefficients  Standard Error   t Stat    P-value    Lower 95%   Upper 95%
Intercept         645.09         40.81        15.81     <0.0001      565.08      725.11
total_charge        0.6969        0.0031     227.30     <0.0001        0.6909      0.7029
Medicare         -569.67         60.91        -9.35     <0.0001     -689.11     -450.23
Medicaid        -1229.57         65.60       -18.74     <0.0001    -1358.19    -1100.95
Self-pay        -2554.34         80.65       -31.67     <0.0001    -2712.48    -2396.19
\`\`\`

How to read each column:

| Column | Meaning |
|---|---|
| **Coefficients** | the bᵢ. Self-pay −2,554: for the **same charge**, a self-pay patient pays about $2,554 less than a Commercial patient, on average |
| **Standard Error** | how much the coefficient would vary from sample to sample (its SE) |
| **t Stat** | coefficient ÷ SE: how many SEs away from 0 |
| **P-value** | probability of a t at least this extreme **if the true coefficient were 0**. Small → evidence that the variable matters, holding the others constant |
| **Lower/Upper 95%** | confidence interval: coefficient ± t* × SE (t* ≈ 1.96 here, df = n − k − 1 = 2,753) |
| **R Square / Adjusted** | variance explained; adjusted R² penalizes extra predictors |
| **Standard Error** (top) | typical size of a residual, in $ (the RMSE, with df correction) |

Adding insurance raised R² from 0.923 (charge alone) to 0.951: insurance explains part of what charge didn't.

> **Caution:** those small SEs assume equal residual spread, and payments here fan out as charges grow (heteroscedasticity). The next lesson shows how to check and fix that.

### Running it in Excel

1. Enable the ToolPak once: **File → Options → Add-ins → Manage: Excel Add-ins → Go → tick Analysis ToolPak**.
2. Put all x columns **side by side** (contiguous), with no blank cells in x or y.
3. **Data → Data Analysis → Regression**: Input Y Range, Input X Range, tick **Labels** if you selected headers, tick **Residuals** to get them per row.

Or with formulas: \`=LINEST(y_range, x_range, TRUE, TRUE)\`. Watch out: LINEST returns the coefficients in **reverse column order** (last x first, intercept last).

## Interactions: when the slope differs by group

The model above assumes the same slope (0.6969 per $) for every insurance type, with only the intercept shifting. But Medicaid pays a smaller **share** of each dollar than Commercial, so the **slopes** should differ.

An **interaction term** is the product of two variables, e.g. \`total_charge × is_selfpay\`. Its coefficient is the **change in slope** for that group:

\`\`\`text
paid̂ = b₀ + b₁·charge + b₂·selfpay + b₃·(charge × selfpay)

Commercial (selfpay = 0):  slope = b₁
Self-pay   (selfpay = 1):  slope = b₁ + b₃
\`\`\`

In our data, with interactions for all three insurance dummies: slope ≈ 0.818 for Commercial, and the interaction coefficients are −0.107 (Medicare), −0.242 (Medicaid) and −0.473 (Self-pay), giving slopes of about 0.711, 0.576 and 0.346. R² jumps to **0.996**, and the insurance main effects drop to ≈ 0 (not significant): the real story is "different share of each dollar", not "a fixed dollar penalty".

### Product example: subscription revenue

Revenue = months × monthly price, with Pro at $12 and Team at $29 (our data, 294 subscriptions):

| Model | R² | What it says |
|---|---|---|
| revenue ~ months | 0.565 | one blended slope of $17.51/month |
| revenue ~ months + is_team | 0.890 | same slope ($17.01), Team shifted up $94.91: still wrong in shape |
| revenue ~ months + is_team + months × is_team | 1.000 | months = 12.00 (Pro), months × is_team = 17.00 → Team slope 12 + 17 = **29** |

The interaction recovers the true prices exactly. When the effect of x **depends on** another variable (drug dose effect depends on age; a discount's effect depends on the plan), you need an interaction.

## Adjusted R²

R² never goes down when you add a variable, even pure noise. **Adjusted R²** penalizes each extra predictor:

\`\`\`text
adjusted R² = 1 − (1 − R²) · (n − 1) / (n − k − 1)        k = number of predictors
\`\`\`

It can decrease when a new variable doesn't pull its weight. Use it (or better, a held-out test set, as in the ML track) to compare models with different numbers of predictors.

> **On the job:**
> - **Healthcare:** risk adjustment. Compare hospitals' costs **holding patient age, diagnosis and insurance constant**, so a hospital isn't penalized for treating sicker patients.
> - **Finance:** credit models with income, debt-to-income and loan type dummies; factor models of returns.
> - **Product:** revenue by plan with interactions; "marketing mix" models of signups on spend by channel.

> **Interview tip:** Expect "How do you interpret a coefficient in a multiple regression?" Answer: "the expected change in y for a one-unit change in that x, holding the others constant, and it's associational unless the data came from an experiment." For a dummy: "the difference from the reference category."

## Bridge to machine learning

Dummies = **one-hot encoding**; interactions = **feature engineering** (tree models find them automatically). When the outcome is **binary** (readmitted yes/no, fraud yes/no, churned yes/no), you'll use **logistic regression** in the ML track: the same linear combination of x's, passed through a function that turns it into a probability.
`,
    resources: [
      yt('statquest multiple regression', 'Multiple regression (StatQuest)'),
      yt('excel data analysis toolpak regression output explained', 'Reading Excel ToolPak regression output'),
      openIntro,
    ],
    practice: [
      {
        id: 'stats-26-p1', type: 'sql', concept: 'dummy-coding',
        prompt: 'With **Outpatient** as the reference category, the regression of `total_charge` on encounter-type dummies has coefficients equal to each type\'s mean charge **minus** the Outpatient mean. Compute them: return `encounter_type` and `coefficient` (2 dp) for the **three non-reference types**.',
        solution: `WITH m AS (
  SELECT encounter_type, AVG(total_charge) AS mean_charge FROM encounters GROUP BY encounter_type
)
SELECT encounter_type,
       ROUND(mean_charge - (SELECT mean_charge FROM m WHERE encounter_type = 'Outpatient'), 2) AS coefficient
FROM m
WHERE encounter_type <> 'Outpatient';`,
        hint: 'Get the mean per type in a CTE, then subtract the Outpatient mean with a scalar subquery.',
        explanation: 'Emergency +2,280.75, Inpatient +9,420.27, Telehealth −2,542.56. The intercept would be the Outpatient mean (3,948.08). A regression with only dummies is a comparison of group means, the same thing an ANOVA tests.',
      },
      {
        id: 'stats-26-p2', type: 'computed', concept: 'dummy-coding',
        prompt: 'In **encounters.csv**, add three dummy columns: `is_emergency` `=--(E2="Emergency")`, `is_inpatient` and `is_telehealth`, side by side (e.g. L:N), filled down. Run **Data Analysis → Regression** (Y = total_charge, X = the three dummies) or `=LINEST(H2:H3001, L2:N3001, TRUE, TRUE)`. Enter the **is_inpatient** coefficient rounded to 2 decimals.',
        query: `SELECT ROUND((SELECT AVG(total_charge) FROM encounters WHERE encounter_type = 'Inpatient') - (SELECT AVG(total_charge) FROM encounters WHERE encounter_type = 'Outpatient'), 2)`,
        tolerance: 0.01,
        hint: 'LINEST lists coefficients in reverse order: is_telehealth, is_inpatient, is_emergency, then the intercept. The ToolPak lists them in the normal order with labels.',
        explanation: '≈ 9,420.27: Inpatient encounters average about $9,420 more than Outpatient ones. Check: the intercept should equal the Outpatient average charge (3,948.08).',
      },
      {
        id: 'stats-26-p3', type: 'sql', concept: 'interactions',
        prompt: 'Does the **slope** of `paid_amount` on `total_charge` differ by insurance type? Join **encounters** to **patients**, keep paid claims with a known `insurance_type`, and return `insurance_type`, `n`, and `slope` (least-squares slope of paid on charge within that group, **3** dp).',
        solution: `SELECT p.insurance_type, COUNT(*) AS n,
       ROUND((AVG(e.total_charge * e.paid_amount) - AVG(e.total_charge) * AVG(e.paid_amount)) /
             (AVG(e.total_charge * e.total_charge) - AVG(e.total_charge) * AVG(e.total_charge)), 3) AS slope
FROM encounters e
JOIN patients p ON p.patient_id = e.patient_id
WHERE e.paid_amount IS NOT NULL AND p.insurance_type IS NOT NULL
GROUP BY p.insurance_type;`,
        hint: 'Same slope formula as before, cov/var, just computed per GROUP BY insurance_type.',
        explanation: 'Commercial ≈ 0.818, Medicare ≈ 0.711, Medicaid ≈ 0.576, Self-pay ≈ 0.346. Clearly different slopes, so a model with only insurance dummies (parallel lines) is misspecified; the interaction terms charge × insurance capture exactly these differences (e.g. Self-pay interaction ≈ 0.346 − 0.818 = −0.473).',
      },
      {
        id: 'stats-26-p4', type: 'sql', concept: 'standard-error',
        prompt: 'Reproduce the ToolPak\'s output for the **inpatient** regression of `total_charge` on `length_of_stay`. Return `slope` (2 dp), `std_error` (2 dp) and `t_stat` (2 dp), where `std_error = sqrt( (SSE / (n − 2)) / Σ(x − x̄)² )` and `t_stat = slope / std_error`.',
        solution: `WITH e AS (
  SELECT length_of_stay AS x, total_charge AS y FROM encounters WHERE encounter_type = 'Inpatient'
),
s AS (
  SELECT COUNT(*) AS n, AVG(x) AS mx, AVG(y) AS my,
         (AVG(x*y) - AVG(x)*AVG(y)) / (AVG(x*x) - AVG(x)*AVG(x)) AS b1
  FROM e
),
d AS (
  SELECT SUM((e.y - (s.my - s.b1 * s.mx + s.b1 * e.x)) * (e.y - (s.my - s.b1 * s.mx + s.b1 * e.x))) AS sse,
         SUM((e.x - s.mx) * (e.x - s.mx)) AS sxx
  FROM e CROSS JOIN s
)
SELECT ROUND(s.b1, 2) AS slope,
       ROUND(sqrt(d.sse / (s.n - 2) / d.sxx), 2) AS std_error,
       ROUND(s.b1 / sqrt(d.sse / (s.n - 2) / d.sxx), 2) AS t_stat
FROM s CROSS JOIN d;`,
        hint: 'Compute n, means and the slope in one CTE; then SSE (sum of squared residuals) and Sxx = Σ(x − x̄)² in a second CTE that CROSS JOINs the first.',
        explanation: 'slope ≈ 91.56, SE ≈ 323.38, t ≈ 0.28 (p ≈ 0.78 with 362 df). The slope is far smaller than its own uncertainty: no evidence that stay length is related to charge in our data. Same logic as the t-tests in the inference module: estimate ÷ standard error.',
      },
      {
        id: 'stats-26-p5', type: 'numeric', concept: 'adjusted-r2',
        prompt: 'A churn-spend model has R² = **0.40** with **n = 50** customers and **k = 5** predictors. What is the adjusted R²? (3 decimals)',
        answer: 0.332,
        tolerance: 0.001,
        explanation: 'adjusted R² = 1 − (1 − 0.40) × (50 − 1) / (50 − 5 − 1) = 1 − 0.60 × 49/44 = 1 − 0.668 = 0.332. With few observations per predictor, the penalty is noticeable.',
      },
    ],
    quiz: [
      {
        id: 'stats-26-q1', type: 'mcq', concept: 'coefficient-interpretation',
        prompt: 'In the payments model (reference = Commercial), the **Self-pay** coefficient is **−2,554.34**. Which interpretation is correct?',
        choices: [
          'Self-pay patients pay $2,554 less than Commercial patients on average, regardless of charge',
          'For encounters with the same total_charge, self-pay patients pay about $2,554 less than Commercial patients, on average',
          'Self-pay patients are charged $2,554 less',
          'Self-pay reduces payments by 2,554%',
        ],
        answer: 1,
        explanation: 'A dummy coefficient in multiple regression is a difference from the reference category **holding the other variables (here, charge) constant**. It is not the raw difference in averages, and it is about payments, not charges.',
      },
      {
        id: 'stats-26-q2', type: 'numeric', concept: 'standard-error',
        prompt: 'In the ToolPak output, Medicare has coefficient **−569.67** and standard error **60.91**. What is its t Stat? (2 decimals)',
        answer: -9.35,
        tolerance: 0.01,
        explanation: 't = coefficient / SE = −569.67 / 60.91 = −9.35. About 9 standard errors from zero: p is tiny.',
      },
      {
        id: 'stats-26-q3', type: 'numeric', concept: 'confidence-interval',
        prompt: 'Medicaid has coefficient **−1,229.57**, standard error **65.60**, and the residual df is **2,753**. Using t* = T.INV.2T(0.05, 2753), what is the **lower** bound of the 95% confidence interval? (round to the nearest whole dollar)',
        answer: -1358.2,
        tolerance: 0.6,
        explanation: 't* ≈ 1.9608 (almost 1.96 with this many df). Lower = −1,229.57 − 1.9608 × 65.60 ≈ −1,358.20. The interval (−1,358, −1,101) excludes 0, consistent with p < 0.05.',
      },
      {
        id: 'stats-26-q4', type: 'mcq', concept: 'dummy-coding',
        prompt: 'You put **all four** encounter_type dummies plus an intercept into Excel\'s regression. What happens and why?',
        choices: [
          'Nothing; more dummies give a better fit',
          'The dummies sum to 1 on every row, duplicating the intercept (perfect multicollinearity), so the coefficients can\'t be estimated uniquely; drop one level as the reference',
          'Excel automatically treats the first dummy as the reference',
          'R² becomes exactly 1',
        ],
        answer: 1,
        explanation: 'This is the dummy variable trap. With k levels you use k − 1 dummies; the omitted level is the reference that every coefficient is compared to. Excel won\'t pick one for you: LINEST returns 0 for a redundant column.',
      },
      {
        id: 'stats-26-q5', type: 'mcq', concept: 'interactions',
        prompt: 'A subscription model gives `revenuê = 0 + 12.00·months + 0·is_team + 17.00·(months × is_team)`. What is the revenue per month for a **Team** subscription?',
        choices: ['$12', '$17', '$29', '$204'],
        answer: 2,
        explanation: 'For Team (is_team = 1) the slope is 12 + 17 = $29/month; for Pro (is_team = 0) it\'s $12. The interaction coefficient is the **difference** in slopes between the groups.',
      },
      {
        id: 'stats-26-q6', type: 'numeric', concept: 'prediction',
        prompt: 'Using the main-effects model `paid̂ = 645.09 + 0.6969·charge − 569.67·Medicare − 1229.57·Medicaid − 2554.34·SelfPay`, predict the payment for a **Medicaid** patient with a **$8,000** charge. (2 decimals)',
        answer: 4990.72,
        tolerance: 0.01,
        explanation: '645.09 + 0.6969 × 8,000 − 1,229.57 = 645.09 + 5,575.20 − 1,229.57 = $4,990.72. Only the Medicaid dummy is 1; the other dummies are 0.',
      },
      {
        id: 'stats-26-q7', type: 'multi', concept: 'adjusted-r2',
        prompt: 'Which statements about R² and adjusted R² are true? Select all that apply.',
        choices: [
          'Adding any predictor, even random noise, never lowers R²',
          'Adjusted R² can go down when a new predictor adds little',
          'Adjusted R² is always larger than R²',
          'Adjusted R² is useful for comparing models with different numbers of predictors',
          'A higher R² proves the predictors cause the outcome',
        ],
        answers: [0, 1, 3],
        explanation: 'R² can only rise as you add variables (least squares can always set a useless coefficient to ~0). Adjusted R² penalizes predictors, so it is ≤ R² and can fall. Neither says anything about causation.',
      },
      {
        id: 'stats-26-q8', type: 'mcq', concept: 'p-value-coefficient',
        prompt: 'In the inpatient regression of charge on length_of_stay, the slope is 91.56 with p ≈ **0.78**. What is the correct reading?',
        choices: [
          'There is a 78% chance that length of stay has no effect',
          'The data are consistent with a true slope of 0: no evidence of a linear relationship between stay length and charge in our data',
          'Length of stay definitely has no effect on charges anywhere',
          'The slope is 78% accurate',
        ],
        answer: 1,
        explanation: 'p = 0.78 means a slope this far from 0 would be very common if the true slope were 0. That is "no evidence of an effect", not "proof of no effect" and not a probability that the null is true (see the inference module).',
      },
    ],
    takeaways: [
      'Each coefficient is the expected change in y per unit of that x, holding the other x\'s constant (associational unless from an experiment).',
      'Categorical with k levels → k − 1 dummies; each dummy coefficient is a difference from the reference category.',
      'Interactions (x₁ × x₂) let the slope differ by group: the coefficient is the change in slope.',
      'Read ToolPak output column by column: coefficient, SE, t = coef/SE, p-value, 95% CI; compare models with adjusted R².',
    ],
    tips: [
      'Excel ToolPak regression needs contiguous X columns and no blanks. Build a clean "model" sheet with only the columns you need.',
      'Pick the reference category on purpose (e.g. Commercial insurance, Outpatient visits) so each coefficient answers a question a stakeholder actually asks.',
    ],
    reflection: 'Explain to a hospital finance director the difference between "self-pay patients pay $X less on average" and "self-pay patients pay $X less than Commercial patients with the same charge", and why the interaction model (different slopes) tells a better story.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-27',
    title: 'Regression diagnostics: assumptions, residuals, multicollinearity',
    minutes: 55,
    downloads: ['encounters'],
    widgets: ['regression-playground', 'correlation-vs-causation'],
    objectives: [
      'State the LINE assumptions and check them with residual plots',
      'Spot heteroscedasticity in skewed money data and fix it with a log transform',
      'Identify influential points (high leverage + large residual) and check whether conclusions depend on them',
      'Explain multicollinearity (and VIF), omitted variable bias, and when to switch to another model',
    ],
    body: `
## Fitting is easy; trusting is the work

Any spreadsheet will fit a line through anything. Diagnostics answer: **are the coefficients, p-values and predictions trustworthy?** This is where analysts earn their credibility.

## The LINE assumptions

| Letter | Assumption | Violated when… | Consequence |
|---|---|---|---|
| **L** | **Linearity**: the mean of y is a straight-line function of the x's | curves, thresholds | biased coefficients and predictions |
| **I** | **Independence** of errors | repeated visits by the same patient, daily time series | SEs too small, p-values too optimistic |
| **N** | **Normality** of errors | heavy tails, skew | mainly matters for small samples' p-values and CIs |
| **E** | **Equal variance** (homoscedasticity) | spread of residuals grows with x | SEs and p-values unreliable; coefficients still unbiased |

Notice: the assumptions are about the **errors** (residuals), not about x or y themselves. Skewed x is fine.

## Residual plots: your main diagnostic tool

Plot residuals (y-axis) against predicted values or x (x-axis):

| What you see | Means |
|---|---|
| A shapeless horizontal band around 0 | good: assumptions look fine |
| A curve (U or arch) | linearity violated: add x², transform, or use a different model |
| A **funnel** (spread grows) | heteroscedasticity |
| A few points far from the band | outliers; check if they're influential |
| Waves over time | autocorrelation (independence violated) |

In the **regression playground**, look at the residual plot under the main chart: on synthetic data with an outlier toggled on, one residual dwarfs the rest. Real data rarely looks as clean as the synthetic band.

## Heteroscedasticity in money data

Money outcomes (charges, payments, revenue, transaction amounts) are usually **multiplicative**: errors are a percentage, so a $50,000 bill misses by thousands while a $500 bill misses by tens. Our payment model shows exactly this. Residual SD by charge size (paid ~ charge, in our data):

| Charge bucket | n | Residual SD |
|---|---|---|
| under $2k | 1,489 | ≈ $151 |
| $2k–$10k | 865 | ≈ $894 |
| $10k+ | 487 | ≈ $3,609 |

A funnel. The coefficients are still unbiased, but the standard errors in last lesson's ToolPak table are not trustworthy.

### Fix: log transform

Model the logs: \`ln(paid) = b₀ + b₁·ln(charge)\`. Multiplicative relationships become additive, the spread evens out, and skewed variables become more symmetric. In our data:

\`\`\`text
ln(paid)̂ = −0.406 + 0.997 · ln(charge)        r = 0.981
\`\`\`

**Interpreting logs:**

| Model | Interpretation of b₁ |
|---|---|
| ln(y) on ln(x) (log-log) | **elasticity**: a 1% increase in x → about b₁% change in y. Here 0.997: payments scale almost exactly proportionally with charges |
| ln(y) on x (log-linear) | a 1-unit increase in x → about (e^b₁ − 1) × 100% change in y |
| y on ln(x) (linear-log) | a 1% increase in x → about b₁/100 units change in y |

Other options: **robust (heteroscedasticity-consistent) standard errors**, which keep the original model but correct the SEs (one option in Python's statsmodels), or weighted least squares.

## Outliers, leverage and influence

- **Outlier:** a point with a large residual (far from the line vertically).
- **High leverage:** a point with an unusual **x** (far from x̄ horizontally).
- **Influential:** a point that **changes the fitted line** a lot when removed. Usually high leverage **and** a large residual.

**Cook's distance** measures influence per point (statsmodels and R give it directly; > 4/n is a common flag). The practical check: **refit without the suspicious points and see if the conclusion changes.** In our data, dropping the 62 paid encounters with charges above $30,000 moves the collections slope from 0.689 to 0.666: a small change, so the conclusion is robust.

Never delete outliers just because they're inconvenient. Investigate: data entry error (fix it), a different process (model it separately, e.g. oncology), or real and important (keep it, maybe use a log scale or robust methods).

## Multicollinearity

When predictors are highly correlated with **each other**, the model can't tell their separate effects apart:

- Coefficients become unstable (they swing wildly or flip sign when you add or drop a variable or a few rows).
- Standard errors inflate, so real effects look "not significant".
- **Predictions are still fine**: it's an interpretation problem, not a prediction problem.

**VIF (variance inflation factor)** for predictor j: regress xⱼ on all the other predictors, get R²ⱼ, then

\`\`\`text
VIFⱼ = 1 / (1 − R²ⱼ)        VIF = 1: no overlap.  > 5: watch.  > 10: serious.
\`\`\`

With just two predictors, R²ⱼ is simply r² between them. Example: \`total_charge\` and \`paid_amount\` have r ≈ 0.961 in our data. If you used both to predict something (say, days to payment), VIF = 1 / (1 − 0.923) ≈ 13: their separate coefficients would be close to meaningless.

Common sources: the same thing measured twice (charge and paid; height in cm and in inches), totals plus their parts, age and years of work experience, too many similar marketing channels. Fixes: drop one, combine them (e.g. a ratio like collection rate), or use regularization (ridge/lasso, in the ML track).

## Omitted variable bias

If a variable that affects y **and** is correlated with an included x is left out, the included x's coefficient absorbs its effect, and is **biased**.

- Last lesson: the simple model's residual list was full of self-pay patients; leaving out insurance pushed its effect into the residuals and the intercept.
- The **correlation vs causation** widget is omitted variable bias in action: regress hospital visits on medications **without age**, and the medication coefficient looks large; within age groups (controlling for age), it vanishes.

No diagnostic plot reveals an omitted variable directly. Domain knowledge is the defense: list what plausibly drives the outcome before you model.

## When to switch to a different model

| Situation | Better tool | Where |
|---|---|---|
| Binary outcome (readmitted, fraud, churned) | **logistic regression** | ML track |
| Counts (visits, tickets) | Poisson / negative binomial regression | ML track |
| Strong nonlinearity, many interactions | decision trees, random forests, gradient boosting | ML track |
| Time series (daily sales, monthly claims) | time-series models with autocorrelation (ARIMA, etc.) | ML track |
| Repeated measures per patient/customer | mixed models or clustered SEs | advanced |
| Rare events like ~1% fraud | logistic regression plus attention to class imbalance | ML track |

Using plain linear regression for a 0/1 outcome can predict "probabilities" below 0 or above 1, and violates equal variance by construction.

> **On the job:**
> - **Healthcare:** cost models are almost always fit on log(cost) or with special models; readmission is logistic.
> - **Finance:** returns over time violate independence (volatility clusters); fraud is a rare-event classification problem.
> - **Product:** revenue per user is extremely skewed: report medians, use logs or robust methods, and check whether a few whales drive the coefficient.

> **Interview tip:** "What are the assumptions of linear regression and how do you check them?" Name LINE, say "residual plots" for linearity and equal variance, a Q-Q plot for normality, and think about the data-collection process for independence. Then add multicollinearity (VIF) and influential points. That answer covers what most interviewers want.

## AI in practice

An AI assistant can produce a regression and a confident paragraph in seconds. It rarely volunteers that the residuals fan out, that three rows drive the result, or that a key variable is missing. Ask it explicitly for residual plots, VIFs and a refit without outliers, and read them yourself.
`,
    resources: [
      yt('regression assumptions residual plots heteroscedasticity explained', 'Regression assumptions and residual plots'),
      yt('statquest multicollinearity variance inflation factor', 'Multicollinearity and VIF'),
      openIntro,
    ],
    practice: [
      {
        id: 'stats-27-p1', type: 'sql', concept: 'heteroscedasticity',
        prompt: 'Fit `paid_amount` on `total_charge` (paid claims only, coefficients computed in the query). Then compute the **residual SD** (population formula: sqrt(AVG(res²) − AVG(res)²)) within charge buckets. Return `bucket`, `n`, `resid_sd` (2 dp), with bucket labels exactly `\'under 2k\'` (charge < 2000), `\'2k-10k\'` (2000 ≤ charge < 10000) and `\'10k+\'`.',
        solution: `WITH e AS (
  SELECT total_charge AS x, paid_amount AS y FROM encounters WHERE paid_amount IS NOT NULL
),
f AS (
  SELECT AVG(x) AS mx, AVG(y) AS my, (AVG(x*y) - AVG(x)*AVG(y)) / (AVG(x*x) - AVG(x)*AVG(x)) AS b1 FROM e
),
r AS (
  SELECT CASE WHEN e.x < 2000 THEN 'under 2k' WHEN e.x < 10000 THEN '2k-10k' ELSE '10k+' END AS bucket,
         e.y - (f.my - f.b1 * f.mx + f.b1 * e.x) AS res
  FROM e CROSS JOIN f
)
SELECT bucket, COUNT(*) AS n, ROUND(sqrt(AVG(res*res) - AVG(res)*AVG(res)), 2) AS resid_sd
FROM r
GROUP BY bucket;`,
        hint: 'One CTE for the fit (means and slope), one for residuals with a CASE bucket, then GROUP BY bucket.',
        explanation: 'Residual SD ≈ $151, $894 and $3,609: the errors grow roughly in proportion to the charge, a textbook funnel (heteroscedasticity). The OLS standard errors from the previous lesson assume one common spread, so they are not reliable here.',
      },
      {
        id: 'stats-27-p2', type: 'sql', concept: 'log-transform',
        prompt: 'Fit the **log-log** model `ln(paid_amount)` on `ln(total_charge)` (paid claims only; SQLite has `ln()`). Return `slope` (3 dp), `intercept` (3 dp) and `r` (3 dp).',
        solution: `WITH e AS (
  SELECT ln(total_charge) AS x, ln(paid_amount) AS y FROM encounters WHERE paid_amount IS NOT NULL
),
s AS (
  SELECT AVG(x) AS mx, AVG(y) AS my, AVG(x*y) - AVG(x)*AVG(y) AS cxy,
         AVG(x*x) - AVG(x)*AVG(x) AS vx, AVG(y*y) - AVG(y)*AVG(y) AS vy
  FROM e
)
SELECT ROUND(cxy / vx, 3) AS slope, ROUND(my - (cxy / vx) * mx, 3) AS intercept, ROUND(cxy / sqrt(vx * vy), 3) AS r FROM s;`,
        hint: 'Transform first in a CTE, then use the usual slope/intercept/r formulas on the transformed columns.',
        explanation: 'slope ≈ 0.997, intercept ≈ −0.406, r ≈ 0.981. An elasticity of ~1: a 1% higher charge goes with ~1% higher payment. e^(−0.406) ≈ 0.67 is the typical collection ratio. On the log scale the spread is roughly constant, so inference is far more trustworthy.',
      },
      {
        id: 'stats-27-p3', type: 'computed', concept: 'log-transform',
        prompt: 'In **encounters.csv**, add `ln_charge` `=LN(H2)` and `ln_paid` `=IF(I2="","",LN(I2))` (the IF keeps pending claims as empty text instead of an error), fill down, and compute `=SLOPE(ln_paid, ln_charge)`. Enter the slope rounded to **3** decimals.',
        query: `WITH e AS (SELECT ln(total_charge) AS x, ln(paid_amount) AS y FROM encounters WHERE paid_amount IS NOT NULL)
SELECT ROUND((AVG(x*y) - AVG(x)*AVG(y)) / (AVG(x*x) - AVG(x)*AVG(x)), 3) FROM e`,
        tolerance: 0.001,
        hint: 'SLOPE ignores text cells pairwise, so the "" rows drop out. =LN of a blank cell would give #NUM!, and one error makes SLOPE return an error.',
        explanation: '≈ 0.997. Payments are essentially proportional to charges; the earlier funnel in the raw dollars came from that proportionality.',
      },
      {
        id: 'stats-27-p4', type: 'numeric', concept: 'vif',
        prompt: 'In a customer-lifetime-value model, regressing `tenure_months` on the other predictors gives R² = **0.85**. What is the VIF for tenure_months? (2 decimals)',
        answer: 6.67,
        tolerance: 0.01,
        explanation: 'VIF = 1 / (1 − 0.85) = 1 / 0.15 ≈ 6.67. Above 5: tenure largely overlaps with other predictors, so its coefficient\'s variance is inflated about 6.7× (SE about 2.6×). Its individual coefficient should be interpreted with care.',
      },
      {
        id: 'stats-27-p5', type: 'mcq', concept: 'residual-plots',
        prompt: 'A residuals-vs-fitted plot for a model of transaction amounts shows residuals tightly packed near 0 for small predicted values and spreading wider and wider as predicted values grow. What is it, and what is a good first fix?',
        choices: [
          'Nonlinearity; add more predictors',
          'Heteroscedasticity; model log(amount) or use robust standard errors',
          'Multicollinearity; drop a variable',
          'Autocorrelation; sort the data by date',
        ],
        answer: 1,
        explanation: 'A funnel = non-constant variance. Typical for money. Log-transforming the outcome (or robust SEs) addresses it. Nonlinearity shows as a curve; multicollinearity isn\'t visible in a residual plot; autocorrelation shows as waves over time.',
      },
    ],
    quiz: [
      {
        id: 'stats-27-q1', type: 'multi', concept: 'line-assumptions',
        prompt: 'Which are among the core **LINE** assumptions of linear regression? Select all that apply.',
        choices: [
          'The mean of y is a linear function of the predictors',
          'The errors are independent of each other',
          'The predictors (x variables) are normally distributed',
          'The errors have constant variance',
          'The errors are approximately normal',
        ],
        answers: [0, 1, 3, 4],
        explanation: 'Linearity, Independence, Normality of errors, Equal variance. The x variables do **not** need to be normal: skewed predictors are fine (though logs can still help with linearity).',
      },
      {
        id: 'stats-27-q2', type: 'mcq', concept: 'model-choice',
        prompt: 'You need to model whether an inpatient is **readmitted within 30 days** (`readmitted_30d` = 0/1) from age, length of stay and insurance. Which model is appropriate?',
        choices: [
          'Simple linear regression of readmitted_30d on length_of_stay',
          'Logistic regression',
          'Spearman correlation',
          'A log-log regression',
        ],
        answer: 1,
        explanation: 'Binary outcome → logistic regression (covered in the ML track). Linear regression can predict values below 0 or above 1 and violates equal variance by construction. Spearman only measures association; logs of 0 are undefined.',
      },
      {
        id: 'stats-27-q3', type: 'mcq', concept: 'omitted-variable-bias',
        prompt: 'A regression finds that patients on more daily medications have many more hospital visits. Age, which increases both medication count and visits, was **not** in the model. What is the likely effect on the medication coefficient?',
        choices: [
          'None: omitted variables only lower R²',
          'It is biased upward: it absorbs part of age\'s effect (omitted variable bias)',
          'It is biased toward zero',
          'It becomes negative',
        ],
        answer: 1,
        explanation: 'Age is positively related to both medications and visits, so leaving it out inflates the medication coefficient. In the correlation vs causation widget, the within-age-group trends show the relationship without that bias.',
      },
      {
        id: 'stats-27-q4', type: 'mcq', concept: 'influence',
        prompt: 'Which point is most likely to be **influential** (to change the fitted line a lot if removed)?',
        choices: [
          'A point near x̄ with a large residual',
          'A point with an extreme x value that lies far from the line the other points follow',
          'A point with an extreme x value that lies right on the line',
          'Any point with a negative residual',
        ],
        answer: 1,
        explanation: 'Influence ≈ leverage (unusual x) × residual size. A point near x̄ mostly shifts the intercept a little; an extreme-x point that follows the trend just confirms it. The extreme-x point off the line pulls the slope toward itself (try the outlier toggle in the regression playground).',
      },
      {
        id: 'stats-27-q5', type: 'mcq', concept: 'multicollinearity',
        prompt: 'A model includes both `total_charge` and `paid_amount` as predictors (r ≈ 0.96 between them). What is the main consequence?',
        choices: [
          'Predictions become badly wrong',
          'The individual coefficients and their SEs become unstable and hard to interpret, even though overall predictions can still be fine',
          'R² drops to zero',
          'The residuals become heteroscedastic',
        ],
        answer: 1,
        explanation: 'Multicollinearity is an interpretation problem: the model can\'t split the shared effect, so coefficients swing and SEs inflate (VIF ≈ 13 here). Predictions within the data\'s range are largely unaffected.',
      },
      {
        id: 'stats-27-q6', type: 'computed', concept: 'vif',
        prompt: 'In **encounters.csv**, compute r = `CORREL(H2:H3001, I2:I3001)`. With just two predictors, VIF = 1 / (1 − r²). What would the VIF be if `total_charge` and `paid_amount` were both used as predictors? (2 decimals)',
        query: `WITH s AS (
  SELECT (AVG(total_charge*paid_amount) - AVG(total_charge)*AVG(paid_amount)) / sqrt((AVG(total_charge*total_charge) - AVG(total_charge)*AVG(total_charge)) * (AVG(paid_amount*paid_amount) - AVG(paid_amount)*AVG(paid_amount))) AS r
  FROM encounters WHERE paid_amount IS NOT NULL
)
SELECT ROUND(1.0 / (1 - r * r), 2) FROM s`,
        tolerance: 0.05,
        explanation: 'r ≈ 0.961, r² ≈ 0.923, VIF ≈ 12.97: above the "serious" threshold of 10. Keep one of them, or combine them into a ratio (collection rate = paid / charge).',
      },
      {
        id: 'stats-27-q7', type: 'numeric', concept: 'log-transform',
        prompt: 'A product model of **ln(monthly revenue per user)** has a coefficient of **0.08** on `is_web` (web users vs mobile). By what **percent** is revenue higher for web users, holding the other variables constant? (2 decimals, in %)',
        answer: 8.33,
        tolerance: 0.01,
        explanation: '(e^0.08 − 1) × 100 = 8.33%. For small coefficients, b × 100 (8%) is a close approximation; the exact conversion matters more as coefficients get larger.',
      },
      {
        id: 'stats-27-q8', type: 'sql', concept: 'influence',
        prompt: 'Check whether the collections slope depends on the biggest bills. For paid claims, return two rows with `sample`, `n`, `slope` (least-squares slope of `paid_amount` on `total_charge`, 3 dp): `sample = \'all\'` and `sample = \'charge_le_30000\'` (only `total_charge <= 30000`).',
        solution: `WITH e AS (
  SELECT 'all' AS sample, total_charge AS x, paid_amount AS y FROM encounters WHERE paid_amount IS NOT NULL
  UNION ALL
  SELECT 'charge_le_30000', total_charge, paid_amount FROM encounters WHERE paid_amount IS NOT NULL AND total_charge <= 30000
)
SELECT sample, COUNT(*) AS n, ROUND((AVG(x*y) - AVG(x)*AVG(y)) / (AVG(x*x) - AVG(x)*AVG(x)), 3) AS slope
FROM e
GROUP BY sample;`,
        explanation: 'all: n = 2,841, slope ≈ 0.689; charge ≤ $30k: n = 2,779, slope ≈ 0.666. Dropping the 62 largest bills changes the slope by only ~0.02, so the "about 67–69 cents per dollar" conclusion is robust. Report sensitivity checks like this in your write-ups.',
      },
    ],
    takeaways: [
      'LINE: Linearity, Independence, Normality of errors, Equal variance. They are about the residuals; check them with residual plots.',
      'Money data is usually multiplicative: residuals fan out. Log-transform (elasticities) or use robust SEs.',
      'Influential points have unusual x AND large residuals: refit without them and report whether conclusions change.',
      'Multicollinearity (VIF > 5–10) wrecks interpretation, not prediction; omitted variables bias coefficients; binary outcomes need logistic regression.',
    ],
    tips: [
      'Make the residual plot a habit: ToolPak → Regression → tick "Residual Plots". One look catches curves, funnels and outliers.',
      'In write-ups, add one line of robustness: "Results are similar on a log scale and when excluding charges above $30k."',
    ],
    reflection: 'Walk a colleague through diagnosing the collections regression (paid on charge): which assumption is violated, how you showed it with data, what you changed, and how you checked that a few large bills weren\'t driving the result.',
  },
];
