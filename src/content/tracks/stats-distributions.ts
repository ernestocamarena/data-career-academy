import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const khan = (q: string, title: string) => ({ title: `Khan Academy: ${title}`, url: `https://www.khanacademy.org/search?page_search_query=${encodeURIComponent(q)}`, kind: 'practice' as const, note: 'Search results: pick the matching unit' });
const openIntro = { title: 'OpenIntro Statistics (free textbook), chapter 4: distributions of random variables', url: 'https://www.openintro.org/book/os/', kind: 'reading' as const };
const seeingTheory = { title: 'Seeing Theory: interactive probability distributions', url: 'https://seeing-theory.brown.edu/', kind: 'practice' as const, note: 'See the "Probability Distributions" chapter' };

export const statsDistributionsLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'stats-11',
    title: 'Discrete distributions: Bernoulli, binomial, geometric',
    minutes: 55,
    objectives: [
      'Recognize when a count follows a Bernoulli, binomial or geometric distribution, and check the conditions',
      'Compute binomial and geometric probabilities by formula and with BINOM.DIST',
      'Use the mean and variance formulas (np, np(1−p), 1/p) to set expectations',
      'Explain when the independence assumption fails (for example, clustered fraud)',
    ],
    body: `
## Why distributions?

A **probability distribution** is a model of *how a random quantity tends to behave*. Once you know which distribution fits a situation, you get a lot for free: the expected value, how much it varies, and the probability of any outcome, without needing years of data.

A **random variable** is a number whose value depends on chance: the number of fraud cases tomorrow, whether a patient is readmitted, how many signups until someone upgrades. **Discrete** random variables take countable values (0, 1, 2, …). Their distribution is described by a **probability mass function (pmf)**: \`P(X = k)\` for each k, and these probabilities sum to 1.

## Bernoulli: one yes/no trial

The simplest random variable: one trial with two outcomes, coded 1 ("success") and 0 ("failure").

\`\`\`text
P(X = 1) = p        P(X = 0) = 1 − p
Mean      E[X]  = p
Variance  Var(X) = p(1 − p)
\`\`\`

Examples: one transaction is fraud (1) or not (0); one inpatient stay is readmitted within 30 days; one user upgrades. In our data, \`is_fraud\` and \`readmitted_30d\` are Bernoulli columns: their **average is the estimate of p**.

Notice the variance \`p(1 − p)\` is largest at p = 0.5 and tiny when p is near 0 or 1. A 1% fraud rate has variance 0.0099: rare events are "predictable" on average but individually surprising.

## Binomial: number of successes in n trials

Add up **n independent Bernoulli trials with the same p**, and the count of successes is **binomial(n, p)**.

The four conditions (interviewers love asking for these; remember "BINS"):

| Letter | Condition | Fraud example |
|---|---|---|
| **B** | **B**inary outcome per trial | each transaction is fraud or not |
| **I** | **I**ndependent trials | one transaction being fraud doesn't change the next |
| **N** | fixed **N**umber of trials | exactly 200 transactions reviewed |
| **S** | **S**ame probability p each trial | every transaction has ≈1% fraud risk |

The pmf counts the ways to choose which k trials succeed, times the probability of any one such arrangement:

\`\`\`text
P(X = k) = C(n, k) · p^k · (1 − p)^(n − k)        where C(n, k) = n! / (k! (n − k)!)
Mean      E[X]  = n·p
Variance  Var(X) = n·p·(1 − p)        SD = √(n·p·(1 − p))
\`\`\`

**Worked example: probability of k fraud cases in n transactions.** In our data, 62 of 6,000 transactions are fraud, so p̂ ≈ 0.0103. Round to p = 0.01. An analyst reviews a batch of n = 200 transactions.

- Expected frauds: n·p = 200 × 0.01 = **2**
- SD: √(200 × 0.01 × 0.99) = √1.98 ≈ **1.41**
- P(no fraud at all) = 0.99^200 ≈ **0.134**. Even with 200 transactions, about 1 batch in 7 has zero fraud. So "this batch had no fraud" is weak evidence that a control is working.
- P(at least 3 frauds) = 1 − P(X ≤ 2) ≈ **0.323**

### In Excel: BINOM.DIST

\`\`\`text
=BINOM.DIST(k, n, p, FALSE)   → P(X = k)      (pmf, "exactly k")
=BINOM.DIST(k, n, p, TRUE)    → P(X ≤ k)      (cdf, "at most k")
=1 - BINOM.DIST(k-1, n, p, TRUE)  → P(X ≥ k)  ("at least k")
\`\`\`

The "at least" version trips people up: P(X ≥ 3) = 1 − P(X ≤ **2**), not 1 − P(X ≤ 3).

> **On the job (healthcare):** In our data about 17% of inpatient stays are readmitted within 30 days. If a unit discharges 20 patients this week, the binomial tells you how many readmissions are "normal" (mean 3.4, SD ≈ 1.7). Seeing 8 would be worth investigating; seeing 5 would not.

## Geometric: trials until the first success

Now flip the question: instead of "how many successes in n trials", ask "**how many trials until the first success**?" Same Bernoulli trials (independent, same p), but n is no longer fixed.

\`\`\`text
P(X = k) = (1 − p)^(k − 1) · p        k = 1, 2, 3, …   (k−1 failures, then a success)
P(X > k) = (1 − p)^k                  (the first k all fail)
Mean      E[X] = 1 / p
Variance  Var(X) = (1 − p) / p²
\`\`\`

**Worked example: number of signups until the first upgrade.** In our product data about 1 in 5 users is on a paid plan, so p ≈ 0.2.

- Expected signups until the first paid user: 1 / 0.2 = **5**
- P(the first paid user is exactly the 3rd signup) = 0.8² × 0.2 = **0.128**
- P(none of the first 10 signups pays) = 0.8^10 ≈ **0.107**

The geometric distribution is **memoryless**: if the first 10 signups didn't upgrade, the expected number of *additional* signups until one does is still 5. Past failures don't make a success "due". (That belief is the gambler's fallacy.)

> **Watch out:** some textbooks and libraries define the geometric as the number of *failures before* the first success (values 0, 1, 2, …, mean (1 − p)/p). Always check which version is meant. Excel has no GEOM function; use the formula, or \`=NEGBINOM.DIST(k-1, 1, p, FALSE)\` (failures before 1 success).

## Try it in the widget

Open the **Distribution explorer** below and choose **Binomial**. Set n = 20 and p = 0.17 (our inpatient readmission rate): the bars peak around 3 to 4. Then drop p to 0.01 and raise n: watch the distribution pile up near 0 and become right-skewed. Shade the range 3 to 20 to read P(X ≥ 3) directly.

## Common mistakes

- **Ignoring dependence.** Fraud often comes in bursts (one stolen card, many charges). Then trials aren't independent and the binomial *underestimates* the chance of many frauds in a batch.
- **p changes across trials.** Mixing low-risk and high-risk patients in one "p" works for the average but understates the variance.
- **Sampling without replacement from a small population** (drawing 5 charts from 20) is *hypergeometric*, not binomial. If the population is at least 10 to 20 times bigger than the sample, the binomial is a fine approximation.

> **Interview tip:** When asked "what's the probability of at least one…", go straight to the complement: P(at least 1) = 1 − P(none) = 1 − (1 − p)^n. It's faster and avoids adding many terms.
`,
    widgets: ['distribution-explorer'],
    downloads: ['encounters', 'transactions'],
    resources: [
      yt('statquest binomial distribution', 'StatQuest-style: the binomial distribution'),
      khan('binomial random variables', 'binomial and geometric random variables'),
      openIntro,
    ],
    practice: [
      {
        id: 'stats-11-p1', type: 'numeric', concept: 'binomial',
        prompt: 'Each transaction independently has a 1% chance of being fraud. What is the probability that **at least one** of the next **50** transactions is fraud? Give a decimal to **3 decimals**.',
        answer: 0.395, tolerance: 0.001,
        hint: 'Complement rule: P(at least 1) = 1 − P(none) = 1 − 0.99^50.',
        explanation: '`1 − 0.99^50 = 1 − 0.605 = 0.395`. In Excel: `=1-BINOM.DIST(0,50,0.01,FALSE)`. Even a 1% risk becomes almost a 40% chance of seeing at least one case across 50 transactions.',
      },
      {
        id: 'stats-11-p2', type: 'computed', concept: 'binom-dist',
        prompt: 'Open **encounters.csv**. First compute the **30-day readmission rate p** for **Inpatient** encounters (column K, `readmitted_30d`, filtered on column E = "Inpatient"). Then, treating each discharge as an independent trial, use **BINOM.DIST** to find the probability that **exactly 3** of a unit\'s **20** inpatient discharges are readmitted. Enter it rounded to **4 decimals**.',
        query: "SELECT ROUND(1140 * power(p, 3) * power(1 - p, 17), 4) FROM (SELECT AVG(readmitted_30d) AS p FROM encounters WHERE encounter_type = 'Inpatient')",
        tolerance: 0.0005,
        hint: 'p: =AVERAGEIFS(K2:K3001, E2:E3001, "Inpatient") (about 0.17). Then =BINOM.DIST(3, 20, p_cell, FALSE). FALSE means "exactly 3".',
        explanation: '`p = AVERAGEIFS(K2:K3001,E2:E3001,"Inpatient") ≈ 0.1703`, then `=BINOM.DIST(3,20,p,FALSE) ≈ 0.2356`. By hand: C(20,3) = 1140, so 1140 · p³ · (1−p)¹⁷. Three readmissions is the single most likely outcome (the mean is 20 × 0.17 ≈ 3.4).',
      },
      {
        id: 'stats-11-p3', type: 'sql', concept: 'binomial-mean-var',
        prompt: 'For each spending `category` in `transactions` (**exclude** `Deposit`), treat `is_fraud` as Bernoulli with p = the category\'s fraud rate. For a batch of **1,000** transactions from that category, return:\n\n- `category`\n- `expected_per_1000` = n·p, rounded to 2 decimals\n- `sd_per_1000` = √(n·p·(1 − p)), rounded to 2 decimals\n\nColumns in that order, one row per category.',
        starter: "SELECT category,\n       \nFROM transactions\nWHERE category <> 'Deposit'\nGROUP BY category",
        solution: "SELECT category, ROUND(1000.0 * AVG(is_fraud), 2) AS expected_per_1000, ROUND(sqrt(1000.0 * AVG(is_fraud) * (1 - AVG(is_fraud))), 2) AS sd_per_1000 FROM transactions WHERE category <> 'Deposit' GROUP BY category",
        hint: 'AVG(is_fraud) is p for the group. Use 1000.0 (with a decimal) and sqrt().',
        explanation: '`AVG(is_fraud)` estimates p per category. Then n·p and √(n·p·(1−p)) with n = 1000. Entertainment has the highest rate (≈20 expected per 1,000, SD ≈ 4.4); Healthcare the lowest (≈5.4). The SD tells a fraud team how much week-to-week noise to expect before reacting.',
      },
      {
        id: 'stats-11-p4', type: 'numeric', concept: 'geometric',
        prompt: 'Assume each new signup independently becomes a paying customer with probability **p = 0.2**. What is the probability that the **first** paying customer is **exactly the 3rd** signup? Give 3 decimals.',
        answer: 0.128, tolerance: 0.001,
        hint: 'Two failures, then a success: (1 − p)² · p.',
        explanation: '`0.8 × 0.8 × 0.2 = 0.128`. That is the geometric pmf with k = 3. The expected wait is 1/p = 5 signups.',
      },
      {
        id: 'stats-11-p5', type: 'sql', concept: 'geometric',
        prompt: 'Estimate p = the share of `users` whose `current_plan` is **not** `Free`. Return one row with:\n\n- `p_paid` = p, rounded to 4 decimals\n- `expected_signups` = expected signups until the first paid user (geometric mean 1/p), rounded to 2 decimals\n- `p_none_in_10` = probability that none of 10 signups is paid, rounded to 4 decimals',
        solution: "SELECT ROUND(p, 4) AS p_paid, ROUND(1.0 / p, 2) AS expected_signups, ROUND(power(1 - p, 10), 4) AS p_none_in_10 FROM (SELECT AVG(current_plan <> 'Free') AS p FROM users)",
        hint: "In SQLite, a comparison like (current_plan <> 'Free') is 1 or 0, so AVG() of it is a proportion. Compute p in a subquery, then use 1.0 / p and power(1 - p, 10).",
        explanation: 'p ≈ 0.1967, so you expect about 5.08 signups per paying user, and there is roughly an 11% chance that 10 signups in a row are all free. Growth teams use this to sanity-check "we got no paid users today" alerts.',
      },
    ],
    quiz: [
      {
        id: 'stats-11-q1', type: 'mcq', concept: 'choose-distribution',
        prompt: 'Which quantity is best modeled as **binomial**?',
        choices: [
          'The number of transactions reviewed until the first fraud is found',
          'The number of fraud cases among 200 independently sampled transactions, each with about a 1% fraud rate',
          'The number of patients arriving at an ER in one hour',
          'The number of aces when dealing 5 cards from one deck',
        ],
        answer: 1,
        explanation: 'Fixed n = 200, binary outcome, independent, same p: binomial. "Until the first" is geometric. Arrivals per hour, with no fixed n, are Poisson (next lesson). Cards dealt without replacement from a small deck are hypergeometric: p changes after each card.',
      },
      {
        id: 'stats-11-q2', type: 'numeric', concept: 'binom-dist',
        prompt: 'n = 200 transactions, fraud probability p = 0.01 each, independent. What is **P(at least 3 frauds)**? Give 3 decimals. (Excel: think about which k goes in BINOM.DIST.)',
        answer: 0.323, tolerance: 0.001,
        explanation: '`=1 - BINOM.DIST(2, 200, 0.01, TRUE) ≈ 0.323`. "At least 3" is the complement of "at most 2". Using k = 3 in the cdf (a common slip) gives ≈ 0.143, which is P(X ≥ 4).',
      },
      {
        id: 'stats-11-q3', type: 'numeric', concept: 'binomial-mean-var',
        prompt: 'For the same setup (n = 200, p = 0.01), what is the **standard deviation** of the number of frauds? Give 2 decimals.',
        answer: 1.41, tolerance: 0.01,
        explanation: 'Var = n·p·(1 − p) = 200 × 0.01 × 0.99 = 1.98, so SD = √1.98 ≈ 1.41. The mean is 2, so seeing 0 to 4 frauds is unremarkable.',
      },
      {
        id: 'stats-11-q4', type: 'mcq', concept: 'binom-dist',
        prompt: 'What does `=BINOM.DIST(2, 200, 0.01, TRUE)` return?',
        choices: ['P(X = 2)', 'P(X ≤ 2)', 'P(X ≥ 2)', 'P(X < 2)'],
        answer: 1,
        explanation: 'With cumulative = TRUE, BINOM.DIST returns the cdf P(X ≤ k). FALSE returns the pmf P(X = k). For P(X ≥ 2) use 1 − BINOM.DIST(1, …, TRUE).',
      },
      {
        id: 'stats-11-q5', type: 'numeric', concept: 'geometric',
        prompt: 'A sales team converts 4% of trial users, independently. On average, how many trial users must they contact to get the **first** conversion?',
        answer: 25, tolerance: 0,
        explanation: 'Geometric mean = 1/p = 1/0.04 = 25.',
      },
      {
        id: 'stats-11-q6', type: 'computed', concept: 'binom-dist',
        prompt: 'Open **transactions.csv**. Estimate the overall fraud rate p as the average of `is_fraud` (column G). Use **BINOM.DIST** to find the probability of **at most 1** fraud in a batch of **100** transactions. Round to **4 decimals**.',
        query: 'SELECT ROUND(power(1 - p, 100) + 100 * p * power(1 - p, 99), 4) FROM (SELECT AVG(is_fraud) AS p FROM transactions)',
        tolerance: 0.0005,
        hint: '=AVERAGE(G2:G6001) gives p. Then =BINOM.DIST(1, 100, p_cell, TRUE).',
        explanation: 'p = 62/6000 ≈ 0.01033. `=BINOM.DIST(1,100,p,TRUE) ≈ 0.7234`. So about 28% of 100-transaction batches contain 2 or more frauds purely by chance.',
      },
      {
        id: 'stats-11-q7', type: 'mcq', concept: 'bernoulli',
        prompt: 'For a Bernoulli variable, the variance p(1 − p) is **largest** when:',
        choices: ['p = 0.01', 'p = 0.5', 'p = 0.99', 'It is the same for every p'],
        answer: 1,
        explanation: 'p(1 − p) peaks at p = 0.5 (value 0.25). That is why sample-size calculators assume p = 0.5 when nothing is known: it is the worst case.',
      },
      {
        id: 'stats-11-q8', type: 'mcq', concept: 'binomial-assumptions',
        prompt: 'In practice, fraudsters who steal a card often make **several** fraudulent charges in a row. How does this affect a binomial model of "frauds per 1,000 transactions"?',
        choices: [
          'No effect: the binomial only needs a fixed n',
          'Independence is violated, so the binomial understates how often batches have many frauds',
          'The binomial now overstates the mean number of frauds',
          'It turns the distribution into a uniform distribution',
        ],
        answer: 1,
        explanation: 'Clustering breaks independence. The *mean* can still be n·p, but the real variance is larger than n·p(1−p): big bursts happen more often than the binomial predicts. Analysts check this by comparing the observed variance of batch counts with n·p(1−p).',
      },
    ],
    takeaways: [
      'Bernoulli = one yes/no trial (mean p, variance p(1−p)); the average of a 0/1 column estimates p.',
      'Binomial = successes in n independent trials with the same p (BINS); mean np, variance np(1−p); Excel BINOM.DIST.',
      'Geometric = trials until the first success; mean 1/p, memoryless.',
      '"At least one" = 1 − P(none). "At least k" = 1 − BINOM.DIST(k−1, n, p, TRUE).',
    ],
    tips: ['Before using any distribution, say its assumptions out loud and ask which one your data might break. Interviewers reward this more than the arithmetic.'],
    reflection: 'Explain the difference between the binomial and geometric distributions using one fraud example for each, and say which assumption is most likely to fail in real fraud data.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-12',
    title: 'The Poisson distribution: counting events',
    minutes: 55,
    objectives: [
      'Recognize count-per-interval problems and model them with Poisson(λ)',
      'Compute Poisson probabilities by formula and with POISSON.DIST, rescaling λ to the interval',
      'Explain the Poisson as the limit of a binomial with large n and small p',
      'Check the "mean ≈ variance" property on real daily counts in SQL and recognize overdispersion',
    ],
    body: `
## Counting events in an interval

Many business questions are **counts per unit of time or space**:

- ER arrivals per hour (healthcare staffing)
- transactions or fraud alerts per day (finance operations)
- signups, support tickets or crashes per day (product)

There is no fixed "n trials" here, just a **rate**. The **Poisson distribution** models such counts when events happen **independently**, at a **constant average rate**, and **one at a time**.

\`\`\`text
X ~ Poisson(λ)        λ = average number of events per interval
P(X = k) = e^(−λ) · λ^k / k!        k = 0, 1, 2, …
Mean = λ        Variance = λ        (mean equals variance!)
\`\`\`

**Worked example (healthcare).** An ER averages λ = 6 arrivals per hour.

- P(exactly 4 arrivals) = e^(−6) · 6⁴ / 4! = 0.00248 × 1296 / 24 ≈ **0.134**
- P(more than 10) = 1 − P(X ≤ 10) ≈ 0.043: about 1 hour in 23 is a surge hour. That's exactly the kind of number a staffing model needs.

### Rescaling λ

λ is tied to the interval. If arrivals average **0.75 per day**, then per week λ = 0.75 × 7 = **5.25**, and per hour λ = 0.75 / 24. Always convert λ to the interval you are asking about *before* computing.

### In Excel: POISSON.DIST

\`\`\`text
=POISSON.DIST(k, λ, FALSE)     → P(X = k)
=POISSON.DIST(k, λ, TRUE)      → P(X ≤ k)
=1 - POISSON.DIST(k, λ, TRUE)  → P(X > k)
\`\`\`

## Poisson as the limit of the binomial

Imagine a bank processes n = 2,000 transactions a day and each one is fraud with probability p = 0.0015. That is binomial(2000, 0.0015), but n is huge and p is tiny. As n → ∞ and p → 0 with **n·p = λ held fixed**, the binomial converges to **Poisson(λ)**. Here λ = 2000 × 0.0015 = 3.

| | Binomial(1000, 0.002) | Poisson(2) |
|---|---|---|
| P(X = 0) | 0.998¹⁰⁰⁰ = 0.1351 | e^(−2) = 0.1353 |

This is why rare-event counts (fraud, adverse drug events, app crashes) are so often Poisson: lots of opportunities, each with a tiny chance.

> **Rule of thumb:** the Poisson approximation to the binomial works well when n ≥ 20 and p ≤ 0.05 (better still with n ≥ 100 and n·p ≤ 10).

## Checking the fit on our data

Let's count **Emergency** encounters per day in our data. The data covers 730 days (2024-01-01 to 2025-12-30). There's a trap here: days with **zero** ER visits don't appear in a \`GROUP BY encounter_date\`. You need a **calendar** of all dates, LEFT JOINed to the encounters:

\`\`\`sql
WITH RECURSIVE days(day) AS (
  SELECT '2024-01-01'
  UNION ALL
  SELECT date(day, '+1 day') FROM days WHERE day < '2025-12-30'
),
daily AS (
  SELECT d.day, COUNT(e.encounter_id) AS n          -- COUNT(column) gives 0 for no match
  FROM days d
  LEFT JOIN encounters e
    ON e.encounter_date = d.day AND e.encounter_type = 'Emergency'
  GROUP BY d.day
)
SELECT AVG(n) AS mean_per_day,
       AVG(n * n) - AVG(n) * AVG(n) AS var_per_day
FROM daily;
\`\`\`

In our data the mean is ≈ 0.745 and the variance ≈ 0.779: **very close**, as a Poisson predicts. Comparing the observed number of days with 0, 1, 2… visits to the Poisson's predictions (730 × pmf) gives:

| ER visits in a day | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| observed days | 351 | 254 | 93 | 26 | 4 | 2 |
| Poisson(0.745) expected | 346.5 | 258.2 | 96.2 | 23.9 | 4.5 | 0.7 |

A beautiful fit. Had you forgotten the zero days, your mean would be inflated and the "fit" would look wrong.

### Overdispersion: when variance > mean

If the variance is **much larger** than the mean, the counts are **overdispersed**. Usual causes:

- the rate isn't constant (weekends vs weekdays, seasonality, marketing campaigns)
- events cluster (one fraud ring, one outage, many tickets)
- you are mixing groups with different rates

The **dispersion index** = variance / mean is ≈ 1 for Poisson. In our data, monthly fraud counts have mean ≈ 2.58 and variance ≈ 3.24 (index ≈ 1.25), mild overdispersion. With real data, analysts then switch to a **negative binomial** model or model the rate by segment and time.

> **On the job (finance):** Fraud operations size their analyst team from a Poisson-style model: "with λ = 40 alerts per day, P(more than 55 alerts) is under 1%, so staff for 55". **(Product):** A daily-signups alert that fires when the count falls below the 1st percentile of Poisson(λ) catches real outages without crying wolf every quiet Sunday. That only works if you model weekdays and weekends separately.

## Try it in the widget

In the **Distribution explorer**, pick **Poisson** and set λ = 0.5, then λ = 1: the bar at 0 drops from about 0.61 to 0.37. Our data's λ ≈ 0.745 sits between them, and its predicted zero-day share (0.47) matches the observed 351/730 = 0.48. Then set λ = 6, enter a = 0 and b = 4, and read P(X ≤ 4) ≈ 0.285. Notice that the mean and variance tiles always show the same number. Increase λ to 30 and notice the shape becomes symmetric and bell-like: for large λ the Poisson is approximately normal with mean λ and SD √λ.

## Common mistakes

- Using λ for the wrong interval (daily rate for an hourly question).
- Dropping zero-count periods before averaging.
- Applying Poisson to a count with a hard maximum (readmissions out of 20 discharges: that's binomial).
- Assuming a constant rate across time when there is obvious seasonality.

> **Interview tip:** If asked "how would you check whether these counts are Poisson?", say: compare the mean and variance, compare observed vs expected frequencies (optionally with a chi-square goodness-of-fit test), and look for time patterns that violate the constant-rate assumption.
`,
    widgets: ['distribution-explorer'],
    downloads: ['encounters', 'users'],
    resources: [
      yt('poisson distribution explained intuition', 'Poisson distribution intuition'),
      khan('poisson process', 'Poisson process and distribution'),
      seeingTheory,
    ],
    practice: [
      {
        id: 'stats-12-p1', type: 'numeric', concept: 'poisson',
        prompt: 'An emergency department averages **6 arrivals per hour**. Assuming a Poisson model, what is the probability of **exactly 4** arrivals in the next hour? Give 3 decimals.',
        answer: 0.134, tolerance: 0.001,
        hint: 'e^(−6) · 6⁴ / 4!, or =POISSON.DIST(4, 6, FALSE).',
        explanation: '`e^(−6) × 1296 / 24 ≈ 0.134`. Excel: `=POISSON.DIST(4,6,FALSE)`.',
      },
      {
        id: 'stats-12-p2', type: 'sql', concept: 'poisson-check',
        prompt: 'Count **Emergency** encounters per day for **every** day from `2024-01-01` to `2025-12-30` (730 days), **including days with zero** Emergency encounters. Return one row:\n\n- `avg_per_day` = mean daily count, rounded to 3 decimals\n- `var_per_day` = population variance of the daily count (AVG(n²) − AVG(n)²), rounded to 3 decimals\n\nThe starter builds the calendar for you.',
        starter: "WITH RECURSIVE days(day) AS (\n  SELECT '2024-01-01'\n  UNION ALL\n  SELECT date(day, '+1 day') FROM days WHERE day < '2025-12-30'\n),\ndaily AS (\n  -- one row per day with n = number of Emergency encounters\n)\nSELECT \nFROM daily",
        solution: "WITH RECURSIVE days(day) AS (SELECT '2024-01-01' UNION ALL SELECT date(day, '+1 day') FROM days WHERE day < '2025-12-30'), daily AS (SELECT d.day, COUNT(e.encounter_id) AS n FROM days d LEFT JOIN encounters e ON e.encounter_date = d.day AND e.encounter_type = 'Emergency' GROUP BY d.day) SELECT ROUND(AVG(n), 3) AS avg_per_day, ROUND(AVG(n * n) - AVG(n) * AVG(n), 3) AS var_per_day FROM daily",
        hint: "LEFT JOIN encounters ON the date AND encounter_type = 'Emergency' (put the type filter in the ON clause, not WHERE, or you lose the zero days). COUNT(e.encounter_id) counts 0 for days with no match.",
        explanation: 'Mean ≈ 0.745, variance ≈ 0.779: almost equal, the Poisson signature. Putting `encounter_type = \'Emergency\'` in a WHERE clause would turn the LEFT JOIN back into an inner join and drop the 351 zero days.',
      },
      {
        id: 'stats-12-p3', type: 'computed', concept: 'poisson-dist',
        prompt: 'Open **encounters.csv**. The data covers **730 days**. Compute λ = (number of **Emergency** encounters) / 730, then use **POISSON.DIST** to get the predicted share of days with **zero** Emergency encounters. Round to **4 decimals**. (Compare with the observed 351/730 = 0.4808.)',
        query: "SELECT ROUND(exp(-(SELECT COUNT(*) FROM encounters WHERE encounter_type = 'Emergency') / 730.0), 4)",
        tolerance: 0.0005,
        hint: '=COUNTIF(E2:E3001,"Emergency")/730, then =POISSON.DIST(0, lambda_cell, FALSE).',
        explanation: 'λ = 544/730 ≈ 0.745, and P(X = 0) = e^(−λ) ≈ 0.4746. The observed share (0.4808) is very close.',
      },
      {
        id: 'stats-12-p4', type: 'sql', concept: 'poisson-check',
        prompt: 'Extend p2: for each daily Emergency count observed (0, 1, …, 5), return\n\n- `er_visits` (the count n)\n- `observed_days` = number of days with that count\n- `expected_days` = 730 × Poisson pmf at n, using λ = the mean daily count, rounded to 1 decimal\n\nOrder by `er_visits`. SQLite has no factorial function: use `CASE n WHEN 0 THEN 1 WHEN 1 THEN 1 WHEN 2 THEN 2 …`.',
        starter: "WITH RECURSIVE days(day) AS (\n  SELECT '2024-01-01'\n  UNION ALL\n  SELECT date(day, '+1 day') FROM days WHERE day < '2025-12-30'\n),\ndaily AS (\n  SELECT d.day, COUNT(e.encounter_id) AS n\n  FROM days d\n  LEFT JOIN encounters e ON e.encounter_date = d.day AND e.encounter_type = 'Emergency'\n  GROUP BY d.day\n),\nlam AS (SELECT AVG(n) AS l FROM daily)\nSELECT ",
        solution: "WITH RECURSIVE days(day) AS (SELECT '2024-01-01' UNION ALL SELECT date(day, '+1 day') FROM days WHERE day < '2025-12-30'), daily AS (SELECT d.day, COUNT(e.encounter_id) AS n FROM days d LEFT JOIN encounters e ON e.encounter_date = d.day AND e.encounter_type = 'Emergency' GROUP BY d.day), lam AS (SELECT AVG(n) AS l FROM daily) SELECT n AS er_visits, COUNT(*) AS observed_days, ROUND(730 * exp(-l) * power(l, n) / CASE n WHEN 0 THEN 1 WHEN 1 THEN 1 WHEN 2 THEN 2 WHEN 3 THEN 6 WHEN 4 THEN 24 WHEN 5 THEN 120 END, 1) AS expected_days FROM daily, lam GROUP BY n ORDER BY n",
        orderMatters: true,
        hint: 'Cross join daily with lam, GROUP BY n. Expected = 730 * exp(-l) * power(l, n) / n!.',
        explanation: 'Observed 351, 254, 93, 26, 4, 2 vs expected ≈ 346.5, 258.2, 96.2, 23.9, 4.5, 0.7. This is how you eyeball a Poisson fit; a chi-square goodness-of-fit test formalizes it (later module).',
      },
      {
        id: 'stats-12-p5', type: 'numeric', concept: 'poisson-binomial-limit',
        prompt: 'A bank processes 2,000 transactions a day; each is fraud with probability 0.0015. Using the **Poisson approximation**, what is the probability of **more than 5** frauds in a day? Give 4 decimals.',
        answer: 0.0839, tolerance: 0.0005,
        hint: 'λ = n·p = 3. P(X > 5) = 1 − POISSON.DIST(5, 3, TRUE).',
        explanation: 'λ = 2000 × 0.0015 = 3. `=1-POISSON.DIST(5,3,TRUE) ≈ 0.0839`. So roughly 1 day in 12 has 6+ frauds just by chance: not every spike is an attack.',
      },
    ],
    quiz: [
      {
        id: 'stats-12-q1', type: 'mcq', concept: 'poisson',
        prompt: 'Which property is characteristic of the Poisson distribution?',
        choices: ['Its mean equals its variance', 'It is always symmetric', 'It has a fixed maximum value n', 'Its variance is always 1'],
        answer: 0,
        explanation: 'For Poisson(λ), mean = variance = λ. It is right-skewed for small λ (only roughly symmetric for large λ) and has no upper limit.',
      },
      {
        id: 'stats-12-q2', type: 'numeric', concept: 'poisson',
        prompt: 'A fraud team sees on average **2.5** confirmed frauds per month. Assuming Poisson, what is the probability of a month with **zero** frauds? Give 4 decimals.',
        answer: 0.0821, tolerance: 0.0005,
        explanation: 'P(X = 0) = e^(−2.5) ≈ 0.0821. About 1 month in 12 will be fraud-free by luck alone, so a clean month is not proof of a new control working.',
      },
      {
        id: 'stats-12-q3', type: 'numeric', concept: 'poisson-rescale',
        prompt: 'Emergency visits average **0.75 per day**. What is the probability of **at least 8** Emergency visits in a **7-day week**? Give 3 decimals.',
        answer: 0.161, tolerance: 0.001,
        hint: 'Rescale λ to the week first.',
        explanation: 'λ_week = 0.75 × 7 = 5.25. P(X ≥ 8) = 1 − POISSON.DIST(7, 5.25, TRUE) ≈ 0.161. Using the daily λ unchanged is the classic mistake.',
      },
      {
        id: 'stats-12-q4', type: 'mcq', concept: 'overdispersion',
        prompt: 'Daily support tickets have mean 40 and variance 310. What is the best interpretation?',
        choices: [
          'The data is perfectly Poisson',
          'The counts are overdispersed: the rate likely varies (e.g., outages, weekdays) or events cluster, so a plain Poisson will understate extreme days',
          'The counts are underdispersed, so a Poisson overstates extreme days',
          'The variance should be ignored; only the mean matters for Poisson',
        ],
        answer: 1,
        explanation: 'Poisson implies variance ≈ mean (≈40). A variance of 310 is far larger: overdispersion. Model the rate by segment/time or use a negative binomial. A plain Poisson would call many normal "busy days" impossible.',
      },
      {
        id: 'stats-12-q5', type: 'sql', concept: 'poisson-check',
        prompt: 'Count `transactions` per `txn_date` (every one of the 730 days has at least one transaction, so grouping by `txn_date` is enough). Return one row:\n\n- `avg_per_day` (2 decimals)\n- `var_per_day` = population variance of the daily count (2 decimals)\n- `dispersion_index` = variance / mean (2 decimals)',
        solution: 'WITH daily AS (SELECT txn_date, COUNT(*) AS n FROM transactions GROUP BY txn_date) SELECT ROUND(AVG(n), 2) AS avg_per_day, ROUND(AVG(n * n) - AVG(n) * AVG(n), 2) AS var_per_day, ROUND((AVG(n * n) - AVG(n) * AVG(n)) / AVG(n), 2) AS dispersion_index FROM daily',
        explanation: 'Mean ≈ 8.22, variance ≈ 9.04, index ≈ 1.10: close to 1, so daily transaction counts in our data are roughly Poisson.',
      },
      {
        id: 'stats-12-q6', type: 'mcq', concept: 'choose-distribution',
        prompt: 'Which count is **least** suitable for a Poisson model?',
        choices: [
          'Number of app crashes per day',
          'Number of ambulance arrivals per hour',
          'Number of readmitted patients out of the 364 inpatients discharged this quarter',
          'Number of chargebacks per week at a merchant',
        ],
        answer: 2,
        explanation: 'Readmissions out of a known 364 discharges have a fixed n and a hard maximum: that is binomial. The other three are open-ended counts per time interval.',
      },
      {
        id: 'stats-12-q7', type: 'numeric', concept: 'poisson-binomial-limit',
        prompt: 'n = 1,000 independent trials with p = 0.002. Use the **Poisson approximation** to estimate P(X = 0). Give 4 decimals.',
        answer: 0.1353, tolerance: 0.0003,
        explanation: 'λ = 1000 × 0.002 = 2, so P(X = 0) ≈ e^(−2) = 0.1353. The exact binomial answer 0.998¹⁰⁰⁰ = 0.1351 is almost identical.',
      },
      {
        id: 'stats-12-q8', type: 'computed', concept: 'poisson-dist',
        prompt: 'Open **users.csv**. All signups are in 2025 (365 days). Let λ = total users / 365. Use **POISSON.DIST** to find the probability that a day has **at most 8** signups. Round to **4 decimals**.',
        query: 'WITH RECURSIVE k(i, term, cum) AS (SELECT 0, exp(-l), exp(-l) FROM (SELECT COUNT(*) / 365.0 AS l FROM users) UNION ALL SELECT i + 1, term * (SELECT COUNT(*) / 365.0 FROM users) / (i + 1), cum + term * (SELECT COUNT(*) / 365.0 FROM users) / (i + 1) FROM k WHERE i < 8) SELECT ROUND(MAX(cum), 4) FROM k',
        tolerance: 0.0005,
        hint: '=COUNTA(A2:A1501)/365 gives λ (about 4.11). Then =POISSON.DIST(8, lambda_cell, TRUE).',
        explanation: 'λ = 1500/365 ≈ 4.11, and `=POISSON.DIST(8,λ,TRUE) ≈ 0.9752`. A day with 9+ signups should happen only about 2.5% of the time, which is a useful threshold for "unusually good day" alerts.',
      },
    ],
    takeaways: [
      'Poisson(λ) models counts per interval when events are independent and the rate is constant; P(X = k) = e^(−λ)λ^k / k!.',
      'Mean = variance = λ. Rescale λ to the interval in the question.',
      'Binomial with large n and small p ≈ Poisson(np): why rare events are Poisson.',
      'Check fit: include zero-count periods, compare mean vs variance and observed vs expected frequencies; variance ≫ mean means overdispersion.',
    ],
    tips: ['Whenever you aggregate counts by day/hour in SQL, ask "what about periods with zero events?" A calendar table + LEFT JOIN is the standard fix.'],
    reflection: 'Explain to a hospital operations manager how you would decide how many ER staff to schedule per hour using a Poisson model, and what could make the model wrong.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-13',
    title: 'Continuous distributions: uniform, normal, exponential',
    minutes: 50,
    objectives: [
      'Explain pdf vs cdf and why probability is the area under a density',
      'Use the uniform distribution and check it against credit scores in our data',
      'Model waiting times with the exponential distribution and explain memorylessness',
      'Connect the exponential (waiting time) to the Poisson (counts)',
    ],
    body: `
## From bars to curves

Discrete variables have a pmf (bars that sum to 1). **Continuous** variables such as a charge in dollars, a wait time or a blood pressure can take any value in a range. For them:

- the **probability density function (pdf)** f(x) is a curve whose **total area is 1**
- **probability = area under the curve**: P(a ≤ X ≤ b) = area under f between a and b
- the probability of any *exact* value is **0**: P(X = 700.000…) = 0, so ≤ and < give the same answer
- a density can be **greater than 1** (it is probability *per unit*, not a probability)

The **cumulative distribution function (cdf)** F(x) = P(X ≤ x) is the area to the left of x. It rises from 0 to 1, and P(a ≤ X ≤ b) = F(b) − F(a). Every Excel ".DIST(…, TRUE)" function returns a cdf.

| | pdf f(x) | cdf F(x) |
|---|---|---|
| What it is | height of the curve (density) | area to the left of x |
| Range | ≥ 0, can exceed 1 | 0 to 1 |
| Use it for | the shape, "where values concentrate" | actual probabilities and percentiles |

## Uniform(a, b): every value equally likely

\`\`\`text
f(x) = 1 / (b − a)          for a ≤ x ≤ b
P(c ≤ X ≤ d) = (d − c) / (b − a)
Mean = (a + b) / 2          Variance = (b − a)² / 12        SD = (b − a) / √12
p-th percentile = a + p·(b − a)
\`\`\`

**Worked example on our data.** Credit scores in our synthetic \`customers\` table were generated roughly **uniform between 540 and 840** (not bell-shaped, unlike real scores, which is a useful reminder to *look* before assuming normality).

- Uniform prediction for P(600 ≤ score < 700) = 100 / 300 = **0.333**. Observed share in our data: 0.322.
- Predicted SD = 300 / √12 ≈ **86.6**. Observed sample SD (STDEV.S) ≈ 86.5.
- Predicted mean = 690. Observed ≈ 686.

| Band | Uniform prediction | Observed (our data) |
|---|---|---|
| 540–599 | 0.200 | 0.210 |
| 600–699 | 0.333 | 0.322 |
| 700–799 | 0.333 | 0.353 |
| 800–840 | 0.133 | 0.114 |

Uses of the uniform: random assignment in A/B tests (a user's hash mapped to [0, 1)), simulation (\`RAND()\` in Excel is Uniform(0, 1)), and "I know only the min and max" estimates.

## Normal(μ, σ): the bell curve

The normal distribution is symmetric, bell-shaped, and fully described by its mean μ and SD σ. It describes measurement noise, many biological measurements, and above all **averages of many things** (the central limit theorem, two lessons from now). The next lesson is entirely about it.

## Exponential(λ): waiting times

If events arrive as a Poisson process at rate λ per unit time, then the **time between events** is **exponential** with the same λ.

\`\`\`text
f(t) = λ·e^(−λt)            t ≥ 0
P(T ≤ t) = 1 − e^(−λt)      P(T > t) = e^(−λt)
Mean = 1/λ                  SD = 1/λ
Excel: =EXPON.DIST(t, λ, TRUE)  → P(T ≤ t)
\`\`\`

**Worked example.** ER arrivals average λ = 6 per hour, so the mean gap is 1/6 hour = **10 minutes**. The probability that the next patient takes more than 15 minutes (0.25 h) to arrive is e^(−6 × 0.25) = e^(−1.5) ≈ **0.223**.

Same process, two views:

| Question | Distribution |
|---|---|
| How many arrivals in the next hour? | Poisson(λ = 6) |
| How long until the next arrival? | Exponential(λ = 6), mean 10 min |

### Memorylessness

The exponential is **memoryless**: P(T > s + t | T > s) = P(T > t). If no patient has arrived for 10 minutes, the chance of waiting **another** 15+ minutes is still e^(−1.5) ≈ 0.223. The process does not "remember" how long it has been. (It is the continuous cousin of the geometric distribution.)

This fits truly random arrivals. It does **not** fit things that wear out or age, like machine failures or customer tenure, where the risk changes over time. Survival analysis (used for churn and patient outcomes) handles that.

> **On the job:** *Healthcare:* time between ER arrivals feeds queueing and staffing models. *Finance:* time between transactions on a card: a sudden burst of very short gaps is a fraud signal. *Product:* time-to-first-action after signup is usually **not** exponential (most users act within minutes or never), so check before assuming.

## Try it in the widget

In the **Distribution explorer**, select **Uniform** and set the minimum to −1.5 and the maximum to 1.5. Think of each unit as 100 credit-score points around the midpoint 690, so the range stands for 540 to 840. Enter a = −0.9 and b = 0.1 (scores 600 to 700): the probability shown is 0.333, and the SD tile shows 3/√12 ≈ 0.866, i.e. 86.6 points. Then set the maximum to 0.5 and watch the flat density get *taller*: a narrower range means a higher density, still with area 1. Finally switch to **Normal** with σ = 0.2 and note the peak height is about 2: densities can exceed 1.

## Common mistakes

- Reading the pdf height as a probability.
- Using the exponential for a process whose risk changes with time.
- Assuming every continuous variable is normal (credit scores here are uniform; charges are right-skewed).

> **Interview tip:** "What's the probability a continuous variable equals exactly 5?" Answer 0, and explain that probabilities come from areas over intervals.
`,
    widgets: ['distribution-explorer'],
    resources: [
      yt('statquest probability density function vs cumulative distribution', 'pdf vs cdf explained'),
      khan('exponential distribution', 'continuous random variables and density curves'),
      seeingTheory,
    ],
    downloads: ['customers'],
    practice: [
      {
        id: 'stats-13-p1', type: 'numeric', concept: 'uniform',
        prompt: 'Credit scores are modeled as **Uniform(540, 840)**. What is the probability a random customer\'s score is between **600 and 700**? Give 3 decimals.',
        answer: 0.333, tolerance: 0.001,
        hint: 'Width of the interval divided by the width of the whole range.',
        explanation: '(700 − 600) / (840 − 540) = 100/300 = 0.333. For the uniform, probability is just proportional length.',
      },
      {
        id: 'stats-13-p2', type: 'sql', concept: 'uniform',
        prompt: 'Compare `customers.credit_score` (non-NULL only) with a Uniform(540, 840) model. Return one row per band with:\n\n- `band`: `\'540-599\'`, `\'600-699\'`, `\'700-799\'`, `\'800-840\'`\n- `observed_share` = share of non-NULL scores in the band, rounded to 3 decimals\n- `expected_share` = band width / 300 (widths 60, 100, 100, 40), rounded to 3 decimals',
        starter: "SELECT CASE WHEN credit_score < 600 THEN '540-599'\n            WHEN credit_score < 700 THEN '600-699'\n            WHEN credit_score < 800 THEN '700-799'\n            ELSE '800-840' END AS band,\n       \nFROM customers\nWHERE credit_score IS NOT NULL\nGROUP BY band",
        solution: "SELECT CASE WHEN credit_score < 600 THEN '540-599' WHEN credit_score < 700 THEN '600-699' WHEN credit_score < 800 THEN '700-799' ELSE '800-840' END AS band, ROUND(COUNT(*) * 1.0 / (SELECT COUNT(credit_score) FROM customers), 3) AS observed_share, ROUND(CASE WHEN credit_score < 600 THEN 60 WHEN credit_score < 800 THEN 100 ELSE 40 END / 300.0, 3) AS expected_share FROM customers WHERE credit_score IS NOT NULL GROUP BY band",
        hint: 'observed_share = COUNT(*) * 1.0 / (SELECT COUNT(credit_score) FROM customers). For expected_share, a second CASE gives the width; divide by 300.0.',
        explanation: 'Observed 0.210 / 0.322 / 0.353 / 0.114 vs expected 0.200 / 0.333 / 0.333 / 0.133. Close, with sampling noise from only 385 scores. A real credit-score distribution would be bunched in the middle and look nothing like this.',
      },
      {
        id: 'stats-13-p3', type: 'computed', concept: 'uniform',
        prompt: 'Open **customers.csv**. Compute the **sample standard deviation** (STDEV.S) of `credit_score` (column F; blanks are skipped automatically). Round to 2 decimals. Then compare it with the Uniform(540, 840) prediction 300/√12.',
        query: 'SELECT ROUND(sqrt((SUM(credit_score * credit_score) - COUNT(credit_score) * AVG(credit_score) * AVG(credit_score)) / (COUNT(credit_score) - 1)), 2) FROM customers',
        tolerance: 0.01,
        hint: '=STDEV.S(F2:F401)',
        explanation: '`=STDEV.S(F2:F401) ≈ 86.50` vs the theoretical `=300/SQRT(12) ≈ 86.60`. The agreement is another sign the uniform model fits our synthetic scores.',
      },
      {
        id: 'stats-13-p4', type: 'numeric', concept: 'exponential',
        prompt: 'ER patients arrive as a Poisson process with **λ = 6 per hour**. What is the probability that the gap until the next arrival is **longer than 15 minutes**? Give 3 decimals.',
        answer: 0.223, tolerance: 0.001,
        hint: 'Convert 15 minutes to hours. P(T > t) = e^(−λt).',
        explanation: 't = 0.25 h, so P(T > 0.25) = e^(−6 × 0.25) = e^(−1.5) ≈ 0.223. Excel: `=1-EXPON.DIST(0.25,6,TRUE)`.',
      },
      {
        id: 'stats-13-p5', type: 'mcq', concept: 'memoryless',
        prompt: 'Same ER (λ = 6/hour, exponential gaps). No patient has arrived in the last **10 minutes**. What is the probability that the next arrival is **more than 15 minutes from now**?',
        choices: ['e^(−1.5) ≈ 0.223, the same as before', 'e^(−2.5) ≈ 0.082', 'Higher than 0.223 because the ER is in a quiet spell', 'Lower than 0.223 because a patient is "due"'],
        answer: 0,
        explanation: 'Memorylessness: P(T > 10 + 15 min | T > 10 min) = P(T > 15 min) = e^(−1.5). e^(−2.5) would be the probability of a 25-minute gap computed from scratch. The "due" intuition is the gambler\'s fallacy.',
      },
    ],
    quiz: [
      {
        id: 'stats-13-q1', type: 'mcq', concept: 'pdf-cdf',
        prompt: 'For a continuous random variable X, what is P(X = 700)?',
        choices: ['f(700), the pdf height at 700', '0', 'F(700)', 'It depends on whether X is normal'],
        answer: 1,
        explanation: 'A single point has zero width, so zero area: probability 0. Probabilities come from intervals. The pdf height is a density, and F(700) = P(X ≤ 700).',
      },
      {
        id: 'stats-13-q2', type: 'mcq', concept: 'pdf-cdf',
        prompt: 'A normal density with σ = 0.1 has a peak height of about 3.99. What does that mean?',
        choices: [
          'Something is wrong: probabilities cannot exceed 1',
          'It is fine: the pdf is a density (probability per unit), and only the total area must equal 1',
          'The probability of the mean value is 3.99',
          'The cdf at the mean is 3.99',
        ],
        answer: 1,
        explanation: 'Densities can exceed 1 when the distribution is concentrated on a narrow range. Area, not height, is probability.',
      },
      {
        id: 'stats-13-q3', type: 'numeric', concept: 'exponential',
        prompt: 'In our data, Emergency encounters occur at about **λ = 0.745 per day**. Assuming exponential gaps, what is the probability that the next Emergency encounter happens **within 1 day**? Give 3 decimals.',
        answer: 0.525, tolerance: 0.001,
        explanation: 'P(T ≤ 1) = 1 − e^(−0.745) ≈ 0.525. Excel: `=EXPON.DIST(1,0.745,TRUE)`. Consistent with the Poisson view: P(at least one visit in a day) = 1 − P(0) is the same number.',
      },
      {
        id: 'stats-13-q4', type: 'numeric', concept: 'uniform',
        prompt: 'Under the Uniform(540, 840) model, what credit score is the **90th percentile**?',
        answer: 810, tolerance: 0.5,
        explanation: 'a + p·(b − a) = 540 + 0.9 × 300 = 810.',
      },
      {
        id: 'stats-13-q5', type: 'mcq', concept: 'memoryless',
        prompt: 'For which quantity is a memoryless (exponential) model **least** appropriate?',
        choices: [
          'Time between calls to a large call center during a steady hour',
          'Time between random card swipes across a large network',
          'Lifetime of a hospital MRI machine component that wears out with use',
          'Time between website visits from many independent users',
        ],
        answer: 2,
        explanation: 'A component that wears out has a failure risk that rises with age, which is not memoryless. The other three are many independent random arrivals at a roughly steady rate.',
      },
      {
        id: 'stats-13-q6', type: 'computed', concept: 'uniform',
        prompt: 'Open **customers.csv**. What share of customers **with a credit score on file** have a score of **750 or higher**? Round to 4 decimals. (The uniform model predicts 90/300 = 0.3000.)',
        query: 'SELECT ROUND(AVG(credit_score >= 750), 4) FROM customers WHERE credit_score IS NOT NULL',
        tolerance: 0.0005,
        hint: '=COUNTIF(F2:F401,">=750")/COUNT(F2:F401). COUNT ignores blanks.',
        explanation: '110/385 ≈ 0.2857, a bit under the 0.30 predicted. Dividing by 400 (all rows) instead of the 385 scores on file is the common slip.',
      },
      {
        id: 'stats-13-q7', type: 'mcq', concept: 'pdf-cdf',
        prompt: 'Which Excel formula gives P(X ≤ 130) for X ~ Normal(120, 15)?',
        choices: ['=NORM.DIST(130,120,15,FALSE)', '=NORM.DIST(130,120,15,TRUE)', '=NORM.INV(130,120,15)', '=NORM.S.DIST(130,TRUE)'],
        answer: 1,
        explanation: 'cumulative = TRUE returns the cdf. FALSE returns the pdf height. NORM.INV goes the other way (probability → value). NORM.S.DIST expects a z-score, not a raw value.',
      },
      {
        id: 'stats-13-q8', type: 'numeric', concept: 'uniform',
        prompt: 'What is the **standard deviation** of Uniform(0, 1) (the distribution of Excel\'s `RAND()`)? Give 4 decimals.',
        answer: 0.2887, tolerance: 0.0002,
        explanation: 'SD = (b − a)/√12 = 1/√12 ≈ 0.2887.',
      },
    ],
    takeaways: [
      'For continuous variables, probability = area under the pdf; the cdf F(x) = P(X ≤ x) is what Excel\'s ".DIST(…, TRUE)" returns.',
      'Uniform(a, b): probability ∝ length; mean (a+b)/2, SD (b−a)/√12. Our credit scores are roughly uniform, not normal.',
      'Exponential(λ): waiting time between Poisson events; P(T > t) = e^(−λt), mean 1/λ, memoryless.',
    ],
    tips: ['Plot a histogram before choosing a distribution. A one-minute look prevents an hour of analysis on the wrong model.'],
    reflection: 'Explain the relationship between the Poisson and exponential distributions using ER arrivals, and say what "memoryless" means in plain language.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-14',
    title: 'The normal distribution and z-scores in practice',
    minutes: 60,
    objectives: [
      'Apply the 68-95-99.7 rule and compute z-scores',
      'Convert between values, z-scores and percentiles with NORM.DIST, NORM.S.DIST, NORM.INV and NORM.S.INV',
      'Check normality on real data (empirical rule, QQ-plot idea) and recognize skewed data like hospital charges',
      'Choose a sensible remedy when data is not normal (log transform, percentiles, CLT, nonparametric methods)',
    ],
    body: `
## The normal distribution

\`\`\`text
X ~ Normal(μ, σ)       symmetric, bell-shaped, mean = median = mode = μ
\`\`\`

Every normal curve is the **same shape**, just shifted (μ) and stretched (σ). So we can convert any normal variable to the **standard normal** Z ~ Normal(0, 1) with a **z-score**:

\`\`\`text
z = (x − μ) / σ        "how many SDs above (+) or below (−) the mean"
x = μ + z·σ            (going back)
\`\`\`

## The 68-95-99.7 rule (empirical rule)

For normal data:

| Range | Share of values |
|---|---|
| μ ± 1σ | ≈ 68% |
| μ ± 2σ | ≈ 95% (exactly ±1.96σ) |
| μ ± 3σ | ≈ 99.7% |

So a value with |z| > 3 occurs about 3 times in 1,000 under a normal model. That is why "3-sigma" is a common anomaly threshold in monitoring dashboards.

**Worked example.** Systolic blood pressure in a population ~ Normal(120, 15).
- A reading of 150 → z = (150 − 120)/15 = **2.0** → P(X > 150) ≈ 1 − 0.977 = **0.023**
- 110 to 130 → z from −0.67 to +0.67 → P ≈ **0.495**

## Percentiles and z-scores in Excel

| Want | Formula |
|---|---|
| P(X ≤ x) for Normal(μ, σ) | \`=NORM.DIST(x, μ, σ, TRUE)\` |
| P(Z ≤ z) for the standard normal | \`=NORM.S.DIST(z, TRUE)\` |
| value at percentile p | \`=NORM.INV(p, μ, σ)\` |
| z at percentile p | \`=NORM.S.INV(p)\` |
| z-score of x | \`=STANDARDIZE(x, mean, sd)\` |

Key z values to memorize: **1.28** (90th percentile), **1.645** (95th), **1.96** (97.5th, used in 95% CIs), **2.33** (99th), **2.576** (99.5th).

> **On the job (finance):** A risk team models loan sizes ~ Normal(15,000, 4,000) and asks for the 95th percentile to set an approval-review threshold: \`=NORM.INV(0.95, 15000, 4000)\` ≈ **$21,579**.

## z-scores compare apples and oranges

A patient's charge with z = 2.5 and a length of stay with z = 1.2 are on different scales ($ vs days), but the z-scores say the charge is *more unusual relative to its own distribution*. Analysts use z-scores to:

- flag outliers (|z| > 3)
- put features on the same scale before ML (standardization)
- compare performance across regions or products with different baselines

## When data is NOT normal: hospital charges

Let's test the empirical rule on \`encounters.total_charge\` in our data (mean ≈ $5,135, population SD ≈ $7,874):

| Range | Normal predicts | Observed (charges) | Observed (ln charges) |
|---|---|---|---|
| within 1 SD | 68% | **88.9%** | 61.1% |
| within 2 SD | 95% | 95.8% | 97.6% |
| within 3 SD | 99.7% | **97.4%** | 100% |

Red flags that charges are not normal:

- **mean − 1 SD is negative** (5,135 − 7,874 < 0), but charges can't be negative
- the mean ($5,135) is far above the median (≈ $1,739): **right skew**
- too many values near the center *and* too many extreme values (2.6% beyond 3 SD vs 0.3% expected): **heavy tail**. The largest charge has z ≈ 7.2, which a normal model calls essentially impossible.

Healthcare costs, incomes, transaction amounts, session lengths and revenue per user are almost always **right-skewed**. This is the norm, not the exception.

### What to do about it

1. **Describe it honestly:** report the median and percentiles (P90, P99) next to the mean.
2. **Transform:** the log of a right-skewed positive variable is often close to normal (in our data, ln(charge) is much closer to the 68-95-99.7 pattern on the 2- and 3-SD rows; it is still not perfect, being a mix of visit types). Analyze on the log scale and back-transform: exp(mean of logs) is the *geometric mean*, ≈ $1,936 here.
3. **Rely on the CLT for averages:** even if charges are skewed, the *mean* of a large sample is approximately normal (next lesson). That's why t-tests on means still work with big samples.
4. **Use methods that don't assume normality:** percentiles, bootstrap confidence intervals, rank-based tests (Mann-Whitney).
5. **Don't** delete "outliers" until the data looks normal. Expensive cases are real and often the most important ones.

### The QQ-plot idea

A **quantile-quantile (QQ) plot** sorts your data and plots each value against the value a normal distribution would predict at the same percentile (its z-score). If the data is normal, the points fall on a straight line.

- Points **curving up at the right end**: the right tail is longer than normal (right skew, typical for charges).
- An **S-shape**, with both ends bending away from the line: heavy tails on both sides.
- **Steps**: discrete or rounded values.

In Excel you can build one: sort the values, compute the plotting position p = (rank − 0.5)/n, compute \`=NORM.S.INV(p)\`, and scatter-plot value vs z.

## Try it in the widget

In the **Distribution explorer** choose **Normal** with μ = 0 and σ = 1 (the standard normal, so x is a z-score). Enter a = −1.96 and b = 1.96 and confirm 0.95. Then try a = −1, b = 1 (≈ 0.68) and a = −3, b = 3 (≈ 0.997). For the blood-pressure example, convert to z first: 110 to 130 is z = −0.67 to 0.67 (≈ 0.497; the exact answer with z = ±0.667 is 0.495), and "above 150" is a = 2, b = 6 (≈ 0.023). Then change σ to 2 and watch the curve flatten while the area stays 1.

> **Interview tip:** If asked "is this metric normally distributed?", don't just say yes or no. Say how you'd check (histogram, compare mean vs median, empirical-rule percentages, QQ plot) and what you'd do if it isn't (log transform, medians and percentiles, bootstrap, rely on the CLT for means).
`,
    widgets: ['distribution-explorer'],
    resources: [
      yt('statquest normal distribution', 'StatQuest-style: the normal distribution'),
      yt('statquest quantile quantile plots', 'QQ plots clearly explained'),
      khan('z-scores normal distribution', 'normal distributions and z-scores'),
    ],
    downloads: ['encounters', 'transactions'],
    practice: [
      {
        id: 'stats-14-p1', type: 'numeric', concept: 'normal-prob',
        prompt: 'Systolic blood pressure ~ **Normal(120, 15)**. What share of people have a reading **above 150**? Give 4 decimals.',
        answer: 0.0228, tolerance: 0.0003,
        hint: 'z = (150 − 120)/15. Then 1 − NORM.S.DIST(z, TRUE).',
        explanation: 'z = 2, and P(Z > 2) = 1 − 0.9772 = 0.0228. Excel: `=1-NORM.DIST(150,120,15,TRUE)`. (The 68-95-99.7 rule gives a quick estimate of 2.5%.)',
      },
      {
        id: 'stats-14-p2', type: 'sql', concept: 'empirical-rule',
        prompt: 'Test the 68-95-99.7 rule on `encounters.total_charge`. Using the mean and the **population** SD (√(AVG(x²) − AVG(x)²)), return one row:\n\n- `within_1sd`, `within_2sd`, `within_3sd` = share of encounters with |charge − mean| ≤ 1, 2, 3 SDs\n\nEach rounded to 3 decimals.',
        starter: 'WITH s AS (\n  SELECT AVG(total_charge) AS m,\n         sqrt(AVG(total_charge * total_charge) - AVG(total_charge) * AVG(total_charge)) AS sd\n  FROM encounters\n)\nSELECT \nFROM encounters, s',
        solution: 'WITH s AS (SELECT AVG(total_charge) AS m, sqrt(AVG(total_charge * total_charge) - AVG(total_charge) * AVG(total_charge)) AS sd FROM encounters) SELECT ROUND(AVG(ABS(total_charge - m) <= sd), 3) AS within_1sd, ROUND(AVG(ABS(total_charge - m) <= 2 * sd), 3) AS within_2sd, ROUND(AVG(ABS(total_charge - m) <= 3 * sd), 3) AS within_3sd FROM encounters, s',
        hint: 'AVG(ABS(total_charge - m) <= sd) is the share of rows where the condition is true.',
        explanation: '0.889 / 0.958 / 0.974 vs 0.68 / 0.95 / 0.997. Far too many values within 1 SD (the SD is inflated by the long tail) and too many beyond 3 SD: charges are strongly right-skewed and heavy-tailed, not normal.',
      },
      {
        id: 'stats-14-p3', type: 'sql', concept: 'log-transform',
        prompt: 'Repeat p2 on the **natural log** of the charge, `ln(total_charge)`: compute the mean and population SD of ln(charge), then return `within_1sd`, `within_2sd`, `within_3sd` (3 decimals) for ln(charge).',
        solution: 'WITH l AS (SELECT ln(total_charge) AS x FROM encounters), s AS (SELECT AVG(x) AS m, sqrt(AVG(x * x) - AVG(x) * AVG(x)) AS sd FROM l) SELECT ROUND(AVG(ABS(x - m) <= sd), 3) AS within_1sd, ROUND(AVG(ABS(x - m) <= 2 * sd), 3) AS within_2sd, ROUND(AVG(ABS(x - m) <= 3 * sd), 3) AS within_3sd FROM l, s',
        hint: 'Put ln(total_charge) AS x in a first CTE, then reuse the same pattern as p2 on x.',
        explanation: '0.611 / 0.976 / 1.000. The tails now behave (nothing beyond 3 SD), and the log scale is far closer to normal than the raw scale, though not perfect: our charges are a mix of four visit types with different typical costs.',
      },
      {
        id: 'stats-14-p4', type: 'computed', concept: 'z-score',
        prompt: 'Open **encounters.csv**. Using **AVERAGE** and **STDEV.S** of `total_charge` (column H), compute the **z-score of the largest charge** with STANDARDIZE. Round to 2 decimals.',
        query: 'WITH s AS (SELECT AVG(total_charge) AS m, sqrt((SUM(total_charge * total_charge) - COUNT(*) * AVG(total_charge) * AVG(total_charge)) / (COUNT(*) - 1)) AS sd FROM encounters) SELECT ROUND((MAX(total_charge) - m) / sd, 2) FROM encounters, s',
        tolerance: 0.01,
        hint: '=STANDARDIZE(MAX(H2:H3001), AVERAGE(H2:H3001), STDEV.S(H2:H3001))',
        explanation: 'z ≈ 7.18. A normal model says a 7-sigma value essentially never happens (probability below one in a trillion), yet our data has one. A strong sign that a normal model is wrong for charges, not that the charge is an error.',
      },
      {
        id: 'stats-14-p5', type: 'numeric', concept: 'norm-inv',
        prompt: 'Personal-loan amounts are modeled as **Normal($15,000, $4,000)**. What amount is the **95th percentile**? Round to the nearest dollar.',
        answer: 21579, tolerance: 1,
        hint: '=NORM.INV(0.95, 15000, 4000), or μ + 1.645σ.',
        explanation: '15,000 + 1.6449 × 4,000 ≈ $21,579. Loans above this would go to manual review, about 5% of applications if the model holds.',
      },
    ],
    quiz: [
      {
        id: 'stats-14-q1', type: 'numeric', concept: 'norm-inv',
        prompt: 'What z-score marks the **90th percentile** of the standard normal? Give 3 decimals.',
        answer: 1.282, tolerance: 0.001,
        explanation: '`=NORM.S.INV(0.9) ≈ 1.2816`. Memorize: 1.28 (90%), 1.645 (95%), 1.96 (97.5%), 2.33 (99%).',
      },
      {
        id: 'stats-14-q2', type: 'numeric', concept: 'z-percentile',
        prompt: 'A clinic\'s wait time for a patient has a z-score of **−0.5** in an approximately normal distribution. What **percentile** is that, as a proportion? Give 3 decimals.',
        answer: 0.309, tolerance: 0.001,
        explanation: '`=NORM.S.DIST(-0.5, TRUE) ≈ 0.3085`: about the 31st percentile (shorter than 69% of waits).',
      },
      {
        id: 'stats-14-q3', type: 'mcq', concept: 'normality-check',
        prompt: 'Encounter charges have mean $5,135 and SD $7,874. What is the **quickest** argument that they are not normal?',
        choices: [
          'The SD is larger than 1',
          'A normal model would put about 16% of charges below mean − 1 SD = −$2,739, which is impossible for charges',
          'The mean is not zero',
          'There are more than 30 observations',
        ],
        answer: 1,
        explanation: 'For a positive quantity, an SD larger than the mean means a normal model puts lots of probability on negative values. That is a classic sign of right skew. The other options say nothing about shape.',
      },
      {
        id: 'stats-14-q4', type: 'mcq', concept: 'qq-plot',
        prompt: 'On a normal QQ plot of transaction amounts, the points follow the line in the middle but **bend sharply upward at the right end**. What does this indicate?',
        choices: ['Left skew', 'A longer/heavier right tail than a normal distribution (right skew)', 'The data is exactly normal', 'The data is uniform'],
        answer: 1,
        explanation: 'The largest values are much bigger than a normal would predict at those percentiles: a heavy right tail. That is typical for money amounts.',
      },
      {
        id: 'stats-14-q5', type: 'computed', concept: 'z-score',
        prompt: 'Open **transactions.csv**. For **Groceries** transactions only, spend is the **negative** of `amount` (column D). Compute the **z-score of a $300 grocery spend** using the mean spend and STDEV.S of spend. Round to 2 decimals.',
        query: "WITH g AS (SELECT -amount AS spend FROM transactions WHERE category = 'Groceries'), s AS (SELECT AVG(spend) AS m, sqrt((SUM(spend * spend) - COUNT(*) * AVG(spend) * AVG(spend)) / (COUNT(*) - 1)) AS sd FROM g) SELECT ROUND((300 - m) / sd, 2) FROM s",
        tolerance: 0.01,
        hint: 'Mean spend = -AVERAGEIFS(D2:D6001, E2:E6001, "Groceries"). For the SD, filter to Groceries (or copy those amounts to a new column) and use STDEV.S. Flipping the sign does not change the SD. Then =STANDARDIZE(300, mean, sd).',
        explanation: 'Mean ≈ $101.33, SD ≈ $53.66, so z ≈ 3.70. A normal model says P(Z > 3.7) ≈ 0.0001, yet about 0.4% of grocery transactions in our data exceed $300, roughly 40 times more. Another heavy right tail.',
      },
      {
        id: 'stats-14-q6', type: 'mcq', concept: 'z-score',
        prompt: 'Patient A\'s charge has z = 2.5 among charges; patient B\'s length of stay has z = 1.2 among stays. Which statement is correct?',
        choices: [
          'They cannot be compared because the units differ',
          'A\'s charge is more unusual relative to its distribution than B\'s stay is relative to its distribution',
          'B is more unusual because days matter more than dollars',
          'Both are outliers because |z| > 1',
        ],
        answer: 1,
        explanation: 'z-scores remove units, so relative unusualness can be compared. |z| > 1 is common (about 32% of normal data), so it is not an outlier rule. (With skewed data, interpret z-scores cautiously.)',
      },
      {
        id: 'stats-14-q7', type: 'multi', concept: 'non-normal',
        prompt: 'Your hospital-cost metric is strongly right-skewed. Which are **reasonable** responses? (Select all that apply.)',
        choices: [
          'Report the median and P90 alongside the mean',
          'Analyze log(cost), then back-transform',
          'Delete the most expensive 5% of cases so the rest looks normal',
          'For comparing average costs between two large groups, rely on the CLT (or a bootstrap)',
          'Apply the 68-95-99.7 rule to the raw costs anyway',
        ],
        answers: [0, 1, 3],
        explanation: 'Medians and percentiles, log transforms, and CLT/bootstrap for means are all standard. Deleting real expensive cases biases every result (those cases drive budgets). The empirical rule on raw skewed data gives wrong tail probabilities, as you saw in our data.',
      },
      {
        id: 'stats-14-q8', type: 'numeric', concept: 'normal-prob',
        prompt: 'Blood pressure ~ Normal(120, 15). What is P(110 < X < 130)? Give 3 decimals.',
        answer: 0.495, tolerance: 0.001,
        explanation: '`=NORM.DIST(130,120,15,TRUE) - NORM.DIST(110,120,15,TRUE) ≈ 0.7475 − 0.2525 = 0.495`.',
      },
    ],
    takeaways: [
      'z = (x − μ)/σ puts any value on a common scale; 68-95-99.7 within 1-2-3 SDs for normal data.',
      'NORM.DIST / NORM.S.DIST go value → probability; NORM.INV / NORM.S.INV go probability → value. Key z: 1.28, 1.645, 1.96, 2.33.',
      'Money and time metrics (charges, spend, sessions) are usually right-skewed: check with mean vs median, the empirical rule and a QQ plot.',
      'Remedies: report medians/percentiles, log transform, rely on the CLT for means, bootstrap or rank-based tests. Never delete real extremes to force normality.',
    ],
    tips: ['When you present a "3-sigma" anomaly rule, say which distribution it assumes. On skewed data it will fire far more often than 0.3% of the time.'],
    reflection: 'Using hospital charges as your example, explain why you cannot apply the 68-95-99.7 rule directly, and describe two things you would do instead.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-15',
    title: 'Law of large numbers and the central limit theorem',
    minutes: 60,
    objectives: [
      'State the law of large numbers and distinguish it from the gambler\'s fallacy',
      'Describe the sampling distribution of the mean and compute the standard error σ/√n',
      'State the central limit theorem and explain why it justifies confidence intervals and A/B tests',
      'Judge how large n must be for skewed data, and simulate a sampling distribution in SQL',
    ],
    body: `
## Law of large numbers (LLN)

As the sample size n grows, the **sample mean x̄ gets closer to the true mean μ**. Flip a fair coin 10 times and you might see 70% heads; flip it 10,000 times and you'll be very close to 50%.

That's why a fraud rate measured on 6,000 transactions (≈1.03% in our data) is more trustworthy than one measured on 60.

**What the LLN does NOT say:** that short-run deviations get "corrected". After 5 heads in a row, the next flip is still 50/50. The average converges because the early streak gets **diluted** by many new flips, not because tails become "due". Believing otherwise is the **gambler's fallacy**.

## The sampling distribution of the mean

Imagine taking a random sample of n encounters and computing the mean charge. Do it again with a new sample: you get a slightly different mean. Repeat thousands of times and plot all those means. That histogram is the **sampling distribution of the mean**.

Three facts about it:

\`\`\`text
center:  E[x̄] = μ                      (the sample mean is unbiased)
spread:  SD(x̄) = σ / √n                 ← the STANDARD ERROR (SE)
shape:   approximately normal for large n  ← the CENTRAL LIMIT THEOREM
\`\`\`

The **standard error** measures how much x̄ wobbles from sample to sample. It shrinks with **√n**, not n: to **halve** the SE you need **4×** the data. This square-root law is why huge samples give diminishing returns.

For a **proportion** (mean of a 0/1 variable):

\`\`\`text
SE(p̂) = √( p(1 − p) / n )
\`\`\`

## The central limit theorem (CLT)

> If you take random samples of size n from **any** population with mean μ and finite SD σ, the distribution of the sample mean x̄ approaches **Normal(μ, σ/√n)** as n grows, **whatever the shape of the population**.

This is one of the most useful results in all of statistics. Hospital charges are badly skewed, but the *average charge of 100 random encounters* is approximately normal.

### Seeing it in our data

Split our 3,000 encounters into 30 batches of 100 (by \`encounter_id\`) and compute each batch's mean charge:

\`\`\`sql
WITH b AS (
  SELECT (encounter_id - 1) / 100 AS batch,      -- integer division: 30 batches
         AVG(total_charge) AS batch_mean
  FROM encounters
  GROUP BY batch
)
SELECT COUNT(*) AS n_batches,
       AVG(batch_mean) AS mean_of_means,
       sqrt(AVG(batch_mean * batch_mean) - AVG(batch_mean) * AVG(batch_mean)) AS sd_of_means
FROM b;
\`\`\`

Result: the mean of the means ≈ $5,135 (= the overall mean) and the SD of the means ≈ **$769**, close to the theoretical SE = 7,874 / √100 ≈ **$787**. Individual charges range from $54 to $61,709; batch means of 100 cluster tightly around $5,135.

## Why the CLT matters for your job

1. **Confidence intervals:** because x̄ is approximately normal, x̄ ± 1.96·SE captures μ about 95% of the time. (Module 4.)
2. **A/B tests:** a conversion rate is a mean of 0/1 values. With thousands of users per arm, the difference in conversion rates is approximately normal, so a z-test works even though each user's outcome is just 0 or 1. (Module 6.)
3. **Monitoring:** daily average order value fluctuates by roughly σ/√(orders per day). Knowing the SE tells you whether today's dip is noise or a real change.

> **On the job (product):** Two variants each get 2,500 users with a ≈10% conversion rate. The SE of the difference is √(0.1·0.9/2500 + 0.1·0.9/2500) ≈ 0.0085, i.e. 0.85 percentage points. A 0.5-point "lift" is well within the noise; a 2-point lift is about 2.4 SEs, worth taking seriously.

## How big does n have to be?

"n ≥ 30" is a classroom rule of thumb that works for **mildly** skewed data. For **heavily** skewed or heavy-tailed data (charges, revenue per user, insurance claims) you may need **hundreds or thousands**:

- with skewed data and small n, the sampling distribution of x̄ is itself still right-skewed
- a few huge values (a $60,000 inpatient stay) dominate small-sample means
- **rare-event proportions** need n·p ≥ 10 *and* n·(1 − p) ≥ 10. With a 1% fraud rate, that means n ≥ 1,000.

Practical checks: simulate it (like the widget or the SQL batches), bootstrap, or analyze log-transformed values.

## Try it in the widget

Open the **CLT simulator** below. Start with the **ER wait times** population and n = 1: the histogram of means looks just like the skewed population. Raise n to 5, 30 and 100 and draw many samples: the histogram of means turns bell-shaped and narrows. Compare the "Theory: SE = σ/√n" and "Observed SD of the means" tiles. Then switch to **Real: encounter total_charge** and see how much larger n must be before the means look normal: the long tail of charges keeps the sampling distribution skewed at n = 10 or so.

> **Interview tip:** A favorite question: "Explain the central limit theorem to a non-technical stakeholder." Try: "Individual values can be all over the place, but averages of many values behave predictably: they cluster in a bell shape around the true average, and the cluster gets tighter as we average more. That's what lets us put error bars on our metrics."
`,
    widgets: ['clt-simulator', 'distribution-explorer'],
    resources: [
      yt('statquest central limit theorem', 'StatQuest-style: the central limit theorem'),
      yt('3blue1brown central limit theorem', 'Visual intuition for the central limit theorem'),
      seeingTheory,
    ],
    practice: [
      {
        id: 'stats-15-p1', type: 'numeric', concept: 'standard-error',
        prompt: 'Encounter charges have σ ≈ $7,874. What is the **standard error** of the mean charge for a random sample of **n = 100** encounters? Give 1 decimal.',
        answer: 787.4, tolerance: 0.2,
        hint: 'SE = σ / √n.',
        explanation: '7,874 / √100 = 7,874 / 10 = $787.4. The average of 100 charges typically lands within about ±$1,575 (2 SE) of the true mean.',
      },
      {
        id: 'stats-15-p2', type: 'sql', concept: 'sampling-distribution',
        prompt: 'Simulate a sampling distribution. Split `encounters` into batches of 100 using `(encounter_id - 1) / 100` (integer division), compute each batch\'s mean `total_charge`, then return one row:\n\n- `n_batches` (count)\n- `mean_of_means` (2 decimals)\n- `sd_of_means` = population SD of the batch means (2 decimals)',
        starter: 'WITH b AS (\n  SELECT (encounter_id - 1) / 100 AS batch,\n         AVG(total_charge) AS batch_mean\n  FROM encounters\n  GROUP BY batch\n)\nSELECT \nFROM b',
        solution: 'WITH b AS (SELECT (encounter_id - 1) / 100 AS batch, AVG(total_charge) AS batch_mean FROM encounters GROUP BY batch) SELECT COUNT(*) AS n_batches, ROUND(AVG(batch_mean), 2) AS mean_of_means, ROUND(sqrt(AVG(batch_mean * batch_mean) - AVG(batch_mean) * AVG(batch_mean)), 2) AS sd_of_means FROM b',
        hint: 'Population SD of batch_mean: sqrt(AVG(x*x) − AVG(x)*AVG(x)).',
        explanation: '30 batches, mean of means = $5,135.13 (exactly the overall mean, since batches are equal-sized), SD of means ≈ $768.95, close to the SE formula\'s $787. Batches are not truly random samples, but encounter ids are not ordered by charge, so they behave like random ones.',
      },
      {
        id: 'stats-15-p3', type: 'numeric', concept: 'sample-size',
        prompt: 'Assume σ = $8,000 for a cost metric. What is the **minimum sample size n** so that the standard error of the mean is **at most $300**? (Round up to a whole number.)',
        answer: 712, tolerance: 0,
        hint: 'Solve σ/√n ≤ 300 for n: n ≥ (σ/300)².',
        explanation: '(8000/300)² = 26.67² ≈ 711.1, so n = 712. Note the square: cutting the SE from $600 to $300 needs 4× the sample.',
      },
      {
        id: 'stats-15-p4', type: 'mcq', concept: 'lln',
        prompt: 'A new fraud model flagged 0 frauds in its first 5 days, while the long-run rate suggests about 3 per day. A manager says: "By the law of large numbers, we should see extra frauds soon to balance it out." What\'s the best response?',
        choices: [
          'Correct: the LLN guarantees future frauds compensate for the shortfall',
          'Incorrect: the LLN says the long-run average converges because early deviations get diluted, not corrected. A 5-day run of zeros is more likely a data or model problem worth checking',
          'Correct, but only if the data is normal',
          'Incorrect: the LLN only applies to coin flips',
        ],
        answer: 1,
        explanation: 'That is the gambler\'s fallacy. And with λ = 3/day, P(0 in 5 days) = e^(−15) ≈ 3×10⁻⁷: so improbable that the real lesson is "check the pipeline".',
      },
      {
        id: 'stats-15-p5', type: 'numeric', concept: 'standard-error',
        prompt: 'A fraud rate is estimated as p̂ = 0.01 from **n = 6,000** transactions. What is the standard error of p̂? Give 5 decimals.',
        answer: 0.00128, tolerance: 0.00002,
        hint: 'SE = √(p(1 − p)/n).',
        explanation: '√(0.01 × 0.99 / 6000) ≈ 0.00128, about 0.13 percentage points. So a 95% interval is roughly 1.0% ± 0.25%.',
      },
    ],
    quiz: [
      {
        id: 'stats-15-q1', type: 'mcq', concept: 'clt',
        prompt: 'Which statement of the central limit theorem is correct?',
        choices: [
          'With enough data, the data itself becomes normally distributed',
          'For large n, the sampling distribution of the sample mean is approximately normal, whatever the population shape (finite variance)',
          'The CLT only applies if the population is normal',
          'The CLT says the sample mean always equals the population mean when n ≥ 30',
        ],
        answer: 1,
        explanation: 'The CLT is about the distribution of **means** (or sums), not the raw data: charges stay skewed however many you collect. If the population were normal, x̄ would be exactly normal for any n; the CLT\'s power is that it works for non-normal populations.',
      },
      {
        id: 'stats-15-q2', type: 'numeric', concept: 'clt',
        prompt: 'Charges have μ = $5,135 and σ = $7,874. For a random sample of **n = 64** encounters, what is the (CLT-approximate) probability that the **sample mean exceeds $6,500**? Give 3 decimals.',
        answer: 0.083, tolerance: 0.002,
        hint: 'SE = σ/√64. z = (6500 − 5135)/SE.',
        explanation: 'SE = 7,874 / 8 ≈ 984.3; z = 1,365 / 984.3 ≈ 1.39; P(Z > 1.39) ≈ 0.083. (With n = 64 and such skewed data, the normal approximation is rough; the true tail is a bit heavier.)',
      },
      {
        id: 'stats-15-q3', type: 'mcq', concept: 'clt-sample-size',
        prompt: 'You want to use a normal approximation for the mean revenue per user, which is extremely right-skewed (most users pay $0, a few pay thousands). Which is most accurate?',
        choices: [
          'n = 30 is always enough by the CLT',
          'With heavy skew, n may need to be in the hundreds or thousands; check by simulation or bootstrap',
          'The CLT does not apply to revenue data',
          'Use n = 5 because the CLT works for any n',
        ],
        answer: 1,
        explanation: '"30" is a rule of thumb for mild skew. Heavy tails slow convergence; simulate (as in the CLT widget with total_charge) or bootstrap to check.',
      },
      {
        id: 'stats-15-q4', type: 'sql', concept: 'sampling-distribution',
        prompt: 'Split `transactions` into 60 batches of 100 using `(txn_id - 1) / 100`. For each batch count the frauds (`SUM(is_fraud)`). Return one row:\n\n- `n_batches`\n- `avg_frauds` = mean frauds per batch (2 decimals)\n- `sd_frauds` = population SD of frauds per batch (2 decimals)\n\n(Then compare with the binomial SD √(100·p·(1−p)) ≈ 1.01.)',
        solution: 'WITH b AS (SELECT (txn_id - 1) / 100 AS batch, SUM(is_fraud) AS frauds FROM transactions GROUP BY batch) SELECT COUNT(*) AS n_batches, ROUND(AVG(frauds), 2) AS avg_frauds, ROUND(sqrt(AVG(frauds * frauds) - AVG(frauds) * AVG(frauds)), 2) AS sd_frauds FROM b',
        explanation: '60 batches, mean 1.03, SD ≈ 1.00, matching the binomial prediction (n·p = 1.03, SD ≈ 1.01). With such a small expected count (≈1 per batch), the counts are far from normal: n = 100 is too small for a normal approximation of a 1% rate (n·p < 10).',
      },
      {
        id: 'stats-15-q5', type: 'mcq', concept: 'clt-ab',
        prompt: 'Why can an A/B test on a 0/1 conversion outcome use a normal-based z-test?',
        choices: [
          'Because each user\'s conversion is normally distributed',
          'Because with large samples, the sample conversion rates (means of 0/1 values) and their difference are approximately normal by the CLT',
          'Because conversion rates are always near 50%',
          'It can\'t; A/B tests require the data to be normal',
        ],
        answer: 1,
        explanation: 'Individual outcomes are Bernoulli, definitely not normal. The CLT makes the *averages* approximately normal, which is all the z-test needs (given enough users and conversions per arm).',
      },
      {
        id: 'stats-15-q6', type: 'numeric', concept: 'standard-error',
        prompt: 'An experiment goes from n = 400 to n = 1,600 users per arm. By what **factor** is the standard error multiplied?',
        answer: 0.5, tolerance: 0.001,
        explanation: 'SE ∝ 1/√n. 4× the data → SE × 1/√4 = 0.5. Halving the noise costs 4× the users.',
      },
      {
        id: 'stats-15-q7', type: 'multi', concept: 'standard-error',
        prompt: 'Which statements about the **standard error** of a sample mean are true? (Select all that apply.)',
        choices: [
          'It describes how much the sample mean varies from sample to sample',
          'It is the same thing as the standard deviation of the data',
          'It shrinks as the sample size grows, proportional to 1/√n',
          'It can be estimated from a single sample as s/√n',
          'Collecting more data makes the standard deviation of the data shrink toward 0',
        ],
        answers: [0, 2, 3],
        explanation: 'SE = σ/√n describes the variability of x̄, estimated by s/√n. The SD describes individual values; it does **not** shrink with more data (it converges to σ). Confusing SD and SE is one of the most common reporting errors.',
      },
      {
        id: 'stats-15-q8', type: 'numeric', concept: 'clt-ab',
        prompt: 'Two variants each have 2,500 users and a conversion rate of about 10%. What is the **standard error of the difference** in conversion rates, √(p(1−p)/n₁ + p(1−p)/n₂)? Give 4 decimals.',
        answer: 0.0085, tolerance: 0.0001,
        explanation: '√(0.09/2500 + 0.09/2500) = √0.000072 ≈ 0.0085, i.e. 0.85 percentage points. A difference must be roughly 2 × 0.85 ≈ 1.7 points before it stands out from noise at the 95% level.',
      },
    ],
    takeaways: [
      'LLN: sample averages converge to the true mean as n grows, by dilution, not by compensation (no gambler\'s fallacy).',
      'Sampling distribution of x̄: centered at μ, SD = standard error σ/√n (proportions: √(p(1−p)/n)). 4× data = half the SE.',
      'CLT: means are approximately normal for large n whatever the population shape. This is the basis of CIs, z/t-tests and A/B tests.',
      'Heavily skewed data and rare events need much larger n than 30; check by simulation or bootstrap.',
    ],
    tips: ['When you report a metric to stakeholders, add its standard error or a range. "Conversion 10.2% ± 0.6%" prevents a lot of overreaction to noise.'],
    reflection: 'Explain the central limit theorem to a product manager using hospital charges or conversion rates, and say why it lets us run A/B tests on 0/1 outcomes.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-16',
    title: 'Probability interview practice',
    minutes: 60,
    timedMinutes: 30,
    objectives: [
      'Solve classic probability interview problems (dice, coins, cards, conditional puzzles) with a repeatable method',
      'Use complements, counting, conditioning and expected-value recursions under time pressure',
      'Explain the reasoning out loud, as interviewers expect',
      'Connect puzzle techniques to analytics questions (base rates, conversion, sampling)',
    ],
    body: `
## How to approach any probability question

Interviewers for analyst and data-scientist roles (especially in finance and product) often include 1 to 3 probability questions. They grade your **process** as much as the answer. A reliable routine:

1. **Restate** the problem and define the random variable ("Let X = number of rolls until the first 6").
2. **Identify the structure:** independent trials? with/without replacement? a known distribution (binomial, geometric, Poisson)?
3. **Pick a tool:**

| Tool | When | Example |
|---|---|---|
| **Complement** | "at least one" | 1 − P(none) |
| **Counting** | equally likely outcomes | favorable / total |
| **Multiplication rule** | sequences, without replacement | (3/10)·(2/9) |
| **Conditioning / Bayes** | "given that…" | P(A∣B) = P(A ∩ B)/P(B) |
| **Linearity of expectation** | expected counts | E[sum] = sum of E |
| **First-step recursion** | "expected number of tries until…" | E = 1 + p·0 + (1−p)·E |
| **Symmetry** | many equivalent outcomes | each order equally likely |

4. **Sanity-check** (is it between 0 and 1? does an extreme case make sense?) and **simulate mentally** for small cases.

## Worked classics

### 1. At least one six
P(at least one 6 in 4 rolls) = 1 − (5/6)⁴ = 1 − 0.482 = **0.518**.

### 2. A dice game with one reroll
You roll a die and are paid the face value. You may reroll once (and must keep the second roll). What's your optimal expected payout?
- If you reroll, you expect 3.5. So **keep 4, 5, 6** and reroll 1, 2, 3.
- E = P(keep)·E[kept] + P(reroll)·3.5 = (3/6)·5 + (3/6)·3.5 = **4.25**.

This "compare with the continuation value" logic is the core of option pricing and of many product decisions (stop or continue a test).

### 3. Expected flips until two heads in a row (HH)
Let E₀ = expected flips from scratch, E₁ = expected flips after one head.
\`\`\`text
E₀ = 1 + ½·E₁ + ½·E₀
E₁ = 1 + ½·0  + ½·E₀
→ E₀ = 6
\`\`\`
(By comparison, expected flips until the first head is 1/p = 2: geometric.)

### 4. The two-children problem
A family has two children; **at least one is a boy**. P(both are boys)?
Equally likely outcomes: BB, BG, GB, GG. "At least one boy" leaves {BB, BG, GB}, so **P = 1/3**, not 1/2.
If instead you're told "the **older** child is a boy", only {BB, BG} remain, so 1/2. The exact wording of the condition matters, which is the whole point of the puzzle.

### 5. Monty Hall
Three doors, one car. You pick door 1; the host, who **knows** where the car is, opens another door showing a goat and offers a switch.
- Your first pick is right with probability 1/3, and that doesn't change.
- The remaining 2/3 is now concentrated on the one unopened door. **Switching wins 2/3.**
- With 100 doors and the host opening 98 goats, switching is obviously right.

The key is that the host's action is *informative* because he never opens the car door.

### 6. Sampling without replacement
A batch of 10 transactions contains 3 frauds. An auditor picks 2 at random. P(both are fraud) = (3/10)·(2/9) = **1/15 ≈ 0.067**. (With replacement it would be 0.09: the dependence matters for small populations.)

### 7. Base rates (the analytics classic)
A screening test is 95% sensitive and 90% specific; the disease prevalence is 1%. P(disease ∣ positive) = 0.0095 / (0.0095 + 0.099) ≈ **8.8%**. Most positives are false positives when the condition is rare. The same holds for fraud alerts.

### 8. Linearity of expectation
Expected rolls to see all 6 faces of a die (the coupon collector problem): 6·(1 + 1/2 + … + 1/6) = **14.7**. Each new face is a geometric wait: 6/6, 6/5, 6/4, … rolls.

> **Interview tip:** Talk while you work. If you get stuck, solve a smaller version (2 dice instead of 4, 3 doors instead of 100) or say how you'd simulate it in Python. Interviewers often accept "here's how I'd verify it" as part of a strong answer.

> **On the job:** these exact tools show up in analytics: complements for "probability at least one user in the cohort churns", base rates for fraud and screening alerts, without-replacement sampling for audits, expected-value recursions for funnels and retries.

## Format of this lesson's quiz

The mastery quiz is **timed (30 minutes)**, like a technical screen. Use scratch paper and give numeric answers in the format requested.
`,
    widgets: ['bayes-box'],
    resources: [
      yt('probability interview questions data science', 'Probability interview questions for data science'),
      khan('conditional probability', 'conditional probability and independence'),
      openIntro,
    ],
    practice: [
      {
        id: 'stats-16-p1', type: 'numeric', concept: 'complement',
        prompt: 'You roll a fair die **4 times**. What is the probability of getting **at least one 6**? Give 4 decimals.',
        answer: 0.5177, tolerance: 0.0003,
        hint: 'Complement: 1 − P(no 6 in 4 rolls).',
        explanation: '1 − (5/6)⁴ = 1 − 625/1296 ≈ 0.5177. (This is the historic de Méré problem, slightly better than even odds.)',
      },
      {
        id: 'stats-16-p2', type: 'numeric', concept: 'expected-value',
        prompt: 'You roll a fair die and are paid the face value in dollars. You may **reroll once** (you must keep the second roll). Playing optimally, what is your expected payout? Give 2 decimals.',
        answer: 4.25, tolerance: 0.01,
        hint: 'A reroll is worth 3.5 on average. Keep any first roll that beats 3.5.',
        explanation: 'Keep 4, 5, 6 (average 5, probability 1/2); otherwise reroll (expected 3.5, probability 1/2). E = 0.5 × 5 + 0.5 × 3.5 = 4.25.',
      },
      {
        id: 'stats-16-p3', type: 'mcq', concept: 'conditional-probability',
        prompt: 'A family has two children, and you learn that **at least one is a girl**. Assuming each child is independently a girl or boy with probability 1/2, what is P(both are girls)?',
        choices: ['1/2', '1/3', '1/4', '2/3'],
        answer: 1,
        explanation: 'Outcomes GG, GB, BG, BB are equally likely. The condition removes BB, leaving 3 outcomes, and GG is 1 of them: 1/3. If you were told the *older* child is a girl, the answer would be 1/2.',
      },
      {
        id: 'stats-16-p4', type: 'numeric', concept: 'monty-hall',
        prompt: 'Monty Hall with 3 doors: you pick a door, the host (who knows where the car is) opens a different door with a goat, and you **switch**. What is your probability of winning the car? Give 3 decimals.',
        answer: 0.667, tolerance: 0.001,
        explanation: 'Your original door wins with 1/3; switching wins whenever your first pick was wrong, which is 2/3 ≈ 0.667. A 100,000-game simulation gives ≈ 0.667 as well.',
      },
      {
        id: 'stats-16-p5', type: 'numeric', concept: 'expectation-recursion',
        prompt: 'What is the expected number of fair-coin flips until you see **two heads in a row** (HH)?',
        answer: 6, tolerance: 0,
        hint: 'Set up E₀ (no progress) and E₁ (just flipped H): E₀ = 1 + ½E₁ + ½E₀, E₁ = 1 + ½·0 + ½E₀.',
        explanation: 'From the second equation E₁ = 1 + E₀/2. Substitute: E₀ = 1 + ½(1 + E₀/2) + ½E₀ → E₀/4 = 1.5 → E₀ = 6.',
      },
    ],
    quiz: [
      {
        id: 'stats-16-q1', type: 'numeric', concept: 'without-replacement',
        prompt: 'A batch of **10** transactions contains **3** frauds. An auditor samples **2** at random **without replacement**. What is P(both are fraud)? Give 4 decimals.',
        answer: 0.0667, tolerance: 0.0003,
        explanation: '(3/10) × (2/9) = 6/90 = 1/15 ≈ 0.0667. Equivalently C(3,2)/C(10,2) = 3/45.',
      },
      {
        id: 'stats-16-q2', type: 'numeric', concept: 'bayes',
        prompt: 'A screening test has **95% sensitivity** and **90% specificity**. Disease prevalence is **1%**. A patient tests positive. What is P(disease ∣ positive)? Give 3 decimals.',
        answer: 0.088, tolerance: 0.001,
        hint: 'Out of 10,000 people: 100 sick (95 test positive), 9,900 healthy (990 test positive).',
        explanation: '95 / (95 + 990) ≈ 0.088. With a rare condition, most positives are false positives. The same logic explains why most fraud alerts are false alarms.',
      },
      {
        id: 'stats-16-q3', type: 'numeric', concept: 'linearity-of-expectation',
        prompt: 'On average, how many rolls of a fair die does it take to see **all six faces** at least once? Give 1 decimal.',
        answer: 14.7, tolerance: 0.05,
        explanation: 'Coupon collector: after k distinct faces, the next new face takes a geometric wait with p = (6−k)/6, mean 6/(6−k). Sum: 6/6 + 6/5 + 6/4 + 6/3 + 6/2 + 6/1 = 14.7.',
      },
      {
        id: 'stats-16-q4', type: 'mcq', concept: 'monty-hall',
        prompt: 'Variant: the host does **not** know where the car is and opens one of the other two doors **at random**; it happens to show a goat. Now what is P(win) if you switch?',
        choices: ['2/3', '1/2', '1/3', '3/4'],
        answer: 1,
        explanation: 'When the host could have revealed the car, seeing a goat is evidence that rules out some scenarios equally. Condition on "goat revealed": your door has the car in 1/3 of cases, and in those the host always shows a goat (weight 1/3). The other door has it in 2/3 of cases, but the host shows a goat only half the time (weight 1/3). Equal weights, so 1/2. The host\'s knowledge is what made switching better in the classic version.',
      },
      {
        id: 'stats-16-q5', type: 'numeric', concept: 'complement',
        prompt: 'Birthday problem: in a group of **23** people (365 equally likely birthdays, ignore leap years), what is the probability that **at least two share a birthday**? Give 3 decimals.',
        answer: 0.507, tolerance: 0.001,
        explanation: '1 − (365/365)(364/365)…(343/365) ≈ 1 − 0.493 = 0.507. There are C(23,2) = 253 pairs, which is why it is so high. In analytics: with many users and many IDs, "unlikely" coincidences (hash collisions, duplicate-looking records) are common.',
      },
      {
        id: 'stats-16-q6', type: 'numeric', concept: 'poisson',
        prompt: 'Analytics flavor: a landing page gets signups as a Poisson process averaging **4 per hour**. What is the probability of **no signups in a 30-minute window**? Give 4 decimals.',
        answer: 0.1353, tolerance: 0.0003,
        explanation: 'Rescale: λ = 4 × 0.5 = 2 per 30 min. P(0) = e^(−2) ≈ 0.1353. So a quiet half hour happens about 13.5% of the time: an alert on "30 minutes with no signups" would fire several times a day without anything being broken.',
      },
      {
        id: 'stats-16-q7', type: 'numeric', concept: 'binomial',
        prompt: 'You flip a fair coin **5** times. What is the probability of **exactly 2 heads**? Give 4 decimals.',
        answer: 0.3125, tolerance: 0.0003,
        explanation: 'C(5,2)/2⁵ = 10/32 = 0.3125. Excel: `=BINOM.DIST(2,5,0.5,FALSE)`.',
      },
      {
        id: 'stats-16-q8', type: 'numeric', concept: 'expected-value',
        prompt: 'You roll **two** fair dice and are paid the **maximum** of the two faces. What is the expected payout? Give 3 decimals.',
        answer: 4.472, tolerance: 0.001,
        hint: 'P(max ≤ k) = (k/6)², so P(max = k) = (k² − (k−1)²)/36 = (2k − 1)/36.',
        explanation: 'E = Σ k·(2k − 1)/36 = (1 + 6 + 15 + 28 + 45 + 66)/36 = 161/36 ≈ 4.472. The cdf trick (P(max ≤ k) = P(both ≤ k)) is the standard way to handle maxima and minima.',
      },
    ],
    takeaways: [
      'Use a routine: define the variable, identify the structure, pick a tool (complement, counting, conditioning, linearity, recursion), sanity-check.',
      '"At least one" → complement. "Until…" → geometric or first-step recursion. "Given that…" → shrink the sample space or use Bayes.',
      'Wording matters: "at least one is a boy" vs "the older is a boy"; a host who knows vs one who doesn\'t.',
      'Base rates dominate when events are rare: most positive screens and fraud alerts are false positives.',
    ],
    tips: ['Practice explaining each answer out loud in under two minutes. If you can, verify one answer per session with a quick simulation in Python or Excel (RAND()).'],
    reflection: 'Pick one puzzle from this lesson (Monty Hall, two children or the HH recursion) and explain the solution as you would to an interviewer, including how you\'d sanity-check it.',
  },
];
