import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });

// ---------------------------------------------------------------------------
// Module biz-m1: Metrics and thinking (biz-1 … biz-4)
// ---------------------------------------------------------------------------
export const bizMetricsLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'biz-1',
    title: 'KPIs and metric trees',
    minutes: 50,
    objectives: [
      'Distinguish a north-star metric, input (driver) metrics, output metrics and guardrail metrics',
      'Tell leading from lagging indicators and explain why teams manage to leading ones',
      'Decompose a top-line number (revenue = users × conversion × revenue per paying user) and compute each node in SQL',
      'Sketch metric trees for a SaaS product, a hospital and a retail bank',
      'Judge a metric by its properties and recognize Goodhart\'s law in action',
    ],
    body: `
## Why this matters

Every analyst job, and almost every product data science interview, comes back to one question: **"How would you measure that?"** SQL, statistics and Python are the tools; metrics are what you point them at. A good metric turns a vague goal ("grow", "improve care", "reduce risk") into a number a team can move and check every week.

A **KPI** (key performance indicator) is simply a metric that leadership has agreed to watch and be judged on. Most organizations have dozens of metrics and a handful of KPIs.

## The four kinds of metrics you need to name

| Kind | What it is | Product (our project-management app) | Hospital | Retail bank |
|---|---|---|---|---|
| **North-star metric** | one number that best captures the value customers get, and that predicts long-term success | weekly active users who create or share a project | (rarely one number; often a small scorecard of quality, access and financial health) | number of customers who use us as their primary bank |
| **Output metric** | the result you ultimately care about, usually lagging | revenue, paid subscribers | collections, readmission rate, patient satisfaction | net interest income, net charge-offs |
| **Input (driver) metric** | something a team can move directly this week, which pushes the output | onboarding completion, projects created per new user | follow-up appointments scheduled at discharge, bed turnover time | accounts opened, direct deposits set up |
| **Guardrail (counter) metric** | must **not** get worse while you push the main metric | crash rate, page load time, refund rate, unsubscribe rate | readmissions, patient safety events, staff overtime | fraud losses, complaint rate, credit losses |

> **Interview tip:** whenever you propose a success metric in a case, immediately add one or two **guardrails**. "I'd measure the new onboarding by 7-day activation, with guardrails on support tickets and app crashes" sounds like someone who has shipped things.

### Leading vs lagging

- A **lagging** indicator tells you what already happened (quarterly revenue, annual churn, 30-day readmission rate). It is the scoreboard, but it arrives late.
- A **leading** indicator moves earlier and predicts the lagging one (activation in week 1 predicts retention in month 3; missed payments predict charge-offs; missed follow-up appointments predict readmissions).

Teams **manage** leading indicators and **report** lagging ones. The analyst's job is often to show, with data, that a leading indicator really does predict the lagging one, rather than assuming it.

## Decomposing a top-line number

The most useful trick in business analytics: write the top-line metric as a **product (or sum) of drivers**, so that a change in the total can be traced to a specific driver.

\`\`\`text
Revenue  =  users  ×  conversion to paid  ×  revenue per paying user (ARPPU)
\`\`\`

**Worked example (our product data).** \`users\` has 1,500 signups. \`subscriptions\` has 295 paid subscriptions (at most one per user), and their average \`monthly_price\` is $16.78.

\`\`\`text
1,500 users  ×  19.67% conversion  ×  $16.78  =  $4,951 of monthly recurring revenue booked
\`\`\`

and $4,951 is exactly \`SUM(monthly_price)\` over all subscriptions. The identity always holds; its value is that it tells you **which lever** to look at. Practice question p1 has you compute each node.

Two names to keep straight:
- **ARPU** = revenue / *all* users (free ones included).
- **ARPPU** = revenue / *paying* users. ARPU = conversion × ARPPU.

### Decomposing a change

When a metric moves, decompose the change too. In our hospital data, money collected (\`paid_amount\`) rose from $4.80M in 2024 to $5.14M in 2025, **+7.2%**. Write it as:

\`\`\`text
collected  =  patients seen  ×  visits per patient  ×  collected per visit
2024:          469           ×        3.16          ×     $3,240
2025:          476           ×        3.19          ×     $3,381
change:       +1.5%                  +1.2%               +4.3%
\`\`\`

(1.015 × 1.012 × 1.043 ≈ 1.072.) Most of the growth came from **more money per visit**, not more patients. That points the next question at payer mix, coding and case mix, not at marketing. (Pending claims count as $0 collected here; that's a definition choice you would state.)

## Metric trees

A **metric tree** (driver tree) draws the decomposition as a hierarchy: the north star or output at the top, drivers below, and the teams that own each leaf.

\`\`\`text
SaaS product: Monthly recurring revenue (MRR)
├── New MRR        = signups × activation rate × trial-to-paid rate × starting price
├── Expansion MRR  = upgrades Pro→Team, extra seats
├── Churned MRR    = paying users × monthly churn rate × price          (subtract)
└── Guardrails: support tickets per user, refund rate, app crash rate

Hospital: Net patient revenue (collections)
├── Volume         = patients × visits per patient (by service line: outpatient, ED, inpatient)
├── Yield          = charge per visit × collection rate (payer mix, denials, coding accuracy)
├── Capacity       = beds × occupancy ÷ average length of stay
└── Guardrails: 30-day readmissions, safety events, patient experience scores

Retail bank: Revenue from consumer customers
├── Net interest income = average deposit and loan balances × net interest margin
├── Fee income          = active cards × transactions per card × average ticket × interchange rate
├── Customers           = new accounts − closed accounts (attrition)
└── Guardrails: fraud losses, credit losses (charge-offs), complaints, regulatory findings
\`\`\`

(Healthcare and banking terms such as payer mix and net interest margin are covered properly in the domain primers, biz-5 to biz-8. Here they are just tree nodes.)

> **On the job:** analysts are often asked to "build a KPI dashboard". The strongest dashboards are laid out as a metric tree: top-line number first, then the drivers that explain it, then the guardrails. That is exactly the structure you practiced in the Power BI track.

## What makes a good metric

| Property | Question to ask | Bad example → better |
|---|---|---|
| **Clearly defined** | Could two analysts compute it and get the same number? | "active users" → "users with ≥1 \`session_start\` in the last 7 days" |
| **Measurable and timely** | Can we compute it reliably, soon enough to act? | annual NPS → weekly in-product survey |
| **Sensitive** | Does it actually move when the thing we care about changes? | total registered users (only ever goes up) → weekly active users |
| **Actionable / attributable** | Can a team influence it, and can we tell what moved it? | company revenue (for a single design team) → activation rate |
| **Aligned with real value** | If it goes up, are customers and the business actually better off? | time in app (could mean confusion) → tasks completed |
| **Hard to game** | Can someone push the number without creating value? | number of accounts opened → accounts still active and funded after 90 days |

Ratios need special care: a ratio can improve because the **denominator** shrank. A readmission rate can fall because sick patients were sent to another hospital; a fraud rate can fall because legitimate volume grew. Always look at the numerator and denominator separately.

## Goodhart's law

> "When a measure becomes a target, it ceases to be a good measure." (the common paraphrase of economist Charles Goodhart's point)

Classic examples:
- **Call centers** targeted on average handle time rush customers off the phone; repeat calls go up.
- **Hospitals** pushed only on length of stay may discharge too early; readmissions rise (the guardrail catches it).
- **Banks** that reward branch staff for accounts opened can end up with unwanted or even unauthorized accounts; the 2016 Wells Fargo sales-practices scandal is the textbook case.
- **Product teams** rewarded on "emails sent" or "notifications delivered" spam users; unsubscribes and uninstalls follow.

Defenses: pair every target with guardrails, prefer metrics close to customer value, review the definition when behavior changes, and look at the raw cases behind the number now and then.

> **AI in practice:** if you ask an AI assistant to "suggest KPIs for our clinic", you will get a generic list. Use it as a brainstorm, then apply the table above: is each one defined, sensitive, actionable and hard to game, and what is its guardrail? Never paste internal data or patient details into an unapproved tool to "get better suggestions".

## Common mistakes
- Proposing a metric without a precise definition (which users, which events, which time window).
- Choosing a metric that only goes up (cumulative signups) and calling it growth.
- Reporting a ratio without its numerator and denominator.
- Forgetting guardrails, then "winning" on the target while hurting the business.
- Treating correlation between a leading indicator and an outcome as proof that pushing the indicator will move the outcome (the statistics track's correlation vs causation lesson applies here).
`,
    resources: [
      yt('north star metric framework product analytics', 'North-star metrics and metric trees'),
      yt('input vs output metrics driver tree analytics', 'Input vs output metrics, driver trees'),
      yt('goodhart\'s law examples', 'Goodhart\'s law explained'),
    ],
    practice: [
      {
        id: 'biz-1-p1', type: 'sql', concept: 'revenue-decomposition',
        prompt: 'Compute each node of **booked MRR = users × conversion × ARPPU** for our product. Return one row with: `signups` (rows in `users`), `paid_users` (rows in `subscriptions`), `conversion_pct` (paid_users / signups × 100, rounded to 2 decimals), `arppu` (average `monthly_price` of subscriptions, rounded to 2) and `booked_mrr` (sum of `monthly_price`, rounded to 2).',
        starter: 'SELECT (SELECT COUNT(*) FROM users) AS signups,\n       COUNT(*) AS paid_users\n       -- add the other three columns\nFROM subscriptions',
        solution: `SELECT (SELECT COUNT(*) FROM users) AS signups,
       COUNT(*) AS paid_users,
       ROUND(100.0 * COUNT(*) / (SELECT COUNT(*) FROM users), 2) AS conversion_pct,
       ROUND(AVG(monthly_price), 2) AS arppu,
       ROUND(SUM(monthly_price), 2) AS booked_mrr
FROM subscriptions`,
        hint: 'A scalar subquery `(SELECT COUNT(*) FROM users)` gives the denominator. Use 100.0 so the division is not integer division.',
        explanation: '1,500 signups, 295 paid (19.67%), ARPPU $16.78, booked MRR $4,951. Check: 1,500 × 0.1967 × 16.78 ≈ 4,951. The identity holds by construction; its value is in pointing to *which* lever moved when the total changes. Note this is MRR **booked** across all subscriptions ever started, not MRR active today (canceled ones are included); biz-4 computes active MRR.',
      },
      {
        id: 'biz-1-p2', type: 'mcq', concept: 'north-star',
        prompt: 'Our project-management app makes money from paid plans, but leadership wants a **north-star metric** that reflects the value users get and predicts long-term revenue. Which is the best candidate?',
        choices: [
          'Weekly active users who create or share at least one project',
          'Total registered users since launch',
          'Monthly revenue',
          'Number of push notifications sent per week',
        ],
        answer: 0,
        explanation: 'A north star should capture **delivered value** and lead revenue. Users actively creating or sharing projects are getting the core value of a project tool. *Total registered users* only goes up and says nothing about value. *Monthly revenue* is an important output (lagging) metric, but it is the result, not the value driver teams can steer week to week. *Notifications sent* is an activity the company controls and could easily game; it is not value to the user.',
      },
      {
        id: 'biz-1-p3', type: 'sql', concept: 'metric-tree',
        prompt: 'Hospital metric tree, volume × yield by service line. For encounters in **2025** (`encounter_date` from \'2025-01-01\') whose claim is **not pending** (`paid_amount` IS NOT NULL), return `encounter_type`, `encounters` (count), `avg_paid` (average `paid_amount`, 2 decimals) and `total_paid` (sum of `paid_amount`, 2 decimals), sorted by `total_paid` descending.',
        solution: `SELECT encounter_type,
       COUNT(*) AS encounters,
       ROUND(AVG(paid_amount), 2) AS avg_paid,
       ROUND(SUM(paid_amount), 2) AS total_paid
FROM encounters
WHERE encounter_date >= '2025-01-01' AND paid_amount IS NOT NULL
GROUP BY encounter_type
ORDER BY total_paid DESC`,
        orderMatters: true,
        hint: 'Filter rows in WHERE (year and non-pending), then GROUP BY encounter_type. Each branch: total = encounters × avg_paid.',
        explanation: 'Outpatient leads total collections ($2.07M) on **volume** (768 visits at about $2,694), while Inpatient is close behind ($1.73M) on **yield** (only 193 stays, but about $8,942 each). Each branch of the tree is volume × yield, so a 10% drop in inpatient volume costs far more than a 10% drop in telehealth volume. That is why hospital finance teams watch inpatient census closely.',
      },
      {
        id: 'biz-1-p4', type: 'multi', concept: 'guardrails',
        prompt: 'A bank\'s fraud team is asked to **cut fraud losses**. Which metrics are sensible **guardrails** for that push? (Select all that apply.)',
        choices: [
          'False-positive rate: legitimate transactions declined or blocked',
          'Customer complaints and calls about blocked cards',
          'Card spend volume per active card',
          'Fraud losses in dollars',
          'Number of fraud analysts hired',
        ],
        answers: [0, 1, 2],
        explanation: 'The easiest way to cut fraud losses is to block more transactions, which hurts good customers. **False positives**, **complaints** and **spend per card** (customers abandoning the card) catch that. *Fraud losses* is the target metric itself, not a guardrail. *Analysts hired* is an input or cost, not something that protects the customer experience.',
      },
      {
        id: 'biz-1-p5', type: 'mcq', concept: 'leading-lagging',
        prompt: 'A hospital wants to reduce its **30-day readmission rate** (reported quarterly, months after discharge). Which is the best **leading** indicator for the care-transitions team to manage weekly?',
        choices: [
          'Share of discharged patients with a follow-up appointment booked within 7 days',
          'Last quarter\'s 30-day readmission rate',
          'Total inpatient revenue',
          'Number of beds in the hospital',
        ],
        answer: 0,
        explanation: 'Follow-up scheduling happens at discharge, is controllable this week, and is widely used as a driver of readmissions. *Last quarter\'s readmission rate* is the lagging outcome itself. *Revenue* and *bed count* are not levers for readmissions. The analyst should still verify in the data that follow-up scheduling actually predicts readmission at this hospital.',
      },
    ],
    quiz: [
      {
        id: 'biz-1-q1', type: 'sql', concept: 'change-decomposition',
        prompt: 'Decompose hospital collections by year. Using **all** encounters (pending claims count as $0, because `SUM` ignores NULL), return `year` (first 4 characters of `encounter_date`), `patients` (distinct patients), `visits_per_patient` (encounters / distinct patients, 2 decimals), `collected_per_visit` (sum of `paid_amount` / number of encounters, 2 decimals) and `total_collected` (sum of `paid_amount`, 2 decimals). Sort by year.',
        solution: `SELECT substr(encounter_date, 1, 4) AS year,
       COUNT(DISTINCT patient_id) AS patients,
       ROUND(1.0 * COUNT(*) / COUNT(DISTINCT patient_id), 2) AS visits_per_patient,
       ROUND(SUM(paid_amount) / COUNT(*), 2) AS collected_per_visit,
       ROUND(SUM(paid_amount), 2) AS total_collected
FROM encounters
GROUP BY year
ORDER BY year`,
        orderMatters: true,
        explanation: '2024: 469 patients × 3.16 visits × $3,240 = $4.80M. 2025: 476 × 3.19 × $3,381 = $5.14M. Collections grew 7.2%: about +1.5% from patients, +1.2% from visits per patient and +4.3% from money per visit. Use `1.0 *` to avoid integer division in visits_per_patient.',
      },
      {
        id: 'biz-1-q2', type: 'numeric', concept: 'revenue-decomposition',
        prompt: 'A subscription app has **200,000** monthly users, **3%** convert to paid, and paying users spend **$50** per month on average. A pricing test would lift conversion to **3.3%** with no change in spend per payer. By how many **dollars per month** would revenue increase?',
        answer: 30000,
        tolerance: 1,
        explanation: 'Before: 200,000 × 0.03 × 50 = $300,000. After: 200,000 × 0.033 × 50 = $330,000. Increase: **$30,000** per month (a 10% relative lift in conversion gives a 10% lift in revenue, all else equal). In a real case you would ask whether the test also changes ARPPU (for example, a discount that raises conversion but lowers price).',
      },
      {
        id: 'biz-1-q3', type: 'mcq', concept: 'goodhart',
        prompt: 'A clinic sets a target: **average visit length under 12 minutes**. Six months later the target is met, but **repeat visits within 14 days** are up 20%. This is best described as:',
        choices: [
          'Goodhart\'s law: the measure became a target and stopped reflecting good care; repeat visits are the guardrail that exposed it',
          'A seasonal effect: visit length and repeat visits are unrelated',
          'Proof the target worked, since the target metric improved',
          'A data quality problem in the visit-length field',
        ],
        answer: 0,
        explanation: 'Shorter visits were achieved at the cost of resolving problems, so patients came back. That is Goodhart\'s law, and the repeat-visit rate is exactly the kind of guardrail that should be paired with the target. Seasonality and data quality are worth ruling out, but the pattern (target met, counter-metric worse) is the classic Goodhart signature. "The target improved" ignores the guardrail.',
      },
      {
        id: 'biz-1-q4', type: 'multi', concept: 'metric-properties',
        prompt: 'Which of these are **weaknesses** of "**total registered users**" as a KPI for a product team? (Select all that apply.)',
        choices: [
          'It can only go up, so it hides churn and disengagement',
          'It says nothing about whether users get value',
          'It can be pushed up by low-quality acquisition (for example, paid installs that never activate)',
          'It is impossible to compute from an event log',
        ],
        answers: [0, 1, 2],
        explanation: 'A cumulative count is not **sensitive** to things getting worse, is not **aligned with value**, and is easy to **game** with cheap signups. It is trivial to compute (count distinct users with a signup event), so "impossible to compute" is wrong. Prefer active users, activated users, or retained users.',
      },
      {
        id: 'biz-1-q5', type: 'sql', concept: 'metric-tree',
        prompt: 'Bank fee-income tree: card spend = active accounts × transactions per account × average ticket. For **spending** transactions (category not \'Deposit\') in **2025** (`txn_date` from \'2025-01-01\'), return one row: `active_accounts` (distinct `account_id`), `txns_per_account` (transactions / active accounts, 2 decimals), `avg_ticket` (average of `-amount`, 2 decimals) and `total_spend` (sum of `-amount`, 2 decimals).',
        solution: `SELECT COUNT(DISTINCT account_id) AS active_accounts,
       ROUND(1.0 * COUNT(*) / COUNT(DISTINCT account_id), 2) AS txns_per_account,
       ROUND(AVG(-amount), 2) AS avg_ticket,
       ROUND(SUM(-amount), 2) AS total_spend
FROM transactions
WHERE category <> 'Deposit' AND txn_date >= '2025-01-01'`,
        explanation: '646 active accounts × 3.89 transactions × $249.78 ≈ $627,186 of spend. Spending is stored as negative amounts, so negate it. Interchange fee income would be this spend times an interchange rate; the domain primer covers that.',
      },
      {
        id: 'biz-1-q6', type: 'mcq', concept: 'input-output',
        prompt: 'Which statement about **input** and **output** metrics is correct?',
        choices: [
          'Teams usually own input metrics they can move directly; output metrics like revenue are the lagging result of many inputs',
          'Output metrics are always better targets because they are what the business cares about',
          'Input metrics never need validation because they are under the team\'s control',
          'Input and output metrics are the same thing measured at different frequencies',
        ],
        answer: 0,
        explanation: 'Inputs (onboarding completion, follow-ups booked, accounts funded) are steerable; outputs (revenue, readmissions, charge-offs) are lagging results. Outputs make poor weekly targets for a single team because many things move them. Inputs **do** need validation: you must show they actually drive the output, or you risk optimizing a number that does not matter.',
      },
      {
        id: 'biz-1-q7', type: 'mcq', concept: 'ratio-metrics',
        prompt: 'A bank\'s fraud rate (fraud transactions ÷ all transactions) fell from 1.2% to 0.9% quarter over quarter. The fraud team wants credit. What should you check **first**?',
        choices: [
          'Whether the numerator (fraud count and dollars) actually fell, or the denominator (total transactions) grew',
          'Whether the drop is larger than 0.3 percentage points',
          'Whether fraud analysts were happier this quarter',
          'Nothing: a lower fraud rate is always good news',
        ],
        answer: 0,
        explanation: 'A ratio can improve because the denominator grew (for example, a holiday surge in legitimate spending) while fraud dollars stayed flat or rose. Always report numerator and denominator alongside the rate. The size of the drop matters later (and should be compared with normal variation), but the denominator check comes first.',
      },
    ],
    takeaways: [
      'Name four kinds of metrics: north star (value delivered), outputs (lagging results), inputs (levers teams move) and guardrails (must not get worse).',
      'Decompose top-line numbers into drivers (users × conversion × ARPPU; patients × visits × yield) and decompose changes the same way.',
      'Good metrics are clearly defined, sensitive, actionable, aligned with value and hard to game; ratios need their numerator and denominator.',
      'Goodhart\'s law: any target gets gamed eventually; guardrails are the defense.',
    ],
    tips: [
      'In a case interview, say a metric with its definition: "7-day activation: share of new users who create a project within 7 days of signup."',
      'When a top-line number moves, your first slide is the decomposition: which driver moved?',
    ],
    reflection: 'Pick one of your target industries (healthcare, finance or product). Sketch a three-level metric tree for it: one top-line metric, three drivers, and two guardrails. For one driver, write a precise definition someone else could compute.',
  },

  // ------------------------------------------------------------------
  {
    id: 'biz-2',
    title: 'Funnels and conversion',
    minutes: 55,
    objectives: [
      'Define a funnel precisely: steps, the unit counted, ordering rules and time windows',
      'Compute step conversion and overall conversion, and explain why they answer different questions',
      'Build ordered and time-windowed funnels in SQL from an event log',
      'Segment a funnel to find where a group drops off, and estimate the impact of improving each step',
    ],
    body: `
## What a funnel is

A **funnel** is a sequence of steps users must take to reach an outcome, with a count at each step. Each step loses people, so the chart narrows like a funnel. Funnels are everywhere:

| Domain | Funnel |
|---|---|
| Product (our app) | signup → onboarding complete → first project → upgrade to paid |
| E-commerce | visit → product view → add to cart → checkout → purchase |
| Bank | application started → submitted → approved → account funded → first card transaction |
| Healthcare | referral received → appointment scheduled → patient attended → follow-up completed |

A funnel is not defined until you state four things:
1. **The unit** you count: users (distinct), sessions, or applications. Usually distinct users.
2. **The steps**, each tied to a specific event.
3. **Ordering**: must step 3 happen *after* step 2 (an **ordered**, or strict, funnel) or just at any time (**unordered**)?
4. **The time window**: how long after step 1 can a user complete later steps (within 7 days? ever?).

## Our product funnel

Counting distinct users with each event (unordered, no time limit):

| Step | Users | Step conversion | Overall conversion |
|---|---|---|---|
| signup | 1,500 | | 100% |
| onboarding_complete | 1,255 | 83.67% | 83.67% |
| create_project | 961 | 76.57% | 64.07% |
| upgrade | 295 | 30.70% | 19.67% |

- **Step conversion** = users at this step ÷ users at the previous step. It answers "*where* do we lose people?"
- **Overall conversion** = users at this step ÷ users at the first step. It answers "*how much* of the top makes it here?"

The overall rate is the product of the step rates: 0.8367 × 0.7657 × 0.3070 ≈ 0.1967.

In SQL, the counts are one pass with conditional aggregation:

\`\`\`sql
SELECT COUNT(DISTINCT CASE WHEN event_name = 'signup'              THEN user_id END) AS signups,
       COUNT(DISTINCT CASE WHEN event_name = 'onboarding_complete' THEN user_id END) AS onboarded,
       COUNT(DISTINCT CASE WHEN event_name = 'create_project'      THEN user_id END) AS created_project,
       COUNT(DISTINCT CASE WHEN event_name = 'upgrade'             THEN user_id END) AS upgraded
FROM events;
\`\`\`

To get step conversion as rows, put the counts in a CTE with a step number and use \`LAG(users) OVER (ORDER BY step)\`, as in the window-functions lessons (practice p2).

## Ordered vs unordered

The unordered table quietly includes people who did not follow the path. In our data:
- **9** upgraders never created a project at all;
- **100** upgraded *before* their first project.

An **ordered** funnel requires each step's first time to come after the previous step's. Counting upgraders whose first upgrade came after their first project gives **186**, not 295. Neither number is "wrong"; they answer different questions:
- Unordered: "How many users did each thing?" (simple, robust to logging order).
- Ordered: "How many followed the path we designed?" (needed when you claim step 3 *leads to* step 4).

Pattern for ordered funnels: compute each user's **first time** per step with \`MIN(event_time)\`, then compare times.

\`\`\`sql
WITH p AS (SELECT user_id, MIN(event_time) AS first_project FROM events WHERE event_name = 'create_project' GROUP BY user_id),
     u AS (SELECT user_id, MIN(event_time) AS first_upgrade FROM events WHERE event_name = 'upgrade' GROUP BY user_id)
SELECT COUNT(*) AS upgraders,
       SUM(p.first_project IS NOT NULL AND p.first_project < u.first_upgrade) AS upgraded_after_project
FROM u LEFT JOIN p USING (user_id);
\`\`\`

## Time windows

"Created a project ever" (961 users, 64.07%) and "created a project **within 7 days** of signup" (301 users, 20.07%) are very different metrics. Product teams usually define **activation** with a short window (day 0, day 7), because:
- it is a **leading** indicator you can read one week after signup, instead of waiting months;
- it makes cohorts comparable: a user who signed up yesterday has had no chance to do anything "ever".

Small definition choices move the number: measuring the window on calendar dates ("before signup date + 7 days") instead of timestamps gives a slightly different count. The product primer (biz-7) uses the calendar-date version, which is a good reminder to write the definition next to every activation rate.

That last point is **right-censoring**: recent users have not had the full time to convert. If you compare "conversion ever" for January signups vs December signups, December looks worse just because it is younger. Fix it with a fixed window (e.g. "upgraded within 30 days of signup", 203 users in our data) and only include users who have had at least 30 days.

> **Interview tip:** when asked "what's our conversion rate?", ask back: conversion **from what to what**, counted **per user or per session**, **within what window**? Interviewers score that clarification.

## Segmenting a funnel

The overall funnel tells you where people drop; segments tell you **who** drops. By device in our data:

| Device | Signups | Onboarding | Project | Upgrade (overall) |
|---|---|---|---|---|
| Android | 506 | 82.61% | 63.04% | 16.21% |
| iOS | 677 | 83.01% | 63.96% | 19.79% |
| Web | 317 | 86.75% | 65.93% | 24.92% |

The early steps are similar across devices; the gap opens at the **upgrade** step. So "Android users are less engaged" is wrong; the question is whether *upgrading* is harder on Android (an app-store payment flow? a pricing page that renders badly?). That is a sharper hypothesis.

Common segments: device/platform, acquisition channel, country, new vs returning, app version, plan. Same thinking applies elsewhere: bank applications by channel (branch vs online), referrals by clinic.

## Where to intervene

Do not just pick the step with the biggest percentage drop. Estimate **impact** = users reaching the step × realistic lift × downstream conversion.

- Raise onboarding completion by 5 points (83.67% → 88.67%): about 75 more onboarded users × 76.57% create a project × 30.70% upgrade ≈ **18** more upgraders.
- Raise project → upgrade by 5 points (30.70% → 35.70%): 961 × 0.05 ≈ **48** more upgraders.

Then weigh effort and confidence. A step late in the funnel affects fewer people, but each one is worth more. A step early in the funnel touches everyone, but its effect gets diluted downstream.

> **On the job:** tools like Amplitude, Mixpanel and Google Analytics have point-and-click funnel reports. Analysts are still asked to rebuild them in SQL to check definitions, add segments, or join to revenue. Funnel SQL is a staple of product analyst interviews.

> **AI in practice:** an AI-written funnel query often uses \`COUNT(*)\` instead of \`COUNT(DISTINCT user_id)\` (so repeated events inflate a step), or forgets ordering. Check: each step count must be ≤ the previous one in an ordered funnel, and the first step should match your known signup total.

## Common mistakes
- Counting events instead of distinct users (one user with 20 project events is not 20 conversions).
- Mixing unordered counts with ordered claims ("project creation leads to upgrades").
- Comparing young and old cohorts on "conversion ever" (right-censoring).
- Reporting only percentages without the counts behind them.
- Picking the intervention with the biggest drop instead of the biggest expected impact.
`,
    resources: [
      yt('funnel analysis SQL product analytics', 'Funnel analysis in SQL'),
      yt('conversion funnel analysis explained', 'Conversion funnels explained'),
      { title: 'SQLite docs: window functions (LAG, FIRST_VALUE)', url: 'https://www.sqlite.org/windowfunctions.html', kind: 'docs' as const },
    ],
    practice: [
      {
        id: 'biz-2-p1', type: 'sql', concept: 'funnel-counts',
        prompt: 'Build the unordered funnel counts from `events`: return one row with `signups`, `onboarded`, `created_project`, `upgraded`: the number of **distinct users** with at least one `signup`, `onboarding_complete`, `create_project` and `upgrade` event respectively.',
        solution: `SELECT COUNT(DISTINCT CASE WHEN event_name = 'signup' THEN user_id END) AS signups,
       COUNT(DISTINCT CASE WHEN event_name = 'onboarding_complete' THEN user_id END) AS onboarded,
       COUNT(DISTINCT CASE WHEN event_name = 'create_project' THEN user_id END) AS created_project,
       COUNT(DISTINCT CASE WHEN event_name = 'upgrade' THEN user_id END) AS upgraded
FROM events`,
        hint: '`COUNT(DISTINCT CASE WHEN event_name = \'signup\' THEN user_id END)`: the CASE returns NULL for other events, and COUNT ignores NULLs.',
        explanation: '1,500 → 1,255 → 961 → 295. `COUNT(DISTINCT …)` matters: users create many projects, so `COUNT(*)` would report 5,170 "project" rows.',
      },
      {
        id: 'biz-2-p2', type: 'sql', concept: 'step-conversion',
        prompt: 'Turn the funnel into rows. Return `step` (1–4), `step_name` (\'signup\', \'onboarding_complete\', \'create_project\', \'upgrade\'), `users` (distinct users with that event), `step_conversion_pct` (users ÷ previous step\'s users × 100, 2 decimals; NULL for step 1) and `overall_conversion_pct` (users ÷ step 1 users × 100, 2 decimals). Order by `step`.',
        starter: `WITH steps AS (
  SELECT 1 AS step, 'signup' AS step_name
  UNION ALL SELECT 2, 'onboarding_complete'
  UNION ALL SELECT 3, 'create_project'
  UNION ALL SELECT 4, 'upgrade'
),
counts AS (
  -- distinct users per step
)
SELECT ...`,
        solution: `WITH steps AS (
  SELECT 1 AS step, 'signup' AS step_name
  UNION ALL SELECT 2, 'onboarding_complete'
  UNION ALL SELECT 3, 'create_project'
  UNION ALL SELECT 4, 'upgrade'
),
counts AS (
  SELECT s.step, s.step_name, COUNT(DISTINCT e.user_id) AS users
  FROM steps s
  JOIN events e ON e.event_name = s.step_name
  GROUP BY s.step, s.step_name
)
SELECT step, step_name, users,
       ROUND(100.0 * users / LAG(users) OVER (ORDER BY step), 2) AS step_conversion_pct,
       ROUND(100.0 * users / FIRST_VALUE(users) OVER (ORDER BY step), 2) AS overall_conversion_pct
FROM counts
ORDER BY step`,
        orderMatters: true,
        hint: '`LAG(users) OVER (ORDER BY step)` is the previous step\'s count (NULL on step 1). `FIRST_VALUE(users) OVER (ORDER BY step)` is the step-1 count.',
        explanation: 'Step conversion: 83.67%, 76.57%, 30.70%. Overall: 83.67%, 64.07%, 19.67%. The biggest step loss is project → upgrade (only 30.70% of project creators pay), which is typical: paying is the hardest step. Note this is unordered: the "upgrade" step includes 9 users who never created a project.',
      },
      {
        id: 'biz-2-p3', type: 'sql', concept: 'time-window',
        prompt: 'Define **7-day activation** = created a project within 7 days (≤ 7.0 days, measured on `event_time`) of the user\'s `signup` event. Return one row: `signups` (users with a signup event), `activated_7d` and `activation_rate_pct` (2 decimals).',
        starter: `WITH s AS (SELECT user_id, MIN(event_time) AS signup_time FROM events WHERE event_name = 'signup' GROUP BY user_id),
     p AS (SELECT user_id, MIN(event_time) AS first_project FROM events WHERE event_name = 'create_project' GROUP BY user_id)
SELECT ...
FROM s LEFT JOIN p USING (user_id)`,
        solution: `WITH s AS (SELECT user_id, MIN(event_time) AS signup_time FROM events WHERE event_name = 'signup' GROUP BY user_id),
     p AS (SELECT user_id, MIN(event_time) AS first_project FROM events WHERE event_name = 'create_project' GROUP BY user_id)
SELECT COUNT(*) AS signups,
       SUM(p.first_project IS NOT NULL AND julianday(p.first_project) - julianday(s.signup_time) <= 7) AS activated_7d,
       ROUND(100.0 * SUM(p.first_project IS NOT NULL AND julianday(p.first_project) - julianday(s.signup_time) <= 7) / COUNT(*), 2) AS activation_rate_pct
FROM s LEFT JOIN p USING (user_id)`,
        hint: '`julianday(a) - julianday(b)` gives the gap in days (with fractions). LEFT JOIN keeps users who never created a project; in SQLite a TRUE comparison counts as 1 in SUM.',
        explanation: '301 of 1,500 users (20.07%) activate within 7 days, vs 961 (64.07%) who ever create a project. The windowed metric is readable one week after signup and comparable across cohorts, which is why activation definitions almost always include a window.',
      },
      {
        id: 'biz-2-p4', type: 'sql', concept: 'ordered-funnel',
        prompt: 'Ordered vs unordered. Return one row: `unordered_upgraders` (users with an `upgrade` event) and `ordered_upgraders` (of those, users whose **first** `create_project` came strictly **before** their first `upgrade`).',
        solution: `WITH p AS (SELECT user_id, MIN(event_time) AS first_project FROM events WHERE event_name = 'create_project' GROUP BY user_id),
     u AS (SELECT user_id, MIN(event_time) AS first_upgrade FROM events WHERE event_name = 'upgrade' GROUP BY user_id)
SELECT COUNT(*) AS unordered_upgraders,
       SUM(p.first_project IS NOT NULL AND p.first_project < u.first_upgrade) AS ordered_upgraders
FROM u LEFT JOIN p USING (user_id)`,
        hint: 'Start FROM the upgraders and LEFT JOIN each user\'s first project time. The timestamps are text in \'YYYY-MM-DD HH:MM:SS\' format, so `<` compares them correctly.',
        explanation: '295 unordered vs 186 ordered: 100 users upgraded before their first project and 9 never created one. If you were claiming "creating a project leads to upgrading", the 109 out-of-order users should not be in your step-4 count.',
      },
      {
        id: 'biz-2-p5', type: 'sql', concept: 'funnel-segment',
        prompt: 'Segment the funnel by `device` (from `users`). Return `device`, `signups` (users), `onboarding_rate_pct`, `project_rate_pct` and `upgrade_rate_pct`: the share of that device\'s users (× 100, 2 decimals) with at least one `onboarding_complete`, `create_project` and `upgrade` event.',
        solution: `SELECT u.device,
       COUNT(*) AS signups,
       ROUND(100.0 * SUM(EXISTS (SELECT 1 FROM events e WHERE e.user_id = u.user_id AND e.event_name = 'onboarding_complete')) / COUNT(*), 2) AS onboarding_rate_pct,
       ROUND(100.0 * SUM(EXISTS (SELECT 1 FROM events e WHERE e.user_id = u.user_id AND e.event_name = 'create_project')) / COUNT(*), 2) AS project_rate_pct,
       ROUND(100.0 * SUM(EXISTS (SELECT 1 FROM events e WHERE e.user_id = u.user_id AND e.event_name = 'upgrade')) / COUNT(*), 2) AS upgrade_rate_pct
FROM users u
GROUP BY u.device`,
        hint: 'One row per user in `users`, so COUNT(*) is the denominator. `EXISTS (SELECT 1 FROM events e WHERE e.user_id = u.user_id AND e.event_name = \'…\')` is 1 or 0 per user. Alternatively, aggregate events per user in a CTE first.',
        explanation: 'Onboarding (83–87%) and project creation (63–66%) are similar on every device, but upgrade differs: Web 24.92%, iOS 19.79%, Android 16.21%. The gap is at the payment step, which points to the upgrade flow (app-store billing, paywall design) rather than general engagement.',
      },
    ],
    quiz: [
      {
        id: 'biz-2-q1', type: 'sql', concept: 'funnel-segment',
        prompt: 'Upgrade rate by acquisition channel. Return `acquisition_channel`, `signups` (users), `upgraded` (users with an `upgrade` event) and `upgrade_rate_pct` (2 decimals), sorted by `upgrade_rate_pct` descending.',
        solution: `SELECT u.acquisition_channel,
       COUNT(*) AS signups,
       SUM(EXISTS (SELECT 1 FROM events e WHERE e.user_id = u.user_id AND e.event_name = 'upgrade')) AS upgraded,
       ROUND(100.0 * SUM(EXISTS (SELECT 1 FROM events e WHERE e.user_id = u.user_id AND e.event_name = 'upgrade')) / COUNT(*), 2) AS upgrade_rate_pct
FROM users u
GROUP BY u.acquisition_channel
ORDER BY upgrade_rate_pct DESC`,
        orderMatters: true,
        explanation: 'Referral 25.97%, Email 23.01%, Organic 20.34%, Social 18.18%, Paid Search 15.82%. Paid Search brings many users (373) who convert least. To judge the channel you would also need its cost (CAC, next lesson): a low conversion rate can still be worth it if the clicks are cheap.',
      },
      {
        id: 'biz-2-q2', type: 'numeric', concept: 'funnel-impact',
        prompt: 'A funnel: 2,000 signups per month, **40%** activate, and **15%** of activated users pay. A redesign would raise activation to **50%** with no change in activated-to-paid. How many **additional paying users per month** should you expect?',
        answer: 30,
        tolerance: 0.5,
        explanation: 'Before: 2,000 × 0.40 × 0.15 = 120. After: 2,000 × 0.50 × 0.15 = 150. **+30** paying users per month. Stating the assumption ("activated-to-paid stays at 15%") matters: newly activated users are often lower-intent, so the true gain is usually smaller.',
      },
      {
        id: 'biz-2-q3', type: 'mcq', concept: 'right-censoring',
        prompt: 'You compare "% of users who ever upgraded" by signup month. December signups convert at 9%, January signups at 20%. Before raising an alarm, what is the most likely explanation to rule out?',
        choices: [
          'December users have had much less time to upgrade (right-censoring); compare a fixed window such as "upgraded within 30 days"',
          'December is a holiday month, so users are less engaged',
          'The upgrade event stopped being logged in December',
          'January users were acquired from better channels',
        ],
        answer: 0,
        explanation: 'An "ever" metric always favors older cohorts. Use a fixed window and only include users old enough to have completed it. Holidays, logging breaks and channel mix are all worth checking, but the cohort-age effect is guaranteed to be there and is the first thing to rule out.',
      },
      {
        id: 'biz-2-q4', type: 'mcq', concept: 'ordered-funnel',
        prompt: 'Your PM says: "64% of users create a project and 31% of those upgrade, so creating projects drives upgrades." The 31% came from an **unordered** funnel. What is the main problem?',
        choices: [
          'Unordered counts include users who upgraded before (or without) creating a project, and in any case a funnel shows association, not causation',
          'The percentages should be computed per event, not per user',
          'Step conversions cannot be multiplied together',
          'There is no problem; unordered funnels are standard for causal claims',
        ],
        answer: 0,
        explanation: 'In our data 109 of the 295 upgraders did not follow project → upgrade. Even an ordered funnel only shows sequence, not cause: engaged users both create projects and upgrade. To claim causation you would need an experiment (for example, a nudge to create a first project, randomized). Counting per event would be worse, and step conversions do multiply to the overall rate.',
      },
      {
        id: 'biz-2-q5', type: 'sql', concept: 'step-conversion',
        prompt: 'Of users who **completed onboarding**, what share went on to create a project, by device? Return `device`, `onboarded` (distinct users with `onboarding_complete`), `created_project` (of those, distinct users with a `create_project` event) and `pct` (2 decimals).',
        solution: `SELECT u.device,
       COUNT(DISTINCT o.user_id) AS onboarded,
       COUNT(DISTINCT p.user_id) AS created_project,
       ROUND(100.0 * COUNT(DISTINCT p.user_id) / COUNT(DISTINCT o.user_id), 2) AS pct
FROM users u
JOIN events o ON o.user_id = u.user_id AND o.event_name = 'onboarding_complete'
LEFT JOIN events p ON p.user_id = u.user_id AND p.event_name = 'create_project'
GROUP BY u.device`,
        explanation: 'Android 76.32%, Web 76.00%, iOS 77.05%: essentially identical. This confirms the device gap in upgrades is not at the project step. The LEFT JOIN multiplies rows (one per project event), which is why `COUNT(DISTINCT …)` is essential here.',
      },
      {
        id: 'biz-2-q6', type: 'multi', concept: 'funnel-definition',
        prompt: 'Which belong in a precise funnel definition? (Select all that apply.)',
        choices: [
          'The unit counted (distinct users, sessions or applications)',
          'The event that marks each step',
          'Whether steps must happen in order',
          'The time window for completing later steps',
          'The color scheme of the funnel chart',
        ],
        answers: [0, 1, 2, 3],
        explanation: 'Unit, step events, ordering and window together determine the numbers; change any one and the conversion rates change. Chart colors are presentation, not definition.',
      },
      {
        id: 'biz-2-q7', type: 'mcq', concept: 'funnel-impact',
        prompt: 'Step A has a 40% drop-off and touches 10,000 users a month; downstream, 5% of users who pass A eventually pay. Step B has a 70% drop-off and touches 600 users a month; 60% of users who pass B pay. Assuming you could raise either step\'s pass rate by 5 percentage points, which yields more paying users?',
        choices: [
          'Step A: about 25 more payers vs about 18 for step B',
          'Step B, because its drop-off is larger',
          'Step B: about 30 more payers vs 5 for step A',
          'They are equal',
        ],
        answer: 0,
        explanation: 'A: 10,000 × 0.05 × 0.05 = 25. B: 600 × 0.05 × 0.60 = 18. The step with the bigger percentage drop is not automatically the best target: multiply users reached × lift × downstream conversion, then weigh effort.',
      },
    ],
    takeaways: [
      'A funnel needs four choices: unit, step events, ordering and time window. State them.',
      'Step conversion finds where users drop; overall conversion is the product of step rates.',
      'Ordered funnels (compare first-event times) support "path" claims; unordered counts are simpler but include out-of-order users.',
      'Segment to find who drops, and prioritize steps by expected impact, not by the largest percentage loss.',
    ],
    tips: [
      'Sanity check every funnel: counts never increase from step to step in an ordered funnel, and step 1 equals your known total.',
    ],
    reflection: 'Explain, as if to a product manager, why our "upgrade" step shows 295 users in one funnel and 186 in another, and which one you would put on a dashboard and why.',
  },

  // ------------------------------------------------------------------
  {
    id: 'biz-3',
    title: 'Cohorts and retention',
    minutes: 55,
    objectives: [
      'Build a cohort table: group users by start period and track a behavior over time since start',
      'Distinguish N-day (exact day), bracket and unbounded (on-or-after) retention, and know which a number refers to',
      'Read retention curves: decay, flattening, and the "smile"',
      'Relate churn to retention and avoid survivorship bias when averaging cohorts',
    ],
    body: `
## Why cohorts

Totals mix old and new customers. If monthly active users are flat, you can't tell whether you keep everyone and acquire nobody, or acquire many and lose most. A **cohort** groups customers by **when they started** (signup month, first purchase, account open date, first admission) and follows each group over **time since start**. That separates acquisition from retention.

| Domain | Cohort | Behavior tracked |
|---|---|---|
| Product | users by signup month | active (session) in month k after signup; still subscribed |
| Bank | accounts by open month | still open; still funded; still has direct deposit |
| Healthcare | patients by first visit, or members by enrollment month | returned for follow-up; still enrolled in the plan |

## The cohort table

Rows = cohorts, columns = periods since start, cells = % of the cohort still doing the behavior. Because recent cohorts have had less time, the table is a **triangle**: the bottom-right is empty (not zero!).

\`\`\`text
start month   size   m1     m2     m3     m4     m5     m6
2025-01        ...   ...    ...    ...    ...    ...    ...
2025-02        ...   ...    ...    ...    ...    ...    ...
...
2025-11        ...   ...    ...
2025-12        ...   ...             ← not observable yet, leave blank
\`\`\`

Read it three ways:
- **Across a row**: how one cohort decays over time.
- **Down a column**: are newer cohorts retaining better at the same age? (Did the product improve?)
- **Along a diagonal**: the same calendar month across cohorts (a seasonal event or outage shows up here).

### Build one in pandas

Our \`subscriptions\` table is a natural cohort source: each paid subscription has a \`start_date\` and an \`end_date\` (NULL while active). The data runs through **2026-01-31**, so a subscription is only "observable" at month k if start + k months is on or before that date.

\`\`\`pyrun
import pandas as pd

subs = pd.read_csv('subscriptions.csv', parse_dates=['start_date', 'end_date'])
as_of = pd.Timestamp('2026-01-31')
subs['cohort'] = subs['start_date'].dt.strftime('%Y-%m')

rows = []
for k in range(1, 7):
    checkpoint = subs['start_date'] + pd.DateOffset(months=k)
    observable = checkpoint <= as_of
    retained = subs['end_date'].isna() | (subs['end_date'] >= checkpoint)
    part = pd.DataFrame({'cohort': subs['cohort'], 'k': k, 'retained': retained})[observable]
    rows.append(part)

long = pd.concat(rows)
table = long.pivot_table(index='cohort', columns='k', values='retained', aggfunc='mean').round(2)
table.insert(0, 'size', subs.groupby('cohort').size())
table
\`\`\`

The blank (NaN) cells in the lower right are cohorts that are too young to observe. Small cohorts (January 2025 has 4 subscriptions) jump around: always show the cohort size next to the percentages.

## Three kinds of "Day-N retention"

"Day-7 retention" means different things at different companies. Our product data, all 1,500 users, using \`session_start\` events:

| Definition | Meaning | Our data |
|---|---|---|
| **N-day (exact day)** | active **on** day 7 after signup | 6.20% |
| **Bracket** | active at least once in days 7–13 | 32.40% |
| **Unbounded (on or after)** | active on day 7 **or any later day** | 73.60% |

Same data, three numbers from 6% to 74%. Exact-day retention is common in mobile gaming and consumer apps that expect daily use; bracket (weekly or monthly) suits work tools; unbounded retention is always the highest and never decreases as the data ages, which makes it flattering. **Always say which one.**

> **Interview tip:** "Our D30 retention is 25%. Is that good?" Ask which definition, which product category (daily-use social app vs monthly bill-pay vs annual tax software) and compared with what (last year's cohorts? competitors?). Benchmarks vary enormously by category.

## Retention curves

Plot % retained (y) against time since start (x), one line per cohort or a pooled line.

- **Decay then flatten**: the healthy shape. A curve that levels off means a core group finds lasting value (often called a sign of product-market fit).
- **Decay to zero**: everyone eventually leaves; acquisition is filling a leaky bucket.
- **Smile**: the curve dips, then rises, because dormant users come back (seasonal products, re-engagement campaigns, a new feature). Only possible with bracket or exact-day definitions; unbounded retention can't rise.

> **Our synthetic data:** in our event log each user's sessions are spread evenly over the first 90 days after signup and then stop, so activity retention is roughly flat and then drops to zero at day 90. Real products decay much more gradually. Subscription survival (below) has a more realistic decaying shape.

Pooled subscription survival in our data (share of subscriptions still active k months after start, among those observable at k):

| k (months) | observable subs | still active |
|---|---|---|
| 1 | 277 | 100% |
| 3 | 236 | 90.25% |
| 6 | 146 | 79.45% |
| 9 | 75 | 68.00% |

## Churn vs retention

- **Retention** for a period = share of those active at the start who are still active at the end.
- **Churn** for that period = 1 − retention (for customers; "logo churn").
- **Revenue churn** weights each customer by revenue; it can differ a lot from logo churn if big customers behave differently (next lesson).

Be careful converting between periods. A **monthly** churn of 5% is not 60% annual churn: 12-month retention = 0.95¹² ≈ 54%, so annual churn ≈ 46%.

## Survivorship in cohort averages

Two traps when you average a cohort table:

1. **Changing mix along the curve.** In the table above, the k = 9 point uses only subscriptions that started January–April 2025 (75 subs); k = 3 uses 236 from many months. If early cohorts were different (say, more enthusiastic early adopters), the pooled curve's tail describes *them*, not your current customers. Compare cohorts at the **same age**, or restrict to cohorts observable at every age you plot.
2. **Averaging only survivors.** "Customers who have been with us 2+ years spend $X a month" describes the survivors; it says nothing about what a new customer will do. This is the survivorship bias from the statistics track (stats-17).

Also: a simple average of cohort percentages gives a 4-person cohort the same weight as a 31-person cohort. Use a size-weighted (pooled) average unless you have a reason not to.

> **On the job:** in healthcare, plan "member retention" by enrollment cohort drives revenue forecasts; in banking, account attrition curves by open month feed lifetime-value models; in product, the cohort retention chart is usually the first chart in any growth review.

## SQL pattern

\`\`\`sql
-- % of each signup-month cohort with a session 30–59 days after signup
WITH a AS (
  SELECT u.user_id, substr(u.signup_date, 1, 7) AS cohort_month,
         MAX(julianday(substr(e.event_time, 1, 10)) - julianday(u.signup_date) BETWEEN 30 AND 59) AS retained
  FROM users u
  LEFT JOIN events e ON e.user_id = u.user_id AND e.event_name = 'session_start'
  GROUP BY u.user_id
)
SELECT cohort_month, COUNT(*) AS cohort_size,
       ROUND(100.0 * SUM(COALESCE(retained, 0)) / COUNT(*), 2) AS retention_pct
FROM a GROUP BY cohort_month ORDER BY cohort_month;
\`\`\`

Note the LEFT JOIN with the event filter in \`ON\` (so users with zero sessions stay in the denominator) and \`COALESCE\` for them.

## Common mistakes
- Filling not-yet-observable cells with 0 (makes young cohorts look terrible) or dropping them silently in averages.
- Reporting "D7 retention" without the definition.
- Using **calendar** months for one metric and **days since signup** for another, then comparing them.
- Converting monthly churn to annual by multiplying by 12.
- Ignoring cohort size when a single small cohort looks alarming.
`,
    resources: [
      yt('cohort analysis retention SQL', 'Cohort retention analysis in SQL'),
      yt('retention curve smile curve product market fit', 'Retention curves and the smile curve'),
      { title: 'pandas user guide: reshaping and pivot tables', url: 'https://pandas.pydata.org/docs/user_guide/reshaping.html', kind: 'docs' as const },
    ],
    practice: [
      {
        id: 'biz-3-p1', type: 'sql', concept: 'cohort-size',
        prompt: 'Cohort sizes: return `cohort_month` (first 7 characters of `signup_date`, e.g. \'2025-01\') and `users` (count), ordered by `cohort_month`.',
        solution: `SELECT substr(signup_date, 1, 7) AS cohort_month, COUNT(*) AS users
FROM users
GROUP BY cohort_month
ORDER BY cohort_month`,
        orderMatters: true,
        hint: '`substr(signup_date, 1, 7)` turns \'2025-03-14\' into \'2025-03\'.',
        explanation: 'Twelve cohorts from 98 (February) to 148 (September) users. Always show sizes next to cohort percentages: a 98-person cohort moves about ±10 points by chance alone (recall the standard error of a proportion).',
      },
      {
        id: 'biz-3-p2', type: 'sql', concept: 'cohort-retention',
        prompt: 'Month-1 bracket retention by signup cohort: a user is retained if they have at least one `session_start` whose **date** (first 10 characters of `event_time`) is **30 to 59 days** after `signup_date` (inclusive). Return `cohort_month`, `cohort_size`, `retained` and `retention_pct` (2 decimals), ordered by `cohort_month`. Users with no sessions count in the size and as not retained.',
        starter: `WITH a AS (
  SELECT u.user_id, substr(u.signup_date, 1, 7) AS cohort_month,
         -- 1 if any session is 30-59 days after signup
  FROM users u
  LEFT JOIN events e ON ...
  GROUP BY u.user_id
)
SELECT ...`,
        solution: `WITH a AS (
  SELECT u.user_id, substr(u.signup_date, 1, 7) AS cohort_month,
         MAX(julianday(substr(e.event_time, 1, 10)) - julianday(u.signup_date) BETWEEN 30 AND 59) AS r
  FROM users u
  LEFT JOIN events e ON e.user_id = u.user_id AND e.event_name = 'session_start'
  GROUP BY u.user_id
)
SELECT cohort_month,
       COUNT(*) AS cohort_size,
       SUM(COALESCE(r, 0)) AS retained,
       ROUND(100.0 * SUM(COALESCE(r, 0)) / COUNT(*), 2) AS retention_pct
FROM a
GROUP BY cohort_month
ORDER BY cohort_month`,
        orderMatters: true,
        hint: 'Put `e.event_name = \'session_start\'` in the ON clause so users without sessions survive the LEFT JOIN. `MAX(condition)` per user is 1 if any session qualifies, NULL if the user has no sessions.',
        explanation: 'Retention ranges from about 54% (November and December cohorts) to 67% (July). Differences of a few points between cohorts of 100–150 users are within normal noise; you would want a consistent trend over several cohorts before calling it real.',
      },
      {
        id: 'biz-3-p3', type: 'sql', concept: 'retention-definitions',
        prompt: 'Compare three Day-7 retention definitions on all 1,500 users, using the **date** of each `session_start` (first 10 characters of `event_time`) minus `signup_date` in days. Return one row: `d7_exact_pct` (a session on exactly day 7), `d7_bracket_pct` (a session on days 7–13) and `d7_unbounded_pct` (a session on day 7 or later), each as % of all users with 2 decimals.',
        solution: `WITH d AS (
  SELECT u.user_id, julianday(substr(e.event_time, 1, 10)) - julianday(u.signup_date) AS day_n
  FROM users u
  JOIN events e ON e.user_id = u.user_id AND e.event_name = 'session_start'
)
SELECT ROUND(100.0 * COUNT(DISTINCT CASE WHEN day_n = 7 THEN user_id END) / (SELECT COUNT(*) FROM users), 2) AS d7_exact_pct,
       ROUND(100.0 * COUNT(DISTINCT CASE WHEN day_n BETWEEN 7 AND 13 THEN user_id END) / (SELECT COUNT(*) FROM users), 2) AS d7_bracket_pct,
       ROUND(100.0 * COUNT(DISTINCT CASE WHEN day_n >= 7 THEN user_id END) / (SELECT COUNT(*) FROM users), 2) AS d7_unbounded_pct
FROM d`,
        hint: 'Compute `day_n` per session in a CTE, then `COUNT(DISTINCT CASE WHEN … THEN user_id END)` for each definition, divided by the total number of users.',
        explanation: '6.20% exact, 32.40% bracket, 73.60% unbounded. Same users, same events: the definition alone moves "D7 retention" by a factor of 12. Unbounded retention also keeps rising as the data ages, so it flatters older cohorts.',
      },
      {
        id: 'biz-3-p4', type: 'python', concept: 'survival-curve',
        prompt: 'Pooled subscription survival curve. Data is complete through **2026-01-31**. For each k in 1…6, consider subscriptions that are **observable** at k (`start_date + k months` ≤ 2026-01-31, using `pd.DateOffset(months=k)`), and compute the share still active at that checkpoint (`end_date` is missing, or `end_date` ≥ the checkpoint). Store a **Series** in `result`, indexed by k (1…6), with the unrounded shares (0–1).',
        starter: `import pandas as pd

subs = pd.read_csv('subscriptions.csv', parse_dates=['start_date', 'end_date'])
as_of = pd.Timestamp('2026-01-31')

result = None  # your code here
`,
        solution: `import pandas as pd

subs = pd.read_csv('subscriptions.csv', parse_dates=['start_date', 'end_date'])
as_of = pd.Timestamp('2026-01-31')

shares = {}
for k in range(1, 7):
    checkpoint = subs['start_date'] + pd.DateOffset(months=k)
    observable = checkpoint <= as_of
    retained = subs['end_date'].isna() | (subs['end_date'] >= checkpoint)
    shares[k] = retained[observable].mean()
result = pd.Series(shares)
`,
        hint: 'Inside a loop over k: `checkpoint = subs[\'start_date\'] + pd.DateOffset(months=k)`; build two boolean Series (observable, retained); `retained[observable].mean()` is the share. Collect into a dict and wrap with `pd.Series`.',
        explanation: 'About 100% at month 1, 90% at month 3 and 79% at month 6. The denominator shrinks as k grows (only older subscriptions are observable), which is exactly the survivorship-in-averages caveat: the tail of a pooled curve is computed from your earliest customers only. Leaving unobservable subscriptions out (rather than counting them as retained or churned) is what keeps the curve honest.',
      },
      {
        id: 'biz-3-p5', type: 'numeric', concept: 'churn-compounding',
        prompt: 'A bank\'s checking accounts close at a steady **2% per month**. What percentage of today\'s accounts will still be open after **12 months**? (Percent, 1 decimal.)',
        answer: 78.5,
        tolerance: 0.1,
        explanation: '0.98¹² ≈ 0.7847, so about **78.5%** remain, an annual attrition of about 21.5%, not 24% (12 × 2%). Churn compounds on a shrinking base.',
      },
    ],
    quiz: [
      {
        id: 'biz-3-q1', type: 'sql', concept: 'cohort-survival',
        prompt: '3-month subscription survival by start month. For subscriptions that **started before 2025-11-01** (so all are observable at 3 months), return `start_month` (first 7 characters of `start_date`), `subs` (count), `active_3m` (still active 3 months after start: `end_date` IS NULL or `end_date` ≥ `date(start_date, \'+3 months\')`) and `pct` (2 decimals). Order by `start_month`.',
        solution: `SELECT substr(start_date, 1, 7) AS start_month,
       COUNT(*) AS subs,
       SUM(end_date IS NULL OR end_date >= date(start_date, '+3 months')) AS active_3m,
       ROUND(100.0 * SUM(end_date IS NULL OR end_date >= date(start_date, '+3 months')) / COUNT(*), 2) AS pct
FROM subscriptions
WHERE start_date < '2025-11-01'
GROUP BY start_month
ORDER BY start_month`,
        orderMatters: true,
        explanation: 'Ten cohorts; pooled, 213 of 236 (90.25%) survive 3 months. January (4 subs, 100%) and June (19 subs, 100%) look perfect only because they are small. Restricting to cohorts that are fully observable at 3 months avoids mixing complete and incomplete cohorts.',
      },
      {
        id: 'biz-3-q2', type: 'mcq', concept: 'cohort-table',
        prompt: 'In a cohort table (rows = signup month, columns = months since signup), every cohort shows a dip in the cell that falls in **August 2025**, whatever its age. Where would you see this, and what does it suggest?',
        choices: [
          'Along a diagonal (same calendar month); it suggests a calendar event such as an outage, a logging gap or seasonality, not a product-age effect',
          'Down a single column; it suggests newer cohorts are worse',
          'Across a single row; it suggests one cohort was acquired badly',
          'Nowhere: cohort tables cannot show calendar effects',
        ],
        answer: 0,
        explanation: 'Cells in the same calendar month sit on a diagonal. A dip across all ages at once points to something that happened in that month (an outage, a tracking break, a holiday). A column pattern compares cohorts at the same age; a row follows one cohort.',
      },
      {
        id: 'biz-3-q3', type: 'mcq', concept: 'retention-definitions',
        prompt: 'Two teams report "D30 retention": the growth team says 12%, the finance team says 61%. Both queries are correct. What is the most likely explanation?',
        choices: [
          'One uses exact-day retention (active on day 30), the other unbounded retention (active on day 30 or later)',
          'One of them must have a join bug',
          'They used different random samples',
          'D30 retention can\'t be computed for a subscription app',
        ],
        answer: 0,
        explanation: 'Exact-day vs unbounded (or bracket) definitions easily differ by this much, as practice p3 showed (6% vs 74% for D7). Agree on one written definition for the dashboard. Join bugs are possible, but different definitions are the usual cause.',
      },
      {
        id: 'biz-3-q4', type: 'numeric', concept: 'churn-compounding',
        prompt: 'A SaaS product has a constant **monthly** churn of **5%**. What is its **annual churn** (the % of customers at the start of the year who are gone by the end)? Percent, 1 decimal.',
        answer: 46.0,
        tolerance: 0.1,
        explanation: 'Retention after 12 months = 0.95¹² ≈ 0.5404, so annual churn ≈ **46.0%**, not 60%. Monthly churn compounds on the shrinking base of remaining customers.',
      },
      {
        id: 'biz-3-q5', type: 'mcq', concept: 'retention-curve',
        prompt: 'A retention curve for a meal-kit subscription falls from 100% to 30% by month 4, stays near 30% through month 10, then rises to 34% in month 12. Which description is right?',
        choices: [
          'It flattens (a loyal core) and then shows a small "smile", likely from returning or reactivated customers; this requires a period-based definition, not an unbounded one',
          'The rise in month 12 proves a data error, since retention can never increase',
          'The flattening means the product is failing',
          'The curve is unbounded retention, which always rises at the end',
        ],
        answer: 0,
        explanation: 'Period-based (bracket or exact-day) retention can rise when dormant customers come back: the smile. Unbounded retention is non-increasing by definition, so the curve cannot be unbounded. Flattening is the healthy sign of a retained core.',
      },
      {
        id: 'biz-3-q6', type: 'multi', concept: 'survivorship-cohorts',
        prompt: 'You plot a pooled 12-month retention curve from all cohorts since launch. Which statements are true? (Select all that apply.)',
        choices: [
          'The month-12 point only includes cohorts old enough to be observed for 12 months, so it reflects your earliest customers',
          'If early adopters were more loyal than today\'s users, the tail of the curve overstates future retention',
          'Not-yet-observable cells should be counted as churned',
          'Comparing cohorts at the same age (down a column) helps separate product changes from mix changes',
        ],
        answers: [0, 1, 3],
        explanation: 'The tail is computed from old cohorts only, so differences between old and new customers bias it. Counting unobservable cells as churned would understate retention (they simply have not happened yet). Column comparisons hold age fixed.',
      },
      {
        id: 'biz-3-q7', type: 'mcq', concept: 'weighted-average',
        prompt: 'Cohort A has 4 subscribers with 100% 3-month survival; cohort B has 31 with 84%. What is the **pooled** 3-month survival, and why prefer it to the simple average of the two percentages?',
        choices: [
          'About 85.7% (30 of 35); it weights each subscriber equally instead of letting a 4-person cohort count as much as a 31-person one',
          '92%; the simple average is always the right summary',
          '84%; small cohorts should be dropped entirely',
          '100%; the best cohort shows what is possible',
        ],
        answer: 0,
        explanation: 'Survivors: 4 + 0.84 × 31 ≈ 4 + 26 = 30 of 35 ≈ 85.7%. The simple average (92%) lets the tiny cohort dominate. Dropping small cohorts throws away data; showing the best cohort is cherry-picking.',
      },
    ],
    takeaways: [
      'Cohorts group customers by start period and follow them by time since start, separating acquisition from retention.',
      'Read a cohort table across rows (decay), down columns (newer vs older cohorts at the same age) and along diagonals (calendar events).',
      '"D7 retention" can mean exact-day, bracket or unbounded; the numbers differ hugely, so state the definition.',
      'Leave unobservable cells blank, weight by cohort size, and remember the tail of a pooled curve describes only your oldest customers.',
    ],
    tips: [
      'Put cohort sizes in the first column of every cohort table you share.',
      'Convert churn between periods by compounding: annual retention = (monthly retention)¹².',
    ],
    reflection: 'A manager says "our users in the 2-year cohort spend twice as much as new users, so as new users age they will double their spending." Explain what is wrong with that reasoning and what analysis you would do instead.',
  },

  // ------------------------------------------------------------------
  {
    id: 'biz-4',
    title: 'Unit economics: CAC, LTV, churn, payback',
    minutes: 60,
    objectives: [
      'Compute MRR, ARR and ARPU from a subscriptions table, including an MRR bridge (new, expansion, churned)',
      'Compute logo churn and revenue churn for a period, and net/gross revenue retention for a cohort',
      'Estimate customer lifetime value (LTV) with the simple formula and state its assumptions',
      'Compute CAC, LTV:CAC and CAC payback, and translate the same ideas to a retail bank',
    ],
    body: `
## The question unit economics answers

"Do we make money on each customer, and how fast?" A business can grow revenue while losing money on every new customer. Unit economics looks at **one customer** (or one account): what it costs to acquire, what it brings in each month, and how long it stays.

## Recurring revenue: MRR and ARR

- **MRR** (monthly recurring revenue) = sum of monthly subscription prices of subscriptions **active** at a point in time.
- **ARR** (annual recurring revenue) = 12 × MRR (for monthly plans; annual contracts are counted at their annual value).
- **ARPU** for a subscription business usually means revenue per **paying account**: MRR ÷ active paying accounts. (Product teams sometimes divide by all users instead, as in biz-1; say which.)

In our data, a subscription is active on date d if \`start_date <= d\` and (\`end_date IS NULL\` or \`end_date > d\`). On **2025-12-31**: 221 active subscriptions (158 Pro at $12, 63 Team at $29), **MRR = $3,723**, ARR = $44,676, ARPU = $3,723 / 221 ≈ **$16.85**.

### The MRR bridge

Explain the change in MRR between two dates as a sum of movements:

\`\`\`text
start MRR  +  new MRR  +  expansion MRR  −  contraction MRR  −  churned MRR  =  end MRR
\`\`\`

December 2025 in our data (no plan changes exist, so expansion and contraction are 0):

\`\`\`text
$3,653 (Nov 30)  +  $306 new  −  $236 churned  =  $3,723 (Dec 31)
\`\`\`

The bridge is the standard first chart in a SaaS board deck: it tells you whether growth comes from acquisition or retention.

## Churn: logo vs revenue

- **Logo (customer) churn** for a month = customers who canceled during the month ÷ customers active at the start of the month. December 2025: 14 / 218 = **6.42%**.
- **Revenue churn** = MRR lost to cancellations (and downgrades) ÷ MRR at the start. December: $236 / $3,653 = **6.46%**.

One month is noisy (14 cancellations!). Pool a quarter: Oct–Dec 2025 had 25 cancellations over 591 customer-months at risk, **4.23%** per month.

### Net and gross revenue retention

Take the customers active at one date and ask what share of **their** MRR remains later:
- **GRR** (gross revenue retention) counts only losses (churn, contraction): ≤ 100%.
- **NRR** (net revenue retention) also adds expansion from those same customers (upsells, seats). NRR > 100% means the existing base grows even with zero new customers; it is a headline metric for B2B SaaS.

Our June 30, 2025 base had $1,893 MRR; by December 31 those same subscriptions produced $1,421: **75.07%** over six months. With no upgrades in our data, NRR = GRR here.

## Lifetime value (LTV)

The simplest LTV formula, for a steady monthly churn rate c:

\`\`\`text
LTV  =  ARPU × gross margin  ÷  monthly churn
\`\`\`

Why: with constant churn c, the expected customer lifetime is 1 / c months (a geometric distribution, from the probability track), and each month brings in ARPU × gross margin of profit.

**Gross margin** is revenue minus the direct cost of serving the customer (hosting, payment fees, support; for a bank, the cost of servicing the account), as a share of revenue. Software products often have high gross margins; use the company's figure, and say what you assumed.

Our numbers, assuming an 80% gross margin and the Q4 churn of 4.23%:

\`\`\`text
LTV = $16.85 × 0.80 / 0.0423 ≈ $319        (expected lifetime ≈ 1 / 0.0423 ≈ 24 months)
\`\`\`

### The assumptions hiding in that formula

| Assumption | Reality | Effect |
|---|---|---|
| Churn is constant | churn is usually highest in the first months, then falls | can go either way; use cohort curves instead |
| No expansion | upsells raise ARPU over time | understates LTV |
| No discounting | a dollar in 3 years is worth less than one today | overstates LTV |
| Churn measured on a short history | we only have about a year of data | the 24-month lifetime is an extrapolation |
| Margin, not revenue | many decks use revenue LTV | overstates LTV by 1 / margin |

A discounted version (monthly discount rate d, margin m = ARPU × gross margin, collected at the start of each month):

\`\`\`text
LTV = m × (1 + d) / (d + c)          (equals m / c when d = 0)
\`\`\`

> **Interview tip:** never give an LTV without saying "assuming constant churn of X% and gross margin of Y%". Interviewers want to see you know the formula is a model, and that a small change in churn changes LTV a lot (halving churn doubles LTV).

## Acquisition cost and payback

- **CAC** (customer acquisition cost) = sales and marketing spend in a period ÷ **new paying customers** acquired in that period. (Dividing by signups gives cost per signup, a different number.)
- **LTV:CAC**: how many dollars of lifetime gross profit per dollar of acquisition. A ratio around **3:1** is a widely quoted rule of thumb for healthy SaaS; treat it as a heuristic, not a law.
- **CAC payback** (months) = CAC ÷ (ARPU × gross margin): how long until a customer has paid back what it cost to acquire. Shorter payback means less cash tied up in growth.

**Worked example (hypothetical spend, our conversions).** Suppose 2025 Paid Search spend was **$9,000**. Paid Search brought 373 signups, of whom 59 became paying.

\`\`\`text
cost per signup        = 9,000 / 373   ≈ $24.13
CAC (per paying user)  = 9,000 / 59    ≈ $152.54
payback                = 152.54 / (16.85 × 0.80) ≈ 11.3 months
LTV:CAC                = 319 / 152.54 ≈ 2.1
\`\`\`

Below the 3:1 heuristic: either bid less for Paid Search, improve its conversion, or show that its users churn less than average.

> **On the job:** finance and growth teams compute CAC by channel. The hard part is the data, not the formula: attributing a customer to a channel, matching spend periods to acquisition periods, and deciding whether to include salaries and tools in "spend" (fully loaded vs paid-media CAC). State your choice.

## Banking analogs

Banks use the same logic with different words (more in the finance primer):

| SaaS | Retail bank |
|---|---|
| CAC | cost to acquire an account: marketing, sign-up bonuses, branch and onboarding costs |
| ARPU × gross margin | annual net revenue per account: net interest income on balances + fees + card interchange − cost to serve |
| churn | attrition: accounts closed (or gone dormant) per year |
| LTV | customer lifetime value, usually discounted, often with expected credit losses subtracted for lending products |

Example: a checking account earns $150 per year after servicing costs and 15% of accounts close each year. Undiscounted CLV = 150 / 0.15 = **$1,000**. Discounted at 10% per year (revenue at the start of each year): 150 × 1.10 / (0.10 + 0.15) = **$660**. A $200 sign-up bonus pays back in well under two years. Healthcare has analogs too (for example, health plans think about the lifetime value of a member), but the regulations and incentives are different; see the healthcare primer.

> **AI in practice:** asking an AI assistant "what's a good LTV:CAC?" gets you the 3:1 heuristic with no caveats. Your value as an analyst is the caveats: which margin, which churn window, which costs are in CAC, and how sensitive the answer is.

## Common mistakes
- Using revenue instead of gross margin in LTV.
- Dividing spend by signups and calling it CAC.
- Computing churn from one noisy month, or from a period where few customers were at risk.
- Annualizing monthly churn by multiplying by 12.
- Treating LTV as a fact instead of a projection built on assumptions.
`,
    resources: [
      yt('SaaS metrics MRR churn LTV CAC explained', 'SaaS metrics: MRR, churn, LTV, CAC'),
      yt('customer lifetime value formula explained', 'Customer lifetime value formulas'),
      yt('net revenue retention explained', 'Net revenue retention (NRR) explained'),
    ],
    practice: [
      {
        id: 'biz-4-p1', type: 'sql', concept: 'mrr',
        prompt: 'MRR by plan on **2025-12-31**. A subscription is active on that date if `start_date <= \'2025-12-31\'` and (`end_date` IS NULL or `end_date > \'2025-12-31\'`). Return `plan`, `active_subs` and `mrr` (sum of `monthly_price`).',
        solution: `SELECT plan,
       COUNT(*) AS active_subs,
       SUM(monthly_price) AS mrr
FROM subscriptions
WHERE start_date <= '2025-12-31'
  AND (end_date IS NULL OR end_date > '2025-12-31')
GROUP BY plan`,
        hint: 'Parenthesize the OR: `AND (end_date IS NULL OR end_date > \'2025-12-31\')`. Without parentheses, AND binds first and you get the wrong rows.',
        explanation: 'Pro: 158 subs, $1,896. Team: 63 subs, $1,827. Total MRR $3,723 (ARR ≈ $44,676). Team is only 29% of subscribers but almost half of MRR: plan mix matters as much as subscriber count.',
      },
      {
        id: 'biz-4-p2', type: 'sql', concept: 'mrr-bridge',
        prompt: 'MRR bridge for **December 2025**. Return one row: `start_mrr` (MRR active on 2025-11-30, same rule as p1), `new_mrr` (sum of prices of subscriptions with `start_date` in December 2025), `churned_mrr` (sum of prices of subscriptions with `end_date` in December 2025) and `end_mrr` (MRR active on 2025-12-31).',
        solution: `SELECT
  (SELECT SUM(monthly_price) FROM subscriptions
    WHERE start_date <= '2025-11-30' AND (end_date IS NULL OR end_date > '2025-11-30')) AS start_mrr,
  (SELECT SUM(monthly_price) FROM subscriptions
    WHERE start_date BETWEEN '2025-12-01' AND '2025-12-31') AS new_mrr,
  (SELECT SUM(monthly_price) FROM subscriptions
    WHERE end_date BETWEEN '2025-12-01' AND '2025-12-31') AS churned_mrr,
  (SELECT SUM(monthly_price) FROM subscriptions
    WHERE start_date <= '2025-12-31' AND (end_date IS NULL OR end_date > '2025-12-31')) AS end_mrr`,
        hint: 'Four scalar subqueries in one SELECT. Dates are \'YYYY-MM-DD\' text, so BETWEEN works.',
        explanation: '$3,653 + $306 − $236 = $3,723. The bridge balances (no subscription both started and ended in December, and there are no plan changes). If a bridge does not balance, you have a definition mismatch, usually in how the boundary days are treated.',
      },
      {
        id: 'biz-4-p3', type: 'sql', concept: 'logo-churn',
        prompt: 'Logo churn for **December 2025**. Return one row: `active_at_start` (subscriptions with `start_date < \'2025-12-01\'` and (`end_date` IS NULL or `end_date >= \'2025-12-01\'`)), `churned` (of those, `end_date` in December 2025) and `churn_pct` (2 decimals).',
        solution: `SELECT COUNT(*) AS active_at_start,
       SUM(end_date BETWEEN '2025-12-01' AND '2025-12-31') AS churned,
       ROUND(100.0 * SUM(end_date BETWEEN '2025-12-01' AND '2025-12-31') / COUNT(*), 2) AS churn_pct
FROM subscriptions
WHERE start_date < '2025-12-01'
  AND (end_date IS NULL OR end_date >= '2025-12-01')`,
        hint: 'The WHERE clause defines the at-risk base. `SUM(condition)` counts churners (NULL end dates give NULL, which SUM ignores).',
        explanation: '14 of 218 = **6.42%**. Compare with 4.23% pooled over Q4: a single month with 14 events is noisy. When churn feeds an LTV, pool several months and say which.',
      },
      {
        id: 'biz-4-p4', type: 'python', concept: 'ltv-payback',
        prompt: 'Write two functions. `ltv(arpu, gross_margin, monthly_churn, monthly_discount=0.0)` returns lifetime gross profit using **m × (1 + d) / (d + c)** with m = arpu × gross_margin (this equals m / c when d = 0). `payback_months(cac, arpu, gross_margin)` returns CAC ÷ (arpu × gross_margin). Both should raise `ValueError` if `monthly_churn` (for `ltv`) or `arpu * gross_margin` (for `payback_months`) is not positive. The checker calls them with several inputs.',
        starter: `def ltv(arpu, gross_margin, monthly_churn, monthly_discount=0.0):
    pass  # your code here


def payback_months(cac, arpu, gross_margin):
    pass  # your code here
`,
        solution: `def ltv(arpu, gross_margin, monthly_churn, monthly_discount=0.0):
    if monthly_churn <= 0:
        raise ValueError('monthly_churn must be positive')
    m = arpu * gross_margin
    d = monthly_discount
    return m * (1 + d) / (d + monthly_churn)


def payback_months(cac, arpu, gross_margin):
    monthly_profit = arpu * gross_margin
    if monthly_profit <= 0:
        raise ValueError('arpu * gross_margin must be positive')
    return cac / monthly_profit
`,
        resultVar: '',
        check: `assert ltv(17, 0.8, 0.04) is not None, "ltv returned None: did you return the value?"
assert abs(ltv(17, 0.8, 0.04) - 340) < 1e-6, "ltv(17, 0.8, 0.04) should be 17*0.8/0.04 = 340"
assert abs(ltv(16.85, 0.8, 0.0423) - 16.85 * 0.8 / 0.0423) < 1e-6, "ltv with no discount should be m / c"
assert abs(ltv(12.5, 1.0, 0.15, 0.10) - 12.5 * 1.1 / 0.25) < 1e-6, "with a discount rate use m * (1 + d) / (d + c)"
assert abs(payback_months(150, 17, 0.8) - 150 / 13.6) < 1e-6, "payback_months(150, 17, 0.8) should be 150 / 13.6"
for bad in [(lambda: ltv(17, 0.8, 0)), (lambda: payback_months(100, 0, 0.8))]:
    try:
        bad()
        raise AssertionError("expected a ValueError for a non-positive churn or monthly profit")
    except ValueError:
        pass`,
        hint: 'Compute `m = arpu * gross_margin` and `d = monthly_discount`, then `return m * (1 + d) / (d + monthly_churn)`. Guard with `if monthly_churn <= 0: raise ValueError(...)`.',
        explanation: 'Small, tested helper functions like these keep LTV logic consistent across notebooks. The guards matter: a churn of 0 from a short or empty history would otherwise give an infinite LTV (or a ZeroDivisionError deep in a report).',
      },
      {
        id: 'biz-4-p5', type: 'numeric', concept: 'bank-clv',
        prompt: 'A checking account earns **$150 per year** after servicing costs, **15%** of accounts close each year, and the bank discounts future cash at **10% per year**. Using CLV = m × (1 + d) / (d + c) (cash at the start of each year), what is the CLV in dollars?',
        answer: 660,
        tolerance: 1,
        explanation: '150 × 1.10 / (0.10 + 0.15) = 165 / 0.25 = **$660**, vs $1,000 undiscounted (150 / 0.15). Discounting matters more the longer customers stay; for long-lived bank relationships it is standard.',
      },
    ],
    quiz: [
      {
        id: 'biz-4-q1', type: 'numeric', concept: 'ltv',
        prompt: 'ARPU is **$17** per month, gross margin **80%**, monthly churn **4%**. Using the simple formula (no discounting), what is LTV in dollars?',
        answer: 340,
        tolerance: 0.5,
        explanation: '17 × 0.80 / 0.04 = 13.60 / 0.04 = **$340**. Expected lifetime = 1 / 0.04 = 25 months, times $13.60 of monthly gross profit.',
      },
      {
        id: 'biz-4-q2', type: 'numeric', concept: 'payback',
        prompt: 'CAC is **$150**, ARPU **$17** per month, gross margin **80%**. What is the CAC payback period in months? (2 decimals.)',
        answer: 11.03,
        tolerance: 0.02,
        explanation: '150 / (17 × 0.80) = 150 / 13.60 ≈ **11.03 months**. Many SaaS teams aim for payback within about a year; longer payback ties up more cash in growth.',
      },
      {
        id: 'biz-4-q3', type: 'sql', concept: 'revenue-retention',
        prompt: 'Revenue retention of the June 30, 2025 base. Take subscriptions active on **2025-06-30** (`start_date <= \'2025-06-30\'` and (`end_date` IS NULL or `end_date > \'2025-06-30\'`)). Return one row: `mrr_jun` (their total `monthly_price`), `mrr_dec` (total `monthly_price` of those still active on 2025-12-31, i.e. `end_date` IS NULL or `end_date > \'2025-12-31\'`) and `retention_pct` (mrr_dec / mrr_jun × 100, 2 decimals).',
        solution: `SELECT SUM(monthly_price) AS mrr_jun,
       SUM(CASE WHEN end_date IS NULL OR end_date > '2025-12-31' THEN monthly_price ELSE 0 END) AS mrr_dec,
       ROUND(100.0 * SUM(CASE WHEN end_date IS NULL OR end_date > '2025-12-31' THEN monthly_price ELSE 0 END) / SUM(monthly_price), 2) AS retention_pct
FROM subscriptions
WHERE start_date <= '2025-06-30'
  AND (end_date IS NULL OR end_date > '2025-06-30')`,
        explanation: '$1,893 → $1,421: **75.07%** six-month revenue retention. Because no subscriptions in our data expand or downgrade, NRR = GRR. New subscriptions after June 30 are excluded on purpose: retention metrics follow a fixed base.',
      },
      {
        id: 'biz-4-q4', type: 'mcq', concept: 'nrr',
        prompt: 'A B2B software company reports **NRR of 115%**. What does that mean?',
        choices: [
          'Revenue from customers who were active a year ago is 15% higher today, after churn, because expansion outweighed losses',
          'The company acquired 15% more customers this year',
          '115% of customers renewed',
          'Gross margin is 15%',
        ],
        answer: 0,
        explanation: 'NRR tracks a fixed base of customers: start revenue + expansion − contraction − churn, divided by start revenue. Above 100% means the base grows on its own. New customers are excluded, and a renewal rate cannot exceed 100%.',
      },
      {
        id: 'biz-4-q5', type: 'multi', concept: 'ltv-assumptions',
        prompt: 'A pitch deck shows LTV = ARPU ÷ churn = $50 ÷ 1% = $5,000 using two months of data. Which criticisms are valid? (Select all that apply.)',
        choices: [
          'It uses revenue, not gross margin, so it overstates lifetime profit',
          'Two months of churn data is too short to assume a 100-month expected lifetime',
          'There is no discounting, which overstates the value of revenue many years out',
          'Churn early in a customer\'s life is often higher than later, so a constant rate from new customers can mislead',
          'LTV should always be computed as ARPU × 12',
        ],
        answers: [0, 1, 2, 3],
        explanation: 'All four are standard critiques: revenue vs margin, extrapolating a 1/c = 100-month life from 2 months, no discounting, and non-constant churn. "ARPU × 12" is not an LTV formula; it is just annual revenue per customer.',
      },
      {
        id: 'biz-4-q6', type: 'mcq', concept: 'cac',
        prompt: 'Marketing spent $40,000 last quarter. The quarter produced 2,000 signups and 160 new paying customers. A slide says "CAC = $20". What is wrong?',
        choices: [
          '$20 is cost per signup; CAC per paying customer is $40,000 / 160 = $250',
          'Nothing; CAC is always computed per signup',
          'CAC should divide by total customers, not new ones',
          'CAC should include the revenue from new customers',
        ],
        answer: 0,
        explanation: 'CAC compares acquisition spend to the customers that generate revenue. Using signups makes acquisition look 12.5× cheaper. Dividing by all customers mixes in people acquired in earlier periods, and revenue belongs in LTV, not CAC.',
      },
      {
        id: 'biz-4-q7', type: 'numeric', concept: 'arr',
        prompt: 'Our MRR on 2025-12-31 was **$3,723** (all monthly plans). What is the ARR in dollars?',
        answer: 44676,
        tolerance: 1,
        explanation: 'ARR = 12 × MRR = 12 × 3,723 = **$44,676**. It is a run-rate, not a forecast: it assumes today\'s subscriptions continue unchanged for a year.',
      },
      {
        id: 'biz-4-q8', type: 'mcq', concept: 'bank-unit-economics',
        prompt: 'A bank offers a **$300 bonus** for new checking accounts. Accounts opened through the promotion earn $120 per year after servicing costs but close at **40%** per year (many customers leave once the bonus posts). Ignoring discounting, is the promotion paying for itself on these accounts?',
        choices: [
          'No: CLV ≈ 120 / 0.40 = $300, which only matches the bonus before counting marketing and onboarding costs',
          'Yes: $120 per year forever is worth far more than $300',
          'Yes, because any new account is good for a bank',
          'It cannot be judged without the bank\'s total deposits',
        ],
        answer: 0,
        explanation: 'Undiscounted CLV = 120 / 0.40 = $300, roughly equal to the bonus alone, so once you add marketing and onboarding costs (and discounting) the promotion loses money on these accounts. "Forever" ignores attrition. The analysis should compare promotion accounts with organic ones and look for ways to keep them (for example, requiring direct deposit).',
      },
    ],
    takeaways: [
      'MRR = prices of active subscriptions; explain changes with an MRR bridge (new + expansion − contraction − churned).',
      'Logo churn counts customers, revenue churn weights them by MRR; pool several months before using churn in a model.',
      'Simple LTV = ARPU × gross margin ÷ churn; always state the assumptions (constant churn, no expansion, no discounting).',
      'CAC divides spend by new paying customers; judge it with LTV:CAC and payback. Banks use the same logic as cost to acquire and CLV.',
    ],
    tips: [
      'Run a sensitivity line with every LTV: "at 3% churn it is $X, at 6% it is $Y."',
      'When a bridge or a cohort total does not reconcile, look at boundary dates first (> vs >=).',
    ],
    reflection: 'Explain to a non-technical manager why halving monthly churn doubles LTV, and why the LTV number in a deck should never be read as a guaranteed amount.',
  },
];

