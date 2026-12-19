import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const khan = (q: string, title: string) => ({ title: `Khan Academy: ${title}`, url: `https://www.khanacademy.org/search?page_search_query=${encodeURIComponent(q)}`, kind: 'practice' as const, note: 'Search results: pick the lesson that matches' });
const openIntro = (note: string) => ({ title: 'OpenIntro Statistics (free textbook)', url: 'https://www.openintro.org/book/os/', kind: 'reading' as const, note });
const seeingTheory = (note: string) => ({ title: 'Seeing Theory (interactive, Brown University)', url: 'https://seeing-theory.brown.edu/', kind: 'practice' as const, note });
const kohavi = { title: 'Trustworthy Online Controlled Experiments (Kohavi, Tang, Xu): book site', url: 'https://experimentguide.com/', kind: 'reading' as const, note: 'The standard industry reference on A/B testing; worth reading before product DS interviews' };

/** Reused SQL fragment: 1 if the user has an event with this name. */
const hasEvent = (name: string, alias = 'u') => `EXISTS (SELECT 1 FROM events e WHERE e.user_id = ${alias}.user_id AND e.event_name = '${name}')`;

// =====================================================================
// Module: Experimentation (A/B testing)
// =====================================================================
export const statsAbLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'stats-28',
    title: 'Designing an A/B test',
    minutes: 50,
    objectives: [
      'Write a testable hypothesis with one primary metric, secondary metrics and guardrails',
      'Choose the randomization unit (user, session, request, cluster) and explain the trade-offs',
      'Plan duration around weekly cycles, seasonality and novelty',
      'Pre-register the analysis plan before looking at results',
      'Compute baseline rates in SQL to start the design',
    ],
    body: `
## Why experiments?

An **A/B test** (randomized controlled experiment) is the cleanest way to answer a *causal* question: "did the change **cause** the difference?" Randomization makes the two groups alike in every way, measured or not, except for the change. Any difference beyond chance is caused by the treatment.

Everything else in analytics (dashboards, correlations, before/after comparisons) has to fight confounders. Experiments avoid that problem by design, which is why product companies run thousands of them a year and why **product data science interviews in Austin and LA almost always include an A/B testing case**.

## The design checklist

Interviewers want to hear a structured plan. Use this order:

| Step | Question to answer | Onboarding example |
|---|---|---|
| 1. Goal & hypothesis | What change, for whom, and what do we expect? | "A 3-step guided onboarding will increase the share of new users who create a project in week 1." |
| 2. Primary metric | One metric that decides ship / no-ship | Week-1 project creation rate (per user) |
| 3. Secondary metrics | Help explain *why* | Onboarding completion, time to first project |
| 4. Guardrail metrics | Must **not** get worse | Signup-to-onboarding drop-off, app crashes, support tickets, page load time |
| 5. Randomization unit | Who gets assigned? | User (account id) |
| 6. Population / trigger | Who is eligible? | New signups only, all devices |
| 7. Size & duration | How many users, how long? | From a power analysis (next lesson), rounded up to full weeks |
| 8. Analysis plan | Which test, which α, which segments? | Two-proportion z-test, α = 0.05 two-sided, pre-declared segments: device |

### A good hypothesis

> "If we **[change]**, then **[metric]** will **[direction]** for **[population]**, because **[reason]**."

The *because* matters: it tells you which secondary metrics to look at if the result surprises you.

### Primary metric: one decision metric

Pick **one** primary metric (often called the **OEC**, overall evaluation criterion). It should be:

- **aligned** with long-term value (retention, revenue), not just a click
- **sensitive**: it moves within the test window
- **attributable**: measured per randomization unit

Many metrics are "nice to know". Only one decides. With five "primary" metrics you have a multiple-testing problem (lesson stats-31).

### Guardrail metrics

Guardrails protect the business and the user: latency, errors, unsubscribes, refunds, complaint rate. A change that lifts conversion by 2% but doubles crash rate is not a win.

## Randomization unit

| Unit | Use when | Risk |
|---|---|---|
| **User** (account / device id) | Almost always for UI and product changes | Logged-out users may get new ids (cookie churn) |
| **Session** | Changes with no memory between visits (e.g. search ranking tweaks) | Same person sees both versions → inconsistent experience, learning carries over |
| **Request / page view** | Backend changes invisible to users (e.g. latency of an API) | Can't measure user-level outcomes like retention |
| **Cluster** (clinic, city, school) | Users influence each other, or treatment is delivered by staff | Far fewer independent units → needs more data (stats-32) |

**Rule:** randomize at the level where you measure the outcome, or above it. If the metric is "share of *users* who convert", randomize users. Analyze at the same unit you randomized.

## Duration and seasonality

- Run for **whole weeks** (at least 1, usually 2). Weekday and weekend users behave differently: a test that runs Monday to Thursday overrepresents weekday users.
- Avoid unusual periods (Black Friday, open enrollment for health plans, tax season for finance apps) unless that period *is* the question.
- Watch for **novelty** (users click the shiny new thing, then stop) and **primacy** (users resist change at first). Both fade with time (stats-31).
- Decide the end date **in advance** from the power analysis. Do not stop early because the result "looks significant" (peeking, stats-31).

## Pre-registration

Before launch, write a short doc (the "experiment brief"): hypothesis, primary/secondary/guardrail metrics, unit, population, sample size, duration, α, test, segments you will look at, and the decision rule ("ship if the primary metric improves with p < 0.05 and no guardrail degrades by more than X"). This protects you from **HARKing** (hypothesizing after results are known) and from slicing the data until something is significant.

> **On the job (product):** At most tech companies an experiment platform (Optimizely, Statsig, Eppo, LaunchDarkly or an in-house tool) handles assignment. Your job as analyst: write the brief, pick metrics, size the test, check health, analyze, and write the readout.

> **On the job (healthcare):** A hospital wants to know if **reminder text messages** reduce missed appointments or 30-day readmissions. Randomize **patients** (not appointments: one patient with several appointments would get both versions). Primary metric: no-show rate. Guardrails: opt-out rate, complaints. Healthcare experiments also need ethics review (IRB or a quality-improvement review), informed consent rules and HIPAA-compliant data. Sometimes randomizing whole clinics is required because the staff deliver the intervention.

> **On the job (finance):** Banks test credit-card offer emails, fraud-alert wording and app flows. Lending and pricing tests are constrained by fair-lending law, so many changes go through compliance first.

## Your turn: baselines in SQL

Every design starts with the current (baseline) value of the primary metric. In our product data, a user "completed onboarding" if they have an \`onboarding_complete\` event. The pattern:

\`\`\`sql
SELECT u.device,
       COUNT(*) AS users,
       ROUND(100.0 * AVG(EXISTS (SELECT 1 FROM events e
                                 WHERE e.user_id = u.user_id
                                   AND e.event_name = 'onboarding_complete')), 2) AS onboarded_pct
FROM users u
GROUP BY u.device;
\`\`\`

\`EXISTS (…)\` returns 1 or 0 per user, so its average is a rate. One row per **user** (the randomization unit), not per event.

> **Interview tip:** When asked "How would you test X?", walk through the checklist out loud: hypothesis → primary metric → guardrails → unit → sample size and duration → analysis → decision. Then mention one risk specific to the case (network effects, novelty, seasonality). Structure beats cleverness.
`,
    resources: [
      yt('how to design an A/B test data science interview', 'A/B test design for interviews'),
      kohavi,
      openIntro('Chapter 1 covers experiments vs observational studies'),
    ],
    practice: [
      {
        id: 'stats-28-p1', type: 'sql', concept: 'ab-baseline',
        prompt: 'Baseline for the onboarding test: for each `device`, return `device`, `users` (number of users) and `onboarded_pct` = percent of users with at least one `onboarding_complete` event, rounded to 2 decimals.',
        starter: 'SELECT u.device,\n       COUNT(*) AS users,\n       \nFROM users u\nGROUP BY u.device;',
        solution: `SELECT u.device, COUNT(*) AS users, ROUND(100.0 * AVG(${hasEvent('onboarding_complete')}), 2) AS onboarded_pct FROM users u GROUP BY u.device`,
        hint: "Use AVG(EXISTS (SELECT 1 FROM events e WHERE e.user_id = u.user_id AND e.event_name = 'onboarding_complete')) and multiply by 100.0.",
        explanation: 'In our data about 83–87% of users complete onboarding (Web is highest). A high baseline like this leaves little room to improve, so a test of a new onboarding flow might pick a *downstream* metric such as week-1 project creation as primary, with onboarding completion as secondary.',
      },
      {
        id: 'stats-28-p2', type: 'mcq', concept: 'randomization-unit',
        prompt: 'You are testing a redesigned onboarding flow. The primary metric is "share of new users who create a project in their first week". What should the randomization unit be?',
        choices: ['Page view', 'Session', 'User (account id)', 'Day of the week'],
        answer: 2,
        explanation: 'The metric is per user and onboarding is a multi-session experience, so randomize users. **Session**-level would show some users both flows, mixing the treatments. **Page view** is for invisible backend changes. Randomizing by **day** (a switchback) is for marketplace interference, not this case.',
      },
      {
        id: 'stats-28-p3', type: 'multi', concept: 'guardrail-metrics',
        prompt: 'Which are good **guardrail** metrics for the onboarding test? (Select all.)',
        choices: ['App crash rate', 'Share of signups who abandon before finishing onboarding', 'Week-1 project creation rate', 'Support tickets per 1,000 new users', 'Time to load the first screen'],
        answers: [0, 1, 3, 4],
        explanation: 'Guardrails are things that must not get worse: stability (crashes), drop-off, support load and speed. **Week-1 project creation** is the *primary* metric: the one the change is supposed to move.',
      },
      {
        id: 'stats-28-p4', type: 'sql', concept: 'ab-baseline',
        prompt: 'Healthcare baseline: a hospital plans a reminder-text program for discharged patients. Using **Inpatient** encounters only, return `inpatient_stays` (count), `readmissions` (sum of `readmitted_30d`) and `readmit_pct` (percent readmitted, 2 decimals).',
        solution: "SELECT COUNT(*) AS inpatient_stays, SUM(readmitted_30d) AS readmissions, ROUND(100.0 * AVG(readmitted_30d), 2) AS readmit_pct FROM encounters WHERE encounter_type = 'Inpatient'",
        hint: "Filter WHERE encounter_type = 'Inpatient'. readmitted_30d is 0/1, so AVG gives the rate.",
        explanation: 'In our data the 30-day readmission rate is about 17% (62 of 364 stays). That is the baseline the power analysis will use. Note that only ~364 stays exist: a small hospital would need years of data to detect a modest drop, which is why health systems often pool several hospitals or use a cluster design.',
      },
    ],
    quiz: [
      {
        id: 'stats-28-q1', type: 'mcq', concept: 'ab-hypothesis',
        prompt: 'Which is the best-formed hypothesis for an experiment?',
        choices: [
          'The new onboarding will be better.',
          'If we add a 3-step guided onboarding for new signups, the week-1 project creation rate will increase, because users will understand how to start a project.',
          'We will test many things and see which metrics move.',
          'Onboarding completion and retention and revenue will all improve by at least 10%.',
        ],
        answer: 1,
        explanation: 'A good hypothesis names the change, the population, one metric, the direction and the reason. "Better" is not measurable; "see what moves" invites p-hacking; promising three metrics at once creates multiple-testing problems and an arbitrary 10% target.',
      },
      {
        id: 'stats-28-q2', type: 'mcq', concept: 'ab-duration',
        prompt: 'The power analysis says you need 9 days of traffic. You launch on a Wednesday. When should you plan to stop?',
        choices: ['After exactly 9 days (Friday of next week)', 'After 14 days (two full weeks)', 'As soon as the p-value drops below 0.05', 'After 7 days, since a week is enough'],
        answer: 1,
        explanation: 'Round **up to whole weeks** so every weekday is represented equally: 14 days. Stopping at 9 days overweights some weekdays; stopping on p < 0.05 is peeking (inflates false positives); 7 days is below the required sample size.',
      },
      {
        id: 'stats-28-q3', type: 'mcq', concept: 'randomization-unit',
        prompt: 'A team randomizes a new checkout design by **session** and measures purchases per user. What is the main problem?',
        choices: [
          'Sessions are too large a unit',
          'The same user can see both designs, so treatment effects mix and user-level outcomes cannot be attributed to one variant',
          'Session randomization always causes sample ratio mismatch',
          'There is no problem; session randomization gives more data',
        ],
        answer: 1,
        explanation: 'Users who return see both versions: their behavior reflects a mix, the experience is inconsistent, and the analysis unit (user) differs from the randomization unit (session). Session randomization does not automatically cause SRM, and "more rows" is not more independent information.',
      },
      {
        id: 'stats-28-q4', type: 'sql', concept: 'ab-baseline',
        prompt: 'Baseline for a pricing-page test whose primary metric is **upgrade rate**. For each `acquisition_channel`, return `acquisition_channel`, `users` and `upgrade_pct` = percent of users with at least one `upgrade` event, rounded to 2 decimals.',
        solution: `SELECT u.acquisition_channel, COUNT(*) AS users, ROUND(100.0 * AVG(${hasEvent('upgrade')}), 2) AS upgrade_pct FROM users u GROUP BY u.acquisition_channel`,
        hint: "Same EXISTS pattern with e.event_name = 'upgrade', grouped by acquisition_channel.",
        explanation: 'In our data upgrade rates range from about 16% (Paid Search) to 26% (Referral); overall about 19.7%. Baselines by segment help you decide whether to target a segment and which pre-declared segments to report.',
      },
      {
        id: 'stats-28-q5', type: 'multi', concept: 'pre-registration',
        prompt: 'Which items belong in a pre-registration (experiment brief) **before** launch? (Select all.)',
        choices: ['Primary metric and decision rule', 'Required sample size and planned end date', 'The segments you will analyze', 'The observed p-value', 'Guardrail metrics and their tolerances'],
        answers: [0, 1, 2, 4],
        explanation: 'Everything that defines the analysis is fixed in advance. The p-value is an *output*: it can only be known after the test, and writing the plan after seeing it defeats the purpose.',
      },
      {
        id: 'stats-28-q6', type: 'mcq', concept: 'randomization-unit',
        prompt: 'A health system tests a new discharge-education program delivered by nurses. Nurses work across all patients on their unit. Which design is most appropriate?',
        choices: ['Randomize individual patients', 'Randomize hospital units or clinics (cluster randomization)', 'Randomize by day of the week the patient was admitted', 'No randomization; compare this year to last year'],
        answer: 1,
        explanation: 'Nurses trained in the new program will use it with *every* patient on their unit, so control patients on the same unit would be "contaminated". Randomizing **units/clinics** avoids this spillover (at the cost of needing more patients). Before/after comparisons are confounded by everything else that changed over the year.',
      },
      {
        id: 'stats-28-q7', type: 'mcq', concept: 'primary-metric',
        prompt: 'For a new "share project" button, which primary metric best balances sensitivity and alignment with long-term value?',
        choices: ['Clicks on the share button', 'Share of users who share at least one project in 14 days', 'Total page views', '12-month revenue per user'],
        answer: 1,
        explanation: 'Button clicks are sensitive but can rise without real value (accidental clicks). 12-month revenue is aligned but will not move measurably within a 2-week test. A user-level "did a meaningful share" rate is both attributable and sensitive. Page views are a vanity metric here.',
      },
    ],
    takeaways: [
      'An experiment needs: hypothesis, one primary metric, guardrails, a randomization unit, a sample size, a duration and a pre-registered analysis plan.',
      'Randomize at the unit where the outcome is measured (usually the user) and analyze at that same unit.',
      'Run whole weeks and decide the end date in advance.',
      'Start every design with a baseline rate computed one row per randomization unit.',
    ],
    tips: [
      'Keep a one-page experiment brief template. Filling it in before every test (even practice ones) builds exactly the habit interviewers test for.',
    ],
    reflection: 'Design an A/B test for the hospital reminder-text program: hypothesis, primary metric, two guardrails, randomization unit and why, and how long you would run it.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-29',
    title: 'Sample size and power',
    minutes: 55,
    objectives: [
      'Define α, power, baseline rate and minimum detectable effect (MDE)',
      'Compute the per-group sample size for a two-proportion test',
      'Explain why halving the MDE roughly quadruples the sample size',
      'Turn a sample size into a runtime using daily traffic from SQL',
    ],
    body: `
## Four ingredients

Before a test you choose:

| Ingredient | Meaning | Typical value |
|---|---|---|
| **Baseline rate** p₁ | Current value of the metric (from SQL) | e.g. 20% upgrade rate |
| **MDE** (minimum detectable effect) | The smallest true effect worth detecting | e.g. +10% relative (20% → 22%) |
| **α** (significance level) | False positive rate you accept when there is no effect | 0.05 (two-sided) |
| **Power** (1 − β) | Chance of detecting the effect *if* it is truly the MDE | 0.80 |

**Power** is the probability the test says "significant" when the true effect equals the MDE. With 80% power, a real effect of that size is missed 20% of the time (a Type II error, β).

### Relative vs absolute MDE

From 20% to 22% is **+2 percentage points (absolute)** or **+10% (relative)**. Always say which. Product teams usually talk relative ("a 10% lift"); the formula needs absolute.

## The formula (two-proportion z-test, per group)

\`\`\`text
n per group = ( z₁₋α/₂ · √(2·p̄·(1 − p̄)) + z₁₋β · √(p₁(1 − p₁) + p₂(1 − p₂)) )²  /  (p₂ − p₁)²

p̄ = (p₁ + p₂) / 2
z₁₋α/₂ = 1.96 for α = 0.05 two-sided
z₁₋β   = 0.84 for 80% power  (1.28 for 90%)
\`\`\`

**Rule of thumb** (α = 0.05, power = 80%): n per group ≈ 16 · σ² / δ², where for a proportion σ² = p(1 − p) and δ is the absolute MDE. It is a quick sanity check, typically within ~10% of the exact formula.

### Worked example (product)

Baseline upgrade rate in our data ≈ 19.7%. Round to p₁ = 0.20 and target p₂ = 0.22 (10% relative lift):

\`\`\`text
p̄ = 0.21
term 1 = 1.96 · √(2 · 0.21 · 0.79)        = 1.96 · 0.5761 = 1.1291
term 2 = 0.8416 · √(0.20·0.80 + 0.22·0.78) = 0.8416 · 0.5763 = 0.4850
n = (1.1291 + 0.4850)² / 0.02² = 2.6053 / 0.0004 ≈ 6,510 users per group
\`\`\`

Total ≈ 13,020 users.

## Why small MDEs need huge samples

δ is **squared** in the denominator. Halve the MDE and n roughly **quadruples**:

| Baseline 20% → | Absolute MDE | n per group |
|---|---|---|
| 24% | 4 pts | ≈ 1,683 |
| 22% | 2 pts | ≈ 6,510 |
| 21% | 1 pt | ≈ 25,583 |

Low baselines are also expensive: detecting 5% → 5.5% needs ≈ 31,234 per group. This is why big tech can detect 0.5% lifts (millions of users) while a startup must aim for big swings.

**Open the widget below.** Set baseline 20% and MDE 10%, read the required n, then drag the MDE to 5% and watch it roughly quadruple. Switch power from 80% to 90% and α from 0.05 to 0.01: both raise n. Leave the peeking toggle for lesson stats-31.

## From sample size to runtime (SQL)

Runtime = total users needed ÷ eligible users per day. Our app gets new signups every day; average daily signups:

\`\`\`sql
SELECT COUNT(*) AS total_users,
       CAST(julianday(MAX(signup_date)) - julianday(MIN(signup_date)) + 1 AS INTEGER) AS days,
       ROUND(COUNT(*) / (julianday(MAX(signup_date)) - julianday(MIN(signup_date)) + 1), 2) AS avg_daily_signups
FROM users;
\`\`\`

About **4.11 new users per day**. The 20% → 22% test needs 13,020 users ÷ 4.11 ≈ **3,168 days** (almost 9 years!). The lesson is real: **a small product cannot detect small effects**. Options:

1. Accept a **larger MDE** (only test bold changes).
2. Use a **more sensitive metric** (closer to the change, higher baseline, less variance).
3. Reduce variance (CUPED, stats-32).
4. Include more traffic (all users, not just new signups) if the change applies to them.
5. Decide **without** an A/B test (qualitative research, staged rollout with monitoring).

Then round the runtime up to whole weeks.

> **On the job (healthcare):** With a 17% readmission baseline, detecting a drop to 15% needs ≈ 5,300 discharges per group. A single small hospital cannot do that in a year, so health systems pool hospitals or run multi-site trials.

> **On the job (finance):** Fraud is rare (about 1% of transactions in our data). Rare outcomes need enormous samples, so fraud-model changes are usually evaluated on historical labeled data (backtesting) before any live test.

> **Interview tip:** A classic question: "We ran the test for a week and the result wasn't significant. Can we conclude the feature has no effect?" Answer: not necessarily. Check whether the test was **powered** for a meaningful MDE. An underpowered null result is "we don't know", not "no effect". Report the confidence interval: it shows which effects are still plausible.
`,
    widgets: ['ab-power'],
    resources: [
      yt('statquest power analysis', 'StatQuest: power analysis'),
      yt('A/B test sample size calculation minimum detectable effect', 'A/B test sample size and MDE'),
      seeingTheory('Frequentist Inference chapter: confidence intervals and testing, visually'),
    ],
    practice: [
      {
        id: 'stats-29-p1', type: 'numeric', concept: 'sample-size',
        prompt: 'Baseline conversion 10%. You want to detect an increase to 12% with α = 0.05 (two-sided) and 80% power. Using the two-proportion formula from the lesson (z = 1.96 and 0.8416), how many users **per group** are needed? Round **up** to a whole number.',
        answer: 3841, tolerance: 5,
        hint: 'p̄ = 0.11. term 1 = 1.96·√(2·0.11·0.89); term 2 = 0.8416·√(0.10·0.90 + 0.12·0.88). Square their sum, divide by 0.02².',
        explanation: 'p̄ = 0.11. term 1 = 1.96 · √0.1958 = 0.8673; term 2 = 0.8416 · √0.1956 = 0.3722. (0.8673 + 0.3722)² / 0.0004 = 1.5364 / 0.0004 ≈ **3,841** per group (7,682 total).',
      },
      {
        id: 'stats-29-p2', type: 'sql', concept: 'test-runtime',
        prompt: 'Measure traffic. From `users`, return `total_users`, `days` (number of calendar days from the first to the last `signup_date`, inclusive, as an integer) and `avg_daily_signups` (total_users / days, 2 decimals).',
        solution: 'SELECT COUNT(*) AS total_users, CAST(julianday(MAX(signup_date)) - julianday(MIN(signup_date)) + 1 AS INTEGER) AS days, ROUND(COUNT(*) / (julianday(MAX(signup_date)) - julianday(MIN(signup_date)) + 1), 2) AS avg_daily_signups FROM users',
        hint: 'julianday(MAX(signup_date)) - julianday(MIN(signup_date)) + 1 gives the inclusive number of days.',
        explanation: '1,500 users over 365 days ≈ **4.11 signups per day**. Dividing by the number of distinct signup dates instead (356) would overstate traffic: days with zero signups still pass on the calendar.',
      },
      {
        id: 'stats-29-p3', type: 'sql', concept: 'test-runtime',
        prompt: 'The test from practice 1 needs **3,841 users per group** (two groups) of new signups. Using the average daily signups from the full date range, return one column `days_needed` = total users needed ÷ signups per day, rounded **up** to a whole number (use `ceil`).',
        solution: 'WITH t AS (SELECT COUNT(*) / (julianday(MAX(signup_date)) - julianday(MIN(signup_date)) + 1) AS per_day FROM users) SELECT CAST(ceil(2 * 3841 / per_day) AS INTEGER) AS days_needed FROM t',
        hint: 'Compute per_day in a CTE, then ceil(2 * 3841 / per_day). Do not round per_day first.',
        explanation: '7,682 users ÷ 4.11 per day ≈ **1,870 days** (over 5 years). In real life you would push for a larger MDE, a more sensitive metric, or a non-experimental decision. Always do this runtime check *before* promising stakeholders a test.',
      },
      {
        id: 'stats-29-p4', type: 'numeric', concept: 'sample-size',
        prompt: 'Use the rule of thumb n ≈ 16·p(1 − p)/δ² for baseline p = 0.10 and absolute MDE δ = 0.02. How many users per group?',
        answer: 3600, tolerance: 1,
        explanation: '16 · 0.10 · 0.90 / 0.0004 = **3,600**. The exact formula gave 3,841; the rule of thumb is a fast sanity check (it uses only the baseline variance).',
      },
      {
        id: 'stats-29-p5', type: 'mcq', concept: 'mde',
        prompt: 'A PM asks to detect a 1% relative lift instead of 4%, keeping everything else the same. Roughly how does the required sample size change?',
        choices: ['It stays the same', 'About 4× larger', 'About 16× larger', 'About 4× smaller'],
        answer: 2,
        explanation: 'n scales with 1/δ². The MDE shrinks by 4×, so n grows by about 4² = **16×**. That is why MDE is a business decision ("what lift is worth shipping?") negotiated with the PM, not just a stats input.',
      },
    ],
    quiz: [
      {
        id: 'stats-29-q1', type: 'numeric', concept: 'sample-size',
        prompt: 'Baseline 5%, target 6% (a 20% relative lift), α = 0.05 two-sided, power 80%. Using the formula (z = 1.96 and 0.8416), how many users **per group**? Round up.',
        answer: 8158, tolerance: 10,
        explanation: 'p̄ = 0.055. term 1 = 1.96·√(2·0.055·0.945) = 1.96·0.3224 = 0.6319; term 2 = 0.8416·√(0.0475 + 0.0564) = 0.8416·0.3223 = 0.2713. (0.9032)² / 0.01² ≈ **8,158** per group. You can confirm with the widget (baseline 5%, MDE 20%).',
      },
      {
        id: 'stats-29-q2', type: 'multi', concept: 'power',
        prompt: 'Holding everything else fixed, which changes **increase** the required sample size? (Select all.)',
        choices: ['Lowering α from 0.05 to 0.01', 'Raising power from 80% to 90%', 'Increasing the MDE from 2 to 4 points', 'Using a noisier metric (higher variance)', 'Reducing variance with CUPED'],
        answers: [0, 1, 3],
        explanation: 'Stricter α and higher power both need more evidence; higher variance needs more data. A **larger** MDE and **lower** variance both *reduce* the sample size.',
      },
      {
        id: 'stats-29-q3', type: 'mcq', concept: 'power',
        prompt: 'What does "80% power" mean?',
        choices: [
          'There is an 80% chance the treatment works',
          'If the true effect equals the MDE, the test will be significant 80% of the time',
          'The p-value will be below 0.80',
          '80% of users will see the treatment',
        ],
        answer: 1,
        explanation: 'Power is a property of the design under a specific assumed effect. It is not the probability the treatment works (that would be a Bayesian posterior), and it has nothing to do with the p-value threshold or traffic split.',
      },
      {
        id: 'stats-29-q4', type: 'numeric', concept: 'test-runtime',
        prompt: 'A test needs 12,000 users per group (two groups). 3,000 eligible users arrive per day, split 50/50. Following the "whole weeks" rule, how many **days** should the test run?',
        answer: 14, tolerance: 0,
        explanation: '24,000 ÷ 3,000 = 8 days of traffic, rounded **up to whole weeks** = **14 days**. Running only 8 days would overweight one weekday.',
      },
      {
        id: 'stats-29-q5', type: 'mcq', concept: 'mde',
        prompt: 'How should the MDE be chosen?',
        choices: [
          'As small as possible, always',
          'The smallest effect that would change the decision, e.g. the lift needed to pay for building and maintaining the feature',
          'Whatever value makes the test finish in one day',
          'Equal to the observed effect after the test',
        ],
        answer: 1,
        explanation: 'The MDE is a business threshold. Too small → impossible sample sizes; chosen for convenience → underpowered for what matters; chosen after the test ("observed power") is circular and meaningless.',
      },
      {
        id: 'stats-29-q6', type: 'sql', concept: 'test-runtime',
        prompt: 'A test will run only on one device. For each `device`, return `device` and `avg_daily_signups` = number of users ÷ **365.0**, rounded to 2 decimals.',
        solution: 'SELECT device, ROUND(COUNT(*) / 365.0, 2) AS avg_daily_signups FROM users GROUP BY device',
        explanation: 'iOS ≈ 1.85/day, Android ≈ 1.39, Web ≈ 0.87. A Web-only test that needs 1,683 users per group (20% → 24%) would take 3,366 ÷ 0.87 ≈ 3,876 days. Segment-only tests shrink traffic fast.',
      },
      {
        id: 'stats-29-q7', type: 'numeric', concept: 'power',
        prompt: 'You can only get **2,000 users per group**. Baseline 20%, true effect 20% → 23%, α = 0.05 two-sided. Using `power = Φ((|p₂ − p₁|·√n − 1.96·√(2p̄(1 − p̄))) / √(p₁(1 − p₁) + p₂(1 − p₂)))`, what is the power? Answer as a proportion with 2 decimals (e.g. 0.75).',
        answer: 0.64, tolerance: 0.01,
        hint: 'p̄ = 0.215. Numerator: 0.03·√2000 − 1.96·√(2·0.215·0.785). Denominator: √(0.16 + 0.1771). Then look up Φ of the ratio.',
        explanation: 'Numerator: 0.03·44.72 − 1.96·0.5810 = 1.3416 − 1.1388 = 0.2028. Denominator: √0.3371 = 0.5806. Ratio ≈ 0.349, Φ(0.349) ≈ **0.64**. The test would miss a real 3-point lift about 36% of the time: tell the PM before launching.',
      },
    ],
    takeaways: [
      'Sample size depends on baseline, MDE, α and power; the MDE is a business decision.',
      'n scales with 1/MDE²: halving the MDE ≈ 4× the users.',
      'Runtime = total users ÷ eligible daily traffic, rounded up to whole weeks; compute traffic in SQL before promising a test.',
      'A non-significant result from an underpowered test means "inconclusive", not "no effect".',
    ],
    tips: [
      'Memorize n ≈ 16·p(1 − p)/δ² per group. In interviews, quickly estimating "about 3,600 per group" earns more credit than reciting the full formula.',
    ],
    reflection: 'Explain to a product manager, without formulas, why detecting a 1% lift needs so many more users than detecting a 10% lift, and what options they have if traffic is limited.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-30',
    title: 'Analyzing results: proportions and means',
    minutes: 60,
    objectives: [
      'Run a two-proportion z-test and compute the p-value',
      'Build a 95% confidence interval for the difference and report relative lift',
      'Compare revenue per user with a Welch t-test',
      'Explain why ratio metrics need special variance handling',
      'Compute test statistics in SQL and Excel',
    ],
    body: `
## The readout structure

A good readout answers, in order: **Was the test healthy?** (stats-31) → **What is the effect and its uncertainty?** → **Is it significant?** → **Is it big enough to matter?** → **Recommendation.**

## Conversion metrics: two-proportion z-test

\`\`\`text
p̂_c = x_c / n_c          p̂_t = x_t / n_t
p_pool = (x_c + x_t) / (n_c + n_t)
SE_pool = √( p_pool·(1 − p_pool)·(1/n_c + 1/n_t) )       ← used for the test (assumes H₀: no difference)
z = (p̂_t − p̂_c) / SE_pool
p-value (two-sided) = 2·(1 − Φ(|z|))

SE_diff = √( p̂_c(1 − p̂_c)/n_c + p̂_t(1 − p̂_t)/n_t )     ← used for the confidence interval
95% CI for the difference = (p̂_t − p̂_c) ± 1.96 · SE_diff
relative lift = (p̂_t − p̂_c) / p̂_c
\`\`\`

### Worked example

New onboarding flow, 10,000 users per group:

| | Users | Converted | Rate |
|---|---|---|---|
| Control | 10,000 | 1,200 | 12.0% |
| Treatment | 10,000 | 1,310 | 13.1% |

\`\`\`text
difference = 0.131 − 0.120 = 0.011  (1.1 percentage points)
relative lift = 0.011 / 0.120 = 9.2%
p_pool = 2,510 / 20,000 = 0.1255
SE_pool = √(0.1255 · 0.8745 · (2/10,000)) = 0.004685
z = 0.011 / 0.004685 = 2.35   →   p = 2·(1 − Φ(2.35)) ≈ 0.019
SE_diff = √(0.12·0.88/10,000 + 0.131·0.869/10,000) = 0.004684
95% CI = 0.011 ± 1.96·0.004684 = [0.0018, 0.0202]  → +0.2 to +2.0 points
\`\`\`

**Readout:** "Treatment increased conversion from 12.0% to 13.1% (+1.1 pts, +9.2% relative; 95% CI +0.2 to +2.0 pts; p = 0.019)." The CI excludes 0, consistent with p < 0.05. The lower end (+0.2 pts) is small: if the feature is expensive to maintain, that matters for the decision.

**Try the widget below:** choose the z distribution, two-sided, and set the observed z to 2.35. The shaded area is the p-value (≈ 0.019). Drag z to 1.96 to see where p crosses 0.05.

## Continuous metrics: revenue per user (Welch t-test)

Revenue per user is a **mean**. Use the two-sample **Welch t-test** (does not assume equal variances):

\`\`\`text
SE = √( s_c²/n_c + s_t²/n_t )
t = (x̄_t − x̄_c) / SE
\`\`\`

Example: control $4.80 per user (s = 18), treatment $5.15 (s = 19), 10,000 each. SE = √(324/10,000 + 361/10,000) = 0.2617, t = 0.35 / 0.2617 = 1.34, p ≈ 0.18. Not significant, even though the lift looks like +7%. Revenue is **very noisy** (most users pay $0, a few pay a lot), so revenue metrics need much larger samples than conversion metrics. With large n, the CLT makes the t-test valid even for skewed data, but extreme outliers still inflate variance: teams often **cap (winsorize)** revenue at, say, the 99th percentile.

In Excel: \`=T.TEST(range_c, range_t, 2, 3)\` returns the two-tailed Welch p-value (type 3 = unequal variances).

## Ratio metrics: a caveat

Metrics like **click-through rate per page view** or **revenue per session** have a denominator that is itself random, and the units in the denominator (page views) are **not** the randomization unit (users). Treating page views as independent rows **underestimates the SE** (one heavy user contributes many correlated page views) → too many false positives.

Fixes: aggregate to one row per user and use the **delta method** or **bootstrap by user** (stats-32). If you can, prefer per-user metrics ("clicks per user", "converted users / users").

## Hands-on with our data

Our data has no real experiment, so for practice we **pretend** users with an **odd \`user_id\`** got a new pricing page (treatment) and even ids are control. The metric: did the user ever \`upgrade\`?

\`\`\`sql
WITH u AS (
  SELECT user_id % 2 AS t,
         EXISTS (SELECT 1 FROM events e
                 WHERE e.user_id = users.user_id AND e.event_name = 'upgrade') AS upgraded
  FROM users
),
g AS (
  SELECT SUM(t = 0) AS n_c, SUM(CASE WHEN t = 0 THEN upgraded END) * 1.0 AS x_c,
         SUM(t = 1) AS n_t, SUM(CASE WHEN t = 1 THEN upgraded END) * 1.0 AS x_t
  FROM u
)
SELECT x_c / n_c AS p_c, x_t / n_t AS p_t,
       (x_c + x_t) / (n_c + n_t) AS p_pool
FROM g;
\`\`\`

Finish the z-statistic yourself in the practice. (Keep the result in mind: lesson stats-31 has a twist about it.)

> **Interview tip:** "Statistically significant" ≠ "worth shipping". Always pair the p-value with the **effect size and its CI** and compare against the MDE / cost. Also expect: "Why pooled SE for the test but unpooled for the CI?" Answer: the test assumes H₀ (both rates equal, so pool them); the CI describes the plausible range of the *actual* difference, so it uses each group's own rate.

> **On the job (finance):** For a credit-card offer test, the primary metric might be approval-adjusted activation rate (a proportion) and a guardrail the 90-day delinquency rate. Revenue metrics (interchange per customer) are heavy-tailed and need capping.
`,
    widgets: ['hypothesis-test'],
    downloads: ['users'],
    resources: [
      yt('two proportion z test example', 'Two-proportion z-test worked example'),
      khan('confidence interval difference in proportions', 'CI for a difference in proportions'),
      openIntro('Chapter 6 (inference for categorical data) and Chapter 7 (two-sample means)'),
    ],
    practice: [
      {
        id: 'stats-30-p1', type: 'sql', concept: 'ab-analysis',
        prompt: 'Pretend experiment: odd `user_id` = treatment, even = control. Return `variant` (\'control\' or \'treatment\'), `users`, `upgraders` (users with at least one `upgrade` event) and `upgrade_pct` (2 decimals).',
        solution: `WITH u AS (SELECT user_id, CASE WHEN user_id % 2 = 1 THEN 'treatment' ELSE 'control' END AS variant, EXISTS (SELECT 1 FROM events e WHERE e.user_id = users.user_id AND e.event_name = 'upgrade') AS upgraded FROM users) SELECT variant, COUNT(*) AS users, SUM(upgraded) AS upgraders, ROUND(100.0 * AVG(upgraded), 2) AS upgrade_pct FROM u GROUP BY variant`,
        hint: "CASE WHEN user_id % 2 = 1 THEN 'treatment' ELSE 'control' END, plus the EXISTS pattern for the upgrade flag.",
        explanation: 'Control: 129 of 750 (17.20%). Treatment: 166 of 750 (22.13%). A difference of about 4.9 points. Is it more than chance? That is the next exercise.',
      },
      {
        id: 'stats-30-p2', type: 'sql', concept: 'two-proportion-z',
        prompt: 'Same split. Return one row with `diff_pts` = (treatment rate − control rate) × 100 and `z` = the pooled two-proportion z-statistic, both rounded to 2 decimals.',
        starter: "WITH u AS (\n  SELECT user_id % 2 AS t,\n         EXISTS (SELECT 1 FROM events e WHERE e.user_id = users.user_id AND e.event_name = 'upgrade') AS upgraded\n  FROM users\n)\n-- aggregate n and x per group, then compute p_pool, SE and z\n",
        solution: `WITH u AS (SELECT user_id % 2 AS t, EXISTS (SELECT 1 FROM events e WHERE e.user_id = users.user_id AND e.event_name = 'upgrade') AS upgraded FROM users),
g AS (SELECT SUM(CASE WHEN t = 0 THEN 1 ELSE 0 END) AS n_c, SUM(CASE WHEN t = 0 THEN upgraded ELSE 0 END) * 1.0 AS x_c, SUM(CASE WHEN t = 1 THEN 1 ELSE 0 END) AS n_t, SUM(CASE WHEN t = 1 THEN upgraded ELSE 0 END) * 1.0 AS x_t FROM u),
r AS (SELECT x_c / n_c AS p_c, x_t / n_t AS p_t, (x_c + x_t) / (n_c + n_t) AS p_pool, n_c, n_t FROM g)
SELECT ROUND(100 * (p_t - p_c), 2) AS diff_pts, ROUND((p_t - p_c) / sqrt(p_pool * (1 - p_pool) * (1.0 / n_c + 1.0 / n_t)), 2) AS z FROM r`,
        hint: 'Three CTEs: per-user flag → group totals (n_c, x_c, n_t, x_t) → rates and p_pool. z = (p_t − p_c) / sqrt(p_pool·(1 − p_pool)·(1/n_c + 1/n_t)). Multiply x by 1.0 to avoid integer division.',
        explanation: 'diff = **4.93 pts**, z ≈ **2.40** → two-sided p ≈ 0.016. By the usual rule this is "significant". Hold that thought for stats-31.',
      },
      {
        id: 'stats-30-p3', type: 'numeric', concept: 'p-value',
        prompt: 'In the worked example (12.0% vs 13.1%, 10,000 per group) z = 2.348. What is the two-sided p-value? Give 3 decimals. (Excel: `=2*(1-NORM.S.DIST(2.348,TRUE))`.)',
        answer: 0.019, tolerance: 0.001,
        explanation: 'Φ(2.348) ≈ 0.99056, so p = 2·(1 − 0.99056) ≈ **0.019**.',
      },
      {
        id: 'stats-30-p4', type: 'computed', concept: 'ci-difference',
        prompt: 'Excel. Open **users.csv**. Treat odd `user_id` as treatment and define "converted" as `current_plan` ≠ "Free". Add helper columns `=MOD(A2,2)` and `=--(F2<>"Free")`, then compute each group\'s n and rate with COUNTIFS/SUMIFS. Compute the **upper bound** of the 95% CI for (treatment rate − control rate) using the unpooled SE and 1.96. Enter it in **percentage points**, 2 decimals (e.g. 3.45).',
        query: "WITH g AS (SELECT SUM(user_id % 2 = 0) AS n_c, SUM(user_id % 2 = 0 AND current_plan <> 'Free') * 1.0 AS x_c, SUM(user_id % 2 = 1) AS n_t, SUM(user_id % 2 = 1 AND current_plan <> 'Free') * 1.0 AS x_t FROM users), r AS (SELECT x_c / n_c AS p_c, x_t / n_t AS p_t, n_c, n_t FROM g) SELECT ROUND(100 * ((p_t - p_c) + 1.96 * sqrt(p_c * (1 - p_c) / n_c + p_t * (1 - p_t) / n_t)), 2) FROM r",
        tolerance: 0.02,
        hint: 'SE = SQRT(pc*(1-pc)/nc + pt*(1-pt)/nt). Upper = (pt − pc) + 1.96*SE. Multiply by 100.',
        explanation: 'Rates 17.20% vs 22.13% (paid plan matches the upgrade flag here). SE ≈ 0.0205, so the CI is about **+0.92 to +8.95 points**. Wide: with only 750 users per group, the effect could be tiny or large.',
      },
      {
        id: 'stats-30-p5', type: 'numeric', concept: 'welch-t',
        prompt: 'Revenue per user: control mean $31.20 (s = 42), treatment $33.10 (s = 45), 2,500 users each. Compute the Welch **t statistic** (2 decimals).',
        answer: 1.54, tolerance: 0.01,
        explanation: 'SE = √(42²/2500 + 45²/2500) = √(0.7056 + 0.81) = 1.2311. t = 1.90 / 1.2311 ≈ **1.54**, p ≈ 0.12. Not significant: a +6% revenue lift is well within noise at this sample size.',
      },
    ],
    quiz: [
      {
        id: 'stats-30-q1', type: 'numeric', concept: 'two-proportion-z',
        prompt: 'Control: 640 of 8,000 converted. Treatment: 720 of 8,000. Compute the pooled two-proportion **z** (2 decimals).',
        answer: 2.27, tolerance: 0.01,
        explanation: 'Rates 8.0% vs 9.0%; p_pool = 1,360/16,000 = 0.085. SE_pool = √(0.085·0.915·2/8000) = 0.004409. z = 0.01/0.004409 ≈ **2.27** (p ≈ 0.023).',
      },
      {
        id: 'stats-30-q2', type: 'numeric', concept: 'ci-difference',
        prompt: 'Same data (8.0% vs 9.0%, 8,000 each). What is the **lower bound** of the 95% CI for the difference, in percentage points, using the unpooled SE and 1.96? (2 decimals.)',
        answer: 0.14, tolerance: 0.01,
        explanation: 'SE_diff = √(0.08·0.92/8000 + 0.09·0.91/8000) = 0.004409. Lower = 0.01 − 1.96·0.004409 = 0.00136 → **0.14 pts**. The CI (+0.14 to +1.86 pts) excludes 0.',
      },
      {
        id: 'stats-30-q3', type: 'numeric', concept: 'relative-lift',
        prompt: 'Same data. What is the **relative lift** in percent? (e.g. 9.2)',
        answer: 12.5, tolerance: 0.05,
        explanation: '(9.0 − 8.0) / 8.0 = **12.5%**. A 1-point absolute lift on an 8% base is a 12.5% relative lift. Always state which one you mean.',
      },
      {
        id: 'stats-30-q4', type: 'mcq', concept: 'p-value-interpretation',
        prompt: 'A test reports p = 0.03 for the conversion difference. Which statement is correct?',
        choices: [
          'There is a 3% probability the treatment has no effect',
          'If there were truly no difference, a result at least this extreme would occur about 3% of the time',
          'There is a 97% chance the treatment is better',
          'The effect is large and important',
        ],
        answer: 1,
        explanation: 'The p-value is computed **assuming H₀ is true**. It is not P(H₀ | data) nor P(H₁ | data), and it says nothing about the size or importance of the effect.',
      },
      {
        id: 'stats-30-q5', type: 'mcq', concept: 'ratio-metrics',
        prompt: 'Users were randomized. An analyst computes click-through rate by treating **each page view** as an independent row and runs a z-test on 2 million page views. What is the problem?',
        choices: [
          'Nothing: more rows means more precision',
          'Page views from the same user are correlated, so the standard error is underestimated and false positives increase',
          'The z-test cannot be used with more than 1 million rows',
          'CTR must be analyzed with a chi-square test only',
        ],
        answer: 1,
        explanation: 'The analysis unit (page view) is finer than the randomization unit (user). Heavy users contribute many correlated rows, so the naive SE is too small. Use the delta method or a user-level bootstrap.',
      },
      {
        id: 'stats-30-q6', type: 'sql', concept: 'welch-t',
        prompt: 'Pretend experiment (odd `user_id` = treatment). Revenue per user = `monthly_price` of the user\'s **active** subscription, or 0 if none. Return `variant`, `users`, `avg_mrr` (2 decimals) and `sd_mrr` = **sample** standard deviation (n − 1), 2 decimals.',
        solution: "WITH r AS (SELECT CASE WHEN u.user_id % 2 = 1 THEN 'treatment' ELSE 'control' END AS variant, COALESCE(s.monthly_price, 0) AS mrr FROM users u LEFT JOIN subscriptions s ON s.user_id = u.user_id AND s.status = 'active') SELECT variant, COUNT(*) AS users, ROUND(AVG(mrr), 2) AS avg_mrr, ROUND(sqrt((SUM(mrr * mrr) - COUNT(*) * AVG(mrr) * AVG(mrr)) / (COUNT(*) - 1)), 2) AS sd_mrr FROM r GROUP BY variant",
        hint: "LEFT JOIN subscriptions with the condition s.status = 'active' inside the ON clause (not WHERE), COALESCE the price to 0. Sample variance = (Σx² − n·x̄²)/(n − 1).",
        explanation: 'Control ≈ $2.19 (sd 6.32), treatment ≈ $3.01 (sd 7.22). Welch t = 0.82 / √(6.32²/750 + 7.22²/750) ≈ 2.34. Putting the status filter in WHERE would drop every user without a subscription and change the denominator: a classic revenue-per-user bug.',
      },
      {
        id: 'stats-30-q7', type: 'mcq', concept: 'practical-significance',
        prompt: 'A test with 2 million users per group finds +0.05 percentage points (p = 0.001). The feature costs a team of 4 engineers to maintain. The pre-registered MDE was +0.5 pts. Best recommendation?',
        choices: [
          'Ship: it is highly significant',
          'Probably do not ship: the effect is real but far below the MDE that justifies the cost',
          'Re-run the test until the effect is bigger',
          'Ignore the result because p-values below 0.01 are suspicious',
        ],
        answer: 1,
        explanation: 'Huge samples make tiny effects significant. Decisions compare the effect (and its CI) against the business threshold. Re-running until it "looks bigger" is p-hacking.',
      },
      {
        id: 'stats-30-q8', type: 'numeric', concept: 'welch-t',
        prompt: 'The worked revenue example: control $4.80 (s = 18), treatment $5.15 (s = 19), n = 10,000 each, t = 1.337. What is the two-sided p-value? (df is huge, so use the normal distribution; 2 decimals.)',
        answer: 0.18, tolerance: 0.01,
        explanation: 'p = 2·(1 − Φ(1.337)) ≈ **0.18**. Not significant. Revenue metrics are noisy; conversion metrics on the same users would have far more power.',
      },
    ],
    takeaways: [
      'Two-proportion z-test: pooled SE for the test, unpooled SE for the CI of the difference.',
      'Report absolute difference, relative lift, 95% CI and p-value, then compare with the MDE and costs.',
      'Means (revenue per user) use a Welch t-test; heavy tails call for capping and larger samples.',
      'When the analysis unit is finer than the randomization unit (ratio metrics), naive SEs are too small.',
    ],
    tips: [
      'Write the readout sentence template once ("X changed from a to b, +d pts (+r%), 95% CI [l, u], p = …") and reuse it. Clear readouts are what hiring managers look for in take-home assignments.',
    ],
    reflection: 'Using the worked example (12.0% vs 13.1%), write the three-sentence readout you would send to a product manager, including whether you would ship and what extra information you would want.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-31',
    title: 'Experiment health checks: SRM, peeking, multiple testing, novelty',
    minutes: 55,
    objectives: [
      'Detect sample ratio mismatch with a chi-square goodness-of-fit test',
      'Explain why peeking and optional stopping inflate false positives',
      'Control false positives across many metrics or segments (Bonferroni, Benjamini-Hochberg)',
      'Recognize novelty and primacy effects and A/A test failures',
    ],
    body: `
## Check health before reading results

Most wrong A/B conclusions come not from the formula but from a **broken experiment**. Run these checks first.

## 1. Sample ratio mismatch (SRM)

If you planned a 50/50 split, the observed counts should be close to 50/50. A significant deviation means assignment or logging is broken, and **the results cannot be trusted** (the groups are no longer comparable).

\`\`\`text
χ² = Σ (observed − expected)² / expected      df = (number of groups − 1)
\`\`\`

Example: planned 50/50, observed 50,912 control and 49,088 treatment (expected 50,000 each):

\`\`\`text
χ² = (912)²/50,000 + (−912)²/50,000 = 16.63 + 16.63 = 33.27   →   p ≈ 8 × 10⁻⁹
\`\`\`

A 1.8% imbalance looks small but is essentially impossible by chance at this scale. Teams typically flag SRM at **p < 0.001**. In Excel: \`=CHISQ.TEST(observed_range, expected_range)\`.

Common causes: the treatment page loads slower so fewer users are logged, bots filtered differently, a redirect drops users, the trigger condition differs between variants, or a bug in the assignment hash. **Do not "adjust" for SRM; find the cause.**

## 2. Peeking and optional stopping

A p-value is valid for **one** look at a pre-planned sample size. If you check every day and stop the first time p < 0.05, the false positive rate is much higher than 5%: you get many chances for noise to cross the line.

**Open the widget below and turn on "Show the peeking problem".** It simulates 500 A/A tests (no true difference) checked 10 times each. Checking once at the end gives about 5% false positives; stopping at the first p < 0.05 across 10 looks gives roughly 15–20%. Click re-run a few times.

Fixes: commit to the sample size; or use **sequential testing** methods designed for repeated looks (group sequential designs with alpha spending, or "always-valid" p-values that platforms like Optimizely and Statsig offer). It is fine to *monitor guardrails* daily to catch disasters; it is not fine to stop early because the primary metric looks good.

## 3. Multiple testing (metrics and segments)

Test 20 metrics or 20 segments at α = 0.05 with **no real effect**, and:

\`\`\`text
P(at least one false positive) = 1 − (1 − 0.05)²⁰ = 0.64
\`\`\`

Corrections:

| Method | Rule | Controls | Use when |
|---|---|---|---|
| **Bonferroni** | Significant if p < α / k | Family-wise error (any false positive) | Few tests; must avoid any false claim |
| **Benjamini-Hochberg (BH)** | Sort p-values; find the largest i with p₍ᵢ₎ ≤ (i/k)·α; all up to it are significant | False discovery rate (share of discoveries that are false) | Many metrics/segments; exploratory |

BH example (k = 5, α = 0.05): p-values 0.001, 0.012, 0.03, 0.04, 0.20. Thresholds (i/5)·0.05 = 0.01, 0.02, 0.03, 0.04, 0.05. The largest i where p ≤ threshold is i = 4 (0.04 ≤ 0.04), so **4 discoveries**. Bonferroni (0.05/5 = 0.01) finds only 1.

Best defense: **pre-register one primary metric** and a short list of segments. Treat everything else as hypothesis-generating for the next test.

## 4. Novelty and primacy effects

- **Novelty:** users try the new thing because it is new; the lift fades over weeks.
- **Primacy (change aversion):** users are slow with a changed UI at first; the effect improves over time.

Check: plot the daily treatment effect over the test. Compare **new users** (who never saw the old version) with existing users. If needed, run longer or keep a long-term holdout (stats-32).

## 5. A/A tests and a twist

An **A/A test** gives both groups the same experience to validate the pipeline: SRM, metric logging and false positive rate. Over many A/A tests, about 5% should be "significant" at α = 0.05.

Now the twist: in stats-30 you split our users by **odd vs even user_id**. Nothing in our data actually differs by id parity: it is effectively an **A/A test**. Yet z ≈ 2.40, p ≈ 0.016. Possible explanations, in the order you should investigate them:

1. **Bug in the split or logging**: the parity of an id could correlate with something (e.g. ids assigned in batches by platform). Check SRM and covariate balance (device, channel) across groups.
2. **Chance**: about 1 in 20 A/A comparisons is significant at α = 0.05, and we also looked at several metrics.

You check the balance in practice below. On a real platform you would run many A/A tests and confirm the false positive rate is about 5%.

> **Interview tip:** "Your test shows a significant lift, but the treatment group has 2% fewer users than control. What do you do?" → Run an SRM chi-square check; if significant, do **not** trust the result; investigate the cause (logging, redirects, bots, trigger conditions); fix and re-run.

> **On the job (healthcare):** Clinical trials pre-specify interim analyses with alpha-spending rules (O'Brien-Fleming boundaries) precisely because of the peeking problem. Data safety monitoring boards stop trials early only under these pre-planned rules.
`,
    widgets: ['ab-power'],
    downloads: ['users'],
    resources: [
      yt('sample ratio mismatch A/B testing', 'Sample ratio mismatch'),
      yt('statquest false discovery rate benjamini hochberg', 'StatQuest: FDR and Benjamini-Hochberg'),
      kohavi,
    ],
    practice: [
      {
        id: 'stats-31-p1', type: 'numeric', concept: 'srm',
        prompt: 'Planned 50/50 split. Observed: 10,120 control, 9,880 treatment. Compute the chi-square statistic (2 decimals).',
        answer: 2.88, tolerance: 0.01,
        explanation: 'Expected 10,000 each. χ² = 120²/10,000 + 120²/10,000 = 1.44 + 1.44 = **2.88**.',
      },
      {
        id: 'stats-31-p2', type: 'numeric', concept: 'srm',
        prompt: 'For χ² = 2.88 with 1 degree of freedom, what is the p-value? (3 decimals; Excel: `=CHISQ.DIST.RT(2.88,1)`.) Is this an SRM at the usual p < 0.001 threshold?',
        answer: 0.090, tolerance: 0.001,
        explanation: 'p ≈ **0.090**: no SRM flag. A 50.6/49.4 split on 20,000 users is plausible by chance. Compare with 50,912 vs 49,088 (χ² = 33.3, p ≈ 8 × 10⁻⁹): similar percentages, but much larger n makes the imbalance impossible by chance.',
      },
      {
        id: 'stats-31-p3', type: 'sql', concept: 'srm',
        prompt: 'Check balance of the odd/even split for **Web** users (expected 50/50). Return `control_users` (even `user_id`), `treatment_users` (odd) and `chi_square` (2 decimals).',
        solution: "WITH c AS (SELECT SUM(user_id % 2 = 0) AS control_users, SUM(user_id % 2 = 1) AS treatment_users FROM users WHERE device = 'Web') SELECT control_users, treatment_users, ROUND(power(control_users - (control_users + treatment_users) / 2.0, 2) / ((control_users + treatment_users) / 2.0) * 2, 2) AS chi_square FROM c",
        hint: 'Expected = total / 2.0. With two groups both terms are equal, so χ² = 2·(observed_control − expected)²/expected.',
        explanation: '163 vs 154, χ² ≈ **0.26** (p ≈ 0.61). No imbalance for Web. The odd/even split is balanced on device, which points toward **chance** (rather than a broken split) as the explanation for the "significant" A/A result.',
      },
      {
        id: 'stats-31-p4', type: 'numeric', concept: 'multiple-testing',
        prompt: 'An analyst checks the treatment effect in **20 segments** with no true effect anywhere, each at α = 0.05 (independent tests). What is the probability at least one segment is "significant"? (3 decimals)',
        answer: 0.642, tolerance: 0.001,
        explanation: '1 − 0.95²⁰ = **0.642**. More likely than not, you will "find" a winning segment by pure chance.',
      },
      {
        id: 'stats-31-p5', type: 'mcq', concept: 'novelty-effect',
        prompt: 'A redesigned home feed shows +8% engagement in week 1, +3% in week 2 and +0.5% in week 3. New users (who never saw the old feed) show a steady +0.5%. Most likely explanation?',
        choices: ['Primacy effect', 'Novelty effect', 'Sample ratio mismatch', 'Simpson\'s paradox'],
        answer: 1,
        explanation: 'Existing users engage with the new thing because it is new, and the lift fades; new users show the long-run effect. **Primacy** would be the opposite (starting low and improving). SRM is about group counts. Simpson\'s paradox is about aggregation across groups.',
      },
    ],
    quiz: [
      {
        id: 'stats-31-q1', type: 'mcq', concept: 'srm',
        prompt: 'A test has a significant SRM (p < 0.0001). What should you do?',
        choices: [
          'Reweight the groups to 50/50 and report the result',
          'Report the result but mention the SRM in a footnote',
          'Treat the results as untrustworthy, find the root cause (logging, redirects, bots, triggers), fix it and re-run',
          'Drop the extra users from the larger group at random',
        ],
        answer: 2,
        explanation: 'SRM means the groups differ in *who* is in them, so the comparison is biased. Reweighting or dropping users cannot remove an unknown selection effect.',
      },
      {
        id: 'stats-31-q2', type: 'numeric', concept: 'multiple-testing',
        prompt: 'You test 8 metrics and want a family-wise error rate of 0.05 using Bonferroni. What per-metric p-value threshold do you use? (4 decimals)',
        answer: 0.00625, tolerance: 0.00001,
        explanation: '0.05 / 8 = **0.00625**.',
      },
      {
        id: 'stats-31-q3', type: 'mcq', concept: 'peeking',
        prompt: 'A PM checks the dashboard daily and wants to stop the test the first day p < 0.05. Why is this a problem?',
        choices: [
          'Dashboards compute p-values incorrectly',
          'Each look is another chance for noise to cross the threshold, so the real false positive rate becomes much higher than 5%',
          'P-values can only be computed on weekends',
          'It is not a problem as long as the final sample is large',
        ],
        answer: 1,
        explanation: 'Optional stopping inflates Type I error. Commit to the planned sample size or use a sequential method designed for repeated looks. Monitoring guardrails daily for disasters is fine.',
      },
      {
        id: 'stats-31-q4', type: 'computed', concept: 'srm',
        prompt: 'Excel. In **users.csv**, add `=MOD(A2,2)` as a helper column. For **iOS** users only, count even (control) and odd (treatment) ids with COUNTIFS, then compute the SRM chi-square statistic for an expected 50/50 split: `=(obs1-exp)^2/exp + (obs2-exp)^2/exp`. Enter χ² with 2 decimals.',
        query: "WITH c AS (SELECT SUM(user_id % 2 = 0) AS a, SUM(user_id % 2 = 1) AS b FROM users WHERE device = 'iOS') SELECT ROUND(power(a - (a + b) / 2.0, 2) / ((a + b) / 2.0) * 2, 2) FROM c",
        tolerance: 0.01,
        hint: '=COUNTIFS(D:D,"iOS",G:G,0) and =COUNTIFS(D:D,"iOS",G:G,1). Expected = (sum of both)/2.',
        explanation: '327 even vs 350 odd; expected 338.5. χ² ≈ **0.78** (p ≈ 0.38). No SRM on iOS either. Cross-check with `=CHISQ.TEST(observed, expected)`, which returns the p-value directly.',
      },
      {
        id: 'stats-31-q5', type: 'numeric', concept: 'multiple-testing',
        prompt: 'Five metrics have p-values 0.001, 0.012, 0.03, 0.04 and 0.20. Using **Benjamini-Hochberg** at q = 0.05, how many are declared significant?',
        answer: 4, tolerance: 0,
        explanation: 'Thresholds (i/5)·0.05: 0.01, 0.02, 0.03, 0.04, 0.05. 0.001 ≤ 0.01, 0.012 ≤ 0.02, 0.03 ≤ 0.03, 0.04 ≤ 0.04, 0.20 > 0.05. Largest passing rank = 4 → **4 discoveries**. (Bonferroni at 0.01 would allow only 1.)',
      },
      {
        id: 'stats-31-q6', type: 'mcq', concept: 'aa-test',
        prompt: 'Your company runs one A/A test and finds p = 0.016 on the primary metric. What is the best next step?',
        choices: [
          'Conclude the experimentation platform is broken and stop all tests',
          'Check SRM and covariate balance; then run many A/A tests (or simulations) and verify that about 5% are significant',
          'Ship variant B since it won',
          'Lower α to 0.01 for all future tests',
        ],
        answer: 1,
        explanation: 'One significant A/A result happens about 1 time in 20 by chance. Investigate obvious bugs (SRM, balance), then evaluate the platform on its **long-run** false positive rate. Shipping an identical variant is meaningless; changing α globally treats a symptom.',
      },
      {
        id: 'stats-31-q7', type: 'mcq', concept: 'novelty-effect',
        prompt: 'A new keyboard shortcut layout shows a **negative** effect on task speed in week 1 that turns positive by week 4. This is an example of:',
        choices: ['Novelty effect', 'Primacy effect (change aversion / learning)', 'Sample ratio mismatch', 'Regression to the mean'],
        answer: 1,
        explanation: 'Users need time to unlearn the old layout; performance improves as they adapt. Novelty is the opposite pattern (early lift that fades).',
      },
      {
        id: 'stats-31-q8', type: 'multi', concept: 'experiment-health',
        prompt: 'Which checks should come **before** interpreting the primary metric? (Select all.)',
        choices: ['Sample ratio mismatch test', 'Pre-experiment balance of key covariates (device, country)', 'Guardrail metrics and data-logging sanity (e.g. events per user)', 'Searching all segments for the largest lift', 'Confirming the test ran for the planned duration'],
        answers: [0, 1, 2, 4],
        explanation: 'Health checks validate the experiment itself. Searching all segments for the largest lift is the multiple-testing trap, not a health check.',
      },
    ],
    takeaways: [
      'Always run an SRM chi-square check first; a significant SRM invalidates the result until the cause is found.',
      'Peeking with stop-at-significance inflates false positives; fix the sample size or use sequential methods.',
      'Many metrics or segments → expect false positives; pre-register one primary metric and use Bonferroni or BH.',
      'Look at the effect over time to spot novelty and primacy; A/A tests validate the whole pipeline.',
    ],
    tips: [
      'In a take-home or interview case, say "First I would check SRM and guardrails" before touching the main result. It signals real experimentation experience.',
    ],
    reflection: 'A stakeholder is excited because the new feature "won" in 3 of 25 country segments, even though the overall result was flat. Explain to them, with numbers, why this is expected by chance and what you would do next.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-32',
    title: 'Advanced experimentation: variance reduction, interference, holdouts and testing AI features',
    minutes: 55,
    objectives: [
      'Explain CUPED and compute the variance reduction from a pre-period correlation',
      'Describe the delta method for ratio metrics at a conceptual level',
      'Choose cluster or switchback designs when users interfere with each other, and compute a design effect',
      'Know when to use holdouts and when not to A/B test',
      'Design an online test for an AI/LLM feature alongside offline evaluations',
    ],
    body: `
These topics separate a strong product data science candidate from an average one. You need the **concepts** and simple calculations; the full math is for later.

## CUPED (variance reduction with pre-period data)

Much of the noise in a metric comes from **who** the users are (heavy vs light users), not from the treatment. If you know each user's behavior **before** the experiment (X), you can remove that predictable part from the outcome (Y):

\`\`\`text
Y_cuped = Y − θ · (X − X̄)        θ = cov(X, Y) / var(X)
Var(Y_cuped) = Var(Y) · (1 − ρ²)  where ρ = corr(X, Y)
\`\`\`

- With ρ = 0.6, variance drops by ρ² = 36%, so the **sample size needed drops by 36%** for the same power.
- The treatment effect estimate is still unbiased because X is measured **before** randomization (it cannot be affected by the treatment).
- X must be pre-experiment. Using a covariate measured during the test can absorb part of the treatment effect.

Developed at Microsoft (Deng et al., 2013) and now standard in Statsig, Eppo, Optimizely and in-house platforms. It is closely related to adjusting for a baseline covariate in regression (ANCOVA).

## Ratio metrics and the delta method (concept)

For a metric like **clicks per page view** with user-level randomization, the numerator and denominator are both random and correlated within users. The **delta method** approximates the variance of a ratio of means using a first-order Taylor expansion:

\`\`\`text
R = Ȳ / X̄      Var(R) ≈ (1/X̄²) · [Var(Ȳ) − 2R·Cov(Ȳ, X̄) + R²·Var(X̄)]
\`\`\`

You do not need to derive it. Know **why** it exists (rows within a user are not independent) and the alternative (**bootstrap by resampling users**).

Also know the difference between **ratio of sums** (total clicks / total page views; weights heavy users more) and **mean of per-user ratios** (each user counts equally). They answer different questions. In our data, projects per session by device:

| device | ratio of sums | mean of per-user ratios |
|---|---|---|
| Android | 0.50 | 0.48 |
| Web | 0.50 | 0.50 |
| iOS | 0.50 | 0.49 |

Here they are close; with very skewed usage they can diverge a lot. Pick one in the pre-registration.

## Interference: network effects, marketplaces, clusters, switchbacks

The standard A/B test assumes one user's treatment does not affect another user's outcome (**SUTVA**). That breaks when:

- **Social/network products:** a new sharing feature in treatment changes what control users receive.
- **Marketplaces:** a rideshare pricing change in treatment takes drivers away from control riders. Effects leak through shared supply.
- **Healthcare:** staff trained for treatment patients change how they treat everyone on the unit.

Designs:

| Design | How | Example |
|---|---|---|
| **Cluster randomization** | Randomize groups (cities, clinics, friend clusters) | New nurse protocol by hospital unit; delivery-fee test by city |
| **Switchback** | Alternate the whole market between A and B over time slices | Rideshare surge algorithm: 1-hour slices per city |
| **Geo experiments** | Randomize regions; compare with synthetic controls | TV/radio ads by metro area |

The cost: fewer independent units. The **design effect** measures how much variance grows:

\`\`\`text
DEFF = 1 + (m − 1) · ICC        effective n = total n / DEFF
\`\`\`

m = average cluster size, ICC = intra-cluster correlation (how similar people within a cluster are). Example: 40 clinics × 100 patients, ICC = 0.05: DEFF = 1 + 99·0.05 = 5.95 → 4,000 patients behave like ≈ 672 independent patients.

## Holdouts

- **Long-term holdout:** keep a small share (e.g. 1–5%) of users **without** a set of shipped features for months, to measure cumulative long-run impact and detect effects that fade.
- **Universal holdout:** a slice of users who never get any experiment, used to measure the total impact of a quarter's work.

Trade-off: those users get a worse product for a while (and a cost in revenue).

## When NOT to A/B test

- Not enough traffic for a meaningful MDE (stats-29).
- Ethical or legal constraints: withholding care in healthcare, fair-lending rules in finance, required compliance fixes.
- Obvious bug fixes or legal requirements: just ship.
- One-time, irreversible decisions (a brand rename): use research, surveys, quasi-experiments.
- Strong network effects you can't cluster around.
- Long-term outcomes (5-year retention) that a test cannot observe: use proxies validated against the long-term metric, or observational methods (stats-33/34).

## Testing AI and LLM features

Teams in Austin and LA increasingly ship AI features (AI assistants, summaries, recommendations). Testing them has extra wrinkles:

1. **Offline evaluation first:** before any user sees it, evaluate on a fixed test set with human ratings or rubric-based automated graders (accuracy, helpfulness, safety, hallucination rate). Offline metrics filter out bad candidates cheaply, but they **do not** predict user behavior reliably.
2. **Online A/B test second:** randomize by **user** (not request) so each person has a consistent experience, and measure user outcomes: task success, retention, time saved, thumbs-up rate, escalation to a human.
3. **Non-deterministic output:** the same prompt can give different answers. This adds variance (more users needed); log the model version, prompt version and settings; freeze them during the test.
4. **Guardrails** specific to AI: latency (LLMs are slow), cost per request, safety flags, complaint rate, hallucination reports.
5. **Novelty is strong** for AI features: people try them because they are new. Run longer and watch the effect over time.
6. Model updates mid-test change the treatment. Pin the model version.

> **On the job (healthcare):** An AI tool that drafts clinical notes (ambient documentation) is often evaluated with clinician review (offline) and then a staged rollout by clinic with time-saved and note-quality metrics: a cluster design, since a clinic's workflow changes as a whole.

> **On the job (finance):** A fraud model update is backtested offline on labeled historical transactions (precision/recall), then run in "shadow mode" (scores logged but not acted on) before a live test, because a bad model directly costs money.

> **Interview tip:** For "How would you test a new feature on a two-sided marketplace (rideshare, food delivery)?", the expected answer is: user-level randomization is biased by interference; propose a **switchback or geo/cluster design**, discuss fewer effective units and carryover between time slices.
`,
    widgets: ['ab-power'],
    resources: [
      yt('CUPED variance reduction A/B testing', 'CUPED explained'),
      yt('switchback experiments marketplace network effects', 'Switchback and network-effect experiments'),
      kohavi,
    ],
    practice: [
      {
        id: 'stats-32-p1', type: 'numeric', concept: 'cuped',
        prompt: 'The correlation between users\' pre-experiment spend and in-experiment spend is ρ = 0.6. By what **percent** does CUPED reduce the variance of the metric?',
        answer: 36, tolerance: 0.1,
        explanation: 'Var reduction = ρ² = 0.36 → **36%**. Equivalent to needing 36% fewer users for the same power, or detecting a smaller MDE with the same users.',
      },
      {
        id: 'stats-32-p2', type: 'numeric', concept: 'cuped',
        prompt: 'Without CUPED a test needs 10,000 users per group. With CUPED using a covariate with ρ = 0.5, how many users per group are needed for the same power?',
        answer: 7500, tolerance: 1,
        explanation: 'Sample size scales with variance: 10,000 · (1 − 0.5²) = 10,000 · 0.75 = **7,500** per group.',
      },
      {
        id: 'stats-32-p3', type: 'numeric', concept: 'cluster-randomization',
        prompt: 'A reminder-text program is randomized by clinic: 30 clinics with 50 patients each, ICC = 0.02. What is the design effect DEFF? (2 decimals)',
        answer: 1.98, tolerance: 0.01,
        explanation: 'DEFF = 1 + (50 − 1)·0.02 = **1.98**. The 1,500 patients carry the information of about 1,500 / 1.98 ≈ 758 independent patients. Even a small ICC nearly halves the effective sample.',
      },
      {
        id: 'stats-32-p4', type: 'sql', concept: 'ratio-metrics',
        prompt: 'Ratio metric definitions. For users with at least one `session_start` event, compute per user the number of sessions and of `create_project` events. Then for each `device` return `device`, `ratio_of_sums` = total projects ÷ total sessions, and `mean_of_ratios` = average of each user\'s projects ÷ sessions. Round both to 2 decimals.',
        solution: "WITH per_user AS (SELECT u.user_id, u.device, SUM(e.event_name = 'session_start') AS sessions, SUM(e.event_name = 'create_project') AS projects FROM users u JOIN events e ON e.user_id = u.user_id GROUP BY u.user_id, u.device HAVING SUM(e.event_name = 'session_start') > 0) SELECT device, ROUND(1.0 * SUM(projects) / SUM(sessions), 2) AS ratio_of_sums, ROUND(AVG(1.0 * projects / sessions), 2) AS mean_of_ratios FROM per_user GROUP BY device",
        hint: "Build one row per user first (SUM(e.event_name = 'session_start') counts sessions). Keep users with sessions > 0 via HAVING. Multiply by 1.0 to avoid integer division.",
        explanation: 'About 0.50 vs 0.48–0.50. Ratio of sums weights heavy users more; mean of ratios weights every user equally. In an experiment, the variance of either must be computed **per user** (delta method or user-level bootstrap), never by treating sessions as independent rows.',
      },
      {
        id: 'stats-32-p5', type: 'mcq', concept: 'ai-feature-testing',
        prompt: 'You are A/B testing a new LLM-powered "summarize my project" feature. Which randomization unit is best?',
        choices: ['Each request to the model', 'Each session', 'Each user', 'Each day'],
        answer: 2,
        explanation: 'Randomizing by **user** gives a consistent experience and lets you measure user-level outcomes (retention, task success). Request-level randomization would show the same person both versions and contaminate their behavior.',
      },
    ],
    quiz: [
      {
        id: 'stats-32-q1', type: 'mcq', concept: 'cuped',
        prompt: 'Which covariate is valid for CUPED in a 2-week checkout test?',
        choices: [
          'Number of sessions during the test',
          'Each user\'s spend in the 4 weeks **before** the test started',
          'Whether the user clicked the new checkout button',
          'Spend in the week after the test ended',
        ],
        answer: 1,
        explanation: 'The covariate must be unaffected by the treatment, so it must be measured **before** assignment. In-test sessions, button clicks and post-test spend can all be affected by the treatment and would bias the estimate.',
      },
      {
        id: 'stats-32-q2', type: 'mcq', concept: 'interference',
        prompt: 'A food-delivery app wants to test a new courier-dispatch algorithm. Couriers serve all customers in a city. Best design?',
        choices: ['Randomize customers 50/50', 'Switchback: alternate the algorithm across time slices within each city (or randomize cities)', 'Randomize orders', 'Compare this month to last month'],
        answer: 1,
        explanation: 'Treatment and control customers share the same couriers, so customer-level randomization leaks (SUTVA violation). Switchbacks or city-level randomization keep the whole market in one condition at a time. Before/after is confounded by seasonality.',
      },
      {
        id: 'stats-32-q3', type: 'numeric', concept: 'cluster-randomization',
        prompt: '40 clinics × 100 patients each, ICC = 0.05. What is the **effective sample size** (total n ÷ design effect)? Round to the nearest whole number.',
        answer: 672, tolerance: 1,
        explanation: 'DEFF = 1 + 99·0.05 = 5.95. Effective n = 4,000 / 5.95 ≈ **672**. Cluster designs often need many clusters, not just many patients.',
      },
      {
        id: 'stats-32-q4', type: 'multi', concept: 'when-not-to-test',
        prompt: 'In which situations is a standard user-level A/B test **not** a good choice? (Select all.)',
        choices: [
          'A fix required by a new privacy regulation',
          'A new button color on a site with 2 million daily users',
          'Withholding a proven-effective medication reminder from patients',
          'A rebrand that renames the whole company',
          'A two-sided marketplace pricing change',
        ],
        answers: [0, 2, 3, 4],
        explanation: 'Legal requirements just ship; withholding proven care is unethical; a company rename is one-time and irreversible; marketplace pricing has interference (use switchbacks/geo). A button color test with high traffic is a textbook A/B test.',
      },
      {
        id: 'stats-32-q5', type: 'multi', concept: 'ai-feature-testing',
        prompt: 'Good practices for testing an LLM feature online? (Select all.)',
        choices: [
          'Pin the model and prompt version for the duration of the test',
          'Run offline evaluations on a fixed test set before exposing users',
          'Include latency and cost per request as guardrails',
          'Let the model update automatically mid-test so users get the best version',
          'Watch the effect over time for novelty',
        ],
        answers: [0, 1, 2, 4],
        explanation: 'Changing the model mid-test changes the treatment and makes the result uninterpretable. The other practices control variance, catch bad candidates early, protect the business and detect fading effects.',
      },
      {
        id: 'stats-32-q6', type: 'mcq', concept: 'delta-method',
        prompt: 'Why do experimentation platforms use the delta method (or a user-level bootstrap) for metrics like "clicks per page view"?',
        choices: [
          'Because the metric is not normally distributed',
          'Because numerator and denominator are random and correlated within each user, and page views are not independent units',
          'Because ratios cannot have confidence intervals',
          'To make p-values smaller',
        ],
        answer: 1,
        explanation: 'Randomization is by user, so the independent units are users. The delta method approximates the variance of the ratio of per-user means correctly. Non-normality alone is handled by the CLT at large n.',
      },
      {
        id: 'stats-32-q7', type: 'numeric', concept: 'cuped',
        prompt: 'CUPED with θ = 0.6 and pre-period mean X̄ = 10. A user had X = 15 before the test and Y = 30 during it. What is their adjusted value Y_cuped = Y − θ(X − X̄)?',
        answer: 27, tolerance: 0.01,
        explanation: '30 − 0.6·(15 − 10) = 30 − 3 = **27**. Heavy users are adjusted down and light users up, removing variation that existed before the test.',
      },
      {
        id: 'stats-32-q8', type: 'mcq', concept: 'holdout',
        prompt: 'What is the main purpose of a long-term holdout group?',
        choices: [
          'To increase the sample size of the current test',
          'To measure the cumulative, long-run impact of shipped features and catch effects that fade or grow over months',
          'To replace A/A tests',
          'To avoid having to compute p-values',
        ],
        answer: 1,
        explanation: 'A holdout keeps a small group on the old experience for months, so you can compare long-run outcomes (retention, revenue) that a 2-week test cannot observe.',
      },
    ],
    takeaways: [
      'CUPED removes pre-existing variation: variance × (1 − ρ²) using a pre-experiment covariate.',
      'Ratio metrics need user-level variance (delta method or bootstrap); choose ratio of sums vs mean of ratios up front.',
      'Interference (networks, marketplaces, shared staff) calls for cluster, switchback or geo designs; DEFF = 1 + (m − 1)·ICC.',
      'AI features: offline evals first, then a user-randomized online test with pinned model versions and cost/latency guardrails.',
    ],
    tips: [
      'Name-dropping is not enough in interviews: for each advanced method, be ready to say the problem it solves in one sentence (CUPED → noise from user heterogeneity; switchback → shared supply).',
    ],
    reflection: 'Your team wants to A/B test an AI assistant that answers patients\' billing questions. Describe the offline evaluation, the online test design (unit, metrics, guardrails) and one reason you might use a cluster design.',
  },
];

