import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const khan = (q: string, title: string) => ({ title: `Khan Academy: ${title}`, url: `https://www.khanacademy.org/search?page_search_query=${encodeURIComponent(q)}`, kind: 'practice' as const });
const openIntro = (note: string) => ({ title: 'OpenIntro Statistics (free textbook)', url: 'https://www.openintro.org/book/os/', kind: 'reading' as const, note });
const seeingTheory = (note: string) => ({ title: 'Seeing Theory (interactive visual stats)', url: 'https://seeing-theory.brown.edu/', kind: 'practice' as const, note });

// Reusable SQL snippets (sample variance in SQLite: no STDEV function)
const LOS_STATS = `SELECT COUNT(*) AS n, AVG(length_of_stay) AS mean_los,
       sqrt((SUM(length_of_stay*length_of_stay) - COUNT(*)*AVG(length_of_stay)*AVG(length_of_stay)) / (COUNT(*) - 1)) AS sd_los
FROM encounters WHERE encounter_type = 'Inpatient'`;

export const statsInferenceLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'stats-17',
    title: 'Sampling, bias and sampling distributions',
    minutes: 50,
    downloads: ['encounters'],
    widgets: ['clt-simulator'],
    objectives: [
      'Distinguish a population from a sample, and a parameter (μ, p) from a statistic (x̄, p̂)',
      'Describe simple random, stratified, cluster and systematic sampling and when each is used',
      'Recognize selection, survivorship and non-response bias in healthcare, finance and product data',
      'Explain the sampling distribution of the mean and compute its standard error σ/√n',
    ],
    body: `
## Why inference exists

Everything so far described the data **you have**. Inference is about the data **you don't have**: you look at a sample and make a statement about a larger population, *with an honest measure of uncertainty*.

| | Population | Sample |
|---|---|---|
| What it is | everyone/everything you care about | the part you actually observed |
| Summary numbers are called | **parameters** | **statistics** |
| Mean | μ (mu) | x̄ (x-bar) |
| Standard deviation | σ (sigma) | s |
| Proportion | p | p̂ (p-hat) |

Parameters are fixed but unknown. Statistics are known but **vary from sample to sample**. Inference is the bridge.

### Treating our tables as a sample

Our \`encounters\` table holds every visit in 2024–2025 at one (fictional) health system. Is that a population or a sample? **It depends on the question.**

- "What did we bill in 2025?" → the table *is* the population. Just compute it; no confidence interval needed.
- "What will a typical inpatient stay look like next year?" or "Do Medicaid patients get readmitted more often *in general*?" → the table is a **sample** of an ongoing process. Now uncertainty matters.

Most analyst questions are the second kind, even when the data feels "complete".

## Sampling methods

| Method | How | Example | Watch out for |
|---|---|---|---|
| **Simple random** | every unit has an equal chance | randomly pick 300 of 3,000 encounters for a chart audit | small groups may be barely represented |
| **Stratified** | split into groups (strata), randomly sample *within each* | sample each encounter_type in proportion (or oversample the rare Inpatient group) | need the strata known in advance; reweight if you oversample |
| **Cluster** | randomly pick whole groups, then take everyone in them | randomly pick 5 clinics, survey all their patients | units in a cluster are similar, so you get less information per unit |
| **Systematic** | every k-th unit from a list | every 10th encounter_id | hidden patterns in the list order (e.g. every 7th row is a Sunday) |
| **Convenience** | whoever is easy to reach | patients who answer the portal survey | almost always biased; avoid for inference |

> **On the job:** chart audits in hospitals, transaction reviews in bank compliance teams and user-research recruiting in product teams all start with "how do we pick the sample?". Stratifying by risk level (or transaction size, or plan) is the standard answer.

## Bias: when the sample isn't like the population

A bigger sample shrinks **random error**. It does **nothing** for **bias** (systematic error). 10 million biased rows give you a very precise wrong answer.

| Bias | What happens | Healthcare | Finance | Product |
|---|---|---|---|---|
| **Selection bias** | the way units enter the sample is related to the outcome | studying outcomes only for patients who came back for follow-up (the sickest or most engaged) | modeling default risk only on *approved* applicants | surveying only users who opened the email |
| **Survivorship bias** | you only see the ones that "survived" a filter | evaluating a treatment only among patients alive at 1 year | "funds in our database beat the market" (dead funds were removed) | "our paying users are highly engaged, so engagement drives upgrades" |
| **Non-response bias** | people who don't respond differ from those who do | satisfaction surveys answered mostly by very happy or very angry patients | customers who never return the KYC update form | NPS answered by power users |
| **Measurement bias** | the measuring tool is systematically off | blood pressure taken right after a stressful wait | self-reported income | events not logged on one app version |

Practice question p1 below shows survivorship bias in our product data: users with a paid plan average far more sessions than users overall. That's partly because engaged users upgrade (selection), not proof that upgrading *causes* engagement.

> **Interview tip:** a classic prompt is "Our survey says 90% of users love the new feature. Do you believe it?" A strong answer asks **who was surveyed, who responded, and who was never asked** (churned users can't answer an in-app survey).

## The sampling distribution

Imagine drawing a sample of n encounters, computing x̄, putting the sample back, and repeating thousands of times. The histogram of all those x̄ values is the **sampling distribution of the mean**. Three facts drive everything in this module:

\`\`\`text
1. Center:  the mean of all the x̄ values equals μ        (x̄ is unbiased)
2. Spread:  SD of the x̄ values = σ / √n                   (the standard error, SE)
3. Shape:   approximately normal for large n, even if the data are skewed   (Central Limit Theorem)
\`\`\`

The **standard error (SE)** is the standard deviation *of a statistic*, not of the data. Since you don't know σ, you plug in the sample SD:

\`\`\`text
SE(x̄) = s / √n          SE(p̂) = √( p̂(1 − p̂) / n )
\`\`\`

Note the √n: to **halve** the SE you need **4×** the data. That square root is why sample-size decisions are expensive.

**Worked example (our data).** \`total_charge\` across all 3,000 encounters has sample SD ≈ $7,875. If you only audited a random 100, the SE of the mean would be about 7,875 / √100 ≈ $788. With all 3,000, it's about 7,875 / √3000 ≈ $144.

### Try the widget

Use the **CLT simulator** below. Pick **"Real: encounter total_charge"** (very right-skewed). Set n = 2 and draw 1,000 samples: the histogram of means is still skewed. Move to n = 30, then n = 100: it becomes bell-shaped and narrower. Compare **"Observed SD of the means"** to **"Theory: SE = σ/√n"**: they agree.

## Common mistakes
- Confusing **SD** (spread of individual values) with **SE** (uncertainty of an average). A report saying "average stay 5.0 ± 2.5 days" is ambiguous; say which one.
- Believing a big sample fixes bias. It fixes noise only.
- Generalizing from one hospital, one city or one acquisition channel to "patients" or "users" in general.
`,
    resources: [
      yt('statquest sampling distribution standard error', 'Sampling distributions and standard error'),
      khan('sampling methods bias', 'Sampling methods and bias'),
      openIntro('Chapter 1 (sampling principles and bias) and Chapter 5 (point estimates and sampling variability).'),
    ],
    practice: [
      {
        id: 'stats-17-p1', type: 'sql', concept: 'survivorship-bias',
        prompt: 'Compare engagement for **all users** vs **only users on a paid plan** (`current_plan` is not `\'Free\'`). For each user count their `session_start` events (users with none count as 0). Return one row with `all_users_avg_sessions` and `paid_users_avg_sessions`, both rounded to 2 decimals.',
        starter: 'WITH s AS (\n  SELECT u.user_id, u.current_plan, COUNT(e.event_id) AS k\n  FROM users u\n  LEFT JOIN events e ON ...\n  GROUP BY u.user_id\n)\nSELECT ...',
        solution: `WITH s AS (
  SELECT u.user_id, u.current_plan, COUNT(e.event_id) AS k
  FROM users u
  LEFT JOIN events e ON e.user_id = u.user_id AND e.event_name = 'session_start'
  GROUP BY u.user_id
)
SELECT ROUND(AVG(k), 2) AS all_users_avg_sessions,
       ROUND(AVG(CASE WHEN current_plan <> 'Free' THEN k END), 2) AS paid_users_avg_sessions
FROM s`,
        hint: 'Put the event_name filter in the ON clause (not WHERE) so users with zero sessions survive the LEFT JOIN. COUNT(e.event_id) counts 0 for them.',
        explanation: 'Paid users average roughly 11.9 sessions vs about 6.9 for everyone. If you only studied paying customers you would badly overestimate typical engagement, and you could not conclude that upgrading *causes* engagement: in our data only users with 3+ sessions could upgrade at all. Filtering on an outcome-related condition is selection/survivorship bias.',
      },
      {
        id: 'stats-17-p2', type: 'sql', concept: 'stratified-sampling',
        prompt: 'You will audit **300** encounters using **proportional stratified sampling** by `encounter_type`. Return `encounter_type`, `n` (encounters of that type) and `allocated` (300 × n / total, rounded to 0 decimals).',
        solution: `SELECT encounter_type, COUNT(*) AS n,
       ROUND(300.0 * COUNT(*) / (SELECT COUNT(*) FROM encounters), 0) AS allocated
FROM encounters
GROUP BY encounter_type`,
        hint: 'Use a scalar subquery for the total. Multiply by 300.0 (not 300) so the division is not integer division.',
        explanation: 'Outpatient gets about 166 audits, Emergency 54, Telehealth 44, Inpatient 36. Proportional allocation guarantees every type appears in the sample in its true share. If inpatient stays are what you care about most, you might **oversample** them (say 100) and then reweight when estimating totals.',
      },
      {
        id: 'stats-17-p3', type: 'computed', concept: 'standard-error',
        prompt: 'Open **encounters.csv**. Compute the **standard error of the mean `total_charge`** (column H) for all 3,000 encounters: sample SD divided by the square root of n. Round to 2 decimals.',
        query: `SELECT ROUND(sqrt((SUM(total_charge*total_charge) - COUNT(*)*AVG(total_charge)*AVG(total_charge)) / (COUNT(*) - 1)) / sqrt(COUNT(*)), 2) FROM encounters`,
        tolerance: 0.01,
        hint: '=STDEV.S(H2:H3001)/SQRT(COUNT(H2:H3001))',
        explanation: '`=STDEV.S(H2:H3001)/SQRT(COUNT(H2:H3001))` ≈ $143.78. Individual charges vary by thousands (SD ≈ $7,875), but the **average** of 3,000 charges is pinned down to within about ±$144 per standard error. SD describes the data; SE describes the estimate.',
      },
      {
        id: 'stats-17-p4', type: 'numeric', concept: 'standard-error',
        prompt: 'A population of claim amounts has σ = $4,800. You take a simple random sample of **n = 64** claims. What is the **standard error** of the sample mean, in dollars?',
        answer: 600, tolerance: 0.5,
        explanation: 'SE = σ/√n = 4,800 / √64 = 4,800 / 8 = **$600**.',
      },
      {
        id: 'stats-17-p5', type: 'sql', concept: 'systematic-sampling',
        prompt: 'Draw a **systematic sample**: every encounter whose `encounter_id` is a multiple of 10. Return `sample_n`, `sample_mean` (mean `total_charge` in the sample) and `population_mean` (mean `total_charge` over all encounters), means rounded to 2 decimals.',
        solution: `SELECT COUNT(*) AS sample_n,
       ROUND(AVG(total_charge), 2) AS sample_mean,
       (SELECT ROUND(AVG(total_charge), 2) FROM encounters) AS population_mean
FROM encounters
WHERE encounter_id % 10 = 0`,
        hint: 'Use the modulo operator: encounter_id % 10 = 0. Get the population mean with a scalar subquery.',
        explanation: 'The 300-row sample mean (about $5,285) is within about $150 of the full-table mean (about $5,135). That gap is ordinary **sampling error**: with SE = 7,875/√300 ≈ $455, a gap of $150 is well under one SE. A different sample would land somewhere else.',
      },
    ],
    quiz: [
      {
        id: 'stats-17-q1', type: 'mcq', concept: 'sampling-methods',
        prompt: 'A health system randomly selects **6 of its 40 clinics** and surveys **every patient** seen at those 6 clinics in March. What sampling design is this?',
        choices: ['Simple random sampling', 'Stratified sampling', 'Cluster sampling', 'Systematic sampling'],
        answer: 2,
        explanation: 'Randomly choosing whole groups and taking everyone inside them is **cluster** sampling. Stratified would sample *some* patients from *every* clinic. Simple random would pick patients directly. Systematic would take every k-th patient from a list.',
      },
      {
        id: 'stats-17-q2', type: 'mcq', concept: 'survivorship-bias',
        prompt: 'A product team concludes "users who enable notifications retain better" by looking only at **users still active after 90 days**. What is the main problem?',
        choices: ['The sample is too small', 'Survivorship bias: churned users were filtered out before the comparison', 'Non-response bias from a survey', 'Nothing; 90 days is a standard retention window'],
        answer: 1,
        explanation: 'Restricting to users who survived 90 days removes exactly the people whose behavior you need to compare. Size is not the issue and there was no survey. The fix: start from **all users at signup** and follow them forward (a cohort).',
      },
      {
        id: 'stats-17-q3', type: 'multi', concept: 'bias',
        prompt: 'Which of these will **reduce bias** (not just random error)? Select all that apply.',
        choices: [
          'Increasing the sample from 500 to 50,000 using the same recruiting method',
          'Sending survey reminders and follow-up calls to non-responders',
          'Sampling randomly from the full customer list instead of from customers who visited a branch',
          'Stratifying by segment and reweighting to the true segment mix',
        ],
        answers: [1, 2, 3],
        explanation: 'More data from the same biased process only makes the wrong answer more precise. Chasing non-responders reduces **non-response bias**; a random frame removes **selection bias**; reweighting strata to the true mix corrects an unrepresentative composition.',
      },
      {
        id: 'stats-17-q4', type: 'mcq', concept: 'standard-error',
        prompt: 'Your current sample of 400 gives a standard error of $50 for mean claim cost. Roughly how many observations do you need to get the SE down to **$25**?',
        choices: ['800', '1,200', '1,600', '40,000'],
        answer: 2,
        explanation: 'SE ∝ 1/√n. Halving the SE requires 4× the sample: 4 × 400 = **1,600**. Doubling n only cuts SE by a factor of √2 (to about $35).',
      },
      {
        id: 'stats-17-q5', type: 'mcq', concept: 'sampling-distribution',
        prompt: 'What is the **sampling distribution** of the mean?',
        choices: [
          'The histogram of the values in your sample',
          'The distribution of the population values',
          'The distribution of the sample mean across all possible samples of size n',
          'A normal distribution fitted to the sample',
        ],
        answer: 2,
        explanation: 'It is the distribution of a **statistic** (x̄) over repeated sampling. Its SD is the standard error. The sample histogram describes individual data points, not the uncertainty of x̄; and the sampling distribution is only *approximately* normal (for large n).',
      },
      {
        id: 'stats-17-q6', type: 'sql', concept: 'non-response-bias',
        prompt: 'About 5% of claims are still pending (`paid_amount` IS NULL). Check whether "analyze only settled claims" changes the picture: return `all_mean_charge` (mean `total_charge` of all encounters) and `settled_mean_charge` (mean `total_charge` where `paid_amount` is not NULL), both rounded to 2 decimals.',
        solution: `SELECT ROUND(AVG(total_charge), 2) AS all_mean_charge,
       ROUND(AVG(CASE WHEN paid_amount IS NOT NULL THEN total_charge END), 2) AS settled_mean_charge
FROM encounters`,
        hint: 'AVG ignores NULLs, so AVG(CASE WHEN … THEN total_charge END) averages only the settled rows.',
        explanation: 'In our data the two means differ by only about $12, so dropping pending claims barely matters here. That is the right habit: **check** whether missing rows differ before ignoring them. In real billing data, pending claims are often the large, complex ones, and dropping them would bias averages down.',
      },
      {
        id: 'stats-17-q7', type: 'mcq', concept: 'population-vs-sample',
        prompt: 'Your manager asks: "What was our **total** billed amount in 2025?" You have every 2025 encounter. Do you need a confidence interval?',
        choices: [
          'Yes, every number should have a confidence interval',
          'No: you have the whole population for that question, so the total is known exactly (barring data errors)',
          'Yes, because 2025 is a sample of all years',
          'No, because totals cannot have confidence intervals',
        ],
        answer: 1,
        explanation: 'For a descriptive question about a fully observed period, the table is the population. Inference becomes necessary when you generalize beyond it (next year, other hospitals, "in general"). Totals *can* have CIs when estimated from a sample.',
      },
    ],
    takeaways: [
      'Parameters (μ, σ, p) describe the population; statistics (x̄, s, p̂) describe the sample and vary from sample to sample.',
      'Bigger samples reduce random error, never bias. Always ask who could not have ended up in your data.',
      'The standard error σ/√n measures how much a statistic varies across samples; halving it needs 4× the data.',
      'By the CLT, sample means are approximately normal for large n, even for skewed data like charges.',
    ],
    tips: [
      'Before any analysis, write one sentence: "This table is a sample of ____." If you can\'t fill the blank, you are probably answering a descriptive question.',
      'When a stakeholder quotes a survey, ask for the response rate and how respondents were recruited before looking at the results.',
    ],
    reflection: 'Explain to a product manager why "paying users have 12 sessions on average" does not mean upgrading users will become more engaged, using the words selection bias and population.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-18',
    title: 'Confidence intervals for means and proportions',
    minutes: 55,
    downloads: ['encounters'],
    widgets: ['ci-coverage'],
    objectives: [
      'Build a t-interval for a mean and a normal-approximation interval for a proportion',
      'Compute a margin of error by hand, in SQL and with Excel\'s CONFIDENCE.T',
      'Predict how the sample size and the confidence level change the width of an interval',
      'Interpret a confidence interval correctly and spot the common wrong interpretations',
    ],
    body: `
## The idea

A point estimate (x̄ = 4.98 days) is almost certainly not exactly right. A **confidence interval (CI)** gives a range of plausible values for the parameter:

\`\`\`text
estimate ± (critical value) × (standard error)
          └───────── margin of error ─────────┘
\`\`\`

Because x̄ is approximately normal around μ with SD = SE, x̄ falls within about 2 SEs of μ in ~95% of samples. Flip it around: in ~95% of samples, the interval x̄ ± 2·SE **contains μ**.

## CI for a mean (t-interval)

You don't know σ, so you use s, which adds uncertainty. The **t distribution** (fatter tails than the normal) accounts for that:

\`\`\`text
x̄ ± t* × s / √n          t* = T.INV.2T(α, n − 1)       (α = 0.05 for 95%)
\`\`\`

| df (n − 1) | t* for 95% |
|---|---|
| 5 | 2.571 |
| 15 | 2.131 |
| 35 | 2.030 |
| 100 | 1.984 |
| ∞ (normal) | 1.960 |

Conditions: a random (or representative) sample, independent observations, and either roughly normal data or a large enough n (≈30+, more if heavily skewed) for the CLT.

### Worked example: mean inpatient length of stay

\`\`\`sql
SELECT COUNT(*) AS n, AVG(length_of_stay) AS mean_los,
       sqrt((SUM(length_of_stay*length_of_stay)
             - COUNT(*)*AVG(length_of_stay)*AVG(length_of_stay)) / (COUNT(*) - 1)) AS sd_los
FROM encounters WHERE encounter_type = 'Inpatient';
-- n = 364, mean ≈ 4.984, s ≈ 2.515
\`\`\`

\`\`\`text
SE   = 2.515 / √364 ≈ 0.1318
t*   = T.INV.2T(0.05, 363) ≈ 1.9665
MoE  = 1.9665 × 0.1318 ≈ 0.259
95% CI ≈ 4.984 ± 0.259 = (4.72, 5.24) days
\`\`\`

**In Excel** (encounters.csv; E = encounter_type, J = length_of_stay):

\`\`\`text
=AVERAGE(FILTER(J2:J3001, E2:E3001="Inpatient"))
=CONFIDENCE.T(0.05, STDEV.S(FILTER(J2:J3001, E2:E3001="Inpatient")), COUNTIF(E2:E3001,"Inpatient"))
\`\`\`

\`CONFIDENCE.T(alpha, sd, n)\` returns the **margin of error** (half-width), not the interval. Add and subtract it yourself. (\`CONFIDENCE.NORM\` uses z instead of t; with n = 364 the difference is tiny, with n = 10 it matters.)

## CI for a proportion

\`\`\`text
p̂ ± z* × √( p̂(1 − p̂) / n )        z* = 1.96 for 95%, 1.645 for 90%, 2.576 for 99%
\`\`\`

Condition for the normal approximation: at least ~10 successes and ~10 failures (n·p̂ ≥ 10 and n·(1 − p̂) ≥ 10). For rare events (fraud at ~1%, small samples) use an exact or Wilson interval instead; Python's \`statsmodels\` does this in one line later in the program.

**Worked example: 30-day readmission rate.** 62 of 364 inpatient stays were readmitted: p̂ = 0.1703.

\`\`\`text
SE = √(0.1703 × 0.8297 / 364) ≈ 0.0197
95% CI ≈ 0.1703 ± 1.96 × 0.0197 = (0.132, 0.209)  →  13.2% to 20.9%
\`\`\`

> **On the job:** hospital quality teams compare readmission rates to benchmarks. A rate of 17.0% with a CI of 13–21% cannot be called "worse than a 15% benchmark": 15% is inside the plausible range. Payers and CMS use intervals like this before penalizing hospitals.

## What changes the width

| Change | Effect on width | Why |
|---|---|---|
| n × 4 | width ÷ 2 | SE ∝ 1/√n |
| 95% → 99% confidence | wider (t* 1.96 → 2.58) | to be right more often, cast a wider net |
| 95% → 90% | narrower | less confidence |
| more variable data (bigger s) | wider | noisier estimate |

**Sample size planning** turns the margin formula around:

\`\`\`text
mean:        n = (z* × σ / E)²
proportion:  n = z*² × p(1 − p) / E²      (use p = 0.5 if unknown: the worst case)
\`\`\`

A survey with a ±3-point margin at 95%: n = 1.96² × 0.25 / 0.03² ≈ 1,067.1 → **1,068** (always round **up**).

## Interpreting a CI correctly

**Correct:** "We are 95% confident that the mean inpatient stay is between 4.72 and 5.24 days." The 95% describes the **method**: if we repeated the sampling many times, about 95% of the intervals built this way would contain the true mean.

**Wrong** (and asked in interviews):
- ❌ "There is a 95% probability μ is in (4.72, 5.24)." In the classical view μ is fixed; this particular interval either contains it or not. (A Bayesian *credible* interval does allow that statement.)
- ❌ "95% of patients stay between 4.72 and 5.24 days." The CI is about the **mean**, not individuals. Individual stays range from 1 to 9 days.
- ❌ "If we repeat the study, 95% of new sample means will fall in this interval."
- ❌ "The true mean is probably near the center." Every value in the interval is plausible; the center is not special.

### Try the widget

The **CI coverage** simulator below draws samples from a population with a known mean (μ = 50) and builds an interval from each. Red intervals miss μ. Keep 95% and click to build more: the running coverage settles near 95%. Then set n = 5 vs n = 100 and compare widths, and switch to 80% to see more misses. That is the "95% of intervals" interpretation made visible.

> **Interview tip:** "Explain a confidence interval to a non-technical stakeholder" is common. Try: "Our best estimate is 5.0 days. Given how much stays vary and how many we looked at, the true average is very likely between 4.7 and 5.2. If we needed a tighter range, we'd need more data."
`,
    resources: [
      yt('statquest confidence intervals', 'Confidence intervals, clearly explained'),
      khan('confidence intervals', 'Confidence intervals (lessons and exercises)'),
      seeingTheory('Chapter "Frequentist Inference" has an interactive confidence-interval demo.'),
    ],
    practice: [
      {
        id: 'stats-18-p1', type: 'sql', concept: 'standard-error',
        prompt: 'For **Inpatient** encounters, return `n`, `mean_los`, `sd_los` (sample SD, n − 1) and `se_los` (sd / √n) of `length_of_stay`. Round the last three to 4 decimals.',
        starter: LOS_STATS,
        solution: `WITH s AS (${LOS_STATS})
SELECT n, ROUND(mean_los, 4) AS mean_los, ROUND(sd_los, 4) AS sd_los, ROUND(sd_los / sqrt(n), 4) AS se_los FROM s`,
        hint: 'The starter computes n, the mean and the sample SD. Wrap it in a CTE and add sd_los / sqrt(n).',
        explanation: 'n = 364, mean ≈ 4.9835, s ≈ 2.5149, SE ≈ 0.1318. The SE is about 1/19 of the SD because √364 ≈ 19.',
      },
      {
        id: 'stats-18-p2', type: 'sql', concept: 'ci-mean',
        prompt: 'Build the **95% t-interval** for mean inpatient `length_of_stay`, using t* = **1.9665** (that is T.INV.2T(0.05, 363)). Return `lower` and `upper`, rounded to 2 decimals.',
        starter: LOS_STATS,
        solution: `WITH s AS (${LOS_STATS})
SELECT ROUND(mean_los - 1.9665 * sd_los / sqrt(n), 2) AS lower,
       ROUND(mean_los + 1.9665 * sd_los / sqrt(n), 2) AS upper
FROM s`,
        hint: 'lower = mean − t*·sd/√n, upper = mean + t*·sd/√n.',
        explanation: 'About **(4.72, 5.24) days**. Interpretation: we are 95% confident the *average* inpatient stay (for the process that generated these stays) is between 4.72 and 5.24 days. It does not say 95% of patients stay that long.',
      },
      {
        id: 'stats-18-p3', type: 'computed', concept: 'confidence-t',
        prompt: 'In **encounters.csv**, use `CONFIDENCE.T` to get the **95% margin of error** for the mean `length_of_stay` of **Inpatient** encounters (E = encounter_type, J = length_of_stay). Round to 3 decimals.',
        query: `SELECT ROUND(1.9665205686487608 * sqrt((SUM(length_of_stay*length_of_stay) - COUNT(*)*AVG(length_of_stay)*AVG(length_of_stay)) / (COUNT(*) - 1)) / sqrt(COUNT(*)), 3) FROM encounters WHERE encounter_type = 'Inpatient'`,
        tolerance: 0.001,
        hint: '=CONFIDENCE.T(0.05, STDEV.S(FILTER(J2:J3001,E2:E3001="Inpatient")), COUNTIF(E2:E3001,"Inpatient"))',
        explanation: '`=CONFIDENCE.T(0.05, STDEV.S(FILTER(J2:J3001,E2:E3001="Inpatient")), COUNTIF(E2:E3001,"Inpatient"))` ≈ **0.259**. CONFIDENCE.T returns the half-width, so the interval is AVERAGE ± 0.259. Its first argument is α (0.05), not the confidence level (0.95), a frequent slip.',
      },
      {
        id: 'stats-18-p4', type: 'sql', concept: 'ci-proportion',
        prompt: 'Build a **95% CI for the 30-day readmission rate** of Inpatient encounters using the normal approximation (z* = 1.96). Return `rate_pct`, `lower_pct`, `upper_pct` as **percentages** rounded to 2 decimals.',
        solution: `WITH s AS (
  SELECT AVG(readmitted_30d) AS p, COUNT(*) AS n
  FROM encounters WHERE encounter_type = 'Inpatient'
)
SELECT ROUND(100 * p, 2) AS rate_pct,
       ROUND(100 * (p - 1.96 * sqrt(p * (1 - p) / n)), 2) AS lower_pct,
       ROUND(100 * (p + 1.96 * sqrt(p * (1 - p) / n)), 2) AS upper_pct
FROM s`,
        hint: 'AVG of a 0/1 column is the proportion. SE = sqrt(p*(1-p)/n).',
        explanation: 'About **17.03% (13.17% to 20.89%)**. Check the condition: 62 readmissions and 302 non-readmissions, both ≥ 10, so the normal approximation is fine. A 15% benchmark sits inside the interval, so the data do not show this hospital is worse than benchmark.',
      },
      {
        id: 'stats-18-p5', type: 'numeric', concept: 'sample-size',
        prompt: 'A patient-experience survey must estimate the share of satisfied patients within **±3 percentage points** at 95% confidence (z* = 1.96). With no prior estimate (use p = 0.5), what is the **minimum sample size**? (Round up to a whole number.)',
        answer: 1068, tolerance: 0,
        hint: 'n = z*² × p(1 − p) / E², with E = 0.03.',
        explanation: 'n = 1.96² × 0.25 / 0.03² = 3.8416 × 0.25 / 0.0009 ≈ 1,067.1 → round **up** to **1,068**. p = 0.5 maximizes p(1 − p), so this n works whatever the true rate is. It is also the number of **responses** needed, so with a 20% response rate you would invite ~5,340 patients.',
      },
    ],
    quiz: [
      {
        id: 'stats-18-q1', type: 'mcq', concept: 'ci-interpretation',
        prompt: 'A 95% CI for mean monthly spend per customer is ($212, $248). Which statement is correct?',
        choices: [
          'There is a 95% probability that the true mean is between $212 and $248',
          '95% of customers spend between $212 and $248 per month',
          'If we repeated the sampling many times, about 95% of intervals built this way would contain the true mean',
          'A new sample mean will fall in ($212, $248) with 95% probability',
        ],
        answer: 2,
        explanation: 'The 95% is a property of the **procedure** across repeated samples. (A) treats the fixed parameter as random (a Bayesian credible-interval statement). (B) confuses the mean with individual customers. (D) is about future sample means, which vary around μ, not around this x̄.',
      },
      {
        id: 'stats-18-q2', type: 'multi', concept: 'ci-width',
        prompt: 'Which changes make a confidence interval for a mean **narrower**? Select all that apply.',
        choices: ['Increasing the sample size', 'Going from 95% to 99% confidence', 'Going from 95% to 90% confidence', 'A population with a smaller standard deviation', 'Switching from a z* to a t* critical value at small n'],
        answers: [0, 2, 3],
        explanation: 'Larger n shrinks SE; lower confidence uses a smaller critical value; less variable data means a smaller s. 99% confidence needs a *larger* critical value (wider). At small n, t* > z*, so a t-interval is *wider* (correctly so, because s itself is uncertain).',
      },
      {
        id: 'stats-18-q3', type: 'numeric', concept: 'ci-mean',
        prompt: 'A sample of **n = 36** telehealth visits have a mean wait of 120 seconds before the clinician joins, with s = 30 seconds. Using t* = 2.030 (df = 35), what is the **upper bound** of the 95% CI? Round to 2 decimals.',
        answer: 130.15, tolerance: 0.01,
        explanation: 'SE = 30/√36 = 5. Margin = 2.030 × 5 = 10.15. Upper bound = 120 + 10.15 = **130.15** seconds (interval ≈ 109.85 to 130.15).',
      },
      {
        id: 'stats-18-q4', type: 'computed', concept: 'confidence-t',
        prompt: 'In **encounters.csv**, compute the **upper bound of the 95% CI** for the mean `total_charge` (column H) of **Emergency** encounters: AVERAGE + CONFIDENCE.T(0.05, STDEV.S, n). Round to 2 decimals.',
        query: `SELECT ROUND(AVG(total_charge) + 1.964342310383318 * sqrt((SUM(total_charge*total_charge) - COUNT(*)*AVG(total_charge)*AVG(total_charge)) / (COUNT(*) - 1)) / sqrt(COUNT(*)), 2) FROM encounters WHERE encounter_type = 'Emergency'`,
        tolerance: 0.05,
        hint: 'Use FILTER(H2:H3001, E2:E3001="Emergency") inside AVERAGE and STDEV.S, and COUNTIF for n.',
        explanation: 'Mean ≈ $6,228.83, margin ≈ $622.20 (n = 544), so upper ≈ **$6,851.04**. The margin is about 10% of the mean because ER charges are very spread out (s ≈ $7,388).',
      },
      {
        id: 'stats-18-q5', type: 'mcq', concept: 'ci-proportion',
        prompt: 'You want a 95% CI for the **fraud rate** in a sample of 300 transactions that contains **3 fraud cases**. What is the main concern with p̂ ± 1.96·√(p̂(1−p̂)/n)?',
        choices: [
          'Nothing; n = 300 is large',
          'Only 3 successes (< 10): the normal approximation is poor and the lower bound will even go below 0',
          'Fraud data are never independent',
          'You must use the t distribution for proportions',
        ],
        answer: 1,
        explanation: 'The success/failure condition needs ~10 of each. With p̂ = 0.01, the interval is 0.01 ± 0.011, giving a negative lower bound, which is impossible. Use a Wilson or exact (Clopper–Pearson) interval, or collect more data. t is for means, not proportions.',
      },
      {
        id: 'stats-18-q6', type: 'numeric', concept: 'ci-width',
        prompt: 'With n = 364 the 95% margin of error for mean length of stay is about **0.26 days**. Approximately what will it be with **n = 1,456** (4×), assuming s stays the same? Round to 2 decimals.',
        answer: 0.13, tolerance: 0.006,
        explanation: 'Margin ∝ 1/√n. 4× the data → √4 = 2 → half the margin: 0.26 / 2 ≈ **0.13 days**.',
      },
      {
        id: 'stats-18-q7', type: 'sql', concept: 'ci-mean',
        prompt: 'For **each `encounter_type`**, return `encounter_type`, `n`, `mean_charge`, `lower` and `upper`: a 95% CI for mean `total_charge` using **1.96** as the critical value (all groups have n > 300). Round money columns to 2 decimals.',
        solution: `WITH s AS (
  SELECT encounter_type, COUNT(*) AS n, AVG(total_charge) AS m,
         sqrt((SUM(total_charge*total_charge) - COUNT(*)*AVG(total_charge)*AVG(total_charge)) / (COUNT(*) - 1)) AS sd
  FROM encounters GROUP BY encounter_type
)
SELECT encounter_type, n, ROUND(m, 2) AS mean_charge,
       ROUND(m - 1.96 * sd / sqrt(n), 2) AS lower,
       ROUND(m + 1.96 * sd / sqrt(n), 2) AS upper
FROM s`,
        hint: 'Compute n, mean and sample SD per group in a CTE, then build the interval in the outer query.',
        explanation: 'Inpatient charges are by far the highest, and their CI does not overlap the others. Non-overlapping 95% CIs imply a significant difference; but note the reverse is not true: **overlapping CIs do not prove "no difference"** (you need a test on the difference, next lessons).',
      },
    ],
    takeaways: [
      'CI = estimate ± critical value × SE; Excel\'s CONFIDENCE.T returns only the margin (half-width).',
      'Use t* (T.INV.2T) for means when σ is unknown; use p̂ ± z*·√(p̂(1−p̂)/n) for proportions when there are ≥10 successes and failures.',
      'Width shrinks with √n, grows with confidence level and with variability. Round sample sizes up.',
      '"95% confident" describes the method\'s long-run hit rate, not a probability about this one interval and not a range for individuals.',
    ],
    tips: [
      'When you present an average to stakeholders, add the interval in parentheses: "5.0 days (95% CI 4.7–5.2)". It instantly signals rigor.',
      'Interviewers love the "95% of patients" trap. Practice saying "the CI is about the mean, not about individuals" out loud.',
    ],
    reflection: 'Explain to a hospital operations manager what "mean stay 4.98 days, 95% CI 4.72 to 5.24" means and what it does not mean, and how you would make the interval narrower.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-19',
    title: 'Hypothesis tests and p-values: what they do and do not mean',
    minutes: 55,
    widgets: ['hypothesis-test'],
    objectives: [
      'Set up a null and an alternative hypothesis and choose a one- or two-sided test',
      'Compute a test statistic and turn it into a p-value',
      'State precisely what a p-value is, and the misinterpretations to avoid',
      'Make a decision at a significance level α and phrase it correctly ("fail to reject")',
    ],
    body: `
## The logic: proof by "that would be surprising"

A hypothesis test is a structured argument:

1. **Assume** a boring world: the **null hypothesis H₀** (no effect, no difference, rate equals the benchmark).
2. Compute how far the data are from what H₀ predicts, in standard-error units: the **test statistic**.
3. Ask: *if H₀ were true, how often would we see a result at least this extreme?* That probability is the **p-value**.
4. If it would be very rare (p ≤ α), **reject H₀** in favor of the **alternative H₁**. Otherwise, **fail to reject** H₀.

It is like a court: H₀ is "innocent", the data are the evidence, and "not guilty" (fail to reject) is not the same as "proven innocent".

## Setting up hypotheses

| Question | H₀ | H₁ | Sides |
|---|---|---|---|
| Is mean inpatient stay different from the 4.5-day target? | μ = 4.5 | μ ≠ 4.5 | two-sided |
| Is our readmission rate **above** the 15% benchmark? | p = 0.15 (or ≤) | p > 0.15 | one-sided (right) |
| Did the new checkout **change** conversion? | p_new = p_old | p_new ≠ p_old | two-sided |
| Does the new fraud rule **reduce** losses? | μ_new = μ_old | μ_new < μ_old | one-sided (left) |

Hypotheses are about **parameters** (μ, p), never about sample statistics, and they are written **before** looking at the data. Default to **two-sided**: use one-sided only if a result in the other direction would genuinely lead to the same action and you committed to it in advance. Switching to one-sided after seeing the data halves the p-value and is a form of cheating.

## Test statistic

Most test statistics have the same shape:

\`\`\`text
         estimate − value under H₀
stat = ─────────────────────────────
           standard error
\`\`\`

**Worked example (one-sample t-test).** Is mean inpatient stay different from 4.5 days?

\`\`\`text
x̄ = 4.984, s = 2.515, n = 364, SE = 0.1318
t = (4.984 − 4.5) / 0.1318 ≈ 3.67      df = 363
p (two-sided) = T.DIST.2T(3.67, 363) ≈ 0.0003
\`\`\`

The data sit 3.67 standard errors above the target. If the true mean were 4.5, a gap this large (in either direction) would happen about 3 times in 10,000 samples. We reject H₀: **stays average longer than the 4.5-day target**. (Notice the CI from the previous lesson, 4.72–5.24, excludes 4.5: a two-sided test at α = 0.05 and a 95% CI always agree.)

**Proportion version (z-test).** Is the readmission rate above 15%?

\`\`\`text
p̂ = 0.1703, n = 364, SE under H₀ = √(0.15 × 0.85 / 364) = 0.0187
z = (0.1703 − 0.15) / 0.0187 ≈ 1.09      p (one-sided) = 1 − NORM.S.DIST(1.09, TRUE) ≈ 0.14
\`\`\`

Not significant: 17% is compatible with a true rate of 15% plus sampling noise.

## The p-value: precise definition

> **p-value** = the probability, **computed assuming H₀ (and all model assumptions) are true**, of getting a test statistic **at least as extreme** as the one observed.

| p-value IS | p-value IS NOT |
|---|---|
| a measure of how surprising the data are **under H₀** | the probability that H₀ is true |
| small when data are incompatible with H₀ | the probability the result is "due to chance" |
| affected by effect size **and** sample size | a measure of how big or important the effect is |
| one piece of evidence | 1 − (probability H₁ is true) |
| | the probability of a false positive for this decision |

A p-value of 0.03 does **not** mean "a 3% chance there's no effect". To get P(H₀ | data) you'd need Bayes' theorem and a prior: the p-value is P(data this extreme | H₀), the reverse conditional.

## α, decisions and the ASA statement

The **significance level α** (usually 0.05) is the false-positive rate you accept **before** the test: if H₀ is true, you will wrongly reject it α of the time. Decision rule: reject H₀ if p ≤ α. Equivalently, the statistic lands in the **rejection region** beyond the **critical value** (±1.96 for a two-sided z-test at 0.05).

Say **"fail to reject H₀"**, not "accept H₀": absence of evidence is not evidence of absence, especially with small samples.

In 2016 the **American Statistical Association (ASA)** issued a statement on p-values (Wasserstein & Lazar, *The American Statistician*). Its six principles are worth knowing nearly word for word:

1. P-values can indicate how incompatible the data are with a specified statistical model.
2. P-values do not measure the probability that the studied hypothesis is true, or the probability that the data were produced by random chance alone.
3. Scientific conclusions and business or policy decisions should not be based only on whether a p-value passes a specific threshold.
4. Proper inference requires full reporting and transparency (no cherry-picking: "p-hacking").
5. A p-value, or statistical significance, does not measure the size of an effect or the importance of a result.
6. By itself, a p-value does not provide a good measure of evidence regarding a model or hypothesis.

> **On the job:** in product analytics, "is it significant?" is the first question about any A/B test. In healthcare research, journals increasingly ask for effect sizes and CIs, not just p < 0.05. In finance, model validation teams test whether a model's default rate matches the observed rate. All of them reward analysts who report **effect + interval + p-value**, not just a star.

### Try the widget

The **hypothesis test** explorer below shows the null distribution. Set the observed z to **2.10**, two-sided: the shaded p-value is ≈ 0.036 (two tails of ≈ 0.018 each). Switch to "Right >": it halves. Turn on the rejection region and slide the statistic until the decision flips at ±1.96. Switch to **t** with df = 5 and notice the tails get fatter, so the same statistic gives a larger p-value.

> **Interview tip:** "What is a p-value?" Answer in one sentence ("the probability of seeing data at least this extreme if there were truly no effect"), then add one thing it is **not** ("it's not the probability the null is true"). That second sentence is what separates strong candidates.
`,
    resources: [
      yt('statquest p-values what they are and how to interpret them', 'p-values, clearly explained'),
      khan('hypothesis testing p-value', 'Significance tests and p-values'),
      yt('ASA statement on p-values Wasserstein', 'The ASA statement on p-values (talks and explainers)'),
    ],
    practice: [
      {
        id: 'stats-19-p1', type: 'numeric', concept: 'test-statistic',
        prompt: 'Hospital leadership targets a mean inpatient stay of **4.5 days**. A sample gives x̄ = **4.98**, s = **2.51**, n = **364**. Compute the one-sample **t statistic**. Round to 2 decimals.',
        answer: 3.65, tolerance: 0.01,
        hint: 't = (x̄ − μ₀) / (s / √n)',
        explanation: 'SE = 2.51 / √364 = 2.51 / 19.08 ≈ 0.1316. t = (4.98 − 4.5) / 0.1316 ≈ **3.65**. (With unrounded inputs it is 3.67.) The sample mean is more than 3.6 standard errors above the target.',
      },
      {
        id: 'stats-19-p2', type: 'numeric', concept: 'p-value',
        prompt: 'A two-sided z-test gives **z = 2.10**. What is the **p-value**? Round to 4 decimals. (Excel: `=2*(1-NORM.S.DIST(2.1,TRUE))`; or read it off the widget.)',
        answer: 0.0357, tolerance: 0.0002,
        explanation: 'P(Z ≥ 2.10) ≈ 0.0179; two-sided doubles it: **p ≈ 0.0357**. Below α = 0.05 → reject H₀; above 0.01 → would not reject at the 1% level.',
      },
      {
        id: 'stats-19-p3', type: 'sql', concept: 'z-test-proportion',
        prompt: 'Test the Inpatient 30-day readmission rate against a **15% benchmark** (H₀: p = 0.15). Return `n`, `readmit_rate` (as a proportion, 4 decimals) and `z` = (p̂ − 0.15) / √(0.15 × 0.85 / n), rounded to 2 decimals.',
        solution: `SELECT COUNT(*) AS n,
       ROUND(AVG(readmitted_30d), 4) AS readmit_rate,
       ROUND((AVG(readmitted_30d) - 0.15) / sqrt(0.15 * 0.85 / COUNT(*)), 2) AS z
FROM encounters WHERE encounter_type = 'Inpatient'`,
        hint: 'For a proportion test, the SE uses the null value p₀ = 0.15, not p̂.',
        explanation: 'p̂ ≈ 0.1703, z ≈ **1.09**. One-sided p ≈ 0.14, two-sided ≈ 0.28: not significant. The rate is a bit above 15%, but with 364 stays that gap is well within sampling noise. Note the SE uses p₀ (the world we assume under H₀), while the CI used p̂.',
      },
      {
        id: 'stats-19-p4', type: 'multi', concept: 'p-value-interpretation',
        prompt: 'An A/B test of a new onboarding flow reports **p = 0.03** (two-sided, α = 0.05). Which statements are correct? Select all that apply.',
        choices: [
          'If the new flow truly had no effect, a difference at least this large would occur about 3% of the time',
          'There is a 3% chance the new flow has no effect',
          'There is a 97% chance the new flow is better',
          'At α = 0.05 we reject the null hypothesis of no difference',
          'The effect is large enough to matter for the business',
        ],
        answers: [0, 3],
        explanation: '(A) is the definition. (D) is the decision rule (0.03 ≤ 0.05). (B) and (C) treat the p-value as a probability about the hypothesis, which it is not. (E): significance says nothing about size; a tiny effect can be significant with enough users (ASA principle 5).',
      },
      {
        id: 'stats-19-p5', type: 'mcq', concept: 'one-vs-two-sided',
        prompt: 'A fraud team will roll out a new rule **only if it reduces** the average loss per account, and would scrap it whether it increased losses or had no effect. They pre-register the analysis. Which alternative hypothesis fits?',
        choices: ['H₁: μ_new ≠ μ_old (two-sided)', 'H₁: μ_new < μ_old (one-sided, left)', 'H₁: μ_new > μ_old (one-sided, right)', 'H₁: μ_new = μ_old'],
        answer: 1,
        explanation: 'The only actionable direction is "lower losses", and the choice was made in advance, so a left-sided test is justified. H₁ never contains equality (that is H₀). When in doubt, or when either direction matters (e.g. patient safety), use two-sided.',
      },
    ],
    quiz: [
      {
        id: 'stats-19-q1', type: 'mcq', concept: 'p-value-definition',
        prompt: 'Which is the correct definition of a p-value?',
        choices: [
          'The probability that the null hypothesis is true',
          'The probability, assuming H₀ is true, of a result at least as extreme as the one observed',
          'The probability that the result is due to chance',
          'The probability of making a Type I error in this particular study',
        ],
        answer: 1,
        explanation: 'It is a conditional probability of the data (or more extreme) **given H₀**. (A) and (C) reverse the conditional (ASA principle 2). (D) confuses p with α, which is fixed in advance.',
      },
      {
        id: 'stats-19-q2', type: 'mcq', concept: 'fail-to-reject',
        prompt: 'A test comparing readmission rates between two hospitals gives p = 0.40. What is the best conclusion?',
        choices: [
          'The two hospitals have the same readmission rate',
          'We accept the null hypothesis',
          'The data do not provide evidence of a difference; a real difference could still exist but was not detected',
          'There is a 40% chance the rates are equal',
        ],
        answer: 2,
        explanation: 'Failing to reject is **not** proof of equality: the study might be too small (low power) to detect a real difference. You will see a concrete example of this in our own data in lesson stats-23.',
      },
      {
        id: 'stats-19-q3', type: 'numeric', concept: 'p-value',
        prompt: 'A **one-sided** (right-tailed) z-test gives z = **1.75**. What is the p-value? Round to 4 decimals.',
        answer: 0.0401, tolerance: 0.0002,
        explanation: '`=1-NORM.S.DIST(1.75,TRUE)` ≈ **0.0401**. Significant at 0.05 one-sided, but a two-sided test would give 0.0801 (not significant). That is exactly why the choice of sides must be made before seeing the data.',
      },
      {
        id: 'stats-19-q4', type: 'numeric', concept: 'critical-value',
        prompt: 'What is the **critical value** |z*| for a **two-sided** z-test at **α = 0.01**? Round to 3 decimals.',
        answer: 2.576, tolerance: 0.001,
        explanation: 'Each tail has 0.005, so z* = NORM.S.INV(0.995) ≈ **2.576**. Compare: 1.645 (α = 0.10), 1.960 (α = 0.05).',
      },
      {
        id: 'stats-19-q5', type: 'mcq', concept: 'alpha',
        prompt: 'What does choosing **α = 0.05** commit you to?',
        choices: [
          'A 5% chance that your conclusion is wrong',
          'Rejecting H₀ in 5% of studies where H₀ is actually true (the false-positive rate you accept)',
          'A 95% chance of detecting a real effect',
          'Requiring the effect to be at least 5%',
        ],
        answer: 1,
        explanation: 'α is the Type I error rate **when H₀ is true**. It is not the overall chance a conclusion is wrong (that depends on how many true effects exist and on power). (C) describes power (1 − β), which is a separate choice.',
      },
      {
        id: 'stats-19-q6', type: 'multi', concept: 'asa-statement',
        prompt: 'According to the **ASA statement on p-values (2016)**, which are true? Select all that apply.',
        choices: [
          'P-values can indicate how incompatible the data are with a specified statistical model',
          'A p-value measures the size of an effect',
          'Decisions should not be based only on whether p passes a threshold',
          'Proper inference requires full reporting and transparency',
          'A p-value below 0.05 proves the alternative hypothesis',
        ],
        answers: [0, 2, 3],
        explanation: 'Principles 1, 3 and 4. Principle 5 says a p-value does **not** measure effect size or importance. No p-value "proves" anything (principle 6: by itself it is not a good measure of evidence).',
      },
      {
        id: 'stats-19-q7', type: 'mcq', concept: 'p-hacking',
        prompt: 'An analyst tests a new pricing page on 12 user segments and reports only the one segment with p = 0.02. What is wrong?',
        choices: [
          'Nothing; 0.02 < 0.05',
          'This is p-hacking / selective reporting: with 12 tests, at least one p < 0.05 is likely even if nothing works',
          'The p-value should have been one-sided',
          'Segments always need a chi-square test',
        ],
        answer: 1,
        explanation: 'With 12 independent tests at α = 0.05, P(at least one false positive) = 1 − 0.95¹² ≈ 46%. Report all tests and correct for multiple comparisons (stats-23). ASA principle 4: full reporting and transparency.',
      },
      {
        id: 'stats-19-q8', type: 'mcq', concept: 'ci-test-duality',
        prompt: 'The 95% CI for mean inpatient stay is (4.72, 5.24) days. Without computing anything, what is the result of a **two-sided test at α = 0.05** of H₀: μ = 5.0?',
        choices: ['Reject H₀, because 5.0 is close to the edge', 'Fail to reject H₀, because 5.0 is inside the 95% CI', 'Cannot tell without the p-value', 'Reject H₀, because the sample mean is not exactly 5.0'],
        answer: 1,
        explanation: 'A 95% CI contains exactly the null values that a two-sided α = 0.05 test would **not** reject. 5.0 is inside, so fail to reject; 4.5 is outside, so that one was rejected.',
      },
    ],
    takeaways: [
      'Write H₀ and H₁ about parameters, before seeing the data; default to two-sided.',
      'Test statistic = (estimate − null value) / SE; the p-value is the tail area beyond it under H₀.',
      'A p-value is P(data this extreme | H₀), not P(H₀ | data), and it says nothing about effect size.',
      'Say "fail to reject", not "accept"; report effect size and CI alongside p (ASA 2016).',
    ],
    tips: [
      'Memorize three anchors: z = 1.645 (one-sided 5%), 1.96 (two-sided 5%), 2.576 (two-sided 1%).',
      'If a two-sided 95% CI excludes the null value, the test rejects at 0.05. Use this to sanity-check any test output.',
    ],
    reflection: 'A product manager says "p = 0.03, so there\'s a 97% chance the new feature works." Write the two or three sentences you would reply with.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-20',
    title: 't-tests: one-sample, two-sample (Welch) and paired',
    minutes: 60,
    downloads: ['encounters', 'patients', 'transactions'],
    widgets: ['hypothesis-test'],
    objectives: [
      'Choose between a one-sample, two-sample (Welch) and paired t-test from the study design',
      'Compute t statistics in SQL and p-values with Excel\'s T.TEST and T.DIST.2T',
      'Check the assumptions (independence, approximate normality or large n, outliers)',
      'Explain why pairing can turn a noisy comparison into a precise one',
    ],
    body: `
## Three t-tests, one idea

All t-tests compute (difference − 0) / SE and compare it to a t distribution. They differ in **what the difference is** and **how the SE is built**.

| Test | Question | Statistic | df |
|---|---|---|---|
| **One-sample** | Is the mean different from a fixed value μ₀? | t = (x̄ − μ₀) / (s/√n) | n − 1 |
| **Two-sample (Welch)** | Do two **independent** groups have different means? | t = (x̄₁ − x̄₂) / √(s₁²/n₁ + s₂²/n₂) | Welch–Satterthwaite (below) |
| **Paired** | Did the **same units** change between two measurements? | t = d̄ / (s_d/√n), d = after − before per unit | n − 1 (pairs) |

\`\`\`text
Welch df = (s₁²/n₁ + s₂²/n₂)² / [ (s₁²/n₁)²/(n₁ − 1) + (s₂²/n₂)²/(n₂ − 1) ]
\`\`\`

**Welch vs pooled ("Student") two-sample test.** The classic pooled test assumes both groups have the **same variance**. Welch doesn't. Welch loses almost nothing when variances are equal and is much safer when they aren't, so it is the modern default (R's \`t.test\` uses it by default; in Python \`scipy.stats.ttest_ind(..., equal_var=False)\`).

## Excel: T.TEST returns the p-value directly

\`\`\`text
=T.TEST(array1, array2, tails, type)
  tails: 1 = one-sided, 2 = two-sided
  type:  1 = paired   2 = two-sample equal variance (pooled)   3 = two-sample unequal variance (Welch)

=T.DIST.2T(ABS(t), df)        two-sided p from a t statistic you computed yourself
=T.INV.2T(0.05, df)           two-sided critical value
\`\`\`

For a **one-sample** test there is no T.TEST shortcut: compute t yourself and use \`T.DIST.2T\`. The **Data Analysis ToolPak** (File → Options → Add-ins → Analysis ToolPak) adds "t-Test: Paired Two Sample for Means" and "t-Test: Two-Sample Assuming Unequal Variances", which print means, variances, t, df and p in a table.

## Worked example 1: Commercial vs Medicaid charges (Welch)

Do encounters of Commercial patients have different average charges from Medicaid patients? Join \`encounters\` to \`patients\` for \`insurance_type\`.

| Group | n | mean | s |
|---|---|---|---|
| Commercial | 1,234 | $5,349.75 | $8,351.67 |
| Medicaid | 591 | $4,854.63 | $7,194.28 |

\`\`\`text
SE = √(8351.67²/1234 + 7194.28²/591) ≈ 379.6
t  = (5349.75 − 4854.63) / 379.6 ≈ 1.30      df ≈ 1,332
p  = T.DIST.2T(1.30, 1332) ≈ 0.19
\`\`\`

A $495 gap looks large, but charges are so variable (s ≈ $8k) that a gap this size happens often by chance. **Fail to reject**: the data don't show that average charges differ by insurance type. (In Excel: add an \`insurance_type\` column to encounters with \`=XLOOKUP(B2, patients!A:A, patients!H:H)\`, then \`=T.TEST(FILTER(H2:H3001, L2:L3001="Commercial"), FILTER(H2:H3001, L2:L3001="Medicaid"), 2, 3)\`.)

## Worked example 2: pairing (before/after per patient)

Eight hypertensive patients' systolic blood pressure before and after a medication change:

| Patient | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Before | 148 | 152 | 139 | 160 | 145 | 155 | 150 | 142 |
| After | 141 | 147 | 138 | 151 | 140 | 149 | 146 | 140 |
| d = before − after | 7 | 5 | 1 | 9 | 5 | 6 | 4 | 2 |

\`\`\`text
Paired:  d̄ = 4.875, s_d = 2.588, t = 4.875 / (2.588/√8) ≈ 5.33, df = 7, p ≈ 0.001
Welch (wrongly treating them as independent groups): t ≈ 1.64, p ≈ 0.13
\`\`\`

Same numbers, opposite conclusions. Patients differ from each other a lot (139 vs 160), but **each patient's own change** is consistent. Pairing removes the between-patient variation from the SE. Using an independent test on paired data throws away that information; using a paired test on independent data is simply invalid.

The same logic in **finance**: compare each merchant's spend in 2024 vs 2025 (practice p4). Merchant totals range from $6k to $117k, so an unpaired comparison has SE ≈ $10,500, while the paired SE is ≈ $820, about 13× smaller. (In our data the year-over-year change is still nowhere near significant.) In **product**: the same users' weekly sessions before and after a redesign.

## Assumptions (in order of importance)

1. **Independence**: observations (or pairs) don't influence each other. Multiple encounters from the same patient, or many transactions from one account, violate this mildly; repeated measures on a few units violate it badly.
2. **Approximate normality of the sample mean**: fine for large n by the CLT. For small n, check a histogram of the data (or of the differences, for paired) for strong skew or outliers.
3. **Outliers**: a few extreme values can drive the result either way (quiz: fraud inflates Dining spend). Look at the data; consider a median-based method or the bootstrap (stats-22).
4. **Equal variances**: only for the pooled test. Use Welch and stop worrying.

> **On the job:** healthcare: "Did average length of stay change after the discharge-planning program?" (two-sample if different patients, paired if per unit/month). Finance: "Is average loss per fraud case higher this quarter?" Product: "Do Android users have lower average session length than iOS?" In every case, say which t-test and why in one line of your write-up.

> **Interview tip:** "We measured the same 50 users before and after a redesign. Which test?" → paired t-test on the per-user differences. Follow-up: "And for 50 users in control vs 50 in treatment?" → Welch two-sample. Mixing these up is a very common screening miss.

### Try the widget

In the **hypothesis test** explorer, choose **t**, set df = 7 and observed t = 5.33 (the paired BP test): the p-value is ≈ 0.001. Then set t = 1.64 with df ≈ 12 (the wrong unpaired analysis): p ≈ 0.13.
`,
    resources: [
      yt('statquest t-test', 't-tests, clearly explained'),
      yt('paired vs unpaired t test explained', 'Paired vs two-sample t-tests'),
      openIntro('Chapter 7 (inference for numerical data): one-sample, paired and two-sample t procedures.'),
    ],
    practice: [
      {
        id: 'stats-20-p1', type: 'sql', concept: 'two-sample-t',
        prompt: 'Summarize `total_charge` for encounters of **Commercial** and **Medicaid** patients (join `patients` on `patient_id`). Return `insurance_type`, `n`, `mean_charge` and `sd_charge` (sample SD), money rounded to 2 decimals.',
        solution: `SELECT p.insurance_type, COUNT(*) AS n,
       ROUND(AVG(e.total_charge), 2) AS mean_charge,
       ROUND(sqrt((SUM(e.total_charge*e.total_charge) - COUNT(*)*AVG(e.total_charge)*AVG(e.total_charge)) / (COUNT(*) - 1)), 2) AS sd_charge
FROM encounters e JOIN patients p ON p.patient_id = e.patient_id
WHERE p.insurance_type IN ('Commercial', 'Medicaid')
GROUP BY p.insurance_type`,
        hint: 'Sample variance = (Σx² − n·x̄²) / (n − 1); take sqrt for the SD.',
        explanation: 'Commercial: n = 1,234, mean ≈ $5,349.75, s ≈ $8,351.67. Medicaid: n = 591, mean ≈ $4,854.63, s ≈ $7,194.28. The SDs are larger than the means: charges are extremely variable and skewed, which is why the gap between the means is hard to distinguish from noise.',
      },
      {
        id: 'stats-20-p2', type: 'sql', concept: 'welch-t',
        prompt: 'Compute the **Welch t statistic** and **Welch df** for Commercial minus Medicaid mean `total_charge`. Return one row: `t_stat`, `df`, both rounded to 2 decimals.',
        starter: `WITH g AS (
  SELECT p.insurance_type AS ins, COUNT(*) AS n, AVG(e.total_charge) AS m,
         (SUM(e.total_charge*e.total_charge) - COUNT(*)*AVG(e.total_charge)*AVG(e.total_charge)) / (COUNT(*) - 1) AS v
  FROM encounters e JOIN patients p ON p.patient_id = e.patient_id
  WHERE p.insurance_type IN ('Commercial', 'Medicaid')
  GROUP BY p.insurance_type
)
SELECT ...
FROM g c JOIN g d ON c.ins = 'Commercial' AND d.ins = 'Medicaid'`,
        solution: `WITH g AS (
  SELECT p.insurance_type AS ins, COUNT(*) AS n, AVG(e.total_charge) AS m,
         (SUM(e.total_charge*e.total_charge) - COUNT(*)*AVG(e.total_charge)*AVG(e.total_charge)) / (COUNT(*) - 1) AS v
  FROM encounters e JOIN patients p ON p.patient_id = e.patient_id
  WHERE p.insurance_type IN ('Commercial', 'Medicaid')
  GROUP BY p.insurance_type
)
SELECT ROUND((c.m - d.m) / sqrt(c.v / c.n + d.v / d.n), 2) AS t_stat,
       ROUND(power(c.v / c.n + d.v / d.n, 2) / (power(c.v / c.n, 2) / (c.n - 1) + power(d.v / d.n, 2) / (d.n - 1)), 2) AS df
FROM g c JOIN g d ON c.ins = 'Commercial' AND d.ins = 'Medicaid'`,
        hint: 't = (m₁ − m₂) / √(v₁/n₁ + v₂/n₂). df = (v₁/n₁ + v₂/n₂)² / [(v₁/n₁)²/(n₁−1) + (v₂/n₂)²/(n₂−1)].',
        explanation: 't ≈ **1.30**, df ≈ **1,331.89**. Self-joining the one-row-per-group CTE puts both groups\' stats on one row. With df this large the t distribution is essentially normal, so |t| = 1.30 < 1.96 → not significant at 0.05.',
      },
      {
        id: 'stats-20-p3', type: 'numeric', concept: 't-test-excel',
        prompt: 'In Excel, add `insurance_type` to **encounters** (XLOOKUP from **patients**), then run `=T.TEST(Commercial charges, Medicaid charges, 2, 3)`. What **p-value** do you get? Round to 3 decimals.',
        answer: 0.192, tolerance: 0.002,
        hint: 'L2: =XLOOKUP(B2, patients!A:A, patients!H:H). Then =T.TEST(FILTER(H2:H3001,L2:L3001="Commercial"), FILTER(H2:H3001,L2:L3001="Medicaid"), 2, 3). Type 3 = Welch.',
        explanation: 'p ≈ **0.192** (two-sided Welch). If you used type 2 (pooled) you get ≈ 0.216: slightly different because the variances differ. Either way: no evidence that mean charges differ between Commercial and Medicaid in our data.',
      },
      {
        id: 'stats-20-p4', type: 'sql', concept: 'paired-t',
        prompt: 'Paired comparison: for each `merchant` (spending only, `category` ≠ \'Deposit\'), compute spend in 2024 and 2025 as **positive** dollars and the difference d = spend_2025 − spend_2024. Return one row: `n_merchants`, `mean_diff`, `sd_diff` (sample SD of d) and `t_stat` = mean_diff / (sd_diff / √n), all but n rounded to 2 decimals.',
        solution: `WITH m AS (
  SELECT merchant,
         -SUM(CASE WHEN txn_date >= '2025-01-01' THEN amount ELSE 0 END)
         + SUM(CASE WHEN txn_date < '2025-01-01' THEN amount ELSE 0 END) AS d
  FROM transactions
  WHERE category <> 'Deposit'
  GROUP BY merchant
), s AS (
  SELECT COUNT(*) AS n, AVG(d) AS md,
         sqrt((SUM(d*d) - COUNT(*)*AVG(d)*AVG(d)) / (COUNT(*) - 1)) AS sd
  FROM m
)
SELECT n AS n_merchants, ROUND(md, 2) AS mean_diff, ROUND(sd, 2) AS sd_diff, ROUND(md / (sd / sqrt(n)), 2) AS t_stat FROM s`,
        hint: 'Spending amounts are negative, so spend = −SUM(amount). Build d per merchant in one CTE, then the mean, SD and t of d in a second.',
        explanation: '20 merchants, mean change ≈ +$17, sd ≈ $3,656, t ≈ **0.02**: no evidence of a year-over-year change. Note the paired SE is 3,656/√20 ≈ $817, while treating the years as independent groups gives SE ≈ $10,485, because merchants differ hugely in size. Pairing does not guarantee significance; it removes irrelevant variation so a real change would be easier to see.',
      },
      {
        id: 'stats-20-p5', type: 'sql', concept: 'one-sample-t',
        prompt: 'A budgeting app assumes the average **Dining** transaction is **$65**. Using all Dining transactions (spend as positive dollars, i.e. −amount), return `n`, `mean_spend`, `sd_spend` and `t_stat` = (mean − 65) / (sd / √n), rounded to 2 decimals.',
        solution: `WITH s AS (
  SELECT COUNT(*) AS n, AVG(-amount) AS m,
         sqrt((SUM(amount*amount) - COUNT(*)*AVG(amount)*AVG(amount)) / (COUNT(*) - 1)) AS sd
  FROM transactions WHERE category = 'Dining'
)
SELECT n, ROUND(m, 2) AS mean_spend, ROUND(sd, 2) AS sd_spend, ROUND((m - 65) / (sd / sqrt(n)), 2) AS t_stat FROM s`,
        hint: 'The SD of −amount equals the SD of amount, so you can use amount inside the variance formula.',
        explanation: 'n = 696, mean ≈ $69.23, s ≈ $45.70, t ≈ **2.44** (two-sided p ≈ 0.015): significant. But look closer in the quiz: the result depends on 11 fraud transactions, which in our data are 4× normal size.',
      },
    ],
    quiz: [
      {
        id: 'stats-20-q1', type: 'mcq', concept: 'choose-t-test',
        prompt: 'A clinic measures HbA1c for the **same 40 diabetic patients** before and 6 months after enrolling them in a coaching program. Which test?',
        choices: ['One-sample t-test against 7%', 'Welch two-sample t-test', 'Paired t-test on the per-patient differences', 'Chi-square test of independence'],
        answer: 2,
        explanation: 'Two measurements on the same units → paired. Welch assumes two independent groups (it would ignore the pairing and lose power). One-sample against a fixed value answers a different question. Chi-square is for counts of categories.',
      },
      {
        id: 'stats-20-q2', type: 'mcq', concept: 't-test-excel',
        prompt: 'In `=T.TEST(A2:A51, B2:B61, 2, 3)`, what do the last two arguments mean?',
        choices: ['2 groups, 3 decimals', 'Two-sided p-value; unequal-variance (Welch) two-sample test', 'One-sided; paired test', 'α = 0.02; 3 degrees of freedom'],
        answer: 1,
        explanation: 'tails = 2 (two-sided), type = 3 (two-sample, unequal variances = Welch). type 1 = paired (the ranges must be the same length and aligned), type 2 = pooled equal-variance.',
      },
      {
        id: 'stats-20-q3', type: 'numeric', concept: 'paired-t',
        prompt: 'Using the blood-pressure table in the lesson (differences 7, 5, 1, 9, 5, 6, 4, 2), compute the **paired t statistic**. Round to 2 decimals.',
        answer: 5.33, tolerance: 0.01,
        hint: 'd̄ = mean of the differences; s_d = their sample SD; t = d̄ / (s_d / √8).',
        explanation: 'd̄ = 39/8 = 4.875; s_d ≈ 2.588; SE = 2.588/√8 ≈ 0.915; t ≈ **5.33** with df = 7, p ≈ 0.001. In Excel: `=T.TEST(before, after, 2, 1)`.',
      },
      {
        id: 'stats-20-q4', type: 'numeric', concept: 'p-value',
        prompt: 'A two-sample test gives **t = 2.2** with **df = 15**. What is the **two-sided p-value**? Round to 3 decimals. (Excel: `T.DIST.2T`.)',
        answer: 0.044, tolerance: 0.001,
        explanation: '`=T.DIST.2T(2.2, 15)` ≈ **0.044**. With a z (normal) distribution the same statistic would give 0.028: small samples have fatter tails, so the same t is less surprising.',
      },
      {
        id: 'stats-20-q5', type: 'mcq', concept: 'outliers',
        prompt: 'The Dining test (practice p5) gave t ≈ 2.44, p ≈ 0.015. Excluding the 11 confirmed-fraud Dining transactions, the mean drops to ≈ $65.54 and p ≈ 0.66. What is the right takeaway?',
        choices: [
          'Always delete outliers before testing',
          'The significant result was driven by a handful of extreme values; report both analyses and the question you actually care about (legitimate spending → exclude fraud)',
          'The first test was wrong because the t-test needs normal data',
          'p-values are meaningless for financial data',
        ],
        answer: 1,
        explanation: 'Outliers can create (or hide) significance. The decision to exclude must follow from the question, not from the p-value: for a budgeting assumption about normal spending, fraud should be excluded, and you should say so. Deleting outliers just because they are inconvenient is p-hacking. The t-test itself is fine at n = 696 (CLT).',
      },
      {
        id: 'stats-20-q6', type: 'mcq', concept: 'welch-t',
        prompt: 'Why is Welch\'s t-test usually preferred over the pooled (equal-variance) two-sample t-test?',
        choices: [
          'It always gives smaller p-values',
          'It does not assume equal variances and loses very little when they are equal',
          'It works for paired data',
          'It does not need independent observations',
        ],
        answer: 1,
        explanation: 'Welch is robust to unequal variances and unequal group sizes, a common combination that can badly mislead the pooled test. It does not always give smaller p-values, and it still requires independence and two separate groups.',
      },
      {
        id: 'stats-20-q7', type: 'multi', concept: 't-test-assumptions',
        prompt: 'You compare average session length for 25 Android vs 25 iOS users. Which checks matter? Select all that apply.',
        choices: [
          'Each user appears in only one group and users don\'t affect each other',
          'With n = 25 per group, a histogram shows no extreme skew or outliers',
          'Both groups have exactly the same variance',
          'The two groups have exactly the same sample size',
        ],
        answers: [0, 1],
        explanation: 'Independence and (at small n) no severe skew/outliers are the real assumptions. Equal variances are not needed with Welch, and group sizes can differ.',
      },
    ],
    takeaways: [
      'One-sample: mean vs a fixed value. Welch: two independent groups. Paired: two measurements on the same units (analyze the differences).',
      'Excel T.TEST(array1, array2, tails, type) returns a p-value; type 1 = paired, 2 = pooled, 3 = Welch.',
      'Pairing removes between-unit variation; analyzing paired data as independent can hide a real effect.',
      'Independence matters most; large n handles skew via the CLT; always look for outliers that drive the result.',
    ],
    tips: [
      'Default to Welch for two groups. If someone asks "why not the regular t-test?", answer "Welch doesn\'t assume equal variances and costs almost nothing when they are equal."',
      'Before running a test, draw the design: "same units twice → paired; different units → two-sample".',
    ],
    reflection: 'Explain, using the blood-pressure example, why the same before/after numbers give p ≈ 0.001 with a paired test and p ≈ 0.13 with a two-sample test.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-21',
    title: 'Chi-square tests for categorical data',
    minutes: 50,
    downloads: ['users', 'encounters', 'patients'],
    objectives: [
      'Run a chi-square goodness-of-fit test against an expected mix',
      'Run a chi-square test of independence on a contingency table',
      'Compute expected counts, the χ² statistic and degrees of freedom by hand and in SQL',
      'Use CHISQ.TEST in Excel and check the expected-count condition',
    ],
    body: `
## When the data are counts of categories

t-tests compare **means**. When both variables are **categorical** (insurance type × readmitted yes/no, device × plan), you compare **counts** with a chi-square (χ²) test. The idea is always:

\`\`\`text
χ² = Σ (Observed − Expected)² / Expected        over all cells
\`\`\`

If H₀ is true, observed counts should be close to expected, and χ² is small. Big χ² → data far from H₀ → small p-value. The p-value is the right tail of a χ² distribution with the right degrees of freedom: \`=CHISQ.DIST.RT(χ², df)\`.

## 1. Goodness of fit: does one variable match an expected mix?

H₀: the category shares equal specified proportions. **Expected count = n × expected share. df = (number of categories) − 1.**

**Example.** Marketing planned an iOS/Android/Web mix of 45% / 35% / 20%. Of 1,500 users:

| Device | Observed | Expected | (O − E)²/E |
|---|---|---|---|
| iOS | 677 | 675 | 0.006 |
| Android | 506 | 525 | 0.688 |
| Web | 317 | 300 | 0.963 |
| **Total** | 1,500 | 1,500 | **χ² = 1.657** |

df = 2, p = CHISQ.DIST.RT(1.657, 2) ≈ 0.44. The observed mix is consistent with the plan.

## 2. Test of independence: are two variables related?

H₀: the two variables are **independent** (e.g. the paid-plan rate is the same on every device). Put the counts in a contingency table:

\`\`\`text
Expected count for a cell = (row total × column total) / grand total
df = (rows − 1) × (columns − 1)
\`\`\`

**Example: device × paid plan** (paid = Pro or Team):

| Device | Paid | Free | Row total | Paid rate |
|---|---|---|---|---|
| Android | 82 | 424 | 506 | 16.2% |
| Web | 79 | 238 | 317 | 24.9% |
| iOS | 134 | 543 | 677 | 19.8% |
| **Column total** | 295 | 1,205 | 1,500 | 19.7% |

Expected paid users on Web = 317 × 295 / 1,500 = 62.34 (observed 79). Summing all six cells gives **χ² ≈ 9.38, df = 2, p ≈ 0.009**. Reject H₀: in our data, paid conversion is associated with device (Web converts best).

**Example: insurance type × 30-day readmission** (Inpatient stays, insurance known):

| Insurance | Readmitted | Not | Rate |
|---|---|---|---|
| Commercial | 21 | 122 | 14.7% |
| Medicaid | 17 | 64 | 21.0% |
| Medicare | 14 | 73 | 16.1% |
| Self-pay | 8 | 37 | 17.8% |

χ² ≈ 1.53, df = 3, p ≈ 0.68. Medicaid's rate looks higher, but with only 81 Medicaid stays the difference is within chance. "No evidence of association" is not "no association" (we'll revisit this exact table in stats-23 as a power problem).

## In Excel

\`\`\`text
=CHISQ.TEST(observed_range, expected_range)     → p-value directly
=CHISQ.DIST.RT(chi_sq, df)                      → p-value from a statistic you computed
=CHISQ.INV.RT(0.05, df)                         → critical value (5.99 for df 2, 7.81 for df 3)
\`\`\`

Build the observed table with a PivotTable or COUNTIFS (users.csv: D = device, F = current_plan), build a same-shaped expected table with \`=row_total*col_total/grand_total\` (use $ references), then call CHISQ.TEST on the two ranges. CHISQ.TEST works out the df from the shape of the range.

## Conditions and pitfalls

- **Counts, not percentages or means.** Running χ² on percentages gives meaningless results (the statistic depends on n).
- **Independent observations**: each unit counted once. Encounters from the same patient are not fully independent; mention it.
- **Expected counts ≥ 5** in (nearly) every cell. If not, merge sparse categories or use **Fisher's exact test** (common in small clinical tables).
- **Association, not causation**: Web users converting more may reflect who uses Web (desktop power users), not the platform itself.
- A significant χ² says *some* difference exists, not *where*. Look at the rates, or at the standardized residuals (O − E)/√E: cells beyond about ±2 drive the result.
- A 2×2 χ² test is equivalent to the two-proportion z-test (χ² = z²), which is the workhorse of A/B tests (stats module 6).

> **On the job:** healthcare: readmission or complication rates by payer, unit or discharge disposition. Finance: fraud flag × merchant category, default × credit band. Product: conversion × device, churn × plan, survey answer × segment. These tables appear in almost every analyst deck; the χ² test tells you whether the differences are worth talking about.

> **Interview tip:** "How would you test whether churn differs across three pricing plans?" → chi-square test of independence on a plan × churned table (counts), check expected counts ≥ 5, then report the churn rate per plan with CIs. Bonus: mention that if you'll compare plans pairwise afterwards, you need a multiple-comparison correction.
`,
    resources: [
      yt('chi square test of independence explained', 'Chi-square test of independence'),
      khan('chi-square test', 'Chi-square tests (goodness of fit and homogeneity)'),
      openIntro('Chapter 6 (inference for categorical data): two-proportion tests and chi-square tests.'),
    ],
    practice: [
      {
        id: 'stats-21-p1', type: 'sql', concept: 'contingency-table',
        prompt: 'Build the contingency table for **Inpatient** encounters of patients with a known `insurance_type`: return `insurance_type`, `readmitted` (count with readmitted_30d = 1) and `not_readmitted`.',
        solution: `SELECT p.insurance_type,
       SUM(e.readmitted_30d) AS readmitted,
       SUM(1 - e.readmitted_30d) AS not_readmitted
FROM encounters e JOIN patients p ON p.patient_id = e.patient_id
WHERE e.encounter_type = 'Inpatient' AND p.insurance_type IS NOT NULL
GROUP BY p.insurance_type`,
        hint: 'SUM of a 0/1 column counts the 1s; SUM(1 − flag) counts the 0s.',
        explanation: 'Commercial 21/122, Medicaid 17/64, Medicare 14/73, Self-pay 8/37 (356 stays). This 4×2 table is the input to the test.',
      },
      {
        id: 'stats-21-p2', type: 'sql', concept: 'expected-counts',
        prompt: 'For the same table, return `insurance_type`, `n` (stays) and `expected_readmitted` = n × (overall readmission rate of these 356 stays), rounded to 2 decimals.',
        solution: `WITH t AS (
  SELECT p.insurance_type AS ins, e.readmitted_30d AS r
  FROM encounters e JOIN patients p ON p.patient_id = e.patient_id
  WHERE e.encounter_type = 'Inpatient' AND p.insurance_type IS NOT NULL
)
SELECT ins AS insurance_type, COUNT(*) AS n,
       ROUND(COUNT(*) * (SELECT AVG(r) FROM t), 2) AS expected_readmitted
FROM t GROUP BY ins`,
        hint: 'row total × column total / grand total is the same as row total × (column total / grand total) = n × overall rate.',
        explanation: 'Expected readmissions: Commercial ≈ 24.10, Medicaid ≈ 13.65, Medicare ≈ 14.66, Self-pay ≈ 7.58. All are ≥ 5, so the χ² approximation is OK. Medicaid observed 17 vs expected 13.65: more than expected, but is it more than chance?',
      },
      {
        id: 'stats-21-p3', type: 'sql', concept: 'chi-square-statistic',
        prompt: 'Compute the **χ² statistic** for insurance type × readmitted (same 356 stays, all 8 cells). Return one column `chi_square`, rounded to 2 decimals.',
        starter: `WITH o AS (
  SELECT p.insurance_type AS ins, e.readmitted_30d AS r, COUNT(*) AS obs
  FROM encounters e JOIN patients p ON p.patient_id = e.patient_id
  WHERE e.encounter_type = 'Inpatient' AND p.insurance_type IS NOT NULL
  GROUP BY 1, 2
)
-- add row totals, column totals and the grand total, then sum (O − E)² / E`,
        solution: `WITH o AS (
  SELECT p.insurance_type AS ins, e.readmitted_30d AS r, COUNT(*) AS obs
  FROM encounters e JOIN patients p ON p.patient_id = e.patient_id
  WHERE e.encounter_type = 'Inpatient' AND p.insurance_type IS NOT NULL
  GROUP BY 1, 2
),
rt AS (SELECT ins, SUM(obs) AS rn FROM o GROUP BY ins),
ct AS (SELECT r, SUM(obs) AS cn FROM o GROUP BY r),
g AS (SELECT SUM(obs) AS n FROM o),
x AS (SELECT o.obs, rt.rn * ct.cn * 1.0 / g.n AS e FROM o JOIN rt ON rt.ins = o.ins JOIN ct ON ct.r = o.r CROSS JOIN g)
SELECT ROUND(SUM((obs - e) * (obs - e) / e), 2) AS chi_square FROM x`,
        hint: 'One CTE per total (rows, columns, grand), join them to the observed cells, compute e = rn·cn/n, then SUM((obs − e)²/e).',
        explanation: 'χ² ≈ **1.53** with df = (4 − 1)(2 − 1) = 3. The 5% critical value for df 3 is 7.81, so we are far from rejecting.',
      },
      {
        id: 'stats-21-p4', type: 'numeric', concept: 'chi-square-p-value',
        prompt: 'Using χ² = 1.531 and df = 3 from p3, what is the **p-value**? (`=CHISQ.DIST.RT(1.531, 3)`) Round to 3 decimals.',
        answer: 0.675, tolerance: 0.002,
        explanation: 'p ≈ **0.675**. Readmission rates by insurance type in our data are consistent with chance variation. That does not prove they are equal: with only 81 Medicaid stays, a moderate difference would usually go undetected (see stats-23).',
      },
      {
        id: 'stats-21-p5', type: 'computed', concept: 'expected-counts',
        prompt: 'Open **users.csv** (D = device, F = current_plan). Treat Pro and Team as **paid**. Under independence, what is the **expected number of paid Web users**? (row total × column total / grand total). Round to 2 decimals.',
        query: `SELECT ROUND(SUM(device = 'Web') * SUM(current_plan <> 'Free') * 1.0 / COUNT(*), 2) FROM users`,
        tolerance: 0.01,
        hint: '=COUNTIF(D2:D1501,"Web") * COUNTIF(F2:F1501,"<>Free") / COUNTA(A2:A1501)',
        explanation: '317 Web users × 295 paid users / 1,500 = **62.34**. Observed: 79 paid Web users, about 17 more than independence predicts. That cell contributes (79 − 62.34)²/62.34 ≈ 4.45 to χ², almost half of the total 9.38.',
      },
    ],
    quiz: [
      {
        id: 'stats-21-q1', type: 'mcq', concept: 'choose-test',
        prompt: 'You want to know whether **fraud (yes/no)** is associated with **transaction category** (7 categories). Which test?',
        choices: ['Welch t-test', 'Paired t-test', 'Chi-square test of independence', 'One-sample t-test'],
        answer: 2,
        explanation: 'Two categorical variables → chi-square test of independence on the 7×2 table of counts. (With ~1% fraud, check expected counts: some categories may have fewer than 5 expected fraud cases, so you might merge categories or use an exact test.)',
      },
      {
        id: 'stats-21-q2', type: 'numeric', concept: 'chi-square-df',
        prompt: 'A contingency table of **device (3 levels) × plan (Free, Pro, Team)**. How many **degrees of freedom** does the test of independence have?',
        answer: 4, tolerance: 0,
        explanation: 'df = (rows − 1)(columns − 1) = (3 − 1)(3 − 1) = **4**. Once the row and column totals are fixed, only 4 cells are free to vary.',
      },
      {
        id: 'stats-21-q3', type: 'numeric', concept: 'chi-square-p-value',
        prompt: 'Build the **device × paid (Pro or Team) vs Free** table from users.csv and its expected table, then use `=CHISQ.TEST(observed, expected)`. What p-value do you get? Round to 4 decimals.',
        answer: 0.0092, tolerance: 0.0003,
        hint: 'Observed: Android 82/424, Web 79/238, iOS 134/543 (paid/free). Expected cell = row total × column total / 1,500.',
        explanation: 'χ² ≈ 9.38 with df = 2 → p ≈ **0.0092**. Paid conversion is associated with device in our data. Next step: report the rates (Web 24.9%, iOS 19.8%, Android 16.2%) and ask why (audience, pricing page, app store friction) before anyone concludes "Web causes upgrades".',
      },
      {
        id: 'stats-21-q4', type: 'mcq', concept: 'chi-square-conditions',
        prompt: 'In a 2×2 table of a rare complication by surgical technique, two cells have **expected counts of 2.1 and 3.4**. What should you do?',
        choices: ['Run the chi-square test anyway', 'Use Fisher\'s exact test (or collect more data)', 'Convert counts to percentages first', 'Use a paired t-test'],
        answer: 1,
        explanation: 'The χ² approximation needs expected counts of about 5 or more. For small 2×2 tables, Fisher\'s exact test computes the exact p-value. Percentages would make it worse; a t-test is for means.',
      },
      {
        id: 'stats-21-q5', type: 'sql', concept: 'goodness-of-fit',
        prompt: 'Goodness of fit: the planned device mix was **iOS 45%, Android 35%, Web 20%**. Return one column `chi_square` (Σ (O − E)²/E over the three devices, E = 1,500 × planned share), rounded to 2 decimals.',
        solution: `WITH o AS (SELECT device, COUNT(*) AS obs FROM users GROUP BY device),
e AS (
  SELECT device, obs, (SELECT COUNT(*) FROM users) *
         CASE device WHEN 'iOS' THEN 0.45 WHEN 'Android' THEN 0.35 ELSE 0.20 END AS exp
  FROM o
)
SELECT ROUND(SUM((obs - exp) * (obs - exp) / exp), 2) AS chi_square FROM e`,
        hint: 'Use CASE to attach each device\'s planned share, multiply by the total, then sum (O − E)²/E.',
        explanation: 'χ² ≈ **1.66**, df = 2, p ≈ 0.44: the observed mix (677/506/317) is consistent with the plan. Goodness-of-fit is how you check sample representativeness ("does our survey sample match the known patient mix?").',
      },
      {
        id: 'stats-21-q6', type: 'mcq', concept: 'association-vs-causation',
        prompt: 'The device × paid test gives p ≈ 0.009. Which conclusion is justified?',
        choices: [
          'Moving users to Web will increase upgrades',
          'Device and paid status are associated in this data; the test alone cannot say why',
          'iOS has the lowest conversion',
          '99.1% of the difference is real',
        ],
        answer: 1,
        explanation: 'χ² detects association, not causation (Web users may simply be a different audience). Android, not iOS, has the lowest rate. "99.1% real" misreads the p-value.',
      },
      {
        id: 'stats-21-q7', type: 'mcq', concept: 'chi-square-data',
        prompt: 'An analyst runs CHISQ.TEST on a table of **readmission percentages** (14.7, 21.0, 16.1, 17.8) instead of counts. What is wrong?',
        choices: [
          'Nothing; percentages are fine',
          'χ² must use counts: the statistic depends on the actual number of observations, so percentages give a meaningless p-value',
          'CHISQ.TEST only works for 2×2 tables',
          'Percentages need df = 1',
        ],
        answer: 1,
        explanation: 'The same percentages from 100 or 100,000 patients carry very different evidence. χ² scales with the counts, so feed it counts (and expected counts), never rates.',
      },
    ],
    takeaways: [
      'Chi-square tests compare observed counts with the counts expected under H₀: χ² = Σ (O − E)²/E.',
      'Goodness of fit: one variable vs an expected mix, df = k − 1. Independence: two variables, E = row × column / total, df = (r − 1)(c − 1).',
      'CHISQ.TEST(observed, expected) returns the p-value; CHISQ.DIST.RT(χ², df) converts a statistic.',
      'Use counts, need expected counts ≥ 5 (else merge or use Fisher\'s exact), and remember: association ≠ causation.',
    ],
    tips: [
      'Always show the rates next to the test result: "Web 24.9% vs Android 16.2% paid (χ² = 9.4, p = 0.009)". The test says "real"; the rates say "how big".',
      'Build the expected table with a single formula using mixed references, e.g. =$D2*B$5/$D$5, and fill it across.',
    ],
    reflection: 'Describe, step by step, how you would test whether churn differs across the Pro and Team plans, including how to compute the expected counts and what you would tell a product manager if p = 0.75.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-22',
    title: 'Bootstrap and simulation-based inference',
    minutes: 45,
    downloads: ['encounters'],
    widgets: ['clt-simulator'],
    objectives: [
      'Explain the bootstrap idea: resampling the sample to estimate a statistic\'s sampling distribution',
      'Build a percentile bootstrap confidence interval (e.g. for a median charge)',
      'Run a permutation test for a difference in means by hand on a small example',
      'Know when simulation methods beat formulas, and their limits',
    ],
    body: `
## Why simulate?

Formulas exist for means and proportions. But what is the SE of a **median** charge? Of a **ratio** like paid/charged? Of the **90th percentile** wait time? Formulas are messy or don't exist. Computers give a general answer: **simulate the sampling process**.

## The bootstrap

You'd like many samples from the population, but you only have one. The bootstrap's trick: **treat your sample as a stand-in for the population and resample from it, with replacement.**

\`\`\`text
1. From your sample of n values, draw n values WITH replacement (a "bootstrap sample").
2. Compute the statistic (median, mean, ratio…) on it.
3. Repeat B times (e.g. B = 10,000).
4. The spread of the B statistics estimates the SE; their 2.5th and 97.5th percentiles
   give a 95% "percentile" confidence interval.
\`\`\`

"With replacement" is essential: each bootstrap sample has the same size as the original, but some values appear 2–3 times and others not at all. The chance that a given observation is **left out** of a bootstrap sample is (1 − 1/n)ⁿ, which is about 1/e ≈ 37% for large n.

**Tiny example.** Sample = {3, 5, 8}. There are 3³ = 27 equally likely ordered bootstrap samples, e.g. {3, 3, 8}, {5, 8, 8}, {3, 5, 8}. Computing the median of each of the 27 gives the bootstrap distribution of the median.

### Worked example: median inpatient charge

Inpatient charges are very skewed: mean ≈ $13,368, but **median ≈ $5,146** (a few cancer and heart-failure stays pull the mean up). To put a CI on the median:

\`\`\`text
for b in 1..10,000:
    resample the 364 inpatient charges with replacement
    record the median
CI = (2.5th percentile, 97.5th percentile) of the 10,000 medians
\`\`\`

You'll run this in a few lines of Python (\`numpy.random.choice\` or \`scipy.stats.bootstrap\`) in the Python track. In Excel it is possible but clunky (a Data Table over \`INDEX(range, RANDBETWEEN(1, n))\`), so for now focus on the logic.

## Permutation (randomization) tests

To test H₀: "the group label doesn't matter" (no difference between A and B), simulate a world where it truly doesn't:

\`\`\`text
1. Compute the observed difference (e.g. mean_A − mean_B).
2. Pool all values, shuffle the labels, split into groups of the original sizes, recompute the difference.
3. Repeat many times (or enumerate every split if the data are tiny).
4. p-value = share of shuffled differences at least as extreme as the observed one.
\`\`\`

**Small example (enumerated).** Daily signups with a new landing page: A = {12, 15, 18}; old page: B = {9, 10, 11}. Observed difference = 15 − 10 = 5. There are C(6, 3) = 20 ways to split the six values into two groups of 3. Only **1** split (the actual one) gives a difference ≥ 5, so the one-sided p = 1/20 = 0.05. Two-sided (|difference| ≥ 5): 2/20 = 0.10.

With 3 days per group, even the most extreme possible result gives p = 0.05: tiny experiments simply can't produce strong evidence. That's a power lesson hiding in a permutation test.

## Bootstrap vs permutation

| | Bootstrap | Permutation test |
|---|---|---|
| Purpose | uncertainty of an estimate (SE, CI) | test of H₀ "no difference" |
| Resampling | **with** replacement, within the sample | **without** replacement, shuffling labels |
| Typical use | CI for median, percentile, ratio, model metric (AUC) | A/B tests with odd metrics, small samples |

## Limits

- The bootstrap can't fix a **biased or tiny** sample: it only knows the values you have. With n = 10 the "population" it imagines has only 10 distinct values.
- It does poorly for statistics that depend on extremes (the **maximum**, very high percentiles).
- Independence still matters: resample **whole patients or users** (clusters), not individual rows, when rows are correlated. This is a favorite A/B-testing interview detail (ratio metrics like revenue per session).
- Report B (the number of resamples) and fix a random seed so results are reproducible.

> **On the job:** healthcare analysts bootstrap CIs for median length of stay and cost; finance teams bootstrap Value-at-Risk and model-performance metrics; product data scientists use permutation tests and bootstrapped CIs for skewed metrics like revenue per user, where t-test assumptions are shaky.

### Try the widget

The CLT simulator's "Draw" buttons are resampling from a fixed population: the same mechanic as the bootstrap, except the bootstrap resamples **your sample** instead of the population. Set it to "Real: encounter total_charge", n = 30, and draw 1,000: the spread of those means is what a bootstrap would estimate from a single sample of 30.

> **Interview tip:** "How would you get a confidence interval for the median revenue per user?" → bootstrap: resample users with replacement, recompute the median many times, take the 2.5th and 97.5th percentiles. Mention resampling at the user level.
`,
    resources: [
      yt('statquest bootstrapping main ideas', 'Bootstrapping, main ideas'),
      yt('permutation test explained statistics', 'Permutation tests explained'),
      seeingTheory('"Frequentist Inference" and "Probability Distributions" chapters let you play with resampling ideas visually.'),
    ],
    practice: [
      {
        id: 'stats-22-p1', type: 'sql', concept: 'median',
        prompt: 'Compute the **median `total_charge` of Inpatient encounters** (n is even, so average the two middle values). Return `n`, `mean_charge`, `median_charge`, money rounded to 2 decimals.',
        starter: `WITH o AS (
  SELECT total_charge,
         ROW_NUMBER() OVER (ORDER BY total_charge) AS rn,
         COUNT(*) OVER () AS c
  FROM encounters WHERE encounter_type = 'Inpatient'
)
SELECT ...`,
        solution: `WITH o AS (
  SELECT total_charge,
         ROW_NUMBER() OVER (ORDER BY total_charge) AS rn,
         COUNT(*) OVER () AS c
  FROM encounters WHERE encounter_type = 'Inpatient'
)
SELECT MAX(c) AS n,
       ROUND(AVG(total_charge), 2) AS mean_charge,
       ROUND(AVG(CASE WHEN rn IN ((c + 1) / 2, (c + 2) / 2) THEN total_charge END), 2) AS median_charge
FROM o`,
        hint: 'With integer division, (c+1)/2 and (c+2)/2 are the two middle row numbers when c is even, and the same row when c is odd.',
        explanation: 'n = 364, mean ≈ $13,368.35, median ≈ **$5,145.64**. The mean is 2.6× the median: a few very expensive stays dominate. For a "typical stay cost" the median is more honest, and its uncertainty is exactly what the bootstrap is for.',
      },
      {
        id: 'stats-22-p2', type: 'numeric', concept: 'bootstrap-resampling',
        prompt: 'In a bootstrap with **n = 10** observations, what is the probability that one specific observation is **not included** in a given bootstrap sample? Round to 4 decimals.',
        answer: 0.3487, tolerance: 0.0002,
        hint: 'Each of the 10 draws misses it with probability 9/10, independently.',
        explanation: '(1 − 1/10)¹⁰ = 0.9¹⁰ ≈ **0.3487**. As n grows this approaches 1/e ≈ 0.368: roughly a third of the data is absent from each bootstrap sample, which is why bootstrap samples differ enough to show variability.',
      },
      {
        id: 'stats-22-p3', type: 'numeric', concept: 'permutation-test',
        prompt: 'Permutation test by enumeration: new landing page A = {22, 25, 19, 28}, old page B = {18, 20, 15, 21} (daily signups). Observed mean difference A − B = 5. Of the **70** ways to split the 8 values into two groups of 4, exactly **4** give a difference **≥ 5**. What is the **one-sided p-value**? Round to 4 decimals.',
        answer: 0.0571, tolerance: 0.0002,
        explanation: 'p = 4/70 ≈ **0.0571**. Two-sided (|difference| ≥ 5) it is 8/70 ≈ 0.114. Not significant at 0.05, even though every A day beat the B average: with 4 days per group the evidence is limited. No normality assumption was needed.',
      },
      {
        id: 'stats-22-p4', type: 'mcq', concept: 'bootstrap-ci',
        prompt: 'You computed 10,000 bootstrap medians of revenue per user. How do you get a **95% percentile bootstrap CI**?',
        choices: [
          'Mean of the 10,000 medians ± 1.96',
          'The 2.5th and 97.5th percentiles of the 10,000 medians',
          'The minimum and maximum of the 10,000 medians',
          'The original median ± 2 × the original SD',
        ],
        answer: 1,
        explanation: 'The middle 95% of the bootstrap distribution is the percentile interval: `PERCENTILE.INC(medians, 0.025)` and `PERCENTILE.INC(medians, 0.975)`. Min/max would be roughly a 99.99% range; the SD of the data is not the SE of the median.',
      },
      {
        id: 'stats-22-p5', type: 'computed', concept: 'median',
        prompt: 'In **encounters.csv**, compute the **median `total_charge` of Emergency encounters** (E = encounter_type, H = total_charge). Round to 2 decimals.',
        query: `WITH o AS (SELECT total_charge, ROW_NUMBER() OVER (ORDER BY total_charge) AS rn, COUNT(*) OVER () AS c FROM encounters WHERE encounter_type = 'Emergency') SELECT ROUND(AVG(total_charge), 2) FROM o WHERE rn IN ((c + 1) / 2, (c + 2) / 2)`,
        tolerance: 0.02,
        hint: '=MEDIAN(FILTER(H2:H3001, E2:E3001="Emergency"))',
        explanation: '`=MEDIAN(FILTER(H2:H3001,E2:E3001="Emergency"))` ≈ **$2,364.65** (exactly 2,364.645, the average of the two middle values), far below the mean of ≈ $6,229. If leadership asked for "a CI on the typical ER charge", you would bootstrap this median.',
      },
    ],
    quiz: [
      {
        id: 'stats-22-q1', type: 'mcq', concept: 'bootstrap-idea',
        prompt: 'What is the key idea of the bootstrap?',
        choices: [
          'Collect new samples from the population many times',
          'Resample the observed data with replacement to approximate the sampling distribution of a statistic',
          'Shuffle group labels to simulate the null hypothesis',
          'Fit a normal distribution and sample from it',
        ],
        answer: 1,
        explanation: 'The sample stands in for the population; resampling it with replacement mimics repeated sampling. Shuffling labels is a permutation test. Fitting a normal is a parametric simulation, not the (nonparametric) bootstrap.',
      },
      {
        id: 'stats-22-q2', type: 'mcq', concept: 'permutation-test',
        prompt: 'In a permutation test comparing two groups, what does shuffling the labels simulate?',
        choices: ['The alternative hypothesis', 'A world where the null hypothesis is true: the group label is unrelated to the outcome', 'Bootstrap confidence intervals', 'Measurement error'],
        answer: 1,
        explanation: 'If labels don\'t matter (H₀), any relabeling is as likely as the real one. The share of relabelings at least as extreme as the observed difference is the p-value.',
      },
      {
        id: 'stats-22-q3', type: 'numeric', concept: 'permutation-test',
        prompt: 'A = {12, 15, 18}, B = {9, 10, 11}. Of the 20 equal splits of these six values, how many give |mean₁ − mean₂| ≥ 5 (counting the observed split and its mirror image)? Enter the **two-sided p-value**. Round to 2 decimals.',
        answer: 0.1, tolerance: 0.001,
        explanation: 'Only {12,15,18} vs {9,10,11} gives +5 and its mirror gives −5: 2 of 20 → p = **0.10**. Six observations can never produce a two-sided p below 0.10, whatever the effect.',
      },
      {
        id: 'stats-22-q4', type: 'multi', concept: 'bootstrap-use',
        prompt: 'Where is the bootstrap especially useful? Select all that apply.',
        choices: [
          'A CI for the median length of stay',
          'A CI for a ratio metric like revenue per session',
          'Estimating the maximum possible transaction amount',
          'A CI for a model\'s AUC on a test set',
          'Fixing a sample that over-represents loyal customers',
        ],
        answers: [0, 1, 3],
        explanation: 'Medians, ratios and model metrics lack simple SE formulas, which is the bootstrap\'s sweet spot. It fails for extremes like the maximum (it can never exceed the sample max), and it cannot fix bias: it faithfully reproduces whatever is wrong with the sample.',
      },
      {
        id: 'stats-22-q5', type: 'numeric', concept: 'bootstrap-resampling',
        prompt: 'How many **ordered** bootstrap samples (draws with replacement, order matters) are possible from a sample of **n = 4** values?',
        answer: 256, tolerance: 0,
        explanation: '4 choices for each of 4 draws: 4⁴ = **256**. For n = 364 the number is astronomically large, which is why we draw a random B = 10,000 instead of enumerating.',
      },
      {
        id: 'stats-22-q6', type: 'mcq', concept: 'cluster-resampling',
        prompt: 'You bootstrap a CI for **revenue per session** in an A/B test. Each user has many sessions. What should you resample?',
        choices: ['Individual sessions', 'Users (with all their sessions)', 'Days', 'Nothing; use a t-test on sessions'],
        answer: 1,
        explanation: 'Sessions from the same user are correlated; the randomization unit is the user. Resampling sessions pretends you have far more independent data than you do, so the CI comes out too narrow. Resample users, then recompute total revenue / total sessions.',
      },
      {
        id: 'stats-22-q7', type: 'sql', concept: 'median',
        prompt: 'For **each `encounter_type`**, return `encounter_type`, `mean_charge` and `median_charge` (average the two middle values when n is even), rounded to 2 decimals.',
        solution: `WITH o AS (
  SELECT encounter_type, total_charge,
         ROW_NUMBER() OVER (PARTITION BY encounter_type ORDER BY total_charge) AS rn,
         COUNT(*) OVER (PARTITION BY encounter_type) AS c
  FROM encounters
)
SELECT encounter_type,
       ROUND(AVG(total_charge), 2) AS mean_charge,
       ROUND(AVG(CASE WHEN rn IN ((c + 1) / 2, (c + 2) / 2) THEN total_charge END), 2) AS median_charge
FROM o GROUP BY encounter_type`,
        hint: 'PARTITION BY encounter_type in both window functions, then a conditional AVG per group.',
        explanation: 'In every type the mean is well above the median: right skew everywhere. For skewed money metrics, report the median (with a bootstrap CI) alongside the mean, and use the mean when you need totals (mean × volume = total revenue).',
      },
    ],
    takeaways: [
      'Bootstrap: resample your sample with replacement, recompute the statistic many times; the percentiles give a CI.',
      'Permutation test: shuffle labels to simulate H₀; the p-value is the share of shuffles as extreme as the observed result.',
      'Simulation shines for medians, percentiles, ratios and model metrics; it cannot fix bias or tiny samples.',
      'Resample the independent unit (patient, user, account), not the rows inside it.',
    ],
    tips: [
      'When a metric is skewed (charges, revenue, wait times), quote the median and a bootstrap CI next to the mean.',
      'In Python you will do this with numpy in a loop or scipy.stats.bootstrap / permutation_test; keep the logic from this lesson in mind and the code will be easy.',
    ],
    reflection: 'Explain the bootstrap to a finance manager in three sentences, then explain why it would not help if the sample only contained customers who answered a survey.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-23',
    title: 'Statistical vs practical significance, errors and power',
    minutes: 55,
    widgets: ['ab-power', 'hypothesis-test'],
    objectives: [
      'Define Type I and Type II errors, α, β and power, with healthcare, finance and product examples',
      'Measure effect size with Cohen\'s d and absolute vs relative lift',
      'Recognize trivial-but-significant results at huge n and real-but-undetected effects at small n',
      'Correct for multiple comparisons (Bonferroni) and report results to stakeholders clearly',
    ],
    body: `
## Two ways to be wrong

| | H₀ actually true (no effect) | H₀ actually false (real effect) |
|---|---|---|
| **Reject H₀** | **Type I error** (false positive), probability α | correct: probability = **power** = 1 − β |
| **Fail to reject** | correct | **Type II error** (false negative), probability β |

| Context | Type I (false positive) | Type II (false negative) |
|---|---|---|
| Healthcare screening | healthy patient flagged, sent for an unnecessary biopsy | disease missed |
| Fraud detection | legitimate card blocked, angry customer | fraud gets through |
| A/B test | ship a feature that does nothing (wasted effort, maybe harm) | kill a feature that actually works |

Which error is worse depends on the costs, and that should guide α. Lowering α reduces Type I errors **but raises Type II errors** for the same n. The only way to reduce both is more data (or less noise).

## Power

**Power** = P(reject H₀ | a real effect of a given size exists). Convention: aim for **80%**. Power rises with:

- **larger effect size** (big differences are easy to see)
- **larger n** (smaller SE)
- **less variability** (smaller σ; pairing and stratification help)
- **larger α** (at the cost of more false positives)

Sample size per group for a two-sample comparison of means (two-sided α = 0.05, power 80%):

\`\`\`text
n per group ≈ 2 × (z₁₋α/₂ + z₁₋β)² / d²  = 2 × (1.960 + 0.842)² / d² ≈ 15.7 / d²

d = 0.5 → 63 per group      d = 0.2 → 393 per group      d = 0.06 → ~4,100 per group
\`\`\`

### A real effect we missed (our data)

The generator behind our synthetic data gives Medicaid inpatients a readmission risk about **6 points higher** (≈ 22% vs ≈ 16%). Yet the chi-square test in stats-21 gave p ≈ 0.68. Why? With only 81 Medicaid stays, the power to detect a 6-point gap is only about **22%**: we would miss it nearly 4 times out of 5. Detecting it reliably would take roughly **670 stays per group**. That is a **Type II error**, and the reason "not significant" must never be reported as "no difference".

## Effect size: how big, not just whether

**Cohen's d** (standardized mean difference):

\`\`\`text
d = (x̄₁ − x̄₂) / s_pooled        s_pooled = √( ((n₁−1)s₁² + (n₂−1)s₂²) / (n₁ + n₂ − 2) )
rough guide: 0.2 small, 0.5 medium, 0.8 large
\`\`\`

Commercial vs Medicaid mean charges: d ≈ (5,349.75 − 4,854.63) / 7,995 ≈ **0.06**: tiny relative to the spread, which is why the t-test wasn't significant (and to detect it you'd need ~4,100 encounters per group).

**Lift** (for rates, the language of product and marketing):

\`\`\`text
conversion 10.0% → 10.6%
absolute lift = 10.6 − 10.0 = +0.6 percentage points (pp)
relative lift = 0.6 / 10.0 = +6%
\`\`\`

Always say which one you mean. "+6%" and "+0.6 pp" describe the same result; mixing them up is a classic credibility killer in stakeholder meetings.

## Huge n: everything is significant

With very large samples, the SE becomes tiny and trivial differences become "significant":

\`\`\`text
1,000,000 users per group, conversion 10.0% vs 10.1%
SE ≈ √(0.1005 × 0.8995 × 2 / 1,000,000) ≈ 0.000425
z = 0.001 / 0.000425 ≈ 2.35,  p ≈ 0.019   → "significant", but a 0.1 pp lift
\`\`\`

Is a 0.1 pp lift worth the engineering and maintenance cost? That is a **business** question (practical significance), not a statistical one. Decide the **minimum effect that matters** (the MDE) before the test.

## Multiple comparisons

Each test at α = 0.05 has a 5% false-positive chance when H₀ is true. Run many tests and false positives pile up:

\`\`\`text
P(at least one false positive in m independent tests) = 1 − (1 − α)^m
m = 10 → 40%      m = 20 → 64%
\`\`\`

Our own data has an example. Encounter dates were generated uniformly at random, so weekday shouldn't matter, yet a chi-square goodness-of-fit test of encounters per weekday gives **χ² ≈ 12.9, df = 6, p ≈ 0.045**. That's a false positive, exactly the kind that happens 1 time in 20. If you'd scanned 20 such "patterns", you'd expect one like it.

**Bonferroni correction:** test each of m hypotheses at α/m (20 tests → 0.0025), or equivalently multiply each p-value by m. It's simple and conservative. (The Benjamini–Hochberg procedure, which controls the false discovery rate, is less conservative and common in genomics and large experiment platforms.) Other defenses: pre-register a **primary metric**, limit segments, and treat exploratory findings as hypotheses to re-test.

## Reporting results to stakeholders

A good result statement has **effect, uncertainty, evidence and decision**:

> "The new discharge checklist reduced average length of stay by **0.4 days** (95% CI 0.1 to 0.7; p = 0.01, n = 820 stays). At ~$2,500 per bed-day that is ≈ $1,000 per stay. We recommend rolling it out to the other two units, and we'll monitor readmissions to make sure shorter stays aren't driving returns."

And for a null result:

> "We saw no clear difference in readmission by payer (Medicaid 21% vs others 16%; p = 0.68). With 81 Medicaid stays the analysis could only reliably detect gaps of about 13 points or more, so a smaller difference could still exist; detecting a 6-point gap would take roughly 670 stays per group."

Avoid: "significant" without the size, "proved", "no effect" from a non-significant test, and p-values without n.

> **On the job:** experimentation platforms at product companies show MDE, power and lift with CIs; clinical studies are powered before enrollment; bank model-risk teams weigh false-positive vs false-negative costs when setting fraud thresholds. All of this is the same Type I/II trade-off.

### Try the widgets

In the **A/B power** calculator, set a 10% baseline and a 6% relative MDE: note how many users per group you need for 80% power. Halve the MDE and the required n roughly **quadruples**. Turn on the peeking simulation to see how checking results repeatedly inflates false positives (another multiple-comparisons problem). Then in the **hypothesis test** explorer, set α = 0.01 and watch the rejection region shrink: fewer false positives, more misses.

> **Interview tip:** "Your A/B test is significant with p = 0.001 but the lift is 0.05%. Ship it?" → Separate statistical from practical significance: check the CI on the lift, the cost of shipping, guardrail metrics and whether the effect is plausibly durable. "Significant" just means "probably not zero".
`,
    resources: [
      yt('statquest statistical power', 'Statistical power, clearly explained'),
      yt('statquest p-hacking multiple testing false discovery rate', 'p-hacking and multiple testing'),
      khan('type 1 and type 2 errors power', 'Type I/II errors and power'),
    ],
    practice: [
      {
        id: 'stats-23-p1', type: 'sql', concept: 'cohens-d',
        prompt: 'Compute **Cohen\'s d** for mean `total_charge`, **Commercial minus Medicaid** patients (join `patients`), using the pooled SD. Return one column `cohens_d`, rounded to 2 decimals.',
        starter: `WITH g AS (
  SELECT p.insurance_type AS ins, COUNT(*) AS n, AVG(e.total_charge) AS m,
         (SUM(e.total_charge*e.total_charge) - COUNT(*)*AVG(e.total_charge)*AVG(e.total_charge)) / (COUNT(*) - 1) AS v
  FROM encounters e JOIN patients p ON p.patient_id = e.patient_id
  WHERE p.insurance_type IN ('Commercial', 'Medicaid')
  GROUP BY p.insurance_type
)
SELECT ...`,
        solution: `WITH g AS (
  SELECT p.insurance_type AS ins, COUNT(*) AS n, AVG(e.total_charge) AS m,
         (SUM(e.total_charge*e.total_charge) - COUNT(*)*AVG(e.total_charge)*AVG(e.total_charge)) / (COUNT(*) - 1) AS v
  FROM encounters e JOIN patients p ON p.patient_id = e.patient_id
  WHERE p.insurance_type IN ('Commercial', 'Medicaid')
  GROUP BY p.insurance_type
)
SELECT ROUND((c.m - d.m) / sqrt(((c.n - 1) * c.v + (d.n - 1) * d.v) / (c.n + d.n - 2)), 2) AS cohens_d
FROM g c JOIN g d ON c.ins = 'Commercial' AND d.ins = 'Medicaid'`,
        hint: 's_pooled = sqrt(((n₁−1)v₁ + (n₂−1)v₂) / (n₁ + n₂ − 2)); d = (m₁ − m₂) / s_pooled.',
        explanation: 'd ≈ **0.06**: a $495 difference is tiny compared with a pooled SD of ≈ $7,995. Even if it were statistically significant with more data, it would be a very small effect.',
      },
      {
        id: 'stats-23-p2', type: 'numeric', concept: 'relative-lift',
        prompt: 'A new paywall design moves trial-to-paid conversion from **10.0%** to **10.6%**. What is the **relative lift in percent**? (Enter 6 for 6%.)',
        answer: 6, tolerance: 0.01,
        explanation: 'Relative lift = (10.6 − 10.0) / 10.0 = **6%**. The absolute lift is 0.6 percentage points. Report both: "+0.6 pp (+6% relative)".',
      },
      {
        id: 'stats-23-p3', type: 'numeric', concept: 'multiple-comparisons',
        prompt: 'An analyst tests a new feature across **20 independent segments**, each at α = 0.05, and the feature truly has no effect anywhere. What is the probability of **at least one** "significant" segment? Round to 3 decimals.',
        answer: 0.642, tolerance: 0.001,
        explanation: '1 − 0.95²⁰ ≈ **0.642**. Almost two-thirds of the time, a useless feature "wins" somewhere. Bonferroni would test each segment at 0.05/20 = 0.0025, bringing the family-wise error rate back to ≤ 5%.',
      },
      {
        id: 'stats-23-p4', type: 'numeric', concept: 'huge-n',
        prompt: 'An A/B test has **1,000,000 users per group**: control converts at 10.0%, treatment at 10.1%. Using the pooled rate 10.05%, compute z = (0.101 − 0.100) / √(p̄(1 − p̄)(2/n)). Round to 2 decimals.',
        answer: 2.35, tolerance: 0.01,
        explanation: 'SE = √(0.1005 × 0.8995 × 2/1,000,000) ≈ 0.000425; z ≈ **2.35**, two-sided p ≈ 0.019. Statistically significant, but only a 0.1-point (1% relative) lift. Whether it matters depends on revenue per conversion and cost, not on p.',
      },
      {
        id: 'stats-23-p5', type: 'numeric', concept: 'sample-size-power',
        prompt: 'How many subjects **per group** do you need to detect a standardized effect of **d = 0.2** with a two-sided α = 0.05 and 80% power? Use n = 2 × (1.960 + 0.8416)² / d² and round **up**.',
        answer: 393, tolerance: 0,
        explanation: '2 × 2.8016² / 0.04 = 2 × 7.849 / 0.04 ≈ 392.4 → **393** per group. For d = 0.5 you need only 63: small effects are expensive to detect, because n scales with 1/d².',
      },
    ],
    quiz: [
      {
        id: 'stats-23-q1', type: 'mcq', concept: 'type-errors',
        prompt: 'A fraud model flags a **legitimate** transaction and the card is declined. In hypothesis-testing terms (H₀: transaction is legitimate), what happened?',
        choices: ['Type I error (false positive)', 'Type II error (false negative)', 'Correct rejection', 'A power failure'],
        answer: 0,
        explanation: 'Rejecting a true H₀ ("legitimate") is a Type I error. Letting real fraud through would be a Type II error. Banks tune thresholds by weighing these two costs.',
      },
      {
        id: 'stats-23-q2', type: 'mcq', concept: 'power',
        prompt: 'What is **statistical power**?',
        choices: [
          'The probability that H₀ is true',
          'The probability of rejecting H₀ when a real effect (of a specified size) exists',
          '1 − p-value',
          'The probability of a Type I error',
        ],
        answer: 1,
        explanation: 'Power = 1 − β = P(detect | effect is real). It depends on effect size, n, variability and α. α is the Type I error rate; 1 − p has no useful meaning.',
      },
      {
        id: 'stats-23-q3', type: 'multi', concept: 'power',
        prompt: 'Which of these **increase power** (holding everything else fixed)? Select all that apply.',
        choices: ['Larger sample size', 'Smaller α (e.g. 0.01 instead of 0.05)', 'A larger true effect', 'Less variable outcome (e.g. pairing, better measurement)', 'Switching from a one-sided to a two-sided test'],
        answers: [0, 2, 3],
        explanation: 'More n, bigger effects and less noise all raise power. A smaller α makes rejection harder (lower power). A two-sided test splits α across two tails, so it has slightly *less* power in the direction you care about.',
      },
      {
        id: 'stats-23-q4', type: 'numeric', concept: 'bonferroni',
        prompt: 'You will compare readmission rates across **10 hospital units** pairwise against a reference unit (10 tests). Using **Bonferroni** with a family-wise α = 0.05, what per-test significance level should you use? Round to 3 decimals.',
        answer: 0.005, tolerance: 0.0001,
        explanation: '0.05 / 10 = **0.005**. Equivalently, multiply each p-value by 10 and compare with 0.05.',
      },
      {
        id: 'stats-23-q5', type: 'mcq', concept: 'practical-significance',
        prompt: 'A test on 4 million users finds a significant (p < 0.001) increase in average session length of **0.8 seconds** (95% CI 0.5 to 1.1 s). What is the best summary?',
        choices: [
          'A large, important improvement: p < 0.001',
          'The effect is real but very small; whether it matters is a business judgment',
          'The result is a false positive because n is too large',
          'The CI includes zero',
        ],
        answer: 1,
        explanation: 'Huge n makes tiny effects detectable. The CI says the true effect is between 0.5 and 1.1 seconds: almost certainly real, almost certainly small. Large n does not cause false positives, and the CI excludes 0.',
      },
      {
        id: 'stats-23-q6', type: 'mcq', concept: 'type-ii-error',
        prompt: 'In our data, Medicaid inpatients were generated with a ~6-point higher readmission risk, but the chi-square test gave p ≈ 0.68. What is the best explanation?',
        choices: [
          'The test proves there is no difference',
          'A Type I error',
          'A Type II error: with only 81 Medicaid stays, power to detect a 6-point gap is about 22%',
          'Chi-square tests cannot detect differences in rates',
        ],
        answer: 2,
        explanation: 'A real effect that the test failed to detect is a Type II error, caused by low power (small n for a modest effect). The fix is more data (≈ 670 stays per group for 80% power), not a different conclusion from the same data.',
      },
      {
        id: 'stats-23-q7', type: 'numeric', concept: 'cohens-d',
        prompt: 'Average onboarding time: old flow 52 min, new flow 48 min, pooled SD 10 min. What is **Cohen\'s d** (old − new)? Round to 2 decimals.',
        answer: 0.4, tolerance: 0.001,
        explanation: 'd = (52 − 48) / 10 = **0.40**: a small-to-medium effect (between 0.2 and 0.5). With 63 per group you would have 80% power for d = 0.5, but you need ≈ 99 per group for d = 0.4.',
      },
      {
        id: 'stats-23-q8', type: 'mcq', concept: 'reporting',
        prompt: 'Which result statement is best for a hospital leadership audience?',
        choices: [
          '"The program was significant (p = 0.01)."',
          '"The program reduced average stay by 0.4 days (95% CI 0.1–0.7, p = 0.01, 820 stays), worth about $1,000 per stay; we recommend expanding it and monitoring readmissions."',
          '"We are 99% sure the program works."',
          '"p < 0.05, so the program definitely works and will save money."',
        ],
        answer: 1,
        explanation: 'It gives the effect size, uncertainty, evidence, sample size, business impact and a decision with a guardrail. (A) has no size; (C) misreads p as a probability about the hypothesis; (D) overclaims.',
      },
    ],
    takeaways: [
      'Type I = false positive (rate α); Type II = false negative (rate β); power = 1 − β, aim for 80% and plan n before testing.',
      'Statistical significance says "probably not zero"; effect size (Cohen\'s d, absolute and relative lift) and the CI say "how big".',
      'Huge samples make trivial effects significant; small samples miss real effects. "Not significant" ≠ "no difference".',
      'Many tests inflate false positives (1 − 0.95^m); use Bonferroni (α/m) or a pre-registered primary metric, and report all tests.',
    ],
    tips: [
      'Use the four-part template in every write-up: effect (with units), 95% CI, p-value with n, and the decision or next step.',
      'Always say "percentage points" for absolute changes in rates and "%" for relative changes.',
    ],
    reflection: 'Your PM says: "The test wasn\'t significant, so the feature does nothing." Explain, using power and confidence intervals, what you would check and how you would phrase the conclusion instead.',
  },
];