// ---------------------------------------------------------------------------
// Module biz-m3: Case interviews (biz-9 … biz-12)
// ---------------------------------------------------------------------------
export const bizCaseLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'biz-9',
    title: 'A framework for analytics cases',
    minutes: 45,
    objectives: [
      'Run an analytics case in six steps: clarify, define metrics, hypothesize, segment, analyze, recommend',
      'Recognize the common case types (metric change, success metrics, experiment design and readout, sizing, business decision)',
      'Communicate structure: answer first, signpost, summarize with a recommendation and its risks',
      'Know what interviewers score and how to show it',
    ],
    body: `
## What an analytics case is

In analyst and product data science loops, the "case" or "product sense" round gives you an open business question and 30–45 minutes. There is no single right answer. Interviewers watch **how you think**: whether you structure the problem, choose sensible metrics, reason with data, and land on a recommendation.

You already have the tools: metric trees (biz-1), funnels (biz-2), cohorts (biz-3), unit economics (biz-4) and, from the statistics track, A/B testing and significance. This module is about using them out loud under time pressure.

## The six steps

| Step | What you do | What you might say |
|---|---|---|
| **1. Clarify** | Restate the question; ask about the goal, the product or business, the user, the time frame and constraints | "Before I dive in: is the goal revenue, engagement or cost? Are we talking about all users or one market?" |
| **2. Define metrics** | Pick a success metric (precisely defined), 1–2 supporting metrics and guardrails | "Success = 30-day paid conversion of new signups. Guardrails: refund rate and support tickets." |
| **3. Hypothesize** | List plausible drivers, grouped (MECE: mutually exclusive, collectively exhaustive) | "It could be the users we attract, the product experience, or pricing." |
| **4. Segment** | Decide how to cut the data to test the hypotheses | "I'd split by channel, device and new vs returning users." |
| **5. Analyze** | Say what data you'd pull, what you expect to see under each hypothesis, and how you'd test it (SQL, A/B test, regression) | "If it's channel mix, conversion within each channel should be flat while the channel shares moved." |
| **6. Recommend** | Give a decision, the evidence, the risks and the next step | "I'd invest in X because Y; the main risk is Z, so I'd run a 2-week test first." |

You will not always go in order; that's fine. The structure is a map you can come back to when you get lost.

### MECE in one line

Hypotheses should not overlap and should cover the space. For revenue: **volume** (how many customers) × **conversion** × **price** × **retention** is MECE. "Marketing, the app, and mobile users" is not (mobile users overlap both).

## Common case types

| Type | Example prompt | Core tools |
|---|---|---|
| **Metric change** (investigation) | "DAU dropped 10% yesterday. Why?" | data checks, segmentation, mix vs rate (biz-10) |
| **Success metrics** for a feature | "How would you measure the success of our AI chat assistant?" | metric trees, guardrails (biz-1, biz-11) |
| **Experiment design / readout** | "Design a test for a new checkout flow." "The test shows +2% conversion but −1% retention. Ship?" | A/B testing lessons in the statistics track |
| **Sizing / estimation** | "How many telehealth visits could we do per year in Chicago?" | decomposition with stated assumptions |
| **Business decision** | "Should we launch an annual plan?" "Should the bank waive overdraft fees?" | unit economics, funnels, trade-offs |
| **Diagnosis with data** (take-home or live SQL) | "Here are three tables. What's going on with retention?" | SQL, cohorts |

## A worked mini-case on our data

**Prompt:** "Our project-management app is deciding whether to fund a dedicated Web team. What would you look at?"

1. **Clarify.** Goal: more paid revenue (not just usage). Web is one of three platforms. Decision horizon: next year.
2. **Metrics.** Primary: active MRR from Web users and Web upgrade rate. Supporting: Web signups and activation. Guardrail: don't hurt mobile (shared engineering).
3. **Hypotheses.** Web users convert better (more work-oriented), but Web is a small share of signups; investment could raise Web volume, Web conversion, or both.
4. **Segment / analyze.** From our tables (practice p3 has you compute this):

| Device | Users | Paid users | Upgrade rate | Active MRR (2025-12-31) |
|---|---|---|---|---|
| Android | 506 | 82 | 16.21% | $1,171 |
| iOS | 677 | 134 | 19.79% | $1,567 |
| Web | 317 | 79 | 24.92% | $985 |

Web has the best conversion but the fewest users. Each additional Web signup is worth more than a mobile one, so a Web team focused on **acquisition** (getting more of the high-converting users) might beat one focused on conversion (already the best).
5. **Recommend.** "Fund a small Web growth effort, test it with a Web-specific acquisition experiment, and measure Web MRR per signup with mobile metrics as a guardrail. Risk: Web users may be a self-selected group (teams already committed to a tool), so more Web signups may not convert at 25%."

That last sentence (naming a selection effect) is the kind of thing interviewers remember.

## Communicating structure

- **Answer first** (the "pyramid principle"): lead with the conclusion, then the supporting points. "I'd recommend X, for three reasons…"
- **Signpost**: "I'll first clarify the goal, then pick metrics, then go through hypotheses." It lets the interviewer follow and redirect you.
- **Think out loud, but in bullets**: short, numbered points beat long monologues.
- **Write it down**: in a virtual interview, use the shared doc or whiteboard for your structure.
- **Do the math visibly**: round numbers, say the assumption, sanity-check the result ("that's about 5% of the US population, which seems too high").
- **Summarize at the end**: decision, evidence, risks, next steps, in under a minute.

## What interviewers score

Most companies use a rubric along these lines (the names vary):

| Dimension | Strong signal | Weak signal |
|---|---|---|
| **Structure** | clear steps, MECE hypotheses | jumps straight to one idea |
| **Product and business sense** | understands users, money and trade-offs | treats it as a math problem |
| **Metrics** | precise definitions, guardrails | vague metrics ("engagement") |
| **Analytical rigor** | segments, checks data quality, considers bias and noise | takes the first number at face value |
| **Communication** | concise, answer-first, checks in with the interviewer | long, unstructured |
| **Recommendation** | decides, with risks and next steps | "it depends" with no decision |

> **Interview tip:** silence for 30 seconds while you write a structure is fine. Say "Let me take a moment to structure this." Rushing into the first idea is the most common way to fail a case.

> **On the job:** the same structure is how you should answer a stakeholder's ad-hoc question at work: clarify what decision it supports, agree on the metric, then analyze. Half of "the numbers don't match" disputes come from skipping step 1.

> **AI in practice:** you can practice cases with an AI chatbot acting as the interviewer. It is useful for repetition, but it tends to accept vague answers. Use the rubric above to grade yourself, and practice with people too.

## Common mistakes
- Not clarifying the goal, then optimizing the wrong thing.
- Listing 15 hypotheses without prioritizing.
- Vague metrics with no definition or time window.
- Forgetting guardrails and trade-offs.
- Ending without a recommendation ("there are many factors…").
`,
    resources: [
      yt('product sense interview data scientist framework', 'Product sense / analytics case interviews'),
      yt('analytics case interview example data analyst', 'Data analyst case interview examples'),
      yt('pyramid principle answer first communication', 'The pyramid principle (answer first)'),
    ],
    practice: [
      {
        id: 'biz-9-p1', type: 'mcq', concept: 'clarify',
        prompt: 'The interviewer says: "Our bank wants to grow its credit card business. What would you do?" What is the best **first** move?',
        choices: [
          'Ask what "grow" means here (more cardholders, more spend, more revenue or profit), for which customers, and over what time frame',
          'Propose a 2% cash-back offer immediately',
          'Start writing SQL to count card transactions',
          'List every possible metric the bank could track',
        ],
        answer: 0,
        explanation: 'Growth in cardholders, spend and profit lead to different strategies (and can conflict: a generous offer raises spend but can cut profit). Jumping to a solution or to SQL skips the goal. Listing every metric is unstructured. Clarify first, briefly, then move on.',
      },
      {
        id: 'biz-9-p2', type: 'multi', concept: 'mece',
        prompt: 'For "hospital collections fell this quarter", which hypothesis lists are **MECE** (no overlap, covering the main possibilities)? (Select all that apply.)',
        choices: [
          'Fewer encounters; lower charge per encounter; lower share of charges collected; collections delayed (more claims still pending)',
          'Fewer Medicare patients; fewer emergency visits; worse billing',
          'Volume (patients × visits) vs yield (collected per visit)',
          'Doctors, nurses, and the cardiology department',
        ],
        answers: [0, 2],
        explanation: 'Volume × charge × collection rate (plus timing of pending claims) is a decomposition, so it is MECE, and "volume vs yield" is the same idea at a higher level. "Fewer Medicare patients" and "fewer emergency visits" overlap (Medicare patients use the ED) and miss other drivers. "Doctors, nurses, cardiology" mixes people with a department and is neither exclusive nor exhaustive.',
      },
      {
        id: 'biz-9-p3', type: 'sql', concept: 'segment-analysis',
        prompt: 'The worked mini-case table: return `device`, `users`, `paid_users` (users with a row in `subscriptions`), `upgrade_rate_pct` (2 decimals) and `active_mrr` (sum of `monthly_price` for subscriptions active on 2025-12-31: `start_date <= \'2025-12-31\'` and (`end_date` IS NULL or `end_date > \'2025-12-31\'`); 0 for others).',
        starter: `SELECT u.device,
       COUNT(*) AS users
       -- paid_users, upgrade_rate_pct, active_mrr
FROM users u
LEFT JOIN subscriptions s ON s.user_id = u.user_id
GROUP BY u.device`,
        solution: `SELECT u.device,
       COUNT(*) AS users,
       SUM(s.user_id IS NOT NULL) AS paid_users,
       ROUND(100.0 * SUM(s.user_id IS NOT NULL) / COUNT(*), 2) AS upgrade_rate_pct,
       SUM(CASE WHEN s.start_date <= '2025-12-31' AND (s.end_date IS NULL OR s.end_date > '2025-12-31')
                THEN s.monthly_price ELSE 0 END) AS active_mrr
FROM users u
LEFT JOIN subscriptions s ON s.user_id = u.user_id
GROUP BY u.device`,
        hint: 'Each user has at most one subscription, so the LEFT JOIN keeps one row per user. `s.user_id IS NOT NULL` is 1 for paid users. Put the active-on-date test inside a CASE.',
        explanation: 'Android 506 / 82 / 16.21% / $1,171; Web 317 / 79 / 24.92% / $985; iOS 677 / 134 / 19.79% / $1,567. Web converts best but is the smallest platform, which frames the decision as "more Web users" vs "better Web conversion".',
      },
      {
        id: 'biz-9-p4', type: 'numeric', concept: 'sizing',
        prompt: 'Sizing with stated assumptions: a metro area has **2.7 million** adults; **60%** have a primary care doctor; each of those has **2** primary care visits per year; **15%** of visits could be done by telehealth. How many potential telehealth primary care visits per year is that? (Give the number of visits.)',
        answer: 486000,
        tolerance: 1,
        explanation: '2,700,000 × 0.60 × 2 × 0.15 = **486,000** visits per year. In an interview the numbers are your assumptions: say them, round them, and sanity-check the result (≈0.18 telehealth visits per adult per year seems plausible). The structure matters more than the exact inputs.',
      },
      {
        id: 'biz-9-p5', type: 'mcq', concept: 'communication',
        prompt: 'At the end of a case you have found that a drop in loan applications is concentrated in the mobile app after a release. Which closing is strongest?',
        choices: [
          '"I recommend rolling back the form change on mobile: applications fell 18% on mobile after the release and were flat on web and in branches. Risk: part of the drop may be seasonal, so I\'d confirm with last year\'s same weeks while the fix ships."',
          '"There are many factors that could affect applications, so it\'s hard to say."',
          '"Mobile applications fell. Web didn\'t. Branches didn\'t. The release was on Tuesday. Seasonality exists."',
          '"We should build a machine-learning model to predict applications."',
        ],
        answer: 0,
        explanation: 'Answer first (the recommendation), then the evidence, then the risk and how to address it. The "many factors" answer makes no decision. A list of facts without a conclusion leaves the interviewer to do the synthesis. A model does not address an obvious release-related drop.',
      },
    ],
    quiz: [
      {
        id: 'biz-9-q1', type: 'mcq', concept: 'case-types',
        prompt: '"The experiment shows +3% checkout conversion but −1.5% 30-day retention. Should we ship?" Which case type is this, and what is the core of a good answer?',
        choices: [
          'An experiment readout: weigh the trade-off in a common unit (for example, expected revenue or LTV), check significance and guardrails, and decide',
          'A sizing question: estimate the number of users who check out',
          'A metric-drop investigation: find out why retention dropped in the data pipeline',
          'A metric-definition question: redefine retention so it does not drop',
        ],
        answer: 0,
        explanation: 'Readouts with conflicting metrics are about trade-offs: translate both effects into the same unit (e.g. revenue per user over a year), check whether each is statistically real, and decide (perhaps ship to a segment, or iterate). Redefining the metric to hide the drop is Goodhart in action.',
      },
      {
        id: 'biz-9-q2', type: 'multi', concept: 'clarify',
        prompt: 'Prompt: "How would you measure the success of a new patient portal feature that lets patients book appointments online?" Which clarifying questions are worth asking? (Select all that apply.)',
        choices: [
          'What is the goal: fewer phone calls, more booked appointments, fewer no-shows, or patient satisfaction?',
          'Is it available to all patients and clinics, or rolled out to some first?',
          'Which patients can use it (age groups, languages, existing portal users)?',
          'What programming language is the portal written in?',
        ],
        answers: [0, 1, 2],
        explanation: 'The goal determines the metric; the rollout tells you whether you can compare clinics (a natural experiment) or need a test; the eligible population affects adoption and equity guardrails. The programming language does not change how you measure success.',
      },
      {
        id: 'biz-9-q3', type: 'mcq', concept: 'metrics-definition',
        prompt: 'Which success metric is best defined for "a new onboarding checklist in our project app"?',
        choices: [
          'Share of new signups who create a project within 7 days of signup, compared between users who saw the checklist and a randomized control group',
          'Engagement',
          'Number of times the checklist was viewed',
          'Total projects created since launch',
        ],
        answer: 0,
        explanation: 'It names the population (new signups), the event, the window and the comparison. "Engagement" is undefined. Checklist views measure exposure, not success. A cumulative total only goes up and cannot be attributed to the checklist.',
      },
      {
        id: 'biz-9-q4', type: 'numeric', concept: 'sizing',
        prompt: 'Estimate annual **card interchange revenue** for a small bank with these assumptions: **80,000** active cards, **20** purchases per card per month, **$45** average purchase, interchange of **1.5%** of purchase value. Answer in dollars per year.',
        answer: 12960000,
        tolerance: 100,
        explanation: '80,000 × 20 × 12 = 19.2M purchases per year × $45 = $864M of spend × 1.5% = **$12.96M**. Saying the chain out loud (cards × frequency × ticket × rate) is exactly the metric-tree decomposition from biz-1.',
      },
      {
        id: 'biz-9-q5', type: 'mcq', concept: 'hypotheses',
        prompt: 'Your hypotheses for "subscription revenue is flat although signups grew 25%" are: (1) newer users convert less, (2) newer users choose cheaper plans, (3) existing subscribers churn more. What is the best next step?',
        choices: [
          'Map each hypothesis to the metric that would show it (conversion by signup cohort, plan mix of new subscriptions, churn rate) and check the biggest suspects first',
          'Pick hypothesis 1 because it was listed first',
          'Collect more hypotheses until you have at least ten',
          'Run an A/B test on pricing immediately',
        ],
        answer: 0,
        explanation: 'Good cases turn each hypothesis into a testable prediction with a specific cut of data, then prioritize. Order of listing is arbitrary, more hypotheses add noise, and a pricing test is premature before you know where the gap is. Note how the hypotheses mirror revenue = users × conversion × price, minus churn.',
      },
      {
        id: 'biz-9-q6', type: 'mcq', concept: 'scoring',
        prompt: 'Two candidates reach the same conclusion. Candidate A states a structure, defines metrics, notes a selection-bias risk and gives a recommendation. Candidate B jumps between ideas but mentions more total facts. How do interviewers usually score them?',
        choices: [
          'A higher: structure, metric precision, rigor and a clear recommendation are what the rubric rewards',
          'B higher: more facts show more knowledge',
          'Equal, because the conclusion is the same',
          'Neither: only the final number matters in a case',
        ],
        answer: 0,
        explanation: 'Case rubrics score the process (structure, metrics, rigor, communication) as much as the answer. Unstructured fact lists are hard to follow and suggest the candidate would be hard to work with on ambiguous problems.',
      },
    ],
    takeaways: [
      'Six steps: clarify → define metrics → hypothesize (MECE) → segment → analyze → recommend.',
      'Know the case types: metric change, success metrics, experiment design/readout, sizing, business decision.',
      'Communicate answer-first with signposts, do math out loud with stated assumptions, and always end with a recommendation and its risks.',
      'Interviewers score structure, business sense, metric precision, rigor and communication, not just the conclusion.',
    ],
    tips: [
      'Write your structure before you speak; a 30-second pause to plan is normal and expected.',
      'Every recommendation gets one risk and one next step.',
    ],
    reflection: 'Take a question someone has asked you at work or in your studies ("why are sales down?", "is this program working?"). Walk it through the six steps in writing, in under one page.',
  },

  // ------------------------------------------------------------------
  {
    id: 'biz-10',
    title: 'Metric-drop investigations',
    minutes: 60,
    objectives: [
      'Run a metric-drop investigation in order: clarify, check the data, internal vs external causes, segment, conclude',
      'Rule out data and definition problems before diagnosing user behavior',
      'Decompose a change in an overall rate into mix shift and rate change, with numbers',
      'Investigate a real-looking drop in our product data with SQL and Python, and decide whether it is noise',
    ],
    body: `
## The most common case question

"**DAU dropped 10% yesterday. What do you do?**" (or: weekly applications, card spend, ED visits, conversion…). It appears in almost every product analyst and product data science loop, and it is also a real Monday-morning task. The answer is a **disciplined order of checks**, not a brilliant guess.

## Step 0: clarify the drop

- **How is the metric defined?** (DAU = distinct users with which event? Which time zone?)
- **How big is the drop compared with normal variation?** Compare with the same weekday last week and last year. Many "drops" are just a Sunday, a holiday or noise (in the stats track, you would ask whether the change is outside the usual range).
- **Sudden or gradual?** A cliff overnight points to a release, an outage or a logging change; a slow slide points to seasonality, competition or a product trend.
- **Is anything else moving?** If revenue, sessions and signups all fell by the same amount, suspect data; if only one metric moved, suspect something specific.

## Step 1: check the data first

Before you explain user behavior, make sure the users actually behaved differently. Most real "drops" are data problems:

| Check | Example |
|---|---|
| **Pipeline delay / partial data** | yesterday's data only 80% loaded; the last day of every chart always looks low |
| **Definition change** | someone edited the "active" filter, or a dashboard switched time zones |
| **Logging change** | a new app version stopped firing \`session_start\` on Android |
| **Bot / spam filtering** | a new filter removed fake accounts (the drop is real but good) |
| **Duplicates** | our \`events\` table has 4 exact duplicate rows; a dedup job fixing them changes counts |
| **Data scope** | the table only contains some users (see the worked example below) |

## Step 2: internal vs external

| Internal (we did something) | External (the world did something) |
|---|---|
| app release, feature launch or removal | holiday, weather, school calendar |
| experiment ramped to 100% | competitor launch or promotion |
| marketing campaign ended, budget cut | operating system update, app store change |
| pricing or policy change | news, regulation, outage at a partner (payments, cloud) |
| outage, slow pages | seasonality (tax season for a finance app, flu season for a hospital) |

Ask for the **change log**: releases, experiments, campaigns, incidents. Line them up with the date of the drop.

## Step 3: segment to localize

Split the drop by platform, app version, country, acquisition channel, new vs returning users, and customer segment. A real cause usually leaves a **fingerprint**: "the entire drop is Android users on version 5.2" points straight at a release; "every segment fell by about the same %" points to something global (a holiday, a data issue, or noise).

> **Interview tip:** say the order out loud: "First I'd confirm the drop is real and not a data issue. Then I'd look for internal changes and external events around that date. Then I'd segment to localize it." Interviewers are listening for "check the data first".

## Mix shift vs rate change

When an overall **rate** (conversion, readmission, default rate) changes, there are two possible reasons:
- **Rate change**: the rate within segments changed.
- **Mix shift**: the share of each segment changed, while within-segment rates did not.

Overall rate = Σ (segment share wᵢ × segment rate rᵢ). Between period 1 and period 2:

\`\`\`text
change      = Σ w₂ r₂ − Σ w₁ r₁
mix effect  = Σ (w₂ − w₁) × r₁          (new shares, old rates)
rate effect = Σ w₂ × (r₂ − r₁)          (rate changes, weighted by new shares)
mix + rate  = change                    (exactly)
\`\`\`

(Other conventions exist, such as averaging the weights; the split can differ a little between conventions, which is worth mentioning.)

**Textbook example (hospital).** Overall 30-day readmissions rose from 14.0% to 15.5%:

| Payer | Share P1 | Rate P1 | Share P2 | Rate P2 |
|---|---|---|---|---|
| Medicare | 40% | 20% | 55% | 20% |
| Other | 60% | 10% | 45% | 10% |

Rates within each group did not change at all. Mix effect = (0.55 − 0.40) × 0.20 + (0.45 − 0.60) × 0.10 = 0.030 − 0.015 = **+1.5 points**; rate effect = 0. The hospital is not giving worse care; it is seeing more Medicare patients, who are readmitted more often. Extreme versions of this, where the overall rate moves opposite to every segment, are **Simpson's paradox** (from the statistics track).

## Worked investigation 1: "MAU is collapsing in 2026"

Monthly active users (distinct users with a \`session_start\`) in our product data:

| Month | New signups | MAU |
|---|---|---|
| 2025-10 | 111 | 280 |
| 2025-11 | 139 | 267 |
| 2025-12 | 127 | 251 |
| 2026-01 | 0 | 193 |
| 2026-02 | 0 | 123 |
| 2026-03 | 0 | 51 |

A 60% drop in two months looks like a crisis. Step 1 catches it: our \`users\` table only contains people who **signed up in 2025**. There are no new users in 2026, so MAU can only decay as 2025 cohorts age. It is a **data scope** artifact, not a product failure. In real life the equivalent is a dashboard built on a table that stopped receiving new rows, or a filter like \`signup_date >= '2025-01-01' AND signup_date < '2026-01-01'\` that someone forgot was there. Practice p1 has you reproduce this table.

## Worked investigation 2: "Q4 signups convert worse"

Free-to-paid conversion (users with an \`upgrade\` event) by signup quarter: Q3 2025 **20.93%** (90 of 430) vs Q4 2025 **17.24%** (65 of 377), a drop of 3.69 points.

1. **Data maturity.** Upgrades in our data happen within about 45 days of signup and the event log runs through March 2026, so even late-December signups have had time. Not a censoring artifact. (Always check this for recent cohorts.)
2. **Is it beyond noise?** A two-proportion z-test (stats track) gives z ≈ 1.33, p ≈ 0.18. With about 400 users per quarter, a 3.7-point gap is **within normal variation**.
3. **Mix vs rate.** By acquisition channel: Paid Search (the lowest-converting channel) rose from 23.7% to 30.5% of signups, yet the decomposition gives a mix effect of only **−0.28 points** and a rate effect of **−3.40 points**. By device: mix −0.08, rate −3.61. So it is not a channel or device mix shift; conversion dipped a little in most segments at once.
4. **Conclusion.** "Q4 conversion is 3.7 points lower, but the difference is not statistically significant and is spread across channels and devices rather than concentrated in one. I would not launch a fix; I'd monitor Q1 2026 cohorts and check whether any Q4 change (pricing page, paywall) lines up. If Q1 is also low, we'd have a real trend."

Being willing to say "this is probably noise" (with evidence) is a sign of seniority.

\`\`\`pyrun
import pandas as pd

users = pd.read_csv('users.csv')
events = pd.read_csv('events.csv')
upgraders = set(events.loc[events['event_name'] == 'upgrade', 'user_id'])
users['upgraded'] = users['user_id'].isin(upgraders)
users['quarter'] = pd.to_datetime(users['signup_date']).dt.quarter
q = users[users['quarter'].isin([3, 4])]

g = q.groupby(['acquisition_channel', 'quarter'])['upgraded'].agg(['size', 'mean']).unstack('quarter')
w1 = g[('size', 3)] / g[('size', 3)].sum()
w2 = g[('size', 4)] / g[('size', 4)].sum()
r1, r2 = g[('mean', 3)], g[('mean', 4)]

mix = ((w2 - w1) * r1).sum()
rate = (w2 * (r2 - r1)).sum()
print(f"Q3 {(w1 * r1).sum():.4f}  Q4 {(w2 * r2).sum():.4f}  change {(w2 * r2).sum() - (w1 * r1).sum():+.4f}")
print(f"mix effect {mix:+.4f}   rate effect {rate:+.4f}")
pd.DataFrame({'share_q3': w1, 'share_q4': w2, 'rate_q3': r1, 'rate_q4': r2}).round(3)
\`\`\`

## Step 4: conclude and recommend

End every investigation with: what happened (or "nothing unusual"), the evidence, the size of the impact, what to do now, and what to monitor. If the cause was a data issue, the action is to fix the pipeline **and** add an alert so it is caught next time.

> **On the job:** in healthcare, a "drop" in ED visits is often a registration-system change; in banking, a fall in card spend may be a processor file arriving late. Data engineers become your best friends during investigations. Keep a written log of what you checked; it becomes the incident write-up.

> **AI in practice:** anomaly-detection tools (and AI assistants asked "why did X drop?") will happily produce plausible stories. Treat them as hypothesis generators. The checks above (data first, change log, segments, noise) are what separate a story from a finding.

## Common mistakes
- Explaining user behavior before checking whether the data is complete and the definition unchanged.
- Comparing to the wrong baseline (yesterday vs the day before, instead of the same weekday last week).
- Segmenting by every dimension at once and finding a "significant" segment by chance (multiple comparisons).
- Missing a mix shift and blaming the product, or missing a rate change hidden by a favorable mix.
- Ending without a recommendation or a monitoring plan.
`,
    resources: [
      yt('metric dropped investigation product analytics interview', 'Metric-drop investigation interview questions'),
      yt('mix shift analysis rate vs mix decomposition', 'Mix vs rate decomposition'),
      yt('simpson\'s paradox explained', 'Simpson\'s paradox explained'),
    ],
    practice: [
      {
        id: 'biz-10-p1', type: 'sql', concept: 'data-scope',
        prompt: 'Reproduce worked investigation 1. For each month from **2025-10 to 2026-03** (the months present in `events` from \'2025-10-01\' on), return `month` (\'YYYY-MM\'), `new_users` (users whose `signup_date` falls in that month; 0 if none) and `mau` (distinct users with a `session_start` that month). Order by `month`.',
        starter: `SELECT m.month,
       -- new_users, mau
FROM (SELECT DISTINCT substr(event_time, 1, 7) AS month FROM events WHERE event_time >= '2025-10-01') AS m
ORDER BY m.month`,
        solution: `SELECT m.month,
       (SELECT COUNT(*) FROM users WHERE substr(signup_date, 1, 7) = m.month) AS new_users,
       (SELECT COUNT(DISTINCT user_id) FROM events
         WHERE event_name = 'session_start' AND substr(event_time, 1, 7) = m.month) AS mau
FROM (SELECT DISTINCT substr(event_time, 1, 7) AS month FROM events WHERE event_time >= '2025-10-01') AS m
ORDER BY m.month`,
        orderMatters: true,
        hint: 'Correlated scalar subqueries in the SELECT list: one counting users with that signup month, one counting distinct session users that month. COUNT returns 0 (not NULL) when nothing matches.',
        explanation: 'MAU goes 280, 267, 251, then 193, 123, 51, while new users drop to **0** in 2026. The table only holds 2025 signups, so 2026 activity can only decay. Always put the "inflow" next to an active-user metric before calling a decline.',
      },
      {
        id: 'biz-10-p2', type: 'sql', concept: 'segment-drop',
        prompt: 'Conversion by channel for Q3 vs Q4 2025 signups. For users who signed up from **2025-07-01** on, label `quarter` as \'Q3\' (signup_date up to \'2025-09-30\') or \'Q4\', and return `acquisition_channel`, `quarter`, `signups`, `upgraded` (users with an `upgrade` event) and `conv_pct` (2 decimals).',
        solution: `SELECT acquisition_channel,
       CASE WHEN signup_date <= '2025-09-30' THEN 'Q3' ELSE 'Q4' END AS quarter,
       COUNT(*) AS signups,
       SUM(EXISTS (SELECT 1 FROM events e WHERE e.user_id = u.user_id AND e.event_name = 'upgrade')) AS upgraded,
       ROUND(100.0 * SUM(EXISTS (SELECT 1 FROM events e WHERE e.user_id = u.user_id AND e.event_name = 'upgrade')) / COUNT(*), 2) AS conv_pct
FROM users u
WHERE signup_date >= '2025-07-01'
GROUP BY acquisition_channel, quarter`,
        hint: 'GROUP BY the channel and the CASE expression (you can group by its alias in SQLite). Use EXISTS per user to flag upgraders.',
        explanation: 'Conversion fell in all five channels, by very different amounts (e.g. Referral 29.31% → 20.93%, Paid Search 17.65% → 12.17%, while Organic barely moved: 20.35% → 19.83%). Each cell has only 29–172 users, so individual channel changes are very noisy; the decomposition tells you whether *mix* or *rates* drive the total.',
      },
      {
        id: 'biz-10-p3', type: 'python', concept: 'mix-rate-decomposition',
        prompt: 'Decompose the Q3 → Q4 2025 change in conversion (share of users with an `upgrade` event) by **device**. Use quarter of `signup_date` (3 or 4), shares wᵢ = device signups ÷ quarter signups, rates rᵢ = device conversion. Store a dict in `result` with keys `\'mix\'` = Σ(w₄ − w₃)·r₃ and `\'rate\'` = Σ w₄·(r₄ − r₃), as unrounded proportions (not percent).',
        starter: `import pandas as pd

users = pd.read_csv('users.csv')
events = pd.read_csv('events.csv')
upgraders = set(events.loc[events['event_name'] == 'upgrade', 'user_id'])
users['upgraded'] = users['user_id'].isin(upgraders)
users['quarter'] = pd.to_datetime(users['signup_date']).dt.quarter

result = None  # {'mix': ..., 'rate': ...}
`,
        solution: `import pandas as pd

users = pd.read_csv('users.csv')
events = pd.read_csv('events.csv')
upgraders = set(events.loc[events['event_name'] == 'upgrade', 'user_id'])
users['upgraded'] = users['user_id'].isin(upgraders)
users['quarter'] = pd.to_datetime(users['signup_date']).dt.quarter

q = users[users['quarter'].isin([3, 4])]
g = q.groupby(['device', 'quarter'])['upgraded'].agg(['size', 'mean']).unstack('quarter')
w3 = g[('size', 3)] / g[('size', 3)].sum()
w4 = g[('size', 4)] / g[('size', 4)].sum()
r3, r4 = g[('mean', 3)], g[('mean', 4)]
result = {'mix': float(((w4 - w3) * r3).sum()), 'rate': float((w4 * (r4 - r3)).sum())}
`,
        tolerance: 1e-6,
        hint: 'Group by `[\'device\', \'quarter\']`, aggregate `upgraded` with `[\'size\', \'mean\']`, then `.unstack(\'quarter\')`. Shares are sizes divided by the quarter total. Wrap results in `float(...)`.',
        explanation: 'Mix ≈ −0.0008 (−0.08 points) and rate ≈ −0.0361 (−3.61 points); together they equal the −3.69-point change. Device shares barely moved between quarters, so essentially all of the change is within-device rates, mainly Android (21.2% → 14.7%) and Web (26.0% → 21.4%).',
      },
      {
        id: 'biz-10-p4', type: 'numeric', concept: 'mix-rate-decomposition',
        prompt: 'A bank\'s loan default rate: in period 1, **Subprime** loans were **20%** of the book with a **10%** default rate and **Prime** were **80%** at **2%**. In period 2, Subprime is **30%** at **10%** and Prime **70%** at **2%**. What is the **mix effect** in percentage points (Σ(w₂ − w₁)·r₁ × 100)?',
        answer: 0.8,
        tolerance: 0.01,
        explanation: 'Mix = (0.30 − 0.20) × 0.10 + (0.70 − 0.80) × 0.02 = 0.010 − 0.002 = 0.008 = **+0.8 points**. Overall default rose from 3.6% to 4.4%, all of it mix: underwriting within each grade did not get worse, the bank just lent more to subprime borrowers. That is a portfolio-strategy question, not a credit-model failure.',
      },
      {
        id: 'biz-10-p5', type: 'mcq', concept: 'investigation-order',
        prompt: '"Card spend in our dashboard fell 25% yesterday." Which is the best **first** check?',
        choices: [
          'Whether yesterday\'s transaction file fully loaded (row counts vs a normal day, load timestamps), and whether the dashboard definition changed',
          'Whether a competitor launched a new card',
          'Segmenting spend by merchant category to find the cause',
          'Emailing leadership that spending is down',
        ],
        answer: 0,
        explanation: 'A sudden 25% one-day fall is far more often a late or partial data load than a change in customer behavior. Competitor launches and segmentation come after the data is confirmed. Escalating before checking spreads a possibly false alarm.',
      },
    ],
    quiz: [
      {
        id: 'biz-10-q1', type: 'mcq', concept: 'investigation-order',
        prompt: 'Which ordering of a metric-drop investigation is best?',
        choices: [
          'Clarify the metric and size of the drop → check data and definitions → look for internal changes and external events → segment to localize → conclude and recommend',
          'Segment by every dimension → pick the most significant segment → report it',
          'Check for competitor launches → check the data → clarify the metric',
          'Build a forecasting model → compare actuals with the forecast → report',
        ],
        answer: 0,
        explanation: 'Clarify and data checks come first because most drops are definitional or data problems. Segmenting everything first invites false positives (multiple comparisons). Competitor checks before data checks risk explaining an artifact. A forecast can help size "unusual", but it is not the investigation.',
      },
      {
        id: 'biz-10-q2', type: 'numeric', concept: 'mix-rate-decomposition',
        prompt: 'Hospital readmissions: period 1 Medicare share **40%** (rate **20%**), others **60%** (rate **10%**). Period 2 Medicare share **55%** (rate **21%**), others **45%** (rate **10%**). What is the **rate effect** in percentage points (Σ w₂·(r₂ − r₁) × 100)?',
        answer: 0.55,
        tolerance: 0.01,
        explanation: 'Rate = 0.55 × (0.21 − 0.20) + 0.45 × 0 = **0.0055 = 0.55 points**. Mix = (0.15 × 0.20) + (−0.15 × 0.10) = 1.5 points. Total change 14.0% → 16.05% = 2.05 points = 1.5 + 0.55. Most of the rise is payer mix; a smaller part is a real increase among Medicare patients worth investigating.',
      },
      {
        id: 'biz-10-q3', type: 'mcq', concept: 'noise',
        prompt: 'Q3 conversion was 20.93% (n = 430) and Q4 17.24% (n = 377); a two-proportion z-test gives p ≈ 0.18. The decomposition shows almost no mix effect. What is the best conclusion?',
        choices: [
          'The drop is consistent with noise and spread across segments; monitor the next cohorts and check whether any Q4 change lines up, rather than launching a fix now',
          'Conversion definitely got worse; roll back every Q4 release',
          'The decomposition proves the drop is caused by pricing',
          'Because p > 0.05, conversion was definitely unchanged',
        ],
        answer: 0,
        explanation: 'p ≈ 0.18 means a gap this size would not be unusual by chance alone; it does **not** prove there is no change (absence of evidence is not evidence of absence). Monitoring plus a check of the change log is proportionate. Decomposition never proves a specific cause.',
      },
      {
        id: 'biz-10-q4', type: 'multi', concept: 'data-checks',
        prompt: 'Weekly active users fell 15% right after an Android release. Which findings would point to a **logging/data** cause rather than a real behavior change? (Select all that apply.)',
        choices: [
          'Sessions dropped only on the new Android version, while server-side API requests from those users were flat',
          'Revenue and purchases from Android users were unchanged',
          'The new version renamed the `session_start` event',
          'iOS and Web users also fell 15% the same week',
        ],
        answers: [0, 1, 2],
        explanation: 'If the server still sees normal traffic and revenue is flat while client events dropped, the users are still there and the tracking broke; a renamed event is the classic cause. A simultaneous 15% fall on iOS and Web points to something global (a holiday, a pipeline problem affecting all platforms, or a real external event), not an Android logging bug.',
      },
      {
        id: 'biz-10-q5', type: 'mcq', concept: 'mix-shift',
        prompt: 'An ED reports that average wait time rose from 48 to 55 minutes. Within every acuity level (1–5), average waits were flat. What happened?',
        choices: [
          'A mix shift: a larger share of patients fell into acuity levels that wait longer (e.g. more low-acuity patients), so the overall average rose without any level getting slower',
          'The data must be wrong, since the overall average cannot rise if every level is flat',
          'Every acuity level got slower',
          'Simpson\'s paradox makes the overall average meaningless',
        ],
        answer: 0,
        explanation: 'Overall average = Σ share × level average. If shares shift toward slower levels, the total rises with flat level averages. That is perfectly consistent math, not an error. It is related to Simpson\'s paradox, but the overall average is still meaningful; it just needs the mix explained.',
      },
      {
        id: 'biz-10-q6', type: 'sql', concept: 'segment-drop',
        prompt: 'Device view of the Q3 → Q4 conversion change. For users who signed up from **2025-07-01**, return `device`, `q3_conv_pct` and `q4_conv_pct` (share of that device\'s Q3 / Q4 signups with an `upgrade` event, × 100, 2 decimals; Q3 = signup_date up to \'2025-09-30\'). One row per device.',
        solution: `WITH u AS (
  SELECT device,
         CASE WHEN signup_date <= '2025-09-30' THEN 'Q3' ELSE 'Q4' END AS quarter,
         EXISTS (SELECT 1 FROM events e WHERE e.user_id = users.user_id AND e.event_name = 'upgrade') AS upgraded
  FROM users
  WHERE signup_date >= '2025-07-01'
)
SELECT device,
       ROUND(100.0 * SUM(CASE WHEN quarter = 'Q3' THEN upgraded END) / SUM(quarter = 'Q3'), 2) AS q3_conv_pct,
       ROUND(100.0 * SUM(CASE WHEN quarter = 'Q4' THEN upgraded END) / SUM(quarter = 'Q4'), 2) AS q4_conv_pct
FROM u
GROUP BY device`,
        explanation: 'Android 21.17% → 14.73%, Web 25.96% → 21.43%, iOS 17.99% → 17.07%. All three fell, Android most. With about 100–190 users per cell, Android\'s 6-point drop is suggestive but not conclusive; it is the first place to look in the change log (an Android paywall or billing change in Q4?).',
      },
      {
        id: 'biz-10-q7', type: 'mcq', concept: 'baseline',
        prompt: 'A telehealth app\'s visits on Monday were 22% below Sunday. What is the right comparison before investigating?',
        choices: [
          'Monday vs previous Mondays (and the same date last year if seasonal), since visits have a weekly pattern',
          'Monday vs Sunday is fine, as consecutive days are the most comparable',
          'Monday vs the yearly average',
          'No baseline is needed for a 22% change',
        ],
        answer: 0,
        explanation: 'Daily metrics usually have strong day-of-week patterns; comparing with the same weekday removes that. Consecutive days mix weekday effects into the "drop". A yearly average hides seasonality, and any change needs a baseline to judge it.',
      },
    ],
    takeaways: [
      'Order matters: clarify → check data and definitions → internal vs external → segment → conclude and recommend.',
      'Most sudden drops are data problems (partial loads, logging changes, definition edits, data scope).',
      'Overall rate change = mix effect + rate effect; compute both before blaming the product.',
      'Test whether the change is beyond noise; "probably noise, here is the evidence, here is what we will monitor" is a valid conclusion.',
    ],
    tips: [
      'Always show the inflow (new users, new accounts, admissions) next to an active-base metric.',
      'Compare against the same weekday last week and the same period last year, not just "yesterday".',
    ],
    reflection: 'Write the first five minutes of your answer to "Our hospital\'s outpatient visits dropped 12% last week" as you would say it in an interview: what you clarify, which data checks you run, and which segments you look at first.',
  },

  // ------------------------------------------------------------------
  {
    id: 'biz-11',
    title: 'Designing metrics for an AI feature',
    minutes: 55,
    objectives: [
      'Build a metric set for an AI feature: success (business) metrics, quality metrics, adoption, and guardrails (latency, cost, safety, fairness)',
      'Measure quality offline (precision, recall on a labeled set) and online (acceptance, override and edit rates, sampled human review)',
      'Choose thresholds with operational constraints such as review capacity',
      'Design an A/B test for an AI feature: unit of randomization, ramp-up, novelty and interference',
    ],
    body: `
## Why AI features need a different metric set

A normal feature either works or has a bug. An AI feature (a model that scores fraud, an assistant that suggests billing codes, a chatbot) is **probabilistic**: it is right some of the time, and *how often* and *where* it is wrong is the whole question. So on top of the usual success metrics you need **quality** metrics, and the guardrails get more important: **latency**, **cost** per request, **safety** and **fairness**.

A useful four-layer structure, which works for any AI case:

| Layer | Question | Examples |
|---|---|---|
| **Success (business outcome)** | Did it achieve the goal? | coder hours per claim, fraud losses, support tickets resolved |
| **Quality (model behavior)** | Is it right? | precision, recall, acceptance rate, human override rate, sampled accuracy |
| **Adoption (usage)** | Do people use it? | % of eligible users or cases where it was used, repeat use |
| **Guardrails** | What must not get worse? | p95 latency, cost per request, safety incidents, complaints, fairness across groups |

Precision and recall come from the statistics and AI-literacy material: **precision** = of the items flagged, the share that are truly positive; **recall** = of the true positives, the share the model flagged.

## Three worked designs

### 1. AI claim-coding assistant (healthcare)

An assistant reads clinical documentation and suggests billing codes; a human coder accepts, edits or rejects each suggestion.

- **Success:** claims coded per coder-hour; days from discharge to claim submission; claim **denial rate** (codes that payers reject).
- **Quality:** suggestion **precision** and **recall** against an expert-coded audit sample; **acceptance rate**; **override rate** (edited + rejected ÷ suggestions); edits by code family.
- **Guardrails:** audit error rate (compliance: over-coding is a legal risk, not just a quality problem), denials, coder satisfaction, latency inside the coding workflow, PHI handling.
- **Caution:** a falling override rate could mean the model improved **or** that coders started rubber-stamping (automation bias). Keep a random audit sample reviewed by experts who do not see the AI suggestion.

### 2. Fraud-alert model (bank)

A model scores card transactions; high scores create alerts that analysts review (or block the card).

- **Success:** fraud losses in dollars (and basis points of spend); losses prevented.
- **Quality:** precision of alerts (share that are fraud), recall (share of fraud caught), dollar-weighted recall; often reported as the false-positive ratio.
- **Guardrails:** **alert volume vs analyst capacity**, false declines and customer complaints, time to decision, fairness of false-positive rates across customer groups.
- **Thresholds** set the trade-off. On our data, a simple rule "flag spend greater than **k ×** the category's average spend" behaves like this (all non-deposit transactions; 62 are fraud):

| Rule | Alerts | Fraud caught | Precision | Recall |
|---|---|---|---|---|
| k = 1.5 | 875 | 53 | 6.06% | 85.48% |
| k = 2 | 50 | 50 | 100% | 80.65% |
| k = 3 | 39 | 39 | 100% | 62.90% |

Going from k = 2 to 1.5 buys 3 more caught frauds for 825 more alerts. If the team can review 100 alerts a period, k = 1.5 is not operable no matter how good its recall looks. (Our synthetic fraud is unrealistically easy to separate; real fraud models trade precision and recall far more painfully. The domain primers cover fraud basics.)

### 3. AI chat assistant in our project-management app

Users ask the assistant to draft project plans or summarize tasks.

- **Success:** projects created or completed by users who use the assistant vs comparable users who don't (measured with an experiment); retention; upgrades.
- **Quality:** thumbs up/down rate, **task completion** (did the user keep and use the generated plan?), regenerate rate, human-rated quality on a weekly sample.
- **Adoption:** % of weekly active users who try it; repeat use in week 2.
- **Guardrails:** p95 latency, cost per conversation, safety (harmful or private content), support tickets, and whether non-users' metrics get worse (for example, if the assistant replaces a template gallery).

## Offline vs online evaluation

| | Offline | Online |
|---|---|---|
| **What** | evaluate the model on a fixed labeled dataset before launch | measure behavior and outcomes with real users |
| **Metrics** | precision, recall, AUC, accuracy by segment | acceptance, overrides, business outcomes, guardrails |
| **Strength** | cheap, fast, repeatable, safe | measures what actually matters, including user reactions |
| **Weakness** | labels may be biased; does not capture how humans react | slower, riskier, needs experiment design |

Typical path: offline evaluation → **shadow mode** (the model runs and logs its outputs, but nobody sees them; compare with what humans did) → small **A/B test** → ramp up. Offline gains often shrink online, because users and workflows adapt.

## A/B testing an AI feature

Everything from the A/B testing lessons applies, plus:
- **Unit of randomization.** Randomize by the unit that would otherwise contaminate: for a coding assistant, by **coder** (or team), not by claim, because a coder who sees AI suggestions on some claims learns from them and codes the others differently. For a chat feature, by user (or by workspace if teammates share projects, to avoid **interference**).
- **Novelty effect.** Usage spikes at launch, then fades. Run long enough to see the steady state, and look at week-2+ cohorts.
- **Ramp-up.** Start at 1–5% exposure with guardrails monitored daily (latency, cost, safety), then expand.
- **Long-term holdout.** Keep a small group without the feature for months to measure lasting effects.
- **Cost is a metric.** An AI feature with a +1% conversion lift can still lose money if each request costs more than the lift is worth.

> **Interview tip:** for any "how would you measure our AI feature?" question, walk the four layers (success, quality, adoption, guardrails), then say how you would test it (offline → shadow → A/B by the right unit) and name one failure mode (automation bias, novelty, interference).

> **On the job:** analysts on AI products build the evaluation dashboards: weekly sampled-quality scores, override rates by user group, latency percentiles, cost per request. Being the person who can define those well is a strong career niche.

> **AI in practice:** never send real PHI or customer financial data to an external AI tool to "evaluate" it unless your organization has approved that tool and data use. Build evaluation sets from de-identified or synthetic data where possible.

## Common mistakes
- Measuring only adoption ("40% of users tried it") and calling it success.
- Reporting accuracy on imbalanced data (fraud is about 1% of transactions; "99% accurate" can mean catching nothing).
- Treating a low override rate as proof of quality without an independent audit.
- Randomizing at the wrong level, so control users are exposed indirectly.
- Ignoring cost and latency until after launch.
`,
    resources: [
      { title: 'Google Machine Learning Crash Course (classification: precision and recall)', url: 'https://developers.google.com/machine-learning/crash-course', kind: 'reading' as const },
      yt('how to evaluate LLM features online offline metrics', 'Evaluating AI / LLM features: offline vs online'),
      yt('precision recall tradeoff threshold explained', 'Precision, recall and thresholds'),
    ],
    practice: [
      {
        id: 'biz-11-p1', type: 'sql', concept: 'precision-recall',
        prompt: 'Evaluate the fraud rule "flag a spend transaction when its spend (`-amount`) is greater than **2 ×** the average spend of its `category`" on all **non-deposit** transactions. Return one row: `alerts`, `true_positives` (alerts with `is_fraud` = 1), `precision_pct` and `recall_pct` (recall = true positives ÷ all fraud transactions), both × 100 with 2 decimals.',
        starter: `WITH c AS (
  SELECT category, AVG(-amount) AS avg_spend
  FROM transactions
  WHERE category <> 'Deposit'
  GROUP BY category
)
SELECT ...
FROM transactions t
JOIN c ON c.category = t.category`,
        solution: `WITH c AS (
  SELECT category, AVG(-amount) AS avg_spend
  FROM transactions
  WHERE category <> 'Deposit'
  GROUP BY category
)
SELECT SUM(-t.amount > 2 * c.avg_spend) AS alerts,
       SUM(-t.amount > 2 * c.avg_spend AND t.is_fraud = 1) AS true_positives,
       ROUND(100.0 * SUM(-t.amount > 2 * c.avg_spend AND t.is_fraud = 1) / SUM(-t.amount > 2 * c.avg_spend), 2) AS precision_pct,
       ROUND(100.0 * SUM(-t.amount > 2 * c.avg_spend AND t.is_fraud = 1) / SUM(t.is_fraud), 2) AS recall_pct
FROM transactions t
JOIN c ON c.category = t.category`,
        hint: 'The JOIN to `c` drops deposits automatically (there is no Deposit row in c). In SQLite a comparison is 1 or 0, so `SUM(condition)` counts rows.',
        explanation: '50 alerts, 50 true positives: **100% precision, 80.65% recall**. Relative-to-category rules beat a flat dollar cutoff because a $400 dining charge is unusual while a $400 flight is not. In real data, precision this high would be suspicious: check for label leakage or an evaluation set that is too easy.',
      },
      {
        id: 'biz-11-p2', type: 'numeric', concept: 'override-rate',
        prompt: 'An AI claim-coding assistant made suggestions on **2,000** claims last week. Coders **accepted 1,640** unchanged, **edited 260** and **rejected 100**. What is the **override rate** (edited + rejected, as % of suggestions)?',
        answer: 18,
        tolerance: 0.01,
        explanation: '(260 + 100) / 2,000 = **18%**. Track it by code family and by coder: an overall 18% can hide one code family at 50%. And pair it with an independent audit, since override rates fall when coders trust the tool too much, not only when it improves.',
      },
      {
        id: 'biz-11-p3', type: 'mcq', concept: 'randomization-unit',
        prompt: 'You will A/B test the claim-coding assistant. What is the best unit of randomization?',
        choices: [
          'Coders (or coding teams): each coder either has the assistant on all their claims or on none',
          'Individual claims, randomly assigned to AI or no-AI within each coder\'s queue',
          'Days of the week',
          'Diagnosis codes',
        ],
        answer: 0,
        explanation: 'If claims are randomized within a coder, the coder learns from AI suggestions and changes how they code the control claims (contamination), shrinking the measured effect. Randomizing by coder (or team, if coders share work) avoids that. Days and diagnosis codes are not units that receive the treatment independently.',
      },
      {
        id: 'biz-11-p4', type: 'multi', concept: 'ai-guardrails',
        prompt: 'For an AI chat assistant inside a banking app that answers account questions, which are appropriate **guardrail** metrics? (Select all that apply.)',
        choices: [
          'p95 response latency',
          'Rate of responses that expose another customer\'s data or give wrong account information (from sampled review)',
          'Escalation and complaint rates after chats',
          'Cost per conversation',
          'Number of chats started',
        ],
        answers: [0, 1, 2, 3],
        explanation: 'Latency, safety/accuracy incidents, complaints and cost must not get worse while you push the success metric. "Chats started" is an adoption metric, not a guardrail; a rise there can even be bad if customers are forced into chat instead of getting answers elsewhere.',
      },
      {
        id: 'biz-11-p5', type: 'numeric', concept: 'ai-cost',
        prompt: 'A support chatbot handles **50,000** conversations per month at **$0.02** per conversation in model costs. **30%** of conversations are resolved without a human; a human-handled conversation costs **$4**. Assuming resolved conversations would otherwise have gone to a human, what are the net monthly savings in dollars?',
        answer: 59000,
        tolerance: 1,
        explanation: 'Avoided human cost: 50,000 × 0.30 × $4 = $60,000. Model cost: 50,000 × $0.02 = $1,000. Net **$59,000**. The big assumption is "would otherwise have gone to a human": some users would have found the answer themselves or given up, so validate the 30% with an experiment and watch repeat contacts and complaints.',
      },
    ],
    quiz: [
      {
        id: 'biz-11-q1', type: 'numeric', concept: 'precision-recall',
        prompt: 'On an expert-coded audit sample, the coding assistant suggested a sepsis code on **400** claims; **340** of those were correct. The experts identified **500** claims that truly needed the code. What is the assistant\'s **recall** for this code, in percent?',
        answer: 68,
        tolerance: 0.01,
        explanation: 'Recall = true positives ÷ all actual positives = 340 / 500 = **68%**. Precision = 340 / 400 = 85%. Missing 160 of 500 needed codes means under-coding (lost revenue and inaccurate records); the 60 wrong suggestions are over-coding risk (compliance). Both directions matter in billing.',
      },
      {
        id: 'biz-11-q2', type: 'mcq', concept: 'offline-online',
        prompt: 'A new fraud model improves offline recall from 70% to 78% on last year\'s labeled data. What is the best next step before full launch?',
        choices: [
          'Run it in shadow mode (score live traffic without acting) and then a small randomized rollout, tracking losses, alert volume and false declines',
          'Launch to 100% immediately; the offline gain is proof',
          'Retrain it on the same data until recall reaches 90%',
          'Report the offline gain as dollars saved',
        ],
        answer: 0,
        explanation: 'Offline gains often shrink online: fraud patterns drift, labels lag, and operations (review capacity, customer friction) are not in the offline set. Shadow mode checks live behavior safely; a small rollout measures real outcomes. Retraining on the same data risks overfitting, and offline recall is not dollars saved.',
      },
      {
        id: 'biz-11-q3', type: 'mcq', concept: 'automation-bias',
        prompt: 'Three months after launch, the coding assistant\'s override rate fell from 18% to 6%. What should you conclude?',
        choices: [
          'It may reflect real improvement or automation bias (coders accepting suggestions without checking); check against an independent expert audit before claiming better quality',
          'The model is now 94% accurate',
          'Coders are working less hard and should be retrained',
          'The override rate is no longer useful and should be dropped',
        ],
        answer: 0,
        explanation: 'Override rate measures what humans did, not what was correct. A blind audit sample separates the two. "94% accurate" confuses acceptance with accuracy; blaming coders assumes the conclusion; the metric is still useful alongside an audit.',
      },
      {
        id: 'biz-11-q4', type: 'sql', concept: 'segment-recall',
        prompt: 'Recall of the "spend > 2 × category average" rule **by category**. For non-deposit transactions, return `category`, `fraud_txns` (sum of `is_fraud`), `caught` (fraud transactions flagged by the rule) and `recall_pct` (2 decimals), ordered by `recall_pct` ascending, then `category`.',
        solution: `WITH c AS (
  SELECT category, AVG(-amount) AS avg_spend
  FROM transactions
  WHERE category <> 'Deposit'
  GROUP BY category
)
SELECT t.category,
       SUM(t.is_fraud) AS fraud_txns,
       SUM(t.is_fraud = 1 AND -t.amount > 2 * c.avg_spend) AS caught,
       ROUND(100.0 * SUM(t.is_fraud = 1 AND -t.amount > 2 * c.avg_spend) / SUM(t.is_fraud), 2) AS recall_pct
FROM transactions t
JOIN c ON c.category = t.category
GROUP BY t.category
ORDER BY recall_pct, t.category`,
        orderMatters: true,
        explanation: 'Travel has the lowest recall (62.50%, 5 of 8), then Groceries (66.67%); Healthcare catches all 4. Overall recall (80.65%) hides weaker segments, the same way an AI feature can look good on average and fail for one group of users. With only 4–15 frauds per category, these are noisy; in real work you would want far more labeled cases.',
      },
      {
        id: 'biz-11-q5', type: 'multi', concept: 'ai-ab-test',
        prompt: 'You are A/B testing an AI project-plan assistant in our app. Which design choices are sound? (Select all that apply.)',
        choices: [
          'Randomize by workspace (team) rather than by individual user, because teammates share projects',
          'Run long enough to see week-2+ behavior, since usage often spikes at first (novelty) and then settles',
          'Track cost per active user and p95 latency as guardrails during the test',
          'Only include users who clicked the assistant button in the treatment group\'s metrics',
        ],
        answers: [0, 1, 2],
        explanation: 'Workspace randomization avoids interference between teammates; a longer test separates novelty from lasting effects; cost and latency are guardrails. Analyzing only users who clicked compares self-selected users with everyone in control, which breaks randomization; analyze everyone assigned (intent-to-treat).',
      },
      {
        id: 'biz-11-q6', type: 'mcq', concept: 'threshold-capacity',
        prompt: 'A fraud team can review **100 alerts per period**. Rule A produces 875 alerts with 85% recall; rule B produces 50 alerts with 81% recall and 100% precision. Which is the better operating choice and why?',
        choices: [
          'Rule B: it fits review capacity, and rule A\'s extra 4 points of recall would require reviewing about 8× more alerts than the team can handle',
          'Rule A: recall is the only metric that matters for fraud',
          'Rule A, and the team should simply review alerts faster',
          'Neither can be judged without the AUC',
        ],
        answer: 0,
        explanation: 'Thresholds are chosen with operations in mind. Alerts beyond capacity go unreviewed (so effective recall falls) or delay decisions for customers. Recall alone ignores cost and capacity. AUC summarizes all thresholds and does not choose one.',
      },
      {
        id: 'biz-11-q7', type: 'mcq', concept: 'success-metric',
        prompt: 'Which is the best **primary success metric** for an AI assistant that drafts project plans in our app?',
        choices: [
          'Among users randomized to the assistant vs control, the share who complete a project within 30 days (with retention and cost as secondary/guardrail metrics)',
          'Number of plans generated',
          'Average thumbs-up rating',
          'Number of tokens processed',
        ],
        answer: 0,
        explanation: 'Success should reflect user value and be measured causally (randomized). Plans generated and tokens processed measure activity and cost, not value. Thumbs-up ratings are a useful quality signal but are answered by a self-selected minority.',
      },
    ],
    takeaways: [
      'Use four layers for AI features: success (business outcome), quality (precision, recall, overrides, sampled review), adoption, guardrails (latency, cost, safety, fairness).',
      'Evaluate offline first, then shadow mode, then a randomized rollout; offline gains often shrink online.',
      'Choose thresholds with operations in mind (review capacity, customer friction), and check quality by segment.',
      'Randomize at the unit that avoids contamination (coder, workspace), and watch for novelty and automation bias.',
    ],
    tips: [
      'For any AI metric question, name one failure mode out loud (automation bias, novelty, interference, label leakage).',
    ],
    reflection: 'Pick an AI feature you have used (a chatbot, autocomplete, a recommendation). Write its four-layer metric set and explain how you would test it, including the unit of randomization.',
  },

  // ------------------------------------------------------------------
  {
    id: 'biz-12',
    title: 'Practice cases',
    minutes: 75,
    timedMinutes: 40,
    objectives: [
      'Work five full mini-cases across healthcare, finance and product using the six-step framework',
      'Support case answers with quick SQL on our data and back-of-the-envelope math',
      'Compare your answers with model answers and grade yourself with the interview rubric',
      'Complete a timed 40-minute case quiz under interview conditions',
    ],
    body: `
## How to use this lesson

Each case below has a prompt and a model answer. **Cover the model answer**, set a 7-minute timer, and write your own answer using the six steps from biz-9 (clarify → metrics → hypotheses → segment → analyze → recommend). Then compare. The practice questions let you run the analysis on our data; the quiz is **timed (40 minutes)** to simulate a case round.

Grade yourself on the rubric: structure, business sense, metric precision, rigor, communication, recommendation.

---

## Case 1 (healthcare): "Our 30-day readmission rate went up"

**Prompt.** The CMO says: "Our 30-day readmission rate rose from about 16% to 18% this year. What's going on, and what should we do?"

**Model answer.**
1. **Clarify.** Which population (all inpatient discharges, or a measure population such as specific conditions)? Readmitted to *our* hospital only, or anywhere? Which years? Why now (penalty program, board report)?
2. **Metric.** Readmission rate = index inpatient stays followed by an inpatient admission within 30 days ÷ index stays. Check the definition did not change.
3. **Data check and noise.** In our data: 2024: 26 of 165 stays (15.76%); 2025: 36 of 199 (18.09%). A two-proportion test gives p ≈ 0.56: with fewer than 200 stays per year, a 2.3-point change is well within noise.
4. **Hypotheses and segments (MECE).** Patient mix (payer, age, diagnosis) vs care process (discharge planning, follow-up) vs measurement (coding, transfers counted as readmissions). Segment by diagnosis and payer; decompose mix vs rate.
5. **Recommendation.** "The rise is not statistically distinguishable from noise at our volume. I would not launch a major program on this evidence alone. I would track the rate quarterly with confidence intervals, look at the diagnoses with rising counts (in our data pneumonia went from 1 of 16 to 7 of 23 readmitted) with clinicians, and make sure follow-up appointments within 7 days of discharge are tracked, since that is the leading indicator we can act on."

**What made it strong:** noise check with the actual n, a leading indicator, and a proportionate recommendation.

---

## Case 2 (finance): "Should we lower our fraud-alert threshold?"

**Prompt.** "Fraud losses are up. The fraud team wants to flag more transactions. Should we?"

**Model answer.**
1. **Clarify.** Which losses (dollars, count), which products, what changed? What does an alert do: review, block, or text the customer? What is review capacity?
2. **Metrics.** Success: fraud dollars lost. Quality: precision, recall (dollar-weighted). Guardrails: alert volume vs capacity, false declines, complaints.
3. **Analyze with a cost model.** Total cost = alerts × review cost + fraud dollars missed. Using the "spend > k × category average" rule on our data with a $5 review cost per alert:

| k | Alerts | Missed fraud $ | Review cost | Total cost |
|---|---|---|---|---|
| 1.5 | 875 | $3,296.88 | $4,375 | $7,671.88 |
| 2 | 50 | $3,798.04 | $250 | $4,048.04 |
| 3 | 39 | $8,302.32 | $195 | $8,497.32 |

4. **Recommendation.** "Lowering the threshold from 2 to 1.5 catches about $500 more fraud but costs about $4,100 more in reviews, and the 875 alerts exceed capacity. Keep k = 2, and instead look at *where* losses grew (by category, merchant, channel) to target a narrower rule." Also mention customer friction: false declines drive card abandonment.

---

## Case 3 (product): "Should we launch an annual plan at two months free?"

**Prompt.** "Pro is $12/month. Marketing wants an annual Pro plan at $120 (two months free). Good idea?"

**Model answer.**
1. **Clarify.** Goal: revenue, retention, or cash up front? Who could switch: new subscribers only, or existing ones too?
2. **Metrics.** 12-month revenue per subscriber, renewal rate at month 12, share choosing annual, guardrail: total MRR from monthly subscribers (cannibalization).
3. **Analysis.** With monthly churn c ≈ 4%, a monthly Pro subscriber's expected revenue over the first 12 months is 12 × (1 − 0.96¹²) / 0.04 ≈ **$116.19** (payments at the start of each month). The annual plan collects **$120** up front, so for an *average* subscriber it is slightly better, plus the cash comes earlier and churn is locked out for a year.
4. **The catch: self-selection.** Users who choose annual are the ones who planned to stay. A subscriber who would have stayed all 12 months would have paid $144; on annual they pay $120, a **$24 loss** each. The plan wins only if it converts enough people who would otherwise churn early or never pay.
5. **Recommendation.** "Test it: randomize new subscribers to see the annual option or not, and compare 12-month revenue per subscriber (and renewal at month 12) between arms, not between annual and monthly buyers. Guardrail: total revenue per new subscriber in the test arm."

---

## Case 4 (product): "Signups are up 20% but revenue is flat"

**Model answer, briefly.** Clarify timing (revenue lags signups: recent signups have not had time to convert, the right-censoring issue from biz-2). Decompose revenue = signups × conversion × ARPPU − churned revenue. Hypotheses: new signups come from a lower-intent channel (in our data Paid Search converts at 15.8% vs 26.0% for Referral), plan mix shifted to the cheaper plan, churn of existing subscribers rose. Segment conversion by channel and signup cohort with a fixed window; run an MRR bridge (new vs churned MRR). Recommend based on which term moved; if it's channel mix, compare CAC and LTV by channel (biz-4) before cutting spend.

---

## Case 5 (finance): "Should we launch a Dining cash-back card?"

**Model answer, briefly.** Clarify the goal (acquire new customers vs grow spend of existing cardholders vs retention) and the target segment. Metrics: incremental card spend, interchange revenue minus rewards cost, new accounts, guardrails on credit losses and rewards cost per active card. Analyze current behavior: in our 2025 data, Dining is 5.09% of Private, 4.19% of Affluent and 3.39% of Mass customers' card and account spend (practice p3), so a dining card appeals most to the smallest segment. Rewards on spend that would have happened anyway are pure cost (the incrementality problem). Recommend a targeted test (offer to a random subset of an eligible segment) measuring incremental spend and profit vs a holdout.

---

> **Interview tip:** in a timed case, budget your time: about 2 minutes clarifying, 3 on metrics and hypotheses, most of the time on analysis, and always the last 2 minutes on a recommendation. Running out of time before recommending is the most common way to lose points.

> **On the job:** these are real questions analysts get from CMOs, product managers and card-product leads. The difference at work is that you have days, not minutes, but the structure is the same and the "check noise, check selection, test before scaling" instincts are what make your work trusted.
`,
    resources: [
      yt('product analytics case interview mock', 'Mock product analytics case interviews'),
      yt('data science case study interview healthcare', 'Healthcare analytics case examples'),
      yt('fintech data analyst case interview', 'Finance analytics case examples'),
    ],
    practice: [
      {
        id: 'biz-12-p1', type: 'sql', concept: 'case-readmissions',
        prompt: 'Case 1 data. For **inpatient** encounters, return `year` (first 4 characters of `encounter_date`), `index_stays` (count), `readmissions` (sum of `readmitted_30d`) and `rate_pct` (2 decimals), ordered by `year`.',
        solution: `SELECT substr(encounter_date, 1, 4) AS year,
       COUNT(*) AS index_stays,
       SUM(readmitted_30d) AS readmissions,
       ROUND(100.0 * AVG(readmitted_30d), 2) AS rate_pct
FROM encounters
WHERE encounter_type = 'Inpatient'
GROUP BY year
ORDER BY year`,
        orderMatters: true,
        hint: '`AVG` of a 0/1 flag is the rate. Filter to Inpatient in WHERE.',
        explanation: '2024: 26 / 165 = 15.76%; 2025: 36 / 199 = 18.09%. With fewer than 200 stays a year, the standard error of each rate is about 2.7–2.8 points, so the 2.3-point rise is within noise (p ≈ 0.56). Always put the counts next to the rate in a readmission case.',
      },
      {
        id: 'biz-12-p2', type: 'sql', concept: 'case-fraud-threshold',
        prompt: 'Case 2 cost model. For each multiplier k in **1.5, 2 and 3**, apply the rule "flag a non-deposit transaction when `-amount` > k × its category\'s average spend". With a **$5** review cost per alert, return `k`, `alerts`, `missed_fraud` (sum of `-amount` for fraud transactions **not** flagged, 2 decimals) and `total_cost` (alerts × 5 + missed_fraud, 2 decimals), ordered by `k`.',
        starter: `WITH c AS (
  SELECT category, AVG(-amount) AS avg_spend
  FROM transactions WHERE category <> 'Deposit' GROUP BY category
),
ks AS (SELECT 1.5 AS k UNION ALL SELECT 2.0 UNION ALL SELECT 3.0)
SELECT ...
FROM transactions t
JOIN c ON c.category = t.category
CROSS JOIN ks
GROUP BY ks.k
ORDER BY ks.k`,
        solution: `WITH c AS (
  SELECT category, AVG(-amount) AS avg_spend
  FROM transactions WHERE category <> 'Deposit' GROUP BY category
),
ks AS (SELECT 1.5 AS k UNION ALL SELECT 2.0 UNION ALL SELECT 3.0)
SELECT ks.k,
       SUM(-t.amount > ks.k * c.avg_spend) AS alerts,
       ROUND(SUM(CASE WHEN t.is_fraud = 1 AND -t.amount <= ks.k * c.avg_spend THEN -t.amount ELSE 0 END), 2) AS missed_fraud,
       ROUND(5 * SUM(-t.amount > ks.k * c.avg_spend)
             + SUM(CASE WHEN t.is_fraud = 1 AND -t.amount <= ks.k * c.avg_spend THEN -t.amount ELSE 0 END), 2) AS total_cost
FROM transactions t
JOIN c ON c.category = t.category
CROSS JOIN ks
GROUP BY ks.k
ORDER BY ks.k`,
        orderMatters: true,
        hint: 'CROSS JOIN the small table of k values so each transaction is evaluated at every k, then GROUP BY k. Missed fraud = fraud rows where the rule did not fire.',
        explanation: 'k = 1.5: 875 alerts, $3,296.88 missed, $7,671.88 total. k = 2: 50 alerts, $3,798.04 missed, **$4,048.04** total (lowest). k = 3: 39 alerts, $8,302.32 missed, $8,497.32. The cheapest threshold balances review cost against missed fraud; a real model would add customer-friction costs for false declines.',
      },
      {
        id: 'biz-12-p3', type: 'sql', concept: 'case-segment',
        prompt: 'Case 5 data. For **2025** (`txn_date` from \'2025-01-01\') **non-deposit** transactions, joined through `accounts` to `customers`, return `segment`, `customers` (distinct customers with such transactions), `dining_spend` (sum of `-amount` where category is \'Dining\', 2 decimals), `total_spend` (sum of `-amount`, 2 decimals) and `dining_share_pct` (2 decimals), ordered by `dining_share_pct` descending.',
        solution: `SELECT c.segment,
       COUNT(DISTINCT c.customer_id) AS customers,
       ROUND(SUM(CASE WHEN t.category = 'Dining' THEN -t.amount ELSE 0 END), 2) AS dining_spend,
       ROUND(SUM(-t.amount), 2) AS total_spend,
       ROUND(100.0 * SUM(CASE WHEN t.category = 'Dining' THEN -t.amount ELSE 0 END) / SUM(-t.amount), 2) AS dining_share_pct
FROM customers c
JOIN accounts a ON a.customer_id = c.customer_id
JOIN transactions t ON t.account_id = a.account_id
WHERE t.category <> 'Deposit' AND t.txn_date >= '2025-01-01'
GROUP BY c.segment
ORDER BY dining_share_pct DESC`,
        orderMatters: true,
        hint: 'customers → accounts → transactions. Conditional SUM for dining, plain SUM for the total, both negated.',
        explanation: 'Private 5.09% (32 customers), Affluent 4.19% (104), Mass 3.39% (257). Dining matters most to the smallest segment, while Mass customers produce the most dining dollars ($14,333 of $23,267). Whether to target share or dollars depends on the goal you clarified.',
      },
      {
        id: 'biz-12-p4', type: 'numeric', concept: 'case-annual-plan',
        prompt: 'Case 3. A monthly Pro subscriber pays **$12** at the start of each month and churns at **4%** per month. What is their **expected revenue over the first 12 months**, 12 × (1 − 0.96¹²) / 0.04, in dollars (2 decimals)?',
        answer: 116.19,
        tolerance: 0.02,
        explanation: 'Expected payments = Σ over months 0–11 of 0.96ᵗ = (1 − 0.96¹²) / 0.04 ≈ 9.682, × $12 ≈ **$116.19**. The $120 annual plan beats this for an average subscriber, but the people who pick annual are not average (self-selection), which is the heart of the case.',
      },
      {
        id: 'biz-12-p5', type: 'mcq', concept: 'case-signups-revenue',
        prompt: 'Case 4: signups up 20%, revenue flat. Which first analysis best separates the main hypotheses?',
        choices: [
          'Conversion within a fixed window (e.g. 30 days) by signup cohort and channel, plus an MRR bridge showing new vs churned MRR',
          'A survey asking users why they did not upgrade',
          'A regression of revenue on the number of signups',
          'Comparing this month\'s revenue with last month\'s',
        ],
        answer: 0,
        explanation: 'Windowed conversion by cohort and channel tests "lower-intent signups" and removes right-censoring; the MRR bridge tests "churn rose" vs "new revenue fell". Surveys are slow and self-selected; a revenue-on-signups regression and a month-over-month comparison restate the puzzle rather than decompose it.',
      },
    ],
    quiz: [
      {
        id: 'biz-12-q1', type: 'mcq', concept: 'case-readmissions',
        prompt: 'Case 1: readmissions rose from 15.76% (26/165) to 18.09% (36/199), p ≈ 0.56. The CMO wants to fund a $2M readmission-reduction program because of this rise. Best response?',
        choices: [
          'The year-over-year rise is not distinguishable from noise at this volume; decide the program on its own evidence and our baseline rate, and track a leading indicator (follow-up within 7 days) plus the rate with confidence intervals',
          'Fund it immediately: an increase is an increase',
          'Cancel all readmission work, since the change is not significant',
          'Recompute the rate including outpatient visits to get a larger sample',
        ],
        answer: 0,
        explanation: 'Non-significance means this particular change is weak evidence, not that readmissions don\'t matter. A program can still be justified by the baseline rate and external evidence for the intervention. Adding outpatient visits changes the metric into something meaningless (readmission applies to inpatient stays).',
      },
      {
        id: 'biz-12-q2', type: 'numeric', concept: 'case-annual-plan',
        prompt: 'Case 3: if a subscriber who would have stayed and paid **$12 per month for all 12 months** switches to the **$120** annual plan, how many dollars of first-year revenue does the company lose on that subscriber?',
        answer: 24,
        tolerance: 0.01,
        explanation: '12 × $12 = $144 vs $120: a **$24** loss per loyal subscriber who switches. The annual plan must win enough revenue from people who would otherwise have churned early or never subscribed to offset this cannibalization, which is why you test it with randomization.',
      },
      {
        id: 'biz-12-q3', type: 'mcq', concept: 'case-annual-plan',
        prompt: 'After launch, annual-plan buyers show 92% 12-month retention vs 54% for monthly subscribers. Marketing says "annual plans cause better retention." What is the flaw?',
        choices: [
          'Self-selection: committed customers choose annual plans; compare randomized arms (offered annual vs not offered), not buyers vs non-buyers',
          'Retention cannot be computed for annual plans',
          'The sample is too large',
          'There is no flaw; the difference is large',
        ],
        answer: 0,
        explanation: 'People who prepay for a year were already likely to stay. The causal question is answered by comparing everyone offered the option with everyone not offered (intent-to-treat), as in the A/B testing lessons. Annual-plan retention is computable (renewal at month 12) and sample size is not the issue.',
      },
      {
        id: 'biz-12-q4', type: 'sql', concept: 'case-channel',
        prompt: 'Case 4 data: conversion within **30 days** of signup by channel. A user converted if their first `upgrade` event is within 30.0 days (by `event_time`) of their `signup` event. Return `acquisition_channel`, `signups` and `conv_30d_pct` (2 decimals), ordered by `conv_30d_pct` descending.',
        solution: `WITH s AS (SELECT user_id, MIN(event_time) AS t0 FROM events WHERE event_name = 'signup' GROUP BY user_id),
     up AS (SELECT user_id, MIN(event_time) AS t1 FROM events WHERE event_name = 'upgrade' GROUP BY user_id)
SELECT u.acquisition_channel,
       COUNT(*) AS signups,
       ROUND(100.0 * SUM(up.t1 IS NOT NULL AND julianday(up.t1) - julianday(s.t0) <= 30) / COUNT(*), 2) AS conv_30d_pct
FROM users u
JOIN s ON s.user_id = u.user_id
LEFT JOIN up ON up.user_id = u.user_id
GROUP BY u.acquisition_channel
ORDER BY conv_30d_pct DESC`,
        orderMatters: true,
        explanation: 'A fixed 30-day window makes old and new cohorts comparable: Referral 18.23%, Email 15.93%, Social 13.13%, Organic 12.87%, Paid Search 11.80%; if this year\'s signup growth came mostly from Paid Search, flat revenue is expected. Next: compare each channel\'s CAC with its LTV before cutting or adding spend.',
      },
      {
        id: 'biz-12-q5', type: 'mcq', concept: 'case-fraud-threshold',
        prompt: 'Case 2: in the cost model, k = 2 has the lowest total cost. The fraud lead says "but k = 1.5 catches more fraud." What is the best reply?',
        choices: [
          'It catches about $500 more fraud but adds about $4,100 in review cost and 825 alerts beyond our capacity; the better lever is a targeted rule where losses actually grew',
          'Agree: catching more fraud is always worth any cost',
          'Use k = 3 because it has the fewest alerts',
          'Stop reviewing alerts and block every flagged transaction automatically',
        ],
        answer: 0,
        explanation: 'The reply quantifies the trade-off in a common unit (dollars) and redirects to a better lever. k = 3 misses much more fraud ($8,302). Auto-blocking 875 transactions, most of them legitimate (precision 6%), would hurt customers badly.',
      },
      {
        id: 'biz-12-q6', type: 'multi', concept: 'case-dining-card',
        prompt: 'Case 5: which metrics belong in the evaluation of a Dining cash-back card test? (Select all that apply.)',
        choices: [
          'Incremental dining and total card spend vs a randomized holdout',
          'Interchange revenue minus rewards cost per card (profit, not just spend)',
          'Credit losses and delinquency of new cardholders (guardrail)',
          'Total dining rewards paid out, reported as success',
        ],
        answers: [0, 1, 2],
        explanation: 'Incremental spend vs holdout measures the causal effect; profit nets rewards against revenue; credit losses guard against attracting risky borrowers. Rewards paid out is a cost: reporting it as success rewards giving money away on spend that would have happened anyway.',
      },
      {
        id: 'biz-12-q7', type: 'numeric', concept: 'case-sizing',
        prompt: 'Telehealth expansion sizing: a clinic network has **40,000** outpatient visits a year; **25%** are follow-ups that could be telehealth; you expect **60%** of those patients to accept. A telehealth visit collects **$110** less than an in-person visit but saves **$140** in clinic costs. What is the annual net financial impact in dollars (positive = gain)?',
        answer: 180000,
        tolerance: 1,
        explanation: 'Shifted visits = 40,000 × 0.25 × 0.60 = 6,000. Net per visit = $140 saved − $110 less collected = +$30. Total = 6,000 × $30 = **+$180,000** per year. In the case you would add guardrails (patient outcomes, follow-up completion, no-show rates) and check whether freed clinic slots get filled with new patients (an upside not counted here).',
      },
      {
        id: 'biz-12-q8', type: 'mcq', concept: 'case-structure',
        prompt: 'With 2 minutes left in a 40-minute case you are still segmenting data. What should you do?',
        choices: [
          'Stop and give a recommendation based on what you have, with the main risk and the analysis you would do next',
          'Keep segmenting so the analysis is complete',
          'Ask the interviewer for 10 more minutes',
          'Summarize the data you looked at without a recommendation',
        ],
        answer: 0,
        explanation: 'A recommendation under uncertainty, with stated risks and next steps, scores far better than an unfinished analysis. Interviewers want to see that you can make a call. Summaries without a decision leave the most important rubric item empty.',
      },
    ],
    takeaways: [
      'Every case follows the same arc: clarify, define metrics, hypothesize, segment, analyze, recommend with risks.',
      'Check noise with the actual counts before reacting to a rate change.',
      'Translate trade-offs into one unit (usually dollars) and respect operational limits like review capacity.',
      'Watch for self-selection: compare randomized arms, not people who chose an option vs those who didn\'t.',
    ],
    tips: [
      'Practice each case out loud with a timer; record yourself and grade it with the biz-9 rubric.',
      'Reserve the last 2 minutes of any case for the recommendation.',
    ],
    reflection: 'Choose the case you found hardest. Rewrite your answer in five bullets (goal, metric, key evidence, recommendation, risk) and explain what you would ask the interviewer for if you had five more minutes.',
  },
];