// =====================================================================
// Module: Causal thinking
// =====================================================================
export const statsCausalLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'stats-33',
    title: 'Confounding and observational data',
    minutes: 50,
    objectives: [
      'Define a confounder and draw a simple causal diagram (DAG)',
      'Recognize confounding by indication in healthcare data',
      'Adjust for a confounder by stratification, standardization or regression',
      'Avoid adjusting for mediators and colliders',
    ],
    body: `
## Most data is observational

In an experiment, *you* assign the treatment at random. In **observational data** (EHR records, transactions, product logs), people or systems choose the "treatment", and the reasons they choose it often also affect the outcome. Most analyst work is observational, so this is a core skill.

## Confounders

A **confounder** is a variable that affects **both** the treatment and the outcome. It creates a correlation between them even when the treatment does nothing.

\`\`\`text
         Illness severity
          ↙           ↘
   Treatment  ─ ? →  Death
\`\`\`

This picture is a **DAG** (directed acyclic graph): arrows mean "causes". Any path from treatment to outcome that starts with an arrow **into** the treatment (here Treatment ← Severity → Death) is a **backdoor path**. Backdoor paths create non-causal correlation. To estimate the causal effect, **block** them by adjusting for the confounder.

## Confounding by indication (healthcare)

**Sicker patients get more treatment.** So in raw data, treatment often looks harmful.

Hypothetical hospital data for an intensive treatment:

| Severity | Treated: patients | Treated: deaths | Treated rate | Untreated: patients | Untreated: deaths | Untreated rate |
|---|---|---|---|---|---|---|
| Severe | 800 | 120 | 15% | 200 | 40 | 20% |
| Mild | 200 | 6 | 3% | 800 | 32 | 4% |
| **All** | 1,000 | 126 | **12.6%** | 1,000 | 72 | **7.2%** |

Overall, treated patients die almost twice as often. But **within each severity level, treated patients do better** (15% vs 20%, 3% vs 4%). The treated group is mostly severe patients; the untreated group is mostly mild. Severity is the confounder.

## Three ways to adjust

**1. Stratification:** compare within levels of the confounder (the rows above). Simple and transparent; works for one or two categorical confounders.

**2. Standardization (direct adjustment):** apply each group's stratum-specific rates to the **same** reference population mix. Using a 50/50 severe/mild mix:

\`\`\`text
Treated:   0.5·15% + 0.5·3% = 9.0%
Untreated: 0.5·20% + 0.5·4% = 12.0%
\`\`\`

Now the comparison is fair: treatment is associated with 3 points lower mortality. Hospitals use this for **risk-adjusted** mortality and readmission rates (CMS hospital comparisons do something similar with models).

**3. Regression:** include the confounder as a covariate: \`death ~ treatment + severity + age + …\`. The treatment coefficient is the effect "holding the others constant". Handles many confounders at once, but assumes the model form is right. Related methods: **matching** and **propensity scores** (model each patient's probability of treatment, then compare treated and untreated with similar scores).

**The big limitation:** you can only adjust for confounders you **measured**. Unmeasured confounding (frailty, motivation, income) can still bias the result. That is why experiments are the gold standard and why you should say "associated with" for observational findings.

## What NOT to adjust for

- **Mediators:** variables on the causal path. A reminder app → more appointments attended → fewer readmissions. Adjusting for "appointments attended" removes the very effect you want to measure.
- **Colliders:** variables caused by **both** treatment and outcome. Studying only hospitalized patients (hospitalization is caused by both disease A and disease B) can create a fake negative correlation between A and B (**Berkson's paradox**). Product version: analyzing only users who **churned** to ask which features drive churn.

\`\`\`text
Confounder:   T ← C → Y     adjust for C
Mediator:     T → M → Y     do NOT adjust (for the total effect)
Collider:     T → K ← Y     do NOT adjust / filter on K
\`\`\`

**Try the widget below.** Patients' age drives both medication count and hospital visits. Set confounder strength high: the overall correlation is strongly positive. Turn on "Color by age group": within each age group the trend is flat or negative. Set strength to 0 and the overall correlation disappears.

## Check confounding in our data

In our data, Commercial patients' encounters average more than Medicare's. Is that because of different visit types (case mix)? Compare **within** encounter types, then standardize. You will do both in practice. (Spoiler: in our data the mix is nearly identical, so it does not explain the gap; the difference sits mainly in Inpatient charges. A confounding check can come back negative, and that is a useful result too.)

> **On the job (finance):** "Customers with a financial advisor have 3× higher balances, so advisors grow balances." Confounder: wealth (and segment). Wealthy customers are both more likely to get an advisor and have larger balances. Compare within segment, or better, run an experiment on advisor outreach.

> **On the job (product):** "Users who use feature X retain 40% better." Confounder: engagement. Power users both discover more features and retain better. This is the most common causal mistake in product analytics.

> **Interview tip:** When an interviewer shows a correlation and asks "should we act on this?", say: name the likely confounders, how you would adjust (stratify / regression / matching), what remains unmeasured, and propose an experiment if possible.
`,
    widgets: ['correlation-vs-causation'],
    resources: [
      yt('confounding variables causal inference DAG explained', 'Confounding and DAGs'),
      khan('confounding variables observational study', 'Observational studies and confounding'),
      openIntro('Section 1.4: observational studies, confounding and experiments'),
    ],
    practice: [
      {
        id: 'stats-33-p1', type: 'sql', concept: 'confounding',
        prompt: 'For patients with `insurance_type` **Commercial** or **Medicare**, return `insurance_type`, `encounters` (count) and `avg_charge` (average `total_charge`, 2 decimals).',
        solution: "SELECT p.insurance_type, COUNT(*) AS encounters, ROUND(AVG(e.total_charge), 2) AS avg_charge FROM encounters e JOIN patients p ON p.patient_id = e.patient_id WHERE p.insurance_type IN ('Commercial', 'Medicare') GROUP BY p.insurance_type",
        hint: 'Join encounters to patients on patient_id and filter insurance_type IN (...).',
        explanation: 'Commercial ≈ $5,349.75 vs Medicare ≈ $4,954.62 per encounter. Before concluding "Medicare patients get cheaper care", check whether the **mix** of visit types differs.',
      },
      {
        id: 'stats-33-p2', type: 'sql', concept: 'stratification',
        prompt: 'Stratify: for the same two insurance types, return `insurance_type`, `encounter_type`, `encounters` and `avg_charge` (2 decimals), one row per combination.',
        solution: "SELECT p.insurance_type, e.encounter_type, COUNT(*) AS encounters, ROUND(AVG(e.total_charge), 2) AS avg_charge FROM encounters e JOIN patients p ON p.patient_id = e.patient_id WHERE p.insurance_type IN ('Commercial', 'Medicare') GROUP BY p.insurance_type, e.encounter_type",
        explanation: 'Within Outpatient, Telehealth and Emergency the averages are similar (Medicare is even higher for Emergency). The gap is concentrated in **Inpatient** stays (≈ $15,717 vs $11,920). Stratifying tells you *where* a difference lives.',
      },
      {
        id: 'stats-33-p3', type: 'sql', concept: 'confounding',
        prompt: 'Is the visit-type mix different? For each non-NULL `insurance_type`, return `insurance_type` and `inpatient_pct` = percent of its encounters that are Inpatient (2 decimals).',
        solution: "SELECT p.insurance_type, ROUND(100.0 * AVG(e.encounter_type = 'Inpatient'), 2) AS inpatient_pct FROM encounters e JOIN patients p ON p.patient_id = e.patient_id WHERE p.insurance_type IS NOT NULL GROUP BY p.insurance_type",
        hint: "AVG(e.encounter_type = 'Inpatient') gives the share because the comparison returns 1 or 0.",
        explanation: 'Commercial 11.59% vs Medicare 11.57%: practically identical. So case mix (share of expensive Inpatient stays) is **not** the confounder behind the Commercial/Medicare gap in our data. Medicaid and Self-pay have higher inpatient shares (~13.5–13.7%).',
      },
      {
        id: 'stats-33-p4', type: 'mcq', concept: 'dag',
        prompt: 'Data shows people who carry lighters are more likely to get lung cancer. In a DAG, what is smoking?',
        choices: ['A mediator between lighters and cancer', 'A confounder: it causes both carrying lighters and lung cancer', 'A collider', 'Irrelevant'],
        answer: 1,
        explanation: 'Smoking → carrying a lighter, and smoking → lung cancer. That backdoor path creates the correlation. Adjust for smoking and the lighter "effect" vanishes. A mediator would sit *between* lighter and cancer; a collider would be *caused by* both.',
      },
      {
        id: 'stats-33-p5', type: 'mcq', concept: 'collider',
        prompt: 'An analyst studies only users who **canceled** their subscription and finds that heavy users of the export feature canceled sooner. Why might this mislead?',
        choices: [
          'Because the sample is too small',
          'Filtering on canceled users conditions on an outcome (a collider/selection effect), which can create correlations that do not exist in the full population',
          'Because export is a mediator',
          'It does not mislead; churned users are the right population',
        ],
        answer: 1,
        explanation: 'Selecting on the outcome distorts relationships (survivorship/selection bias). Compare cancellation rates across **all** users, ideally adjusting for engagement, and test causal claims experimentally.',
      },
    ],
    quiz: [
      {
        id: 'stats-33-q1', type: 'mcq', concept: 'confounding-by-indication',
        prompt: 'In EHR data, patients who received a new heart medication have higher 1-year mortality than those who did not. The most likely explanation to check first:',
        choices: ['The medication is harmful', 'Confounding by indication: sicker patients are more likely to be prescribed it', 'Random chance', 'Measurement error in mortality'],
        answer: 1,
        explanation: 'Doctors prescribe treatments to sicker patients. Severity drives both treatment and death. Adjust for severity (stratify, regression, propensity scores) before concluding anything; a randomized trial settles it.',
      },
      {
        id: 'stats-33-q2', type: 'multi', concept: 'adjustment-methods',
        prompt: 'Which are valid ways to adjust for a **measured** confounder? (Select all.)',
        choices: ['Stratify by the confounder and compare within strata', 'Direct standardization to a common population mix', 'Include it as a covariate in a regression', 'Propensity-score matching', 'Drop the confounder column and use a bigger sample'],
        answers: [0, 1, 2, 3],
        explanation: 'More data does not remove confounding bias; it just makes the biased estimate more precise. The other four methods all compare like with like.',
      },
      {
        id: 'stats-33-q3', type: 'sql', concept: 'standardization',
        prompt: "Direct standardization. Compute Medicare's average charge **as if** it had Commercial's encounter-type mix: weight Medicare's average `total_charge` per `encounter_type` by the share of Commercial encounters of that type. Return one column `medicare_std_avg_charge` (2 decimals).",
        solution: "WITH mix AS (SELECT e.encounter_type, COUNT(*) * 1.0 / SUM(COUNT(*)) OVER () AS w FROM encounters e JOIN patients p ON p.patient_id = e.patient_id WHERE p.insurance_type = 'Commercial' GROUP BY e.encounter_type), med AS (SELECT e.encounter_type, AVG(e.total_charge) AS avg_charge FROM encounters e JOIN patients p ON p.patient_id = e.patient_id WHERE p.insurance_type = 'Medicare' GROUP BY e.encounter_type) SELECT ROUND(SUM(mix.w * med.avg_charge), 2) AS medicare_std_avg_charge FROM mix JOIN med ON med.encounter_type = mix.encounter_type",
        hint: 'CTE 1: Commercial share per encounter_type (COUNT(*) * 1.0 / SUM(COUNT(*)) OVER ()). CTE 2: Medicare average charge per encounter_type. Join on encounter_type and SUM(weight × average).',
        explanation: 'About **$4,938.61**, almost the same as Medicare\'s raw $4,954.62. Standardizing to Commercial\'s mix barely changes it, which confirms that visit mix does not explain the gap to Commercial ($5,349.75). This is the same method CMS-style risk adjustment builds on.',
      },
      {
        id: 'stats-33-q4', type: 'mcq', concept: 'mediator',
        prompt: 'You estimate the total effect of a medication-reminder app on readmissions. Should you adjust for "number of doses taken"?',
        choices: ['Yes, it is a confounder', 'No, it is a mediator (app → doses taken → readmission); adjusting removes part of the effect you want to measure', 'Yes, always adjust for everything available', 'Only if it is normally distributed'],
        answer: 1,
        explanation: 'The app works *through* doses taken. Adjusting for a mediator blocks the causal path and biases the total effect toward zero. "Adjust for everything" is a common and harmful habit.',
      },
      {
        id: 'stats-33-q5', type: 'numeric', concept: 'standardization',
        prompt: 'Treated patients die at 3% (mild) and 15% (severe). Standardize to a reference population that is 60% mild and 40% severe. What is the standardized death rate in percent? (1 decimal)',
        answer: 7.8, tolerance: 0.05,
        explanation: '0.6·3% + 0.4·15% = 1.8 + 6.0 = **7.8%**. Apply the same weights to the untreated group to compare fairly.',
      },
      {
        id: 'stats-33-q6', type: 'mcq', concept: 'confounding',
        prompt: 'A bank finds that customers with a financial advisor have 3× higher balances. What is the main confounder?',
        choices: ['The advisor\'s name', 'Customer wealth / segment: wealthier customers are both offered advisors and have higher balances', 'The day of the week', 'Account number'],
        answer: 1,
        explanation: 'Wealth drives both getting an advisor and having large balances. Compare within segment or test advisor outreach experimentally.',
      },
      {
        id: 'stats-33-q7', type: 'mcq', concept: 'confounding',
        prompt: 'Product analytics shows "users who used the templates feature retained 40% better". The PM wants to force templates on every new user. What is the best response?',
        choices: [
          'Agree: the effect is large',
          'Point out engagement confounding (power users find more features and retain better), and propose an A/B test that promotes templates to a random half of new users',
          'Reject the idea because correlations are always wrong',
          'Run a regression with retention as the only variable',
        ],
        answer: 1,
        explanation: 'Self-selection into features is the classic product confounder. An experiment that changes *exposure* to templates answers the causal question directly.',
      },
    ],
    takeaways: [
      'A confounder causes both treatment and outcome; it opens a backdoor path that creates non-causal correlation.',
      'Adjust by stratifying, standardizing, regression or matching, but only for measured confounders.',
      'Do not adjust for mediators or filter on colliders (selection bias).',
      'Say "associated with" for observational results and propose an experiment when possible.',
    ],
    tips: [
      'Before presenting any "X drives Y" chart, sketch a 3-node DAG on paper with the most likely confounder. It takes 30 seconds and prevents the most common analytics mistake.',
    ],
    reflection: 'Explain confounding by indication to a hospital administrator using the intensive-treatment table, and how standardization changes the conclusion.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-34',
    title: 'Difference-in-differences and natural experiments',
    minutes: 50,
    objectives: [
      'Compute a difference-in-differences (DiD) estimate from a 2×2 table',
      'State and check the parallel trends assumption',
      'Write DiD as a regression with an interaction term',
      'Recognize regression discontinuity and instrumental variables designs',
    ],
    body: `
## When you cannot randomize

Policies, prices and programs often roll out to **some** places or groups and not others: one state changes a law, one clinic adopts a program, one market gets a feature first. **Quasi-experimental** methods use these situations to estimate causal effects.

## Why simple comparisons fail

Suppose Illinois clinics start post-discharge follow-up calls in January 2025 (hypothetical). Readmission rates:

| | 2024 (before) | 2025 (after) | Change |
|---|---|---|---|
| Illinois (treated) | 18.0% | 15.0% | −3.0 |
| Texas (comparison) | 17.0% | 16.0% | −1.0 |

- **Before/after in Illinois:** −3.0 pts. But readmissions fell in Texas too (new national guidelines, a mild flu season…). Before/after absorbs all of that.
- **Illinois vs Texas in 2025:** −1.0 pt. But the states differed before the program.

## Difference-in-differences

Subtract the comparison group's change from the treated group's change:

\`\`\`text
DiD = (Treated_after − Treated_before) − (Control_after − Control_before)
    = (15.0 − 18.0) − (16.0 − 17.0) = −3.0 − (−1.0) = −2.0 percentage points
\`\`\`

The control group's change estimates what **would have happened** in Illinois without the program (the counterfactual trend). The estimate: the program reduced readmissions by about 2 points.

### The key assumption: parallel trends

DiD assumes that **without** the treatment, both groups would have changed by the same amount. You cannot test this directly for the after period, but you can:

- **Plot several pre-periods.** If the lines moved in parallel for years before, the assumption is more believable.
- Run a **placebo test**: pretend the policy started a year earlier; the DiD should be ≈ 0.
- Check that nothing else changed only in the treated group at the same time (another law, a new EHR system, a hospital merger).

### DiD as a regression

\`\`\`text
Y = β₀ + β₁·treated + β₂·post + β₃·(treated × post) + ε
\`\`\`

- β₀: control group, before
- β₁: baseline difference between groups
- β₂: change over time in the control group
- **β₃: the DiD estimate (the causal effect)**

The regression form lets you add covariates, many periods and standard errors (clustered by state or clinic, since observations within a unit are correlated).

## Worked DiD on our data (mechanics only)

Pretend Illinois clinics started a new billing program on 2025-01-01 and Texas did not. Average charge per encounter:

| State | 2024 | 2025 |
|---|---|---|
| IL | $5,009.90 | $5,119.67 |
| TX | $5,497.62 | $5,231.61 |

DiD = (5,119.67 − 5,009.90) − (5,231.61 − 5,497.62) = 109.77 − (−266.01) ≈ **+$375.79**. You will compute it in SQL. (The data is synthetic and no program exists, so this demonstrates the method, not a real effect: a good reminder that DiD will always output a number, and only the design assumptions make it causal.)

## Other natural experiments (awareness level)

**Regression discontinuity (RD):** a rule assigns treatment at a cutoff of a continuous score. People just above and just below are nearly identical, so compare them.

- Healthcare: **Medicare eligibility at age 65** (compare people aged 64.9 vs 65.1 for insurance effects on care).
- Finance: a bank approves a credit-line increase only above credit score 680: compare customers at 675–679 vs 680–684.
- Product: users who hit exactly 100 points get a badge.

Assumption: people cannot precisely manipulate their score around the cutoff.

**Instrumental variables (IV):** find a variable (the instrument) that changes the treatment but affects the outcome **only through** the treatment (exclusion restriction).

- Distance to a hospital with a specialized cardiac unit as an instrument for receiving intensive cardiac treatment.
- A **lottery** that randomly offered Medicaid (the Oregon Health Insurance Experiment, 2008) as an instrument for having insurance.
- In product: a randomized **encouragement** (an email nudging some users to try a feature) as an instrument for feature use.

Assumptions are strong and hard to verify; IV estimates apply to people whose treatment was changed by the instrument.

**Synthetic control:** build a weighted combination of untreated units (e.g. other states) that matches the treated unit's pre-period trend, then compare after. Common for state-level policy and geo marketing tests.

> **On the job (healthcare):** Health-policy analysts use DiD constantly: Medicaid expansion (expansion vs non-expansion states), hospital penalty programs, telehealth rule changes. Being able to explain parallel trends is valued in Chicago-area health systems and payers.

> **On the job (product):** A feature launched in Canada first and in the US a month later? DiD with the US as the comparison for that month, if trends were parallel before.

> **Interview tip:** If asked "A feature launched for all users last month and metrics went up. Did it work?", say a simple before/after is confounded by time (seasonality, marketing). Look for a comparison group (staggered rollout by region or platform → DiD), a cutoff (RD) or propose a holdout next time.
`,
    resources: [
      yt('difference in differences explained parallel trends', 'Difference-in-differences explained'),
      yt('regression discontinuity design explained', 'Regression discontinuity'),
      openIntro('Chapters 8–9: regression and interaction terms, the base for DiD regressions'),
    ],
    practice: [
      {
        id: 'stats-34-p1', type: 'numeric', concept: 'did',
        prompt: 'Austin clinics introduced online self-scheduling. No-show rate: Austin 22% → 17%; Dallas (no change) 20% → 18%. What is the DiD estimate in percentage points?',
        answer: -3, tolerance: 0.01,
        explanation: '(17 − 22) − (18 − 20) = −5 − (−2) = **−3 pts**. Self-scheduling is associated with a 3-point lower no-show rate, if trends would have been parallel.',
      },
      {
        id: 'stats-34-p2', type: 'sql', concept: 'did',
        prompt: 'Build the DiD table. For patients in **IL** or **TX**, return `state`, `yr` (first 4 characters of `encounter_date`), `encounters` and `avg_charge` (2 decimals), one row per state and year.',
        solution: "SELECT p.state, substr(e.encounter_date, 1, 4) AS yr, COUNT(*) AS encounters, ROUND(AVG(e.total_charge), 2) AS avg_charge FROM encounters e JOIN patients p ON p.patient_id = e.patient_id WHERE p.state IN ('IL', 'TX') GROUP BY p.state, yr",
        hint: 'substr(e.encounter_date, 1, 4) extracts the year. State lives in patients.',
        explanation: 'IL: $5,009.90 → $5,119.67; TX: $5,497.62 → $5,231.61. Four cells = a 2×2 DiD table.',
      },
      {
        id: 'stats-34-p3', type: 'sql', concept: 'did',
        prompt: 'Now return a single column `did_estimate` = (IL 2025 − IL 2024) − (TX 2025 − TX 2024) of average `total_charge`, rounded to 2 decimals. Do not round the averages before subtracting.',
        solution: "WITH m AS (SELECT p.state, substr(e.encounter_date, 1, 4) AS yr, AVG(e.total_charge) AS avg_charge FROM encounters e JOIN patients p ON p.patient_id = e.patient_id WHERE p.state IN ('IL', 'TX') GROUP BY p.state, yr) SELECT ROUND((SELECT avg_charge FROM m WHERE state = 'IL' AND yr = '2025') - (SELECT avg_charge FROM m WHERE state = 'IL' AND yr = '2024') - ((SELECT avg_charge FROM m WHERE state = 'TX' AND yr = '2025') - (SELECT avg_charge FROM m WHERE state = 'TX' AND yr = '2024')), 2) AS did_estimate",
        hint: 'Put the four averages in a CTE, then pick each cell with a scalar subquery or MAX(CASE WHEN state = … AND yr = … THEN avg_charge END).',
        explanation: '≈ **+$375.79**. Illinois charges rose $109.77 while Texas fell $266.01. With synthetic data there is no real program, so this shows the mechanics; in real work you would also plot several pre-periods and add a standard error (regression with clustered SEs).',
      },
      {
        id: 'stats-34-p4', type: 'mcq', concept: 'parallel-trends',
        prompt: 'How can you make the parallel trends assumption more credible?',
        choices: [
          'Show that treated and control groups had the same level before treatment',
          'Show that the two groups moved in parallel across several pre-treatment periods, and run a placebo test with a fake start date',
          'Use a larger sample in the after period',
          'Drop the control group',
        ],
        answer: 1,
        explanation: 'DiD needs parallel **trends**, not equal **levels** (DiD removes level differences). Several parallel pre-periods and a null placebo effect support the assumption.',
      },
      {
        id: 'stats-34-p5', type: 'mcq', concept: 'regression-discontinuity',
        prompt: 'A bank automatically offers a premium card to customers with credit score ≥ 720. To estimate the card\'s effect on spending, which design fits best?',
        choices: ['Difference-in-differences', 'Regression discontinuity around 720', 'Simple comparison of cardholders vs everyone else', 'Instrumental variable using account number'],
        answer: 1,
        explanation: 'A sharp cutoff on a continuous score is the RD setup: customers at 715–719 and 720–724 are very similar except for the offer. Comparing all cardholders with everyone else is confounded by creditworthiness.',
      },
    ],
    quiz: [
      {
        id: 'stats-34-q1', type: 'numeric', concept: 'did',
        prompt: 'A bank waived fees in its Chicago branches. Average monthly balance: Chicago $4,200 → $4,650; other cities $4,000 → $4,150. What is the DiD estimate in dollars?',
        answer: 300, tolerance: 0.5,
        explanation: '(4,650 − 4,200) − (4,150 − 4,000) = 450 − 150 = **$300**.',
      },
      {
        id: 'stats-34-q2', type: 'mcq', concept: 'did',
        prompt: 'Why is DiD better than a simple before/after comparison in the treated group?',
        choices: [
          'It uses more decimal places',
          'It removes changes over time that would have happened anyway (common shocks, seasonality), using the control group\'s change as the counterfactual',
          'It does not need any assumptions',
          'It works without data from before the treatment',
        ],
        answer: 1,
        explanation: 'The control group\'s change estimates the time trend. DiD still needs assumptions (parallel trends, no simultaneous shocks to only one group) and pre-period data.',
      },
      {
        id: 'stats-34-q3', type: 'mcq', concept: 'parallel-trends',
        prompt: 'Illinois started a readmission program in 2025. Which event would most threaten the DiD comparison with Texas?',
        choices: [
          'A national flu outbreak affecting both states',
          'Illinois hospitals switching to a new EHR system in January 2025 that changed how readmissions are recorded',
          'Texas having a higher readmission level in 2024',
          'Both states having more patients in 2025',
        ],
        answer: 1,
        explanation: 'A change only in the treated group at the same time (a co-occurring shock) breaks DiD: its effect gets attributed to the program. Shared shocks cancel out; level differences are removed by design.',
      },
      {
        id: 'stats-34-q4', type: 'sql', concept: 'did',
        prompt: 'DiD for **telehealth share**: for patients in **IL** (treated) and **CA** (control), compute each state\'s percent of encounters that are Telehealth in 2024 and 2025, then return one column `did_pts` = (IL 2025 − IL 2024) − (CA 2025 − CA 2024) in percentage points, rounded to 2 decimals.',
        solution: "WITH m AS (SELECT p.state, substr(e.encounter_date, 1, 4) AS yr, 100.0 * AVG(e.encounter_type = 'Telehealth') AS tele_pct FROM encounters e JOIN patients p ON p.patient_id = e.patient_id WHERE p.state IN ('IL', 'CA') GROUP BY p.state, yr) SELECT ROUND(MAX(CASE WHEN state = 'IL' AND yr = '2025' THEN tele_pct END) - MAX(CASE WHEN state = 'IL' AND yr = '2024' THEN tele_pct END) - (MAX(CASE WHEN state = 'CA' AND yr = '2025' THEN tele_pct END) - MAX(CASE WHEN state = 'CA' AND yr = '2024' THEN tele_pct END)), 2) AS did_pts FROM m",
        hint: "100.0 * AVG(e.encounter_type = 'Telehealth') per state and year in a CTE; then MAX(CASE WHEN …) to pick each cell.",
        explanation: 'IL rose about 1.53 pts and CA about 1.87 pts, so DiD ≈ **−0.34 pts**: essentially no differential change. Telehealth grew in both states, which a simple IL before/after would have wrongly credited to an IL program.',
      },
      {
        id: 'stats-34-q5', type: 'mcq', concept: 'instrumental-variables',
        prompt: 'Which is the key (and untestable) assumption of an instrumental variable?',
        choices: [
          'The instrument is normally distributed',
          'The instrument affects the outcome only through the treatment (exclusion restriction)',
          'The instrument is perfectly correlated with the outcome',
          'The sample size is above 1,000',
        ],
        answer: 1,
        explanation: 'The instrument must change the treatment (testable: relevance) and must have no other path to the outcome (exclusion restriction: argued, not tested). E.g. distance to hospital must not affect survival except through the treatment received.',
      },
      {
        id: 'stats-34-q6', type: 'mcq', concept: 'regression-discontinuity',
        prompt: 'Researchers compare health-care use of people just under and just over age 65. Which design is this, and why does it work?',
        choices: [
          'DiD; because age changes over time',
          'Regression discontinuity; Medicare eligibility jumps at 65 while people aged 64.9 and 65.1 are otherwise nearly identical',
          'Instrumental variables; age is randomly assigned',
          'A/B test; people are randomized at 65',
        ],
        answer: 1,
        explanation: 'A sharp eligibility cutoff on a continuous variable (age) that people cannot manipulate is the classic RD setup.',
      },
      {
        id: 'stats-34-q7', type: 'numeric', concept: 'did-regression',
        prompt: 'A DiD regression gives Y = 20 + 2·treated − 1·post − 3·(treated × post), where Y is the readmission rate in percent. What is the predicted rate for the **treated group after** treatment?',
        answer: 18, tolerance: 0.01,
        explanation: 'treated = 1, post = 1: 20 + 2 − 1 − 3 = **18%**. The DiD effect is the interaction coefficient, −3 pts: without treatment the treated group would have been at 21%.',
      },
    ],
    takeaways: [
      'DiD = treated change − control change; the control group supplies the counterfactual trend.',
      'Parallel trends is the key assumption: check pre-periods, run placebo tests, look for co-occurring shocks.',
      'In regression form, the treated × post coefficient is the effect.',
      'RD exploits cutoffs (age 65, credit score thresholds); IV exploits instruments that move treatment only; both need strong assumptions.',
    ],
    tips: [
      'When reading any news about a policy "working", ask: what is the comparison group, and were the trends parallel before? It is great practice for case interviews.',
    ],
    reflection: 'Your health system rolled out a telehealth follow-up program in its Chicago clinics but not its suburban clinics. Explain how you would estimate the effect with DiD and what could break the analysis.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-35',
    title: "Simpson's paradox",
    minutes: 40,
    objectives: [
      "Explain how Simpson's paradox arises from unequal group mixes",
      'Detect it in SQL by comparing aggregated and stratified results',
      'Decide whether the aggregated or the stratified answer is right using causal reasoning',
      'Recognize it in A/B tests with changing traffic allocation',
    ],
    body: `
## The paradox

**Simpson's paradox:** a trend that appears in every subgroup reverses (or disappears) when the groups are combined.

### Worked example: two hospitals

| Hospital | Severity | Patients | Survived | Survival |
|---|---|---|---|---|
| A | Low | 200 | 190 | 95% |
| A | High | 800 | 560 | 70% |
| B | Low | 800 | 720 | 90% |
| B | High | 200 | 130 | 65% |

Overall: **A = 750/1,000 = 75%**, **B = 850/1,000 = 85%**. B looks better.

By severity: **A is better in both** (95% vs 90% for low, 70% vs 65% for high).

Why? Hospital A takes mostly **high-severity** patients (800 of 1,000), who survive less often everywhere. A's overall rate is dragged down by its case mix, not by worse care. Severity is related to both the hospital (A is the trauma center) and the outcome.

Standardizing to the combined mix (50% low, 50% high):

\`\`\`text
A: 0.5·95% + 0.5·70% = 82.5%
B: 0.5·90% + 0.5·65% = 77.5%
\`\`\`

## The ingredients

Simpson's paradox needs **both**:

1. A third variable (severity) strongly related to the **outcome**, and
2. Very **unequal distribution** of that variable across the groups being compared.

It is a special, dramatic case of confounding (stats-33).

## Which answer is right?

Statistics alone cannot say; **causal structure** decides:

- If the third variable is a **confounder** (it influences which group a unit is in *and* the outcome, like severity → hospital choice), use the **stratified** (or standardized) answer.
- If the third variable is a **mediator** (caused by the group itself), the **aggregate** may be the right answer for the total effect. Example: a drug lowers blood pressure, and blood pressure affects recovery. Stratifying by post-treatment blood pressure would hide the drug's effect.

## Famous examples

- **UC Berkeley admissions (1973):** men were admitted at a higher overall rate, but most departments admitted women at similar or higher rates. Women applied more to competitive departments with low admission rates for everyone.
- **Kidney stone treatments (1986):** open surgery did better than a less invasive procedure for both small and large stones, but worse overall, because surgery was used more for the harder large stones.

## Simpson's paradox inside A/B tests

A common product bug: changing the **traffic split** during a test.

| Day | Variant | Users | Conversions | Rate |
|---|---|---|---|---|
| 1 (holiday, high intent) | Control | 9,000 | 900 | 10.0% |
| 1 | Treatment | 1,000 | 110 | 11.0% |
| 2 (normal) | Control | 5,000 | 250 | 5.0% |
| 2 | Treatment | 5,000 | 275 | 5.5% |

Treatment wins on **both** days, but pooled: control 1,150/14,000 = 8.21%, treatment 385/6,000 = 6.42%. The ramp-up (10% → 50% treatment) put most treatment users on the low-conversion day. Fixes: keep allocation constant, analyze only the period with a stable split, or stratify by day (weight each day's effect).

## How to detect it in SQL

Always compare the aggregated result with a \`GROUP BY\` on likely confounders:

\`\`\`sql
-- aggregate
SELECT hospital, ROUND(100.0 * SUM(survived) / SUM(patients), 2) AS survival_pct
FROM outcomes GROUP BY hospital;

-- stratified
SELECT hospital, severity, ROUND(100.0 * survived / patients, 2) AS survival_pct
FROM outcomes;
\`\`\`

Also check the **mix**: \`COUNT(*)\` per group and stratum. If the mix differs a lot and the stratum strongly affects the outcome, beware. In the practice, the data is supplied inline with a \`WITH outcomes(...) AS (VALUES ...)\` CTE so you can query a small table directly.

**Try the widget below** to see the continuous version: an overall trend that reverses inside every age group. Turn on the group coloring and increase the confounder strength.

> **Interview tip:** If you see "overall rate went down but every segment went up", say "mix shift" immediately: the share of a low-performing segment grew. Then show the stratified view and a mix-adjusted (standardized) number. This comes up constantly in metric-investigation interview cases ("Why did conversion drop?").

> **On the job (finance):** Average loan default rate rises quarter over quarter, but falls within every credit band. The bank simply approved more applicants from riskier bands (mix shift), which is a business decision to explain, not a deterioration in each band.
`,
    widgets: ['correlation-vs-causation'],
    resources: [
      yt("simpson's paradox explained", "Simpson's paradox explained"),
      khan("simpson's paradox", "Simpson's paradox"),
      seeingTheory('Probability and regression chapters help build intuition for conditional rates'),
    ],
    practice: [
      {
        id: 'stats-35-p1', type: 'sql', concept: 'simpsons-paradox',
        prompt: "Using the inline table below, return `hospital`, `patients` (total) and `survival_pct` = overall survival percent (2 decimals) for each hospital.\n\n```sql\nWITH outcomes(hospital, severity, patients, survived) AS (\n  VALUES ('A','Low',200,190), ('A','High',800,560),\n         ('B','Low',800,720), ('B','High',200,130)\n)\n```",
        starter: "WITH outcomes(hospital, severity, patients, survived) AS (\n  VALUES ('A','Low',200,190), ('A','High',800,560),\n         ('B','Low',800,720), ('B','High',200,130)\n)\nSELECT ",
        solution: "WITH outcomes(hospital, severity, patients, survived) AS (VALUES ('A','Low',200,190),('A','High',800,560),('B','Low',800,720),('B','High',200,130)) SELECT hospital, SUM(patients) AS patients, ROUND(100.0 * SUM(survived) / SUM(patients), 2) AS survival_pct FROM outcomes GROUP BY hospital",
        hint: 'Overall rate = SUM(survived) / SUM(patients), not the average of the stratum rates.',
        explanation: 'A: 75%, B: 85%. Using AVG of stratum rates instead would give (95+70)/2 = 82.5% for A, which is a standardized rate with equal weights, not the observed overall rate.',
      },
      {
        id: 'stats-35-p2', type: 'sql', concept: 'simpsons-paradox',
        prompt: 'Same inline table. Return `hospital`, `severity` and `survival_pct` (2 decimals) for every row.',
        starter: "WITH outcomes(hospital, severity, patients, survived) AS (\n  VALUES ('A','Low',200,190), ('A','High',800,560),\n         ('B','Low',800,720), ('B','High',200,130)\n)\nSELECT ",
        solution: "WITH outcomes(hospital, severity, patients, survived) AS (VALUES ('A','Low',200,190),('A','High',800,560),('B','Low',800,720),('B','High',200,130)) SELECT hospital, severity, ROUND(100.0 * survived / patients, 2) AS survival_pct FROM outcomes",
        explanation: 'A beats B in both strata (95 vs 90, 70 vs 65) while losing overall. The reversal comes from A treating 80% high-severity patients.',
      },
      {
        id: 'stats-35-p3', type: 'numeric', concept: 'standardization',
        prompt: 'Standardize Hospital B to the combined case mix (1,000 low and 1,000 high severity patients across both hospitals, i.e. 50/50). What is B\'s standardized survival percent?',
        answer: 77.5, tolerance: 0.05,
        explanation: '0.5·90% + 0.5·65% = **77.5%**, versus 82.5% for A. With equal case mix, A is better.',
      },
      {
        id: 'stats-35-p4', type: 'mcq', concept: 'simpsons-paradox',
        prompt: 'A patient choosing between hospitals A and B (from the example) has a high-severity condition. Which comparison should guide them?',
        choices: ['Overall rates: choose B (85%)', 'The high-severity stratum: choose A (70% vs 65%)', 'Neither; the data is useless', 'The low-severity stratum'],
        answer: 1,
        explanation: 'Severity is a confounder (it influences where patients go and survival), so compare within the relevant stratum. The overall rate mostly reflects each hospital\'s case mix.',
      },
    ],
    quiz: [
      {
        id: 'stats-35-q1', type: 'mcq', concept: 'simpsons-paradox',
        prompt: "Which two conditions together produce Simpson's paradox?",
        choices: [
          'Large sample size and small p-value',
          'A third variable strongly related to the outcome, and a very different distribution of that variable across the compared groups',
          'Normally distributed data and equal group sizes',
          'Missing values and outliers',
        ],
        answer: 1,
        explanation: 'Unequal mix + a stratifier that matters for the outcome. Equal mixes cannot reverse a within-group trend.',
      },
      {
        id: 'stats-35-q2', type: 'numeric', concept: 'mix-shift',
        prompt: 'iOS is 30% of traffic and converts at 12%; Android is 70% and converts at 4%. What is the overall conversion rate in percent?',
        answer: 6.4, tolerance: 0.01,
        explanation: '0.3·12% + 0.7·4% = 3.6 + 2.8 = **6.4%**. If next month iOS rises to 50% of traffic with the same rates, overall becomes 8%: a "lift" caused purely by mix shift.',
      },
      {
        id: 'stats-35-q3', type: 'sql', concept: 'simpsons-paradox',
        prompt: "A test ramped treatment from 10% to 50% between day 1 and day 2. Using the inline data, return `variant`, `users` (total) and `conversion_pct` (pooled over both days, 2 decimals).\n\n```sql\nWITH ab(day, variant, users, conversions) AS (\n  VALUES (1,'control',9000,900), (1,'treatment',1000,110),\n         (2,'control',5000,250), (2,'treatment',5000,275)\n)\n```",
        starter: "WITH ab(day, variant, users, conversions) AS (\n  VALUES (1,'control',9000,900), (1,'treatment',1000,110),\n         (2,'control',5000,250), (2,'treatment',5000,275)\n)\nSELECT ",
        solution: "WITH ab(day, variant, users, conversions) AS (VALUES (1,'control',9000,900),(1,'treatment',1000,110),(2,'control',5000,250),(2,'treatment',5000,275)) SELECT variant, SUM(users) AS users, ROUND(100.0 * SUM(conversions) / SUM(users), 2) AS conversion_pct FROM ab GROUP BY variant",
        explanation: 'Control 8.21% vs treatment 6.42% pooled, even though treatment wins on day 1 (11% vs 10%) and day 2 (5.5% vs 5%). Most treatment users arrived on the low-intent day.',
      },
      {
        id: 'stats-35-q4', type: 'mcq', concept: 'simpsons-paradox',
        prompt: 'For the ramped test above, what is the correct analysis?',
        choices: [
          'Report the pooled numbers: control wins',
          'Analyze only the period with a stable allocation, or compute the effect within each day and combine (stratified); in future, keep allocation constant',
          'Discard the test because the data is wrong',
          'Average the two daily conversion rates for each variant without weighting',
        ],
        answer: 1,
        explanation: 'Day is a confounder here (it determines allocation and affects conversion). Stratify by day or use the stable period. Simple unweighted averaging ignores the different sizes of each day.',
      },
      {
        id: 'stats-35-q5', type: 'mcq', concept: 'causal-structure',
        prompt: 'A drug lowers blood pressure, and lower blood pressure improves recovery. Overall, the drug group recovers more often; stratified by **post-treatment** blood pressure, the drug shows no benefit. Which answer reflects the drug\'s total effect?',
        choices: ['The stratified one, always', 'The aggregate one: post-treatment blood pressure is a mediator, so stratifying on it hides the effect', 'Neither', 'Whichever has the smaller p-value'],
        answer: 1,
        explanation: 'Stratify on confounders (pre-treatment causes), not on mediators (consequences of treatment). Same numbers, different causal story → different correct answer.',
      },
      {
        id: 'stats-35-q6', type: 'mcq', concept: 'mix-shift',
        prompt: 'Overall checkout conversion dropped from 5.0% to 4.6% this month, but conversion **rose** for both new and returning users. What is the most likely explanation?',
        choices: [
          'The checkout page got worse',
          'Mix shift: the share of new users (who convert less) increased, e.g. from a big acquisition campaign',
          'A data pipeline outage',
          'Random noise only',
        ],
        answer: 1,
        explanation: 'When every segment improves but the total falls, the segment mix changed. Show the stratified view and the mix change in the readout.',
      },
    ],
    takeaways: [
      "Simpson's paradox: a within-group trend reverses after aggregation because group mixes differ and the stratifier affects the outcome.",
      'Detect it by comparing aggregated results with GROUP BY on likely confounders, and check the mix.',
      'Causal structure decides: stratify on confounders, not on mediators.',
      'Changing traffic allocation mid-test can create the paradox inside an A/B test.',
    ],
    tips: [
      'In any "why did the metric move?" investigation, decompose the change into a rate effect (within segments) and a mix effect (segment shares). It is one of the most useful analyst habits.',
    ],
    reflection: "Explain Simpson's paradox to a non-technical manager using the two-hospital example, and say which number you would put in a report and why.",
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-36',
    title: 'AI in practice: when AI-generated "insights" mislead',
    minutes: 45,
    objectives: [
      'Recognize the most common statistical failure modes of AI analytics tools',
      'Explain the Obermeyer et al. (2019) proxy-label lesson for healthcare algorithms',
      'Apply a verification checklist to an AI-written analysis',
      'Recompute an A/B test result to check an AI conclusion',
    ],
    body: `
## AI tools are fast, confident and statistically naive

AI assistants and "auto-insights" features (Copilot in Excel and Power BI, chat-with-your-data tools, LLMs writing SQL and Python) can summarize data in seconds. They are useful for drafting. But they also produce polished conclusions that fail the basics you learned in this track. Your value as an analyst is **verification**.

## Failure mode 1: correlations reported as causes

Ask an AI "what drives retention?" and it may answer "Users who enable notifications retain 35% better, so enable notifications by default". That is a correlation with an obvious confounder (engaged users enable notifications). Language models are trained on text that routinely mixes up "associated with" and "causes", and they rarely question it unless asked.

**Check:** Is this observational? What confounders exist (stats-33)? Is there an experiment?

## Failure mode 2: p-hacking by automatic slicing

"Auto-insight" tools scan every segment and report the most surprising ones. In our product data there are 3 devices × 5 channels = 15 slices. If you test each at α = 0.05 with no real differences, P(at least one "significant") = 1 − 0.95¹⁵ ≈ 54%. Tools that scan hundreds of slices are guaranteed to "find" something.

Real example from our data: **Web + Referral** users upgrade at 34% (16 of 47) versus about 19% for everyone else. A two-proportion test gives p ≈ 0.012. Looks exciting, but it is the top result of 15 slices, on 47 users. Bonferroni threshold: 0.05 / 15 = 0.0033. Not significant after correction. Treat it as a hypothesis to test, not a finding.

**Check:** How many slices were scanned? What is the sample size of the slice? Does it survive a multiple-testing correction? Does it replicate in new data?

## Failure mode 3: the wrong test

AI-generated code often picks a test that runs without error but does not fit the design:

- independent two-sample t-test on **paired** before/after data (should be paired)
- t-test on page-view rows when users were randomized (ratio metric, stats-30)
- comparing means of heavily skewed revenue without capping or checking outliers
- reporting a one-sided p-value without saying so
- ignoring SRM, peeking and novelty entirely

**Check:** What is the randomization/analysis unit? Are observations independent? Which test and why? Recompute the key number yourself.

## Failure mode 4: proxy targets (Obermeyer et al., 2019)

A landmark study in *Science* (Obermeyer, Powers, Vogeli, Mullainathan, 2019) examined a widely used commercial algorithm that US health systems used to pick patients for extra care-management programs. The algorithm predicted **future health-care costs** as a proxy for **health needs**.

Because less money had historically been spent on Black patients with the same level of illness (unequal access to care), the algorithm learned that they were "lower risk". At the same risk score, Black patients were considerably sicker than white patients. The authors estimated that fixing the bias would raise the share of Black patients flagged for extra help from about 17.7% to 46.5%. Retraining on a label closer to actual health (e.g. active chronic conditions) greatly reduced the bias.

**Lessons for analysts:**

- The **label** (what the model predicts) is a design choice. Cost ≠ need, clicks ≠ satisfaction, chargebacks ≠ all fraud.
- Accuracy on the proxy can be high while the system is unfair or wrong on the real goal.
- Check model outputs **by subgroup** at the same score: do equal scores mean equal real outcomes?

## Verification checklist for any AI-written analysis

1. **Question:** is the claim causal or descriptive? If causal, what is the design (experiment, DiD, …)?
2. **Data:** right table, filters, date range, unit (users vs events)? Duplicates, NULLs?
3. **Numbers:** recompute the key numbers yourself (SQL, Excel or by hand).
4. **Test:** appropriate test for the design? Assumptions? Effect size and CI reported, not just p?
5. **Multiplicity:** how many metrics or slices were examined?
6. **Health:** for experiments: SRM, duration, peeking, novelty.
7. **Proxies and fairness:** is the metric a proxy? How does it behave by subgroup?
8. **Language:** replace "drives/causes" with "is associated with" unless the design supports causation.

## Exercise: critique an AI conclusion

An AI assistant was given an A/B test export and wrote:

> *"Great news! The new checkout page converted at 5.4% vs 5.0% for the old page (4,000 users each). That is an 8% lift, which is statistically significant (p < 0.05). We also found that the effect is especially strong for iOS users from Paid Search (+31%, p = 0.03) among the 12 segments we analyzed. Rolling it out will increase revenue by 8%. Recommendation: ship to everyone immediately."*

Recompute: control 200/4,000 = 5.0%, treatment 216/4,000 = 5.4%.

\`\`\`text
p_pool = 416 / 8,000 = 0.052
SE_pool = √(0.052 · 0.948 · (2/4,000)) = 0.004965
z = 0.004 / 0.004965 = 0.81   →   p ≈ 0.42
95% CI (unpooled SE 0.004964) = 0.004 ± 0.00973 = [−0.57, +1.37] pts
\`\`\`

Errors in the AI text: (1) **not** significant (p ≈ 0.42, the CI includes 0); (2) the segment claim is the best of 12 slices at p = 0.03, which fails Bonferroni (0.05/12 ≈ 0.0042); (3) "+8% revenue" confuses a conversion lift with revenue (order value could change) and treats an uncertain point estimate as fact; (4) no health checks (SRM, duration, novelty) are mentioned. A correct readout: "inconclusive; the test was underpowered for an 8% relative lift (≈ 48,000 users per group needed); continue or redesign."

> **Interview tip:** Interviewers now ask "How do you use AI tools in your work?" A strong answer: "I use them to draft SQL, code and summaries faster, and I always verify: I check the logic, recompute key numbers, and never let a tool make causal claims or choose tests without review. For example, …". Show judgment, not dependence or avoidance.

> **On the job:** Health systems and banks in Chicago, Austin and LA have AI governance teams that review models for proxy bias and fairness (and finance has model-risk-management rules). Analysts who can audit an AI output are in demand.
`,
    widgets: ['hypothesis-test', 'correlation-vs-causation'],
    resources: [
      { title: 'Obermeyer et al. (2019), Dissecting racial bias in an algorithm used to manage the health of populations (Science)', url: 'https://doi.org/10.1126/science.aax2342', kind: 'reading' as const, note: 'The original paper (DOI link); the abstract and figures are the key parts' },
      yt('Obermeyer algorithm bias health care cost proxy', 'The health-algorithm bias study explained'),
      yt('p-hacking multiple comparisons explained', 'P-hacking and multiple comparisons'),
    ],
    practice: [
      {
        id: 'stats-36-p1', type: 'numeric', concept: 'verify-ai-output',
        prompt: 'Recompute the AI example: control 200 of 4,000, treatment 216 of 4,000. What is the pooled two-proportion **z**? (2 decimals)',
        answer: 0.81, tolerance: 0.01,
        explanation: 'p_pool = 0.052; SE = √(0.052·0.948·2/4000) = 0.004965; z = 0.004/0.004965 ≈ **0.81**.',
      },
      {
        id: 'stats-36-p2', type: 'numeric', concept: 'verify-ai-output',
        prompt: 'For z = 0.806, what is the two-sided p-value? (2 decimals)',
        answer: 0.42, tolerance: 0.01,
        explanation: 'p = 2·(1 − Φ(0.806)) ≈ **0.42**. The AI\'s "p < 0.05" claim is false. You can see it in the hypothesis-test widget: set z to 0.81, two-sided.',
      },
      {
        id: 'stats-36-p3', type: 'multi', concept: 'verify-ai-output',
        prompt: 'Which statements in the AI\'s conclusion are wrong or unsupported? (Select all.)',
        choices: [
          '"statistically significant (p < 0.05)"',
          '"especially strong for iOS users from Paid Search (+31%, p = 0.03)" presented as a finding',
          '"Rolling it out will increase revenue by 8%"',
          '"converted at 5.4% vs 5.0%"',
          '"Recommendation: ship to everyone immediately"',
        ],
        answers: [0, 1, 2, 4],
        explanation: 'The raw rates are correct (216/4000 and 200/4000). Everything built on them is wrong: not significant, a cherry-picked segment that fails correction, a conversion lift misrepresented as revenue, and a ship decision without evidence or health checks.',
      },
      {
        id: 'stats-36-p4', type: 'sql', concept: 'auto-slicing',
        prompt: 'Recreate what an "auto-insights" tool does. For every `device` × `acquisition_channel` slice, return `device`, `acquisition_channel`, `users` and `upgrade_pct` (percent of users with an `upgrade` event, 2 decimals).',
        solution: `SELECT u.device, u.acquisition_channel, COUNT(*) AS users, ROUND(100.0 * AVG(${hasEvent('upgrade')}), 2) AS upgrade_pct FROM users u GROUP BY u.device, u.acquisition_channel`,
        hint: 'GROUP BY two columns with the EXISTS upgrade flag.',
        explanation: 'Rates range from about 14% (Android + Organic) to 34% (Web + Referral, only 47 users). The extremes of 15 small slices are always more extreme than reality: a regression-to-the-mean and multiple-testing effect. Sort by upgrade_pct and look at `users` next to each rate.',
      },
      {
        id: 'stats-36-p5', type: 'mcq', concept: 'proxy-target',
        prompt: 'In the Obermeyer et al. (2019) study, what was the core problem with the algorithm?',
        choices: [
          'It used too few features',
          'It predicted health-care **costs** as a proxy for health **needs**, and unequal historical spending made equally sick Black patients look lower risk',
          'It was trained on too little data',
          'It used deep learning instead of regression',
        ],
        answer: 1,
        explanation: 'The prediction target (label) was the problem, not the model type or data volume. Choosing a label closer to actual health reduced the bias substantially.',
      },
    ],
    quiz: [
      {
        id: 'stats-36-q1', type: 'mcq', concept: 'correlation-causation',
        prompt: 'An AI tool reports: "Users who turn on dark mode churn 25% less. Recommendation: make dark mode the default." What is the main issue?',
        choices: [
          'Dark mode cannot affect churn',
          'It is an observational correlation likely confounded by engagement (engaged users customize settings); a causal claim needs an experiment',
          'The churn number must be rounded',
          'The tool should have used a chi-square test',
        ],
        answer: 1,
        explanation: 'Self-selected behavior + outcome = confounding. Test the default change with an A/B test before claiming it reduces churn.',
      },
      {
        id: 'stats-36-q2', type: 'numeric', concept: 'auto-slicing',
        prompt: 'An auto-insights tool tests 15 independent slices at α = 0.05 when there are no real differences. What is the probability it reports at least one "significant" slice? (3 decimals)',
        answer: 0.537, tolerance: 0.001,
        explanation: '1 − 0.95¹⁵ = **0.537**. Better than a coin flip that you get a false "insight".',
      },
      {
        id: 'stats-36-q3', type: 'mcq', concept: 'wrong-test',
        prompt: 'An AI assistant analyzes the same 300 patients\' blood pressure before and after a program using an independent two-sample t-test. What should it have used?',
        choices: ['A chi-square test', 'A paired t-test (or a one-sample test on the differences)', 'A two-proportion z-test', 'No test is possible'],
        answer: 1,
        explanation: 'Measurements on the same patients are paired. The independent test ignores the pairing, uses the wrong SE (usually too large here) and answers the wrong question.',
      },
      {
        id: 'stats-36-q4', type: 'mcq', concept: 'proxy-target',
        prompt: 'A bank\'s AI model flags fraud using **chargebacks** (customer disputes) as the label. What is the proxy risk?',
        choices: [
          'None: chargebacks are fraud',
          'Customers who dispute less (e.g. less familiar with the process) may have fraud under-labeled, so the model under-detects fraud for them',
          'Chargebacks are too rare to model',
          'Chargebacks cannot be predicted',
        ],
        answer: 1,
        explanation: 'Same pattern as the health-cost proxy: the label reflects behavior and access, not only the true event. Evaluate model performance by subgroup and against confirmed fraud where possible.',
      },
      {
        id: 'stats-36-q5', type: 'multi', concept: 'verification-checklist',
        prompt: 'Which steps belong in your verification checklist for an AI-written analysis? (Select all.)',
        choices: [
          'Recompute key numbers yourself',
          'Check how many metrics or slices were examined',
          'Check whether the claim is causal and what design supports it',
          'Trust the result if the writing is confident and detailed',
          'Check SRM, duration and peeking for experiments',
        ],
        answers: [0, 1, 2, 4],
        explanation: 'Fluent, confident text is not evidence. Recompute, check multiplicity, check the causal design and check experiment health.',
      },
      {
        id: 'stats-36-q6', type: 'numeric', concept: 'verify-ai-output',
        prompt: 'For the AI example (5.0% vs 5.4%, 4,000 per group), compute the **lower bound** of the 95% CI for the difference in percentage points, using the unpooled SE and 1.96. (2 decimals; it may be negative.)',
        answer: -0.57, tolerance: 0.01,
        explanation: 'SE = √(0.05·0.95/4000 + 0.054·0.946/4000) = 0.004964. Lower = 0.004 − 1.96·0.004964 = −0.00573 → **−0.57 pts**. The CI includes 0 (and negative effects), so "ship immediately" is not supported.',
      },
      {
        id: 'stats-36-q7', type: 'mcq', concept: 'ai-interview',
        prompt: 'An interviewer asks: "Do you use AI tools for analysis?" Which answer is strongest?',
        choices: [
          '"No, I never use AI because it makes mistakes."',
          '"Yes, I let it write the analysis and I send it to stakeholders."',
          '"Yes, for drafting SQL, code and summaries. I verify the logic and recompute key numbers, I check test choice and multiple comparisons, and I do not let it make causal claims without the right design."',
          '"Only for writing emails."',
        ],
        answer: 2,
        explanation: 'Employers want people who are productive with AI **and** accountable for correctness. Refusing tools or trusting them blindly are both red flags.',
      },
    ],
    takeaways: [
      'AI analytics tools confuse correlation with causation, scan many slices (p-hacking) and pick wrong tests; you are the verifier.',
      'Proxy labels (cost for need, chargebacks for fraud) can make accurate models wrong and unfair, as Obermeyer et al. (2019) showed.',
      'Use a checklist: claim type, data, recomputed numbers, test choice, multiplicity, experiment health, proxies and subgroups, language.',
      'In interviews, describe AI use as "draft fast, verify always".',
    ],
    tips: [
      'Practice this weekly: ask an AI assistant to analyze one of the practice tables, then audit its answer with the checklist and recompute one number in SQL. It builds the exact skill employers are hiring for.',
    ],
    reflection: 'Rewrite the AI\'s checkout-test conclusion as a correct, honest three-sentence readout, and explain which checklist items caught each error.',
  },
];
